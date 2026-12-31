/**
 * The pipelines, furnaces and fire of the canyon (docs/specs/drive-canyon-race.md, "Fire and
 * pipelines"). Asked 2026-12-28: "Also fire n pipelines"; of the stone arches over the way, "These
 * look like pipeline metal not rock arches … Make them pipes"; and pictures of rusty blast furnaces
 * with tall chimneys, bent pipes and peeling pipelines on the ground. Where they run and where fire
 * blasts as you pass. Heights from the desert floor; pure. The looks: components/space/canyon-pipes.ts
 * and canyon-furnaces.ts.
 */

import {
  besideCanyon,
  CANYON_LENGTH,
  CANYON_PACE,
  canyonAt,
  canyonEdge,
  canyonHalf,
  canyonProfile,
  FURNACES,
  faceAt,
  onCanyon,
  type Side,
  type Spot3,
} from './space-canyon-land';
import type { FireCourse, Mouth } from './space-rally-fire';

const mix = (a: number, b: number, k: number) => a + (b - a) * k;

/** Pipes over the way. None is level: each climbs from one side to the other and has a knee in it. */
export interface Crossing {
  s: number;
  /** How high over the dirt it leaves the right side and reaches the left one. */
  right: number;
  left: number;
  /** How much farther along the way its left end lies than its right one. */
  skew: number;
  /** Where between the two it bends (0 right, 1 left). */
  knee: number;
  r: number;
  /** How its two ends go on: into the rock, or bent down into the sand. */
  ends: ['rock' | 'sand', 'rock' | 'sand'];
  /** Broken off in the middle, with gas burning at both ends. */
  broken?: boolean;
  paint: string;
}
export const CROSSINGS: Crossing[] = [
  {
    s: 470,
    right: 63,
    left: 41,
    skew: 34,
    knee: 0.62,
    r: 5,
    ends: ['rock', 'sand'],
    paint: '#7a4029',
  },
  {
    s: 590,
    right: 38,
    left: 56,
    skew: -40,
    knee: 0.4,
    r: 3.6,
    ends: ['sand', 'rock'],
    broken: true,
    paint: '#6d5a43',
  },
  {
    s: 1060,
    right: 78,
    left: 58,
    skew: -36,
    knee: 0.35,
    r: 5.4,
    ends: ['rock', 'rock'],
    paint: '#6b4632',
  },
  {
    s: 1690,
    right: 40,
    left: 58,
    skew: 30,
    knee: 0.55,
    r: 4,
    ends: ['sand', 'rock'],
    paint: '#a07434',
  },
  {
    s: 2300,
    right: 72,
    left: 54,
    skew: -30,
    knee: 0.7,
    r: 4.6,
    ends: ['rock', 'sand'],
    paint: '#74402a',
  },
  {
    s: 3600,
    right: 60,
    left: 76,
    skew: 34,
    knee: 0.6,
    r: 4.8,
    ends: ['sand', 'rock'],
    paint: '#80502f',
  },
  {
    s: 6210,
    right: 84,
    left: 66,
    skew: -34,
    knee: 0.45,
    r: 5,
    ends: ['rock', 'rock'],
    paint: '#7c4a2e',
  },
  {
    s: 7150,
    right: 46,
    left: 66,
    skew: 36,
    knee: 0.5,
    r: 4.2,
    ends: ['sand', 'rock'],
    broken: true,
    paint: '#8a5a30',
  },
];
/** How much of the way over is missing from a broken one, to each side of its knee. */
const GONE = 0.13;

/** The corners a crossing runs through, from its right end to its left one: one line, or two when it
 * is broken. */
export function crossingLines(c: Crossing): Spot3[][] {
  const base = canyonProfile(c.s, 0);
  const end = (side: Side): Spot3[] => {
    const s = c.s + (side * c.skew) / 2;
    const y = base + (side < 0 ? c.right : c.left);
    const at = (off: number, up: number): Spot3 => {
      const [x, z] = besideCanyon(s, side * off);
      return [x, up, z];
    };
    if (c.ends[side < 0 ? 0 : 1] === 'rock') {
      const face = faceAt(s, side, y - base);
      return [at(face + 14, y + 1.5), at(face - 6, y)];
    }
    // Up out of the sand beside the way, and round a bend.
    const off = canyonEdge(s) + c.r + 6;
    const foot = canyonProfile(s, side * off);
    return [
      at(off, foot - 6),
      at(off, y - c.r * 3),
      at(off - c.r * 0.9, y - c.r * 0.9),
      at(off - c.r * 3, y),
    ];
  };
  const [right, left] = [end(-1), end(1).reverse()];
  const [a, b] = [right[right.length - 1], left[0]];
  // Between them two long runs, each a little off level, and a steep piece where they meet.
  const over = (u: number, y: number): Spot3 => [mix(a[0], b[0], u), y, mix(a[2], b[2], u)];
  const [k0, k1] = [c.knee - 0.06, c.knee + 0.06];
  const [y0, y1] = [mix(a[1], b[1], 0.16), mix(a[1], b[1], 0.84)];
  if (!c.broken) return [[...right, over(k0, y0), over(k1, y1), ...left]];
  return [
    [...right, over(c.knee - GONE, y0 - 1.5)],
    [over(c.knee + GONE, y1 + 0.5), ...left],
  ];
}

/** Pipelines along the foot of the walls: which side, from where to where, how far out from where one
 * can still ride, and how thick. */
export interface Line {
  side: Side;
  from: number;
  to: number;
  out: number;
  r: number;
}
export const LINES: Line[] = [
  { side: -1, from: 452, to: 688, out: 5, r: 2.6 },
  { side: 1, from: 640, to: 800, out: 5, r: 2 },
  { side: 1, from: 1690, to: 1890, out: 6, r: 2.8 },
  { side: 1, from: 3440, to: 3580, out: 5, r: 2.6 },
  { side: 1, from: 3750, to: 3900, out: 6, r: 2.4 },
  { side: 1, from: 6250, to: 6516, out: 3.5, r: 3 },
  { side: -1, from: 7090, to: 7230, out: 5, r: 2.4 },
  { side: 1, from: 7120, to: 7430, out: 5, r: 2.8 },
];
/** Metres from one stand of a pipeline to the next. */
export const STANDS_EVERY = 14;
/** Every so many stands it goes up and over in a square loop, as pipelines in the heat do. */
const LOOP = 6;
/** The corners a pipeline runs through: it follows the ground, and loops up here and there. */
export function linePoints(l: Line): Spot3[] {
  const n = Math.round((l.to - l.from) / STANDS_EVERY);
  const at = (s: number, up: number): Spot3 => {
    const off = l.side * (canyonEdge(s) + l.out);
    const [x, z] = besideCanyon(s, off);
    return [x, canyonProfile(s, off) + up, z];
  };
  const low = l.r + 1.6;
  const out: Spot3[] = [at(l.from - 4, -l.r - 2), at(l.from, low * 0.7)];
  for (let i = 1; i < n; i++) {
    const s = l.from + ((l.to - l.from) * i) / n;
    if (i % LOOP === 3)
      out.push(at(s - 5, low), at(s - 4.4, low + 9), at(s + 4.4, low + 9.6), at(s + 5, low));
    else out.push(at(s, low));
  }
  out.push(at(l.to, low * 0.7), at(l.to + 4, -l.r - 2));
  return out;
}

/** The furnaces in their yard: how far along, how far out from where one can ride, how big. */
export const FURNACE_AT = [
  { s: FURNACES.from + 22, out: 24, size: 0.86, seed: 3 },
  { s: FURNACES.from + 66, out: 28, size: 1.12, seed: 4 },
  { s: FURNACES.from + 110, out: 23, size: 0.94, seed: 5 },
];

/** Runs of fire mouths along both edges: where each ends, how many pairs, how far apart. Three of them
 * are tight rows of smaller ones that go off in a quick beat (asked 2026-12-28: "rows of fires …
 * one after the other, tack, tack, tack"): out of the town, into the mine, and home. */
const RUNS: { to: number; pairs: number; every: number; row?: number }[] = [
  { to: 384, pairs: 8, every: 18, row: 0.62 },
  { to: 716, pairs: 5, every: 36 },
  { to: 1922, pairs: 4, every: 34 },
  { to: 3340, pairs: 4, every: 28 },
  { to: 3906, pairs: 9, every: 17, row: 0.62 },
  { to: 6514, pairs: 6, every: 36 },
  { to: 7708, pairs: 15, every: 18, row: 0.62 },
];
/** Metres from where the way's floor ends to a mouth. */
const MOUTH_OUT = 5;
/** The tight rows stand closer in, one straight line down each side: metres from the middle. */
export const ROW_OFF = 44;
export const CANYON_MOUTHS: Mouth[] = RUNS.flatMap((q) =>
  Array.from({ length: q.pairs }, (_, i) => q.to - (q.pairs - 1 - i) * q.every).flatMap((s) =>
    ([-1, 1] as const).map((side): Mouth => {
      const off = side * Math.min(canyonHalf(s) + MOUTH_OUT, q.row ? ROW_OFF : 999);
      const [x, z] = besideCanyon(s, off);
      return { x, y: canyonProfile(s, off), z, yaw: canyonAt(s).yaw, s, side, row: q.row };
    }),
  ),
);
export const CANYON_FIRES: FireCourse = {
  mouths: CANYON_MOUTHS,
  length: CANYON_LENGTH,
  half: 60,
  pace: CANYON_PACE,
  on: onCanyon,
  // Its gates are bridges people stand on: none of them burns.
  gates: [],
};
