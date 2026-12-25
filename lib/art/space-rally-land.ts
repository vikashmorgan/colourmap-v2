/**
 * The Mars Rally's ground (docs/specs/drive-space.md, "Round 25: the Mars Rally"). Asked
 * 2026-12-24 with five pictures of cars crossing a red desert: "I like the large race ground with
 * diff cars", "ideally it should be part of the 3d map".
 *
 * A wide open plain in the south of the Mars map, under your carrier: the loop the race runs, its
 * gates, the red buttes round it, the dune jumps, the shallow lake and the height of the sand.
 * Heights are measured from the desert floor (MARS_GROUND). Pure data, and no import from
 * space.ts, which stands on this.
 */

import type { MarsSolid } from './mars-city';

export type Spot = [number, number];

function chance(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

const smooth = (a: number, b: number, v: number) => {
  const u = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return u * u * (3 - 2 * u);
};

/* ── The loop ──────────────────────────────────────────────── */

/** The corners the loop bends through; it starts toward the low sun (+x). */
const BENDS: Spot[] = [
  [-1500, -3230],
  [-900, -3330],
  [-250, -3260],
  [350, -3050],
  [690, -2600],
  [520, -2130],
  [50, -1930],
  [-350, -2230],
  [-800, -2360],
  [-1080, -1920],
  [-1540, -1720],
  [-1900, -2050],
  [-1960, -2620],
  [-1840, -3040],
];

/** Metres between the loop's points. */
export const COURSE_STEP = 10;

/** The loop as evenly spaced points, closed. */
export const COURSE: Spot[] = (() => {
  const fine: Spot[] = [];
  const n = BENDS.length;
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [-1, 0, 1, 2].map((k) => BENDS[(i + k + n) % n]);
    for (let j = 0; j < 100; j++) {
      const t = j / 100;
      const at = (k: 0 | 1) =>
        0.5 *
        (2 * b[k] +
          (c[k] - a[k]) * t +
          (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t +
          (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t);
      fine.push([at(0), at(1)]);
    }
  }
  const out: Spot[] = [fine[0]];
  let left = COURSE_STEP;
  for (let i = 1; i <= fine.length; i++) {
    let p = fine[i - 1];
    const q = fine[i % fine.length];
    let d = Math.hypot(q[0] - p[0], q[1] - p[1]);
    while (d >= left) {
      p = [p[0] + ((q[0] - p[0]) * left) / d, p[1] + ((q[1] - p[1]) * left) / d];
      out.push(p);
      d -= left;
      left = COURSE_STEP;
    }
    left -= d;
  }
  // The last point falls on (or just short of) the first.
  if (Math.hypot(out[0][0] - out[out.length - 1][0], out[0][1] - out[out.length - 1][1]) < 5)
    out.pop();
  return out;
})();

/** Once round, in metres. */
export const COURSE_LENGTH = COURSE.length * COURSE_STEP;

/** The point a distance along the loop (it wraps), and the way it runs there (yaw, 0 = +z). */
export function courseAt(s: number): { x: number; z: number; yaw: number } {
  const n = COURSE.length;
  const u = (((s / COURSE_STEP) % n) + n) % n;
  const i = Math.floor(u);
  const a = COURSE[i];
  const b = COURSE[(i + 1) % n];
  const t = u - i;
  return {
    x: a[0] + (b[0] - a[0]) * t,
    z: a[1] + (b[1] - a[1]) * t,
    yaw: Math.atan2(b[0] - a[0], b[1] - a[1]),
  };
}

/** How far along the loop the nearest point is, and how far off it you are. */
export function nearCourse(x: number, z: number): { s: number; off: number } {
  let best = Number.POSITIVE_INFINITY;
  let at = 0;
  for (let i = 0; i < COURSE.length; i++) {
    const d = (COURSE[i][0] - x) ** 2 + (COURSE[i][1] - z) ** 2;
    if (d < best) {
      best = d;
      at = i;
    }
  }
  return { s: at * COURSE_STEP, off: Math.sqrt(best) };
}

/** How far along the loop a point is (m), and how far to its side: + is the way `beside` counts. */
export function onCourse(x: number, z: number): { s: number; off: number } {
  let best = Number.POSITIVE_INFINITY;
  let at = 0;
  const look = (i: number) => {
    const k = (i + COURSE.length) % COURSE.length;
    const d = (COURSE[k][0] - x) ** 2 + (COURSE[k][1] - z) ** 2;
    if (d < best) [best, at] = [d, k];
  };
  // Every fifth point first, then the ones round the nearest.
  for (let i = 0; i < COURSE.length; i += 5) look(i);
  const mid = at;
  for (let i = mid - 5; i <= mid + 5; i++) look(i);
  const c = courseAt(at * COURSE_STEP);
  const [dx, dz] = [x - c.x, z - c.z];
  return {
    s: at * COURSE_STEP + dx * Math.sin(c.yaw) + dz * Math.cos(c.yaw),
    off: dx * Math.cos(c.yaw) - dz * Math.sin(c.yaw),
  };
}

/* ── The way ───────────────────────────────────────────────── */

/** Half the width of the packed track. Light runs along its cracked edges. */
export const WAY_HALF = 46;

/** Magma beside the track: from and to along the loop, and on which side. The second is a causeway
 * with magma on both. */
export const HOT: { from: number; to: number; side: 1 | -1 }[] = [
  { from: 1290, to: 1690, side: 1 },
  { from: 1870, to: 2400, side: 1 },
  { from: 1890, to: 2380, side: -1 },
  { from: 4070, to: 4670, side: 1 },
  { from: 6310, to: 6850, side: -1 },
];
/** How far from the middle of the track the magma runs, and half its greatest width. */
export const HOT_OFF = 79;
const HOT_HALF = 20;
/** As far from a shore as anything asks. */
const COLD = 60;

/** Metres from the shore of the magma beside the track: under 0 is molten. */
export function hotAt(s: number, off: number): number {
  let shore = COLD;
  for (const h of HOT) {
    const along = Math.min(s - h.from, h.to - s);
    if (along < -COLD) continue;
    // It swells and narrows, and draws in to nothing at its two ends.
    const wide =
      HOT_HALF *
      (0.72 + 0.2 * Math.sin(s * 0.031) + 0.1 * Math.sin(s * 0.083)) *
      smooth(0, 90, along);
    const mid = HOT_OFF + 4 * Math.sin(s * 0.019);
    shore = Math.min(shore, Math.max(Math.abs(off * h.side - mid) - wide, -along));
  }
  return shore;
}

/** The copper wells in the magma, throwing it up with the beat. */
export const HOT_WELLS: { x: number; z: number; r: number; high: number }[] = [
  [1500, 1, 40],
  [2130, -1, 58],
  [4380, 1, 58],
  [6600, -1, 46],
].map(([s, side, high]) => {
  const c = courseAt(s);
  const off = side * (HOT_OFF + 6);
  return { x: c.x + Math.cos(c.yaw) * off, z: c.z - Math.sin(c.yaw) * off, r: 6.5, high };
});

/* ── The gates ─────────────────────────────────────────────── */

/** Pairs of flags you drive between; the first is the start and the finish. */
export const RALLY_GATES = 10;
/** Half the way between a gate's two flags, and between the start's two towers. */
export const GATE_HALF = 70;
export const START_HALF = 95;

export interface RallyGate {
  x: number;
  z: number;
  yaw: number;
  /** Metres along the loop. */
  s: number;
  half: number;
}

export const GATES: RallyGate[] = Array.from({ length: RALLY_GATES }, (_, i) => {
  // The start stands a little way down the first straight, so the grid lines up behind it.
  const s = (260 + (i * COURSE_LENGTH) / RALLY_GATES) % COURSE_LENGTH;
  return { ...courseAt(s), s, half: i === 0 ? START_HALF : GATE_HALF };
});

/* ── Rock ──────────────────────────────────────────────────── */

export interface Butte {
  x: number;
  z: number;
  /** Radius at the middle, and height. */
  r: number;
  h: number;
  turn: number;
  /** Which of the BUTTE_SHAPES it is cut to. */
  shape: number;
}

export const BUTTE_SHAPES = 4;
/** No rock comes nearer the loop than this: you choose your own line across the open sand. */
export const COURSE_CLEAR = 100;
/** The plain's edges: the cliff city to the west, the stone gate north, the mesa towns east. */
const EDGE = { x0: -2170, x1: 1020, z0: -3860, z1: -1330 };

/** Red buttes in ridges: walls along the outside of the loop, a few islands inside it. */
export const BUTTES: Butte[] = (() => {
  const r = chance(97);
  const out: Butte[] = [];
  const add = (x: number, z: number, rad: number, h: number) => {
    if (x < EDGE.x0 || x > EDGE.x1 || z < EDGE.z0 || z > EDGE.z1) return;
    if (nearCourse(x, z).off < rad + COURSE_CLEAR) return;
    // Rocks may lean on each other, never stand inside each other.
    if (out.some((b) => Math.hypot(b.x - x, b.z - z) < 0.62 * (b.r + rad))) return;
    out.push({ x, z, r: rad, h, turn: r() * 6.28, shape: Math.floor(r() * BUTTE_SHAPES) });
  };
  const n = COURSE.length;
  for (let i = 0; i < 64; i++) {
    const c = courseAt((i / 64) * n * COURSE_STEP + r() * 40);
    // Ridges come and go along the way, so the desert opens and closes.
    const wall = Math.sin(i * 0.42 + 1.2) + 0.5 * Math.sin(i * 1.13);
    for (const side of [-1, 1]) {
      if (wall * side < -0.15 && r() < 0.75) continue;
      const rad = 45 + 70 * r();
      const off = rad + COURSE_CLEAR + 12 + 150 * r() ** 1.6;
      const x = c.x + side * Math.cos(c.yaw) * off;
      const z = c.z - side * Math.sin(c.yaw) * off;
      const h = 48 + 130 * r() ** 1.5;
      add(x, z, rad, h);
      // A lower shoulder leaning on it.
      const a = r() * 6.28;
      add(x + Math.cos(a) * rad * 1.15, z + Math.sin(a) * rad * 1.15, rad * 0.55, h * 0.5);
    }
  }
  return out;
})();

/** How high a butte's rock is solid: a ship over its top flies free. */
export function rallySolids(ground: number): MarsSolid[] {
  return BUTTES.map((b) => ({
    kind: 'column',
    x: b.x,
    z: b.z,
    r: b.r,
    y0: ground,
    y1: ground + b.h,
    tag: 'rally-butte',
  }));
}

/* ── Water and jumps ───────────────────────────────────────── */

/** The shallow lake the loop splashes through, and its surface over the desert floor. */
export const LAKE = { x: -1830, z: -1940, rx: 330, rz: 250, level: 6 };

/** How deep in the lake a point is: 1 at its middle, 0 on its shore and beyond. */
export function lakeAt(x: number, z: number): number {
  const d = Math.hypot((x - LAKE.x) / LAKE.rx, (z - LAKE.z) / LAKE.rz);
  return Math.max(0, 1 - d);
}

export interface Jump {
  x: number;
  z: number;
  yaw: number;
  h: number;
}

/** Dunes across the way with a long face and a short back: take them fast and you fly. */
export const JUMPS: Jump[] = [0.14, 0.36, 0.52, 0.93].map((u, i) => {
  const c = courseAt(u * COURSE_LENGTH);
  return { ...c, h: 9 + (i % 2) * 2.5 };
});
const JUMP = { up: 125, down: 42, half: 105 };

function jumpHeight(x: number, z: number): number {
  let h = 0;
  for (const j of JUMPS) {
    const dx = x - j.x;
    const dz = z - j.z;
    const along = dx * Math.sin(j.yaw) + dz * Math.cos(j.yaw);
    const across = Math.abs(dx * Math.cos(j.yaw) - dz * Math.sin(j.yaw));
    if (along < -JUMP.up || along > JUMP.down || across > JUMP.half) continue;
    const face = along < 0 ? ((along + JUMP.up) / JUMP.up) ** 1.6 : 1 - smooth(0, JUMP.down, along);
    h = Math.max(h, j.h * face * smooth(JUMP.half, JUMP.half * 0.55, across));
  }
  return h;
}

/* ── The sand ──────────────────────────────────────────────── */

/** The square of plain the sand is worked out over, once, and the size of its cells. */
export const PLAIN = { x0: -2480, x1: 1240, z0: -4060, z1: -1220, cell: 15 };
export const PLAIN_W = Math.round((PLAIN.x1 - PLAIN.x0) / PLAIN.cell) + 1;
export const PLAIN_H = Math.round((PLAIN.z1 - PLAIN.z0) / PLAIN.cell) + 1;

/** The plain sinks away between these distances from the loop, down to this depth. */
const SINKS = { from: 480, to: 660 };
const SUNK = -70;

/** The sand's height, sinking out of sight under the old desert at the plain's edge. */
function sandAt(x: number, z: number, off: number): number {
  if (off > SINKS.to) return SUNK;
  const swell =
    0.5 + 0.25 * Math.sin(x * 0.0071 + 1.3 * Math.sin(z * 0.0043)) + 0.25 * Math.sin(z * 0.0093);
  let h = 8 + 9 * swell;
  // Sand banked at the foot of the rock.
  for (const b of BUTTES) {
    if (Math.abs(x - b.x) > b.r + 70 || Math.abs(z - b.z) > b.r + 70) continue;
    const d = Math.hypot(x - b.x, z - b.z) - b.r;
    if (d < 70) h += 11 * smooth(70, -8, d);
  }
  h += jumpHeight(x, z);
  // The magma has cut itself a trough.
  if (off < 130) {
    const c = onCourse(x, z);
    h -= 1.6 * smooth(4, -8, hotAt(c.s, c.off));
  }
  // The lake lies in a level pan.
  const wet = lakeAt(x, z);
  const d = 1 - Math.hypot((x - LAKE.x) / (LAKE.rx * 1.35), (z - LAKE.z) / (LAKE.rz * 1.35));
  if (d > 0) h += (LAKE.level + 0.2 - 1.4 * wet ** 0.6 - h) * smooth(0, 0.22, d);
  const inside =
    smooth(SINKS.to, SINKS.from, off) *
    smooth(PLAIN.x0 + 30, PLAIN.x0 + 240, x) *
    smooth(PLAIN.x1 - 30, PLAIN.x1 - 240, x) *
    smooth(PLAIN.z1 - 20, PLAIN.z1 - 170, z);
  return SUNK + (h - SUNK) * inside;
}

let sand: Float32Array | null = null;

/** Every corner's height, rows along z: the picture and the driving both stand on it. */
export function plainHeights(): Float32Array {
  if (sand) return sand;
  const out = new Float32Array(PLAIN_W * PLAIN_H);
  // Every fifth point of the loop is near enough to say where the plain ends.
  const loop = COURSE.filter((_, i) => i % 5 === 0);
  for (let j = 0; j < PLAIN_H; j++) {
    for (let i = 0; i < PLAIN_W; i++) {
      const x = PLAIN.x0 + i * PLAIN.cell;
      const z = PLAIN.z0 + j * PLAIN.cell;
      let near = Number.POSITIVE_INFINITY;
      for (const [a, b] of loop) near = Math.min(near, (a - x) ** 2 + (b - z) ** 2);
      out[j * PLAIN_W + i] = sandAt(x, z, Math.sqrt(near));
    }
  }
  sand = out;
  return out;
}

/** The floor you fly or drive over, from the desert floor up: 0 off the plain. */
export function rallyFloor(x: number, z: number): number {
  const u = (x - PLAIN.x0) / PLAIN.cell;
  const v = (z - PLAIN.z0) / PLAIN.cell;
  if (u < 0 || v < 0 || u >= PLAIN_W - 1 || v >= PLAIN_H - 1) return 0;
  const h = plainHeights();
  const i = Math.floor(u);
  const j = Math.floor(v);
  const k = j * PLAIN_W + i;
  const fu = u - i;
  const fv = v - j;
  // The same two triangles the mesh is cut into, so nothing sinks or floats.
  const [a, b, c, d] = [h[k], h[k + 1], h[k + PLAIN_W], h[k + PLAIN_W + 1]];
  const y =
    fu + fv <= 1 ? a + (b - a) * fu + (c - a) * fv : d + (c - d) * (1 - fu) + (b - d) * (1 - fv);
  return Math.max(0, y);
}

/* ── Domes by the way ──────────────────────────────────────── */

export interface Camp {
  x: number;
  z: number;
  /** Turned so its front (+x) faces the loop. */
  turn: number;
  size: number;
}

/** Copper dome camps beside the loop, in the gaps between the rock. */
export const CAMPS: Camp[] = (() => {
  const out: Camp[] = [];
  for (const [u, side] of [
    [0.09, -1],
    [0.27, 1],
    [0.45, -1],
    [0.66, 1],
    [0.84, -1],
  ] as const) {
    // Slide along the way until there is open sand for it.
    for (let k = 0; k < 40; k++) {
      const c = courseAt(u * COURSE_LENGTH + k * 40);
      const off = 150;
      const x = c.x + side * Math.cos(c.yaw) * off;
      const z = c.z - side * Math.sin(c.yaw) * off;
      const free =
        lakeAt(x, z) === 0 &&
        nearCourse(x, z).off > 130 &&
        BUTTES.every((b) => Math.hypot(b.x - x, b.z - z) > b.r + 55);
      if (!free) continue;
      out.push({ x, z, turn: Math.atan2(-(c.z - z), c.x - x), size: 24 + 6 * (out.length % 3) });
      break;
    }
  }
  return out;
})();

/** A gate's two feet stand this far outside its opening, on a round base this wide. */
export const GATE_FOOT = { out: 9, r: 8 };

/** Where a gate's feet stand on the sand (or the lake's surface). */
export function gateFeet(g: RallyGate): [Spot3, Spot3] {
  const at = (side: number): Spot3 => {
    const off = side * (g.half + GATE_FOOT.out);
    const x = g.x + Math.cos(g.yaw) * off;
    const z = g.z - Math.sin(g.yaw) * off;
    return [x, Math.max(rallyFloor(x, z), LAKE.level - 3), z];
  };
  return [at(-1), at(1)];
}
export type Spot3 = [number, number, number];

/** The camps as solids, a ball sunk in the sand under each dome, the start's two towers, the feet
 * of the gates and the wells. */
export function campSolids(ground: number): MarsSolid[] {
  const g = GATES[0];
  return [
    ...GATES.slice(1).flatMap((k) =>
      gateFeet(k).map(
        ([x, y, z]): MarsSolid => ({
          kind: 'column',
          x,
          z,
          r: GATE_FOOT.r,
          y0: ground,
          y1: ground + y + 30,
          tag: 'rally-gate',
        }),
      ),
    ),
    ...HOT_WELLS.map(
      (w): MarsSolid => ({
        kind: 'column',
        x: w.x,
        z: w.z,
        r: w.r * 1.3,
        y0: ground,
        y1: ground + rallyFloor(w.x, w.z) + w.r * 1.1,
        tag: 'rally-well',
      }),
    ),
    ...CAMPS.map(
      (c): MarsSolid => ({
        kind: 'ball',
        pos: [c.x, ground + rallyFloor(c.x, c.z) - c.size * 0.4, c.z],
        r: c.size * 1.1,
        tag: 'rally-camp',
      }),
    ),
    ...[-1, 1].map((side): MarsSolid => {
      const x = g.x + Math.cos(g.yaw) * side * (START_HALF + 14);
      const z = g.z - Math.sin(g.yaw) * side * (START_HALF + 14);
      return { kind: 'column', x, z, r: 17, y0: ground, y1: ground + 75, tag: 'rally-start' };
    }),
  ];
}
