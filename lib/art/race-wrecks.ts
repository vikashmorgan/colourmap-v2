/**
 * What the bikers' race goes through (docs/specs/drive-story-rebels.md): the broken iron rings of a
 * ship that came down here, and the bones of something far bigger and far older. Pure: where each
 * stands, and the shapes of the biggest bones as "how far is this point from it".
 */

import type { Field } from './surface-net';

type Vec3 = [number, number, number];

/* ── The iron rings ────────────────────────────────────────── */

export interface IronRing {
  /** How far along the line it stands, and how wide it is (m, to the middle of its iron). */
  s: number;
  r: number;
  /** How high its middle stands over the bed. */
  up: number;
  /** Leaning over forward, turned aside, and rolled to a side (radians). */
  lean: number;
  turn: number;
  roll: number;
  /** Where its iron is gone: from and to, round it from the left over the top (radians; the left is 0,
   * the top a quarter turn, the right half a turn). */
  gap: [number, number];
}
export const IRON_RINGS: IronRing[] = [
  { s: 430, r: 15, up: 5.5, lean: 0.1, turn: 0.12, roll: 0.05, gap: [1.9, 2.5] },
  { s: 830, r: 13, up: 4.5, lean: -0.16, turn: -0.14, roll: -0.1, gap: [0.75, 1.35] },
  // Three of one hull, one behind the other, each more broken than the last.
  { s: 1180, r: 14, up: 5, lean: 0.06, turn: 0.04, roll: 0, gap: [1.45, 1.7] },
  { s: 1204, r: 14, up: 4.6, lean: 0.1, turn: 0.02, roll: 0.08, gap: [1.1, 1.75] },
  { s: 1230, r: 14, up: 4, lean: 0.2, turn: -0.05, roll: -0.14, gap: [0.9, 2.2] },
  { s: 1985, r: 16, up: 6, lean: -0.1, turn: 0.1, roll: 0.22, gap: [0.5, 1.15] },
  { s: 2940, r: 13.5, up: 4.8, lean: 0.14, turn: -0.1, roll: 0.06, gap: [2, 2.7] },
  { s: 3160, r: 15, up: 5, lean: -0.08, turn: 0.16, roll: -0.18, gap: [1.2, 1.55] },
  { s: 4290, r: 15, up: 6, lean: 0.05, turn: 0, roll: 0.1, gap: [1.7, 2.1] },
  { s: 4318, r: 13.5, up: 5, lean: 0.12, turn: 0.06, roll: -0.05, gap: [0.8, 1.2] },
  { s: 4346, r: 12.5, up: 4.4, lean: 0.03, turn: -0.06, roll: 0.16, gap: [1.3, 2.4] },
  { s: 4600, r: 16, up: 5.5, lean: -0.12, turn: 0.08, roll: -0.08, gap: [0.6, 1] },
];
/** Through the iron itself nobody rides: this much of it is in the way (m). */
const IRON = 1;
/** The ring you have just ridden through, going from `s` to `to`, `off` from the line; or none. */
export function throughRing(s: number, to: number, off: number): IronRing | null {
  return IRON_RINGS.find((o) => s < o.s && to >= o.s && Math.abs(off) < o.r - IRON) ?? null;
}

/* ── The giant ─────────────────────────────────────────────── */

/** It lies along the line, its head toward you: where its skull is, its first and last pair of ribs,
 * and the end of its tail (m along). */
export const GIANT = {
  skull: 2236,
  neck: 2262,
  ribs: [2302, 2374],
  hips: 2392,
  tail: 2486,
} as const;
export const RIB_PAIRS = 9;
export interface RibPair {
  s: number;
  /** How high its backbone is over the bed there, and how wide the ribs stand (m from the middle). */
  high: number;
  wide: number;
  /** What is left of each, left and right: 1 is a whole rib, less is a stump. */
  left: [number, number];
}
/** Broken ones, by pair and side. */
const STUMPS: Record<string, number> = { '2,1': 0.46, '5,0': 0.62, '6,1': 0.3, '8,0': 0.5 };
export const RIBS: RibPair[] = Array.from({ length: RIB_PAIRS }, (_, i) => {
  const u = i / (RIB_PAIRS - 1);
  // Deepest a third of the way along, as a chest is.
  const k = Math.sin(Math.PI * (0.22 + 0.62 * u)) ** 0.8;
  return {
    s: GIANT.ribs[0] + (GIANT.ribs[1] - GIANT.ribs[0]) * u,
    high: 10.5 + 7.5 * k,
    wide: 11 + 4.5 * k,
    left: [STUMPS[`${i},0`] ?? 1, STUMPS[`${i},1`] ?? 1],
  };
});

/** A rib from the backbone out, over and down into the sand, in the plane across the line: how far
 * out and how high. */
export function ribLine({ high, wide }: RibPair, n = 9): [number, number][] {
  return Array.from({ length: n }, (_, i) => {
    const u = i / (n - 1);
    const a = u * 2.25;
    return [
      0.9 + wide * Math.sin(Math.min(a, 1.62)) * (1 - 0.1 * Math.max(0, u - 0.7)),
      high - ((high + 4) * (1 - Math.cos(a))) / (1 - Math.cos(2.25)),
    ];
  });
}

const len = (x: number, y: number, z: number) => Math.sqrt(x * x + y * y + z * z);
/** Near enough to the distance for a skin to be drawn. */
const egg = (x: number, y: number, z: number, [a, b, c]: Vec3, [rx, ry, rz]: Vec3) => {
  const k = len((x - a) / rx, (y - b) / ry, (z - c) / rz);
  return (k - 1) * Math.min(rx, ry, rz);
};
/** A bar from a to b, `r` thick at a and `q` at b. */
const bar = (x: number, y: number, z: number, a: Vec3, b: Vec3, r: number, q = r) => {
  const [dx, dy, dz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const t = Math.max(
    0,
    Math.min(
      1,
      ((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / (dx * dx + dy * dy + dz * dz),
    ),
  );
  return len(x - a[0] - dx * t, y - a[1] - dy * t, z - a[2] - dz * t) - r - (q - r) * t;
};
/** Two shapes run into each other over `k`. */
const melt = (a: number, b: number, k: number) => {
  const h = Math.max(0, k - Math.abs(a - b)) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};
const cut = (a: number, b: number, k: number) => -melt(-a, b, k);

/** The box a skull is made in: z ahead, along the snout. Ten of these units are its length. */
export const SKULL_BOX: { min: Vec3; max: Vec3 } = { min: [-3.4, -0.4, -1.6], max: [3.4, 7, 9.8] };
/** The skull without its lower jaw. It had three eyes, and all of them were round. */
export const skull: Field = (px, y, z) => {
  const x = Math.abs(px);
  let d = egg(x, y, z, [0, 3.4, 1.7], [2.15, 1.95, 2.5]);
  // The snout, high and narrow, then blunt at its end.
  d = melt(d, bar(x / 1.05, y, z, [0, 3.1, 3], [0, 2.35, 8], 1.62, 1.08), 1.1);
  d = melt(d, egg(x, y, z, [0, 2.15, 8.35], [1.25, 1.05, 1.1]), 0.6);
  // Brows, cheeks, and the edge the teeth stand in.
  d = melt(d, bar(x, y, z, [1.75, 4.9, 1.3], [1.15, 4.05, 4.5], 0.5, 0.32), 0.45);
  d = melt(d, bar(x, y, z, [2.35, 1.9, 0], [1.6, 1.75, 4.2], 0.42, 0.36), 0.5);
  d = melt(d, bar(x, y, z, [1.55, 1.5, 3.4], [0.95, 1.35, 8.5], 0.4, 0.34), 0.45);
  // A frill behind, like a worn old saddle.
  d = melt(d, egg(x, y, z, [0, 4.6, -0.5], [2.9, 1.9, 0.42]), 0.7);
  // A ridge of knobs down the nose.
  for (const k of [0, 1, 2])
    d = melt(d, len(x, y - 4.35 + 0.34 * k, z - 4.7 - 1.15 * k) - 0.42, 0.4);
  // The holes: eyes, temples, the light ones in the snout, and the nose.
  d = cut(d, len(x - 1.95, y - 3.65, z - 2.8) - 1.12, 0.2);
  d = cut(d, len(x, y - 5.1, z - 2.7) - 0.8, 0.18);
  d = cut(d, egg(x, y, z, [2.3, 3.3, 0.45], [0.9, 1.05, 0.72]), 0.25);
  d = cut(d, egg(x, y, z, [1.6, 3.05, 5.05], [0.95, 0.74, 0.95]), 0.2);
  d = cut(d, egg(x, y, z, [0.95, 2.95, 8.35], [0.42, 0.4, 0.55]), 0.15);
  // Hollow from below.
  d = cut(d, bar(x, y, z, [0, 1.5, 0], [0, 1.1, 8], 1.25, 0.62), 0.3);
  return d;
};
export const JAW_BOX: { min: Vec3; max: Vec3 } = { min: [-2.8, -1.6, -0.9], max: [2.8, 1.7, 9.2] };
/** The lower jaw, its hinge at the middle of the box. */
export const jaw: Field = (px, y, z) => {
  const x = Math.abs(px);
  let d = bar(x, y * 0.78, z, [2.05, 0.1, 0.1], [1.45, -0.35, 4], 0.5, 0.58);
  d = melt(d, bar(x, y * 0.8, z, [1.45, -0.35, 4], [0.55, -0.2, 8], 0.58, 0.46), 0.4);
  d = melt(d, egg(x, y, z, [0, -0.3, 8.1], [1, 0.58, 0.7]), 0.5);
  d = melt(d, bar(x, y, z, [2.05, 0.2, 0.2], [1.95, 1.2, 0.9], 0.42, 0.25), 0.4);
  return d;
};
/** One of its backbone, about two units long; z along the back, y up. */
export const JOINT_BOX: { min: Vec3; max: Vec3 } = { min: [-2, -1.1, -1.2], max: [2, 3, 1.2] };
export const joint: Field = (px, y, z) => {
  const x = Math.abs(px);
  const waist = 0.78 + 0.26 * (z / 0.95) ** 2;
  let d = Math.max(Math.hypot(x, y) - waist, Math.abs(z) - 0.95);
  // The high blade on its back, the wings at its sides, and the pegs that held the next one.
  d = melt(d, bar(x * 2.1, y, z * 0.85, [0, 0.7, 0], [0, 2.5, -0.45], 0.55, 0.42), 0.4);
  d = melt(d, bar(x, y * 1.3, z, [0.5, 0.5, 0], [1.6, 0.85, -0.3], 0.42, 0.26), 0.35);
  d = melt(d, bar(x, y, z, [0.45, 0.9, 0], [0.5, 1.05, 1], 0.24, 0.18), 0.2);
  return d;
};
/** Half of its hips: a great blade with a hole where the leg sat. */
export const HIP_BOX: { min: Vec3; max: Vec3 } = { min: [-0.9, -2.6, -2.6], max: [0.9, 2.6, 2.6] };
export const hip: Field = (x, y, z) => {
  const bow = x - 0.05 * (y * y + z * z) + 0.35;
  let d = egg(bow, y, z, [0, 0.9, 0], [0.34, 1.5, 2.3]);
  d = melt(d, bar(bow, y, z, [0, 0, 0.2], [0, -2.1, 1.3], 0.42, 0.3), 0.5);
  d = melt(d, bar(bow, y, z, [0, 0, -0.2], [0, -1.9, -1.5], 0.42, 0.28), 0.5);
  return cut(d, len(bow * 0.5, y + 0.25, z) - 0.62, 0.2);
};
