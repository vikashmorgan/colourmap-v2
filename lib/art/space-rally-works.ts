/**
 * The works along the Mars Rally's track (docs/specs/drive-space.md, "Round 28: the works along the
 * track"). Asked 2026-12-24: "the factories, as some factories pump stuff, and with the lakes, like
 * a whole ecosystem that's coherent and graphically beautiful. And definitely using pipelines …
 * also tubes and cables".
 *
 * One story, told by where things stand: nodding pumps draw from the lake, a double pipeline carries
 * it beside the track and over it, three factories take their share, and the last of it leaves for
 * the east. Pure data: components/space/rally-works.ts draws it.
 */

import type { MarsSolid } from './mars-city';
import { BUTTES, courseAt, LAKE, lakeAt, nearCourse, rallyFloor } from './space-rally-land';

/** A place on the pipeline, `y` metres over the desert floor. */
export type PipePoint = [number, number, number];

/** How far beside the middle of the track the pipes lie, how high over the sand, and how high the
 * top of their arch is over the track: high enough to jump under. */
export const PIPE = { off: 97, up: 5.5, over: 58, r: 2.6, gap: 7 };
/** A bridge crosses at a slant: it lands this much further down the track than it sets off. */
export const SLANT = 80;
/** Metres between one stand and the next. */
export const STAND = 40;

/** Beside the track at `s`, `off` metres to its side (+ or -). */
export function beside(s: number, off: number): { x: number; z: number; yaw: number } {
  const c = courseAt(s);
  return { x: c.x + Math.cos(c.yaw) * off, z: c.z - Math.sin(c.yaw) * off, yaw: c.yaw };
}

export type Leg =
  | { kind: 'along'; pts: PipePoint[] }
  /** Over the track in one arch, at a slant, from foot to foot. */
  | { kind: 'over'; pts: PipePoint[]; feet: [PipePoint, PipePoint] };

const rest = (x: number, z: number): PipePoint => [x, rallyFloor(x, z) + PIPE.up, z];

function along(from: number, to: number, side: number): Leg {
  const n = Math.max(1, Math.round(Math.abs(to - from) / STAND));
  const pts = Array.from({ length: n + 1 }, (_, i): PipePoint => {
    const p = beside(from + ((to - from) * i) / n, side * PIPE.off);
    return rest(p.x, p.z);
  });
  return { kind: 'along', pts };
}

/** How high an arch stands at `u` (-1 to 1 from foot to foot), of its full height: steep at the
 * feet, never flat on top. */
export const archAt = (u: number): number => 1 - Math.abs(u) ** 2.2;

/** An arch over the track round `s`, from the side it is on to the other, `way` along the loop. */
function over(s: number, from: 1 | -1, way: 1 | -1): Leg {
  const a = beside(s - (way * SLANT) / 2, from * PIPE.off);
  const b = beside(s + (way * SLANT) / 2, -from * PIPE.off);
  const mid = beside(s, 0);
  const [low, end] = [rest(a.x, a.z), rest(b.x, b.z)];
  const top = rallyFloor(mid.x, mid.z) + PIPE.over;
  const n = 16;
  const pts = Array.from({ length: n + 1 }, (_, i): PipePoint => {
    const k = i / n;
    const y = low[1] + (end[1] - low[1]) * k;
    return [
      a.x + (b.x - a.x) * k,
      y + (top - (low[1] + end[1]) / 2) * archAt(k * 2 - 1),
      a.z + (b.z - a.z) * k,
    ];
  });
  return {
    kind: 'over',
    pts,
    feet: [
      [a.x, rallyFloor(a.x, a.z), a.z],
      [b.x, rallyFloor(b.x, b.z), b.z],
    ],
  };
}

/** Where the lake's water goes in, and where the last of it leaves the plain to the east. */
export const INTAKE = 5700;
export const EAST_END: PipePoint = [985, rallyFloor(985, -2170) + PIPE.up, -2170];
/** Past the last tank the pair is one wide tube: it climbs to this point, 14 m over the floor at the
 * edge of the plain. By then it is inside the first mesa's rock (from about x 1066 on), and the mesa
 * lake's own pipeline takes it out of the far side. */
export const JOIN: { at: PipePoint; r: number } = {
  at: [1240, rallyFloor(1240, -2170) + 14, -2170],
  r: 5,
};

/** The line from the lake to the east edge, and a short one from the start to the first camp. */
export const LINES: Leg[][] = (() => {
  const out = beside(2700, PIPE.off);
  const spur: PipePoint[] = [];
  for (let i = 0; i <= 11; i++) {
    const u = i / 11;
    spur.push(rest(out.x + (EAST_END[0] - out.x) * u, out.z + (EAST_END[2] - out.z) * u));
  }
  return [
    [
      along(INTAKE, 5160, 1),
      over(5120, 1, -1),
      along(5080, 3600, -1),
      over(3560, -1, -1),
      along(3520, 2700, 1),
      { kind: 'along', pts: spur },
    ],
    [along(300, 905, 1), over(945, 1, 1), along(985, 1090, -1)],
  ];
})();

/* ── What pumps and what is fed ────────────────────────────── */

export interface Works {
  x: number;
  z: number;
  /** Turned so its front (+x) faces the track. */
  turn: number;
  /** Where its feed joins the pipeline. */
  feed: PipePoint;
}

function works(s: number, side: number): Works {
  const p = beside(s, side * 172);
  const join = beside(s, side * PIPE.off);
  return {
    x: p.x,
    z: p.z,
    turn: Math.atan2(-(join.z - p.z), join.x - p.x),
    feed: rest(join.x, join.z),
  };
}

/** Three factories, each in open sand beside the line. */
export const FACTORIES: Works[] = [works(3920, -1), works(3010, 1), works(900, 1)];
/** A factory's yard: nothing else stands in it. */
export const YARD = 95;

export interface Pump {
  x: number;
  z: number;
  turn: number;
  /** Seconds for one nod, and where in it this one is. */
  beat: number;
  phase: number;
}

/** Nodding pumps: three on the lake's shore with their heads over the water, two by each factory. */
export const PUMPS: Pump[] = [
  ...[1.34, 1.49, 0.38].map((a, i): Pump => {
    const x = LAKE.x + Math.cos(a) * LAKE.rx * 1.04;
    const z = LAKE.z + Math.sin(a) * LAKE.rz * 1.04;
    // The head (+x) looks at the lake.
    return { x, z, turn: Math.atan2(z - LAKE.z, -(x - LAKE.x)), beat: 5.5, phase: i * 0.31 };
  }),
  ...FACTORIES.flatMap((f, i) =>
    [-1, 1].map((side, k): Pump => {
      const [c, s] = [Math.cos(f.turn), Math.sin(f.turn)];
      const [u, v] = [22, side * 78];
      return {
        x: f.x + c * u + s * v,
        z: f.z - s * u + c * v,
        turn: f.turn + side * 0.5,
        beat: 6.5,
        phase: (i * 0.4 + k * 0.5) % 1,
      };
    }),
  ),
];

/** Pylons in a row, cables strung from one to the next: along the first straight, inside it. */
export const PYLONS: { x: number; z: number; y: number; yaw: number }[] = Array.from(
  { length: 6 },
  (_, i) => {
    const p = beside(1240 + i * 120, 112);
    return { x: p.x, z: p.z, y: rallyFloor(p.x, p.z), yaw: p.yaw };
  },
).filter((p) => BUTTES.every((b) => Math.hypot(b.x - p.x, b.z - p.z) > b.r + 8));

/** How far a nodding pump has swung at `t` seconds, -1 to 1: slow down, quicker up. */
export function nod(p: Pump, t: number): number {
  const u = (t / p.beat + p.phase) % 1;
  return Math.sin(u * Math.PI * 2 + 0.35 * Math.sin(u * Math.PI * 2));
}

/** Everything of the works you can hit. */
export function worksSolids(ground: number): MarsSolid[] {
  const out: MarsSolid[] = [];
  for (const line of LINES)
    for (const leg of line) {
      if (leg.kind === 'over') {
        for (const [x, y, z] of leg.feet)
          out.push({
            kind: 'column',
            x,
            z,
            r: 6,
            y0: ground + y,
            y1: ground + y + 12,
            tag: 'rally-pipe',
          });
        // The arch itself, wherever a jump could reach it.
        for (const [x, y, z] of leg.pts)
          out.push({ kind: 'ball', pos: [x, ground + y - 2, z], r: 7, tag: 'rally-pipe' });
        continue;
      }
      leg.pts.forEach((p, i) => {
        const q = leg.pts[i + 1];
        if (!q) return;
        for (const u of [0, 1 / 3, 2 / 3])
          out.push({
            kind: 'ball',
            pos: [
              p[0] + (q[0] - p[0]) * u,
              ground + p[1] + (q[1] - p[1]) * u - 2,
              p[2] + (q[2] - p[2]) * u,
            ],
            r: 7.5,
            tag: 'rally-pipe',
          });
      });
    }
  for (const f of FACTORIES)
    out.push({
      kind: 'column',
      x: f.x,
      z: f.z,
      r: 40,
      y0: ground,
      y1: ground + rallyFloor(f.x, f.z) + 34,
      tag: 'rally-factory',
    });
  for (const p of PUMPS)
    out.push({
      kind: 'column',
      x: p.x,
      z: p.z,
      r: 14,
      y0: ground,
      y1: ground + rallyFloor(p.x, p.z) + 30,
      tag: 'rally-pump',
    });
  for (const p of PYLONS)
    out.push({
      kind: 'column',
      x: p.x,
      z: p.z,
      r: 3,
      y0: ground,
      y1: ground + p.y + 44,
      tag: 'rally-pylon',
    });
  return out;
}

/** Whether a spot is open sand with nothing on it for `room` metres: for planting beside the track. */
export function openSand(x: number, z: number, room: number): boolean {
  return (
    lakeAt(x, z) === 0 &&
    nearCourse(x, z).off > room + 75 &&
    BUTTES.every((b) => Math.hypot(b.x - x, b.z - z) > b.r + room) &&
    FACTORIES.every((f) => Math.hypot(f.x - x, f.z - z) > YARD + room)
  );
}
