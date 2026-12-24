/**
 * What stands in the Deep Mine and on the harvest terraces (lib/art/deep-mine.ts), and the ground
 * you fly over there: where the great wheel, the drill's bridge, the domes and the glass tanks are,
 * as solids to bump into. The view (components/space/deep-mine.ts) builds from the same places.
 * Pure: no three.js.
 */

import {
  apronAt,
  CROWN,
  chanceAt,
  edges,
  FACE,
  HARVEST,
  levelOf,
  MINE,
  mineAt,
  mineRows,
  POOL,
  roadAt,
  SANDFALL,
  tilled,
} from './deep-mine';
import { BREATH_SPEED } from './mars-breath';
import type { MarsSolid } from './mars-city';

type V3 = [number, number, number];
const TAU = Math.PI * 2;

/** Turned so that +x looks from the wall toward the middle of the pit. */
export const inward = (a: number) => Math.atan2(Math.sin(a), -Math.cos(a));

/* ── The mine's places ─────────────────────────────────────── */

/** The great wheel: its radius, its hub's depth, how deep its rim is, and the way it stands. */
export const WHEEL = { r: 128, y: -118, deep: 34 };
export function wheelAt(): { hub: V3; yaw: number } {
  const w = mineAt(FACE, FACE / TAU + (-WHEEL.y / MINE.deep) * MINE.turns).p;
  const reach = Math.hypot(w[0], w[2]) - WHEEL.r * 0.74;
  return {
    hub: [Math.cos(FACE) * reach, WHEEL.y, Math.sin(FACE) * reach],
    yaw: inward(FACE) + 0.62,
  };
}

/** The bridge over the pit with the drill's house in its middle, and the way it crosses. */
export const DRILL = { y: 64, house: 58 };
export const SPAN = 0.42;
/** The two ends of the bridge, out on the rim. */
export const spanEnds = (): V3[] =>
  [SPAN, SPAN + Math.PI].map((a) => {
    const { p } = mineAt(a % TAU, 0);
    return [p[0] * 1.07, 0, p[2] * 1.07];
  });
/** How high the bridge stands, from its end (0) to the house (1). */
export const spanHigh = (u: number) => 6 + (DRILL.y - 6) * Math.sin((u * Math.PI) / 2);
/** The four glass risers round the drill: how far out they stand, by height. */
export const RISER: [number, number][] = [
  [78, POOL.y - 4],
  [72, POOL.y + 50],
  [58, POOL.y + 210],
  [47, 10],
  [43, 34],
];

/** Domes standing on the road where it is widest: angle, turn, radius. */
export const ROAD_DOMES: [number, number, number][] = [
  [2.35, 0, 24],
  [1.98, 1, 22],
  [2.55, 1, 20],
  [2.2, 2, 20],
  [4.0, 1, 22],
  [5.0, 0, 24],
  [2.65, 3, 17],
  [4.6, 2, 19],
  [3.75, 2, 18],
];
/** The quarter on the rim: one golden dome, then the others (angle, how far out, radius, kind). */
export const GOLDEN = { a: 2.42, out: 800, r: 66 };
export const RIM_DOMES: [number, number, number, number][] = [
  [2.24, 771, 34, 0],
  [2.6, 788, 30, 1],
  [2.36, 862, 38, 0],
  [2.1, 818, 26, 1],
  [5.35, 765, 34, 2],
  [3.7, 788, 30, 0],
  [4.35, 772, 26, 1],
];
/** Glass tanks on the rim: angle, how far out, radius, height. */
export const RIM_TANKS: [number, number, number, number][] = [
  [1.98, 768, 20, 92],
  [1.9, 774, 16, 70],
  [2.0, 804, 16, 66],
  [3.42, 771, 20, 84],
  [3.5, 788, 15, 62],
  [5.62, 765, 18, 80],
  [5.72, 777, 14, 56],
];
/** The beam pumps on the road: angle, turn. */
export const PUMPS: [number, number][] = [
  [1.95, 0],
  [2.6, 0],
  [3.95, 0],
  [2.15, 1],
  [4.35, 1],
  [2.45, 2],
  [4.9, 1],
  [2.0, 2],
];
/** The two headframes on the rim, and which way their wheels wind. */
export const HEADS: [number, number][] = [
  [2.86, 1],
  [4.05, -1],
];
export const HEAD_HIGH = 118;
export function headAt(a: number): V3 {
  const { p } = mineAt(a, a / TAU);
  const l = Math.hypot(p[0], p[2]);
  return [(p[0] / l) * (l + 26), 0, (p[2] / l) * (l + 26)];
}

/* ── Fire, springs, gears and funiculars ───────────────────── */

/** How many seconds after the lake something at a height breathes. */
export const lagAt = (y: number) => Math.max(0, y - POOL.y) / BREATH_SPEED;

/** The rim's own radius at an angle. */
export function rimAt(a: number): number {
  const { p } = mineAt(((a % TAU) + TAU) % TAU, 0);
  return Math.hypot(p[0], p[2]);
}
/** A place on the open ground, `d` out from the rim. */
export function byRim(a: number, d: number): V3 {
  const r = rimAt(a) + d;
  const near = MINE.out + ((r - MINE.out) * (MINE.r - MINE.out)) / (rimAt(a) - MINE.out);
  return [Math.cos(a) * r, apronAt(a, near).y, Math.sin(a) * r];
}
/** How far out from the rim the burning crack runs that rings the whole mine. */
export const CRACK = 30;

const away = (a: number, b: number) => Math.abs(((((a - b) % TAU) + TAU * 1.5) % TAU) - Math.PI);
/** Ways into the pit that no fire stands in: the bridge's ends, the headframes, the sand, the lines. */
const KEPT: [number, number][] = [
  [SPAN, 0.09],
  [SPAN + Math.PI, 0.09],
  [2.86, 0.07],
  [4.05, 0.07],
  [SANDFALL, 0.27],
  [6.01, 0.08],
  [0.85, 0.07],
  [5.15, 0.07],
];
const free = (a: number) => KEPT.every(([b, w]) => away(a, b) > w);

/** The great fires that ring the mine, each in its burner: angle and the burner's radius. */
export const RING_FIRES: [number, number][] = Array.from(
  { length: 30 },
  (_, i): [number, number] => [
    (i / 30) * TAU + 0.05 * (chanceAt(i, 61) - 0.5),
    12 + 7 * chanceAt(i, 62),
  ],
).filter(([a]) => free(a));
/** The chimneys on the rim: angle, how far out from it, radius, height. */
export const CHIMNEYS: [number, number, number, number][] = [
  [0.14, 84, 13, 128],
  [0.21, 122, 10, 98],
  [0.66, 96, 14, 142],
  [1.08, 88, 11, 112],
  [3.24, 92, 14, 150],
  [3.33, 132, 11, 112],
  [5.47, 118, 12, 124],
];
/** The rams on the shore of the lake, and the greater ones on the rim: angle, size. */
export const SHORE = 303;
export const SHORE_RAMS: [number, number][] = [
  [0.18, 1.1],
  [0.68, 0.95],
  [2.35, 1.1],
  [2.75, 0.95],
  [3.15, 1.1],
  [3.8, 0.95],
  [4.62, 1.1],
  [4.95, 0.95],
  [5.4, 1.1],
];
export const RIM_RAMS: [number, number][] = [
  [0.95, 1.35],
  [1.82, 1.2],
  [3.12, 1.35],
  [5.27, 1.2],
  // Between a pier of the high railway and its stop tower.
  [5.866, 1.35],
];
/** The rows of gears hung on the pit's walls: angle, turn of the road, the gears' radii. */
export const GEARS: [number, number, number[]][] = [
  [0.62, 1, [30, 17, 23]],
  [2.4, 1, [20, 32, 16]],
  [3.72, 1, [26, 16, 30]],
  [5.38, 1, [30, 17, 23]],
  [4.55, 2, [18, 28, 16]],
  [0.12, 2, [24, 15, 27]],
];

/**
 * The lines straight up the pit's side: angle, what rides there, and the point
 * [out, up] it climbs steeply to, clear of the roads' edges, before it runs on to its dock.
 */
export const LINES: { a: number; kind: 'cars' | 'tube'; over: [number, number] }[] = [
  // This one ends at the dock where the high railway takes the ore on.
  { a: 6.01, kind: 'cars', over: [640, 24] },
  { a: 0.85, kind: 'cars', over: [570, -8] },
  { a: 5.15, kind: 'tube', over: [566, 10] },
];
/** A line's foot by the lake, where it bends, and its end at the dock: [radius, height]. */
export const LINE_FOOT = { r: 274, y: -MINE.deep + 34 };
export const DOCK_OUT = 747;
export function lineAt(a: number): [V3, V3, V3] {
  const on = (r: number, y: number): V3 => [Math.cos(a) * r, y, Math.sin(a) * r];
  const [r, y] = LINES.find((l) => l.a === a)?.over ?? [rimAt(a), 50];
  return [on(LINE_FOOT.r, LINE_FOOT.y), on(r, y), on(DOCK_OUT, 42)];
}
/** A point along a line, from its foot (0) to its dock (1), by the way it runs. */
export function along([p, q, s]: [V3, V3, V3], u: number): V3 {
  const one = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]);
  const two = Math.hypot(s[0] - q[0], s[1] - q[1], s[2] - q[2]);
  const d = Math.max(0, Math.min(1, u)) * (one + two);
  const [from, to, k] = d < one ? [p, q, d / one] : [q, s, (d - one) / two];
  return [0, 1, 2].map((i) => from[i] + (to[i] - from[i]) * k) as V3;
}
/** Where a car is on its line at a moment: up, a rest at the top, down, a rest at the foot. */
export const RIDE = 26;
const REST = 5;
export function carAt(t: number, start = 0): number {
  const u = (((t + start) % (2 * (RIDE + REST))) + 2 * (RIDE + REST)) % (2 * (RIDE + REST));
  const ease = (v: number) => v * v * (3 - 2 * v);
  if (u < RIDE) return ease(u / RIDE);
  if (u < RIDE + REST) return 1;
  if (u < 2 * RIDE + REST) return 1 - ease((u - RIDE - REST) / RIDE);
  return 0;
}

/* ── The terraces' places ──────────────────────────────────── */

/** How wide step k is at an angle, and the middle of it. */
export function stepAt(a: number, k: number): { p: V3; wide: number } {
  const e = edges(a);
  const r = (e[k - 1] + e[k]) / 2;
  return { p: [Math.cos(a) * r, levelOf(k), Math.sin(a) * r], wide: e[k] - e[k - 1] };
}
/** The step at an angle, among `from`..`to`, that is widest. */
export function widest(a: number, from: number, to: number): number {
  let best = from;
  for (let k = from; k <= to; k++) if (stepAt(a, k).wide > stepAt(a, best).wide) best = k;
  return best;
}
/** The water wheels: their middles, the way they face and their radius. */
export function waterWheels(): { at: V3; a: number; r: number }[] {
  const spots: [number, number, number, number][] = [
    [1.02, 5, 8, 21],
    [-0.35, 7, 11, 24],
    [0.5, 10, 14, 25],
    [1.5, 8, 12, 20],
    [0.05, 13, 16, 27],
    [1.05, 14, 17, 25],
    [-0.72, 11, 15, 20],
  ];
  return spots.map(([a, from, to, r]) => {
    const k = widest(a, from, to);
    const e = edges(a)[k] + 1;
    return { at: [Math.cos(a) * e, levelOf(k) + r * 0.82 - 4, Math.sin(a) * e], a, r };
  });
}
/** A point `d` out from the hill's last step, at an angle. */
export function footAt(a: number, d: number, y: number): V3 {
  const r = edges(a)[HARVEST.levels] + d;
  return [Math.cos(a) * r, y, Math.sin(a) * r];
}
/** The tanks on the crown and at the foot: place, radius, height. The foot's each have a dome. */
export const CROWN_DOME = 34;
export function harvestTanks(): { at: V3; r: number; h: number }[] {
  const crown = Array.from({ length: 5 }, (_, i) => {
    const a = -0.75 + i * 0.58;
    const at: V3 = [Math.cos(a) * 52, HARVEST.high - 1, Math.sin(a) * 52];
    return { at, r: 8.5, h: 40 + 12 * (i % 2) };
  });
  return [
    ...crown,
    ...DRAWS.map((a, i) => ({ at: footAt(a, 62, 0), r: 13, h: 48 + 10 * (i % 2) })),
  ];
}
export const DRAWS = [-0.6, 0.12, 0.72, 1.22];
export const drawDome = (i: number): { at: V3; r: number } => ({
  at: footAt(DRAWS[i] + 0.1, 74, 0),
  r: i % 2 ? 24 : 22,
});

/* ── Solids ────────────────────────────────────────────────── */

/** A flat dome's height, as a share of its radius. */
const DOME_HIGH = 0.72;

/** Everything big enough to bump into, in the mine and on the terraces. */
export function deepMineSolids(ground: number): MarsSolid[] {
  const out: MarsSolid[] = [];
  let [ox, oz] = [MINE.x, MINE.z];
  const column = (p: V3, r: number, h: number, tag: string) =>
    out.push({
      kind: 'column',
      x: ox + p[0],
      z: oz + p[2],
      r,
      y0: ground + p[1],
      y1: ground + p[1] + h,
      tag,
    });
  const ball = (p: V3, r: number, tag: string) =>
    out.push({ kind: 'ball', pos: [ox + p[0], ground + p[1], oz + p[2]], r, tag });
  const ring = (a: number, r: number): V3 => [Math.cos(a) * r, 5, Math.sin(a) * r];

  // The drill in the middle: its house on the bridge, its shaft, and the glass round it.
  column([0, DRILL.y - 52, 0], DRILL.house, 100, 'mine-house');
  column([0, POOL.y - 20, 0], 32, DRILL.y - 32 - POOL.y, 'mine-drill');
  for (let i = 0; i < 4; i++) {
    const a = SPAN + TAU / 8 + (i * TAU) / 4;
    for (let k = 0; k < 3; k++) {
      const [[r0, y0], [r1, y1]] = [RISER[k], RISER[k + 1]];
      const n = Math.ceil((y1 - y0) / 80);
      for (let j = 0; j < n; j++) {
        const r = r0 + ((r1 - r0) * (j + 0.5)) / n;
        const p: V3 = [Math.cos(a) * r, y0 + ((y1 - y0) * j) / n, Math.sin(a) * r];
        column(p, 9, (y1 - y0) / n, 'mine-riser');
      }
    }
  }
  for (const e of spanEnds()) {
    // Open underneath and above: you fly under the arch, down into the pit.
    const n = Math.ceil((Math.hypot(e[0], e[2]) - DRILL.house) / 26);
    for (let i = 0; i <= n; i++) {
      const u = (i / n) * 0.92;
      ball([e[0] * (1 - u), spanHigh(u) + 4, e[2] * (1 - u)], 17, 'mine-bridge');
    }
    column([e[0], -14, e[2]], 42, 70, 'mine-bridge-foot');
  }
  // The wheel: rings of balls in the plane it turns in, and its cab on the rim.
  const { hub, yaw } = wheelAt();
  const onWheel = (x: number, y: number): V3 => [
    hub[0] + Math.cos(yaw) * x,
    hub[1] + y,
    hub[2] - Math.sin(yaw) * x,
  ];
  ball(hub, 24, 'mine-wheel');
  for (const [r, n] of [
    [44, 8],
    [80, 14],
    [114, 20],
  ])
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      ball(onWheel(Math.cos(a) * r, Math.sin(a) * r), 20, 'mine-wheel');
    }
  ball(onWheel(-200, 146), 48, 'mine-cab');
  for (const [a, k] of PUMPS) column(roadAt(a, k, 0.19), 17, 64, 'mine-pump');
  for (const [a] of HEADS) column(headAt(a), 20, HEAD_HIGH + 26, 'mine-head');
  for (const [a, k, r] of ROAD_DOMES) column(roadAt(a, k, 0.2), r, r * DOME_HIGH, 'mine-dome');
  column(ring(GOLDEN.a, GOLDEN.out), GOLDEN.r, GOLDEN.r * DOME_HIGH, 'mine-gold');
  for (const [a, d, r] of RIM_DOMES) column(ring(a, d), r, r * DOME_HIGH, 'mine-dome');
  for (const [a, d, r, h] of RIM_TANKS) column(ring(a, d), r * 1.2, h * 1.15 + r, 'mine-tank');

  for (const [a, d, r, h] of CHIMNEYS) column(byRim(a, d), r * 1.25, h, 'mine-chimney');
  for (const [a, s] of SHORE_RAMS)
    column([Math.cos(a) * SHORE, -MINE.deep + 6, Math.sin(a) * SHORE], 22 * s, 92 * s, 'mine-ram');
  for (const [a, s] of RIM_RAMS) column(byRim(a, 72), 22 * s, 92 * s, 'mine-ram');
  for (const [a, r] of RING_FIRES) column(byRim(a, CRACK), r, r, 'mine-burner');
  for (const { a } of LINES) {
    const line = lineAt(a);
    for (let i = 0; i <= 16; i++) ball(along(line, i / 16), 11, 'mine-line');
    column([line[2][0], 2, line[2][2]], 17, 38, 'mine-dock');
  }

  [ox, oz] = [HARVEST.x, HARVEST.z];
  column([0, HARVEST.high, 0], CROWN_DOME, CROWN_DOME * DOME_HIGH, 'harvest-dome');
  for (const t of harvestTanks()) column(t.at, t.r * 1.2, t.h * 1.15 + t.r, 'harvest-tank');
  DRAWS.forEach((_, i) => {
    const d = drawDome(i);
    column(d.at, d.r, d.r * DOME_HIGH, 'harvest-dome');
  });
  for (const { at, a, r } of waterWheels()) {
    ball(at, r * 0.4, 'harvest-wheel');
    for (let i = 0; i < 8; i++) {
      const t = (i / 8) * TAU;
      const x = Math.cos(t) * r * 0.75;
      const p: V3 = [
        at[0] + Math.cos(a) * x,
        at[1] + Math.sin(t) * r * 0.75,
        at[2] + Math.sin(a) * x,
      ];
      ball(p, r * 0.32, 'harvest-wheel');
    }
  }
  return out;
}

/* ── The ground you fly over ───────────────────────────────── */

const [ANGLES, STEP] = [240, 5];
type Table = { far: number; bins: number; h: Float32Array };

/** Heights round a middle, from one line of (radius, height) points per angle, running inward. */
function table(far: number, line: (a: number) => [number, number][]): Table {
  const bins = Math.ceil(far / STEP) + 1;
  const h = new Float32Array(ANGLES * bins);
  for (let i = 0; i < ANGLES; i++) {
    const pts = line((i / ANGLES) * TAU);
    const row = new Float32Array(bins).fill(Number.NEGATIVE_INFINITY);
    for (let k = 0; k + 1 < pts.length; k++) {
      const [[r0, y0], [r1, y1]] = [pts[k], pts[k + 1]];
      const [lo, hi] = [Math.min(r0, r1), Math.max(r0, r1)];
      for (let b = Math.ceil(lo / STEP); b * STEP <= hi && b < bins; b++) {
        const u = hi - lo < 1e-6 ? 1 : (b * STEP - r0) / (r1 - r0);
        row[b] = Math.max(row[b], y0 + (y1 - y0) * u);
      }
    }
    for (let b = bins - 2; b >= 0; b--)
      if (row[b] === Number.NEGATIVE_INFINITY) row[b] = row[b + 1];
    // A wall is met a little before it stands, so you ride up it rather than jump.
    for (let b = 0; b < bins; b++)
      h[i * bins + b] = Math.max(row[Math.max(0, b - 1)], row[b], row[Math.min(bins - 1, b + 1)]);
  }
  return { far, bins, h };
}

function read(t: Table, x: number, z: number): number {
  const r = Math.min(Math.hypot(x, z) / STEP, t.bins - 1.001);
  const a = (((Math.atan2(z, x) / TAU) % 1) + 1) % 1;
  const [i, b] = [Math.floor(a * ANGLES) % ANGLES, Math.floor(r)];
  const [u, v] = [a * ANGLES - Math.floor(a * ANGLES), r - b];
  const [p, q] = [i * t.bins + b, ((i + 1) % ANGLES) * t.bins + b];
  return (t.h[p] * (1 - v) + t.h[p + 1] * v) * (1 - u) + (t.h[q] * (1 - v) + t.h[q + 1] * v) * u;
}

let pit: Table | null = null;
let hill: Table | null = null;

function pitTable(): Table {
  const rows = mineRows();
  return table(MINE.out, (a) => {
    const pts: [number, number][] = [];
    for (let r = MINE.out; r > MINE.r + 60; r -= STEP) pts.push([r, Math.max(0, apronAt(a, r).y)]);
    for (const q of rows) {
      const { p } = mineAt(a, q);
      pts.push([Math.hypot(p[0], p[2]), p[1]]);
    }
    pts.push([MINE.floor * 0.8, POOL.y], [0, POOL.y]);
    return pts;
  });
}

function hillTable(): Table {
  return table(HARVEST.out, (a) => {
    const e = edges(a);
    const last = e[HARVEST.levels];
    const t = tilled(a);
    const y = (r: number, step: number) => {
      const u = Math.min(1, Math.max(0, (r - CROWN) / (last - CROWN)));
      const dune = Math.min(HARVEST.high, HARVEST.high * (1 - u) ** 1.25 * (1 + 0.1 * u) + 4);
      return dune + (step - dune) * t;
    };
    const pts: [number, number][] = [
      [HARVEST.out, 0],
      [last + 60, 0],
      [last, 2],
    ];
    for (let k = HARVEST.levels; k >= 1; k--)
      pts.push([e[k], y(e[k], levelOf(k) + 2)], [e[k - 1], y(e[k - 1], levelOf(k) + 2)]);
    pts.push([CROWN, HARVEST.high], [0, HARVEST.high]);
    return pts;
  });
}

/** How high the ground lies in the mine or on the terraces, from the desert floor up; null outside. */
export function deepMineFloor(x: number, z: number): number | null {
  const [mx, mz] = [x - MINE.x, z - MINE.z];
  const [hx, hz] = [x - HARVEST.x, z - HARVEST.z];
  // The hill's foot runs out over the mine's own sand, so there the higher of the two counts.
  let y: number | null = null;
  if (Math.hypot(mx, mz) < MINE.out) {
    pit ??= pitTable();
    y = read(pit, mx, mz);
  }
  if (Math.hypot(hx, hz) < HARVEST.out && (y === null || y > -1)) {
    hill ??= hillTable();
    y = Math.max(y ?? 0, read(hill, hx, hz));
  }
  return y;
}
