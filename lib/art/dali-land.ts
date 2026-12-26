/**
 * Dalí's land on Mars (docs/specs/drive-dali.md, "His land, where time melts"): the open plain under
 * the fallen ring. A clock gone liquid lies there as a lagoon; towers of melting wax burn round it;
 * a giant hourglass stands on its own; soft watches hang on dead trees. Lagoon and hourglass tell the
 * true time. Pure: where everything stands, its shapes, and what the clocks show.
 */

import type { MarsSolid } from './mars-city';

type Vec2 = [number, number];
const TAU = Math.PI * 2;
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
/** 0 at `a`, 1 at `b`, eased between them; `a` may be the greater. */
const ease = (a: number, b: number, x: number) => {
  const u = clamp01((x - a) / (b - a));
  return u * u * (3 - 2 * u);
};

/* ── The clock lagoon ─────────────────────────────────────── */

/** The lagoon: its middle, and how far its shore is out, before the shore's own shape (m). */
export const LAGOON = { x: -1000, z: 3254, r: 52, deep: 0.35 };

/** A tongue of the shore at angle `at`; the greater `k`, the narrower. */
const tongue = (a: number, at: number, k: number) => (0.5 + 0.5 * Math.cos(a - at)) ** k;

/** How far out the shore is that way (0 is +z, a quarter turn +x), for a radius of 1: a round watch
 * gone soft, that has run off over the sand in four places. */
export const shore = (a: number) =>
  1 +
  0.05 * Math.sin(2 * a + 0.5) +
  0.035 * Math.sin(3 * a + 1.9) +
  0.02 * Math.sin(7 * a) +
  0.3 * tongue(a, 0.55, 60) +
  0.22 * tongue(a, 1.25, 90) +
  0.26 * tongue(a, 5.3, 70) +
  0.16 * tongue(a, 3.4, 60);

/** How far inside the lagoon a place is: 1 in its middle, 0 at the shore, below 0 on the sand. */
export function wadeAt(x: number, z: number): number {
  const [dx, dz] = [x - LAGOON.x, z - LAGOON.z];
  const d = Math.hypot(dx, dz);
  if (d > LAGOON.r * 1.5) return -1;
  return 1 - d / (LAGOON.r * shore(Math.atan2(dx, dz)));
}

/** The hands of a clock at a time (ms since 1970, as Date.now gives it), as turns of 0 to 1. The
 * `zone` is how far the clocks where you are run behind the world's (minutes). */
export function handsAt(ms: number, zone = 0): { hour: number; minute: number; second: number } {
  const s = ms / 1000 - zone * 60;
  const part = (every: number) => (((s % every) + every) % every) / every;
  return { hour: part(43200), minute: part(3600), second: part(60) };
}

/* ── The hourglass ────────────────────────────────────────── */

/** The giant hourglass: where it stands, how tall it is (m) and how far it leans (radians). */
export const HOURGLASS = { x: -742, z: 3372, high: 62, lean: 0.07, turn: 0.6 };

/** Its shape, for a height of 1: the neck's height, and how wide the glass is at a height. */
export const NECK = 0.47;
export function glassWide(y: number): number {
  const u = y < NECK ? (NECK - y) / NECK : (y - NECK) / (1 - NECK);
  // Out from the neck in a soft shoulder, a full belly, and in a little at the ends.
  return 0.013 + 0.245 * ease(0, 0.86, u) ** 0.8 * (1 - 0.12 * ease(0.72, 1, u));
}

/** The sand in it at a share of the hour (0 to 1): how high it stands above, and the top of the heap
 * below, for a height of 1. The sand above runs out just as the hour is full. */
export function sandAt(hour: number): { above: number; heap: number } {
  const u = clamp01(hour);
  return { above: NECK + 0.42 * (1 - u) ** 0.42, heap: 0.035 + 0.22 * u ** 0.5 };
}

/* ── The candles ──────────────────────────────────────────── */

/** One tower of wax: which form it has, where it stands, how high and how wide it is (m), how it is
 * turned and which wax it is made of. */
export interface Candle {
  form: 0 | 1 | 2;
  x: number;
  z: number;
  high: number;
  r: number;
  turn: number;
  wax: Wax;
}
export const WAXES = ['ivory', 'honey', 'rose', 'wine'] as const;
export type Wax = (typeof WAXES)[number];

const candle = (
  form: Candle['form'],
  x: number,
  z: number,
  high: number,
  r: number,
  turn: number,
  wax: Wax,
): Candle => ({ form, x, z, high, r, turn, wax });

/** In families that have run together, as candles on one plate do. */
export const CANDLES: Candle[] = [
  // The great family, behind the lagoon to the west.
  candle(0, -1222, 3330, 104, 9.5, 0.4, 'ivory'),
  candle(1, -1203, 3345, 72, 8, 2.1, 'honey'),
  candle(2, -1240, 3347, 56, 7, 4.4, 'rose'),
  candle(0, -1206, 3315, 41, 6.5, 5.2, 'wine'),
  candle(1, -1244, 3322, 28, 5.5, 1.1, 'ivory'),
  candle(2, -1223, 3311, 17, 4.4, 2.4, 'honey'),
  // The second, past the middle of the ring.
  candle(1, -958, 3512, 82, 8.5, 3.3, 'ivory'),
  candle(2, -975, 3500, 54, 7, 0.9, 'wine'),
  candle(0, -943, 3499, 35, 6, 2.7, 'honey'),
  candle(1, -961, 3494, 19, 4.6, 0.3, 'ivory'),
  // Small ones on the lagoon's shore.
  candle(2, -1082, 3226, 27, 4.2, 0.2, 'ivory'),
  candle(0, -1090, 3234, 17, 3.4, 3.8, 'honey'),
  candle(1, -1080, 3236, 10, 2.8, 5.6, 'rose'),
  // And some alone, far out on the plain.
  candle(1, -1350, 3470, 88, 8.5, 5, 'ivory'),
  candle(2, -1255, 3585, 66, 7.5, 1.7, 'honey'),
  candle(0, -852, 3268, 36, 5, 4.1, 'rose'),
  candle(2, -838, 3600, 48, 6.4, 2.9, 'ivory'),
];

/** The stages a form has burned down in, from the top: each one's height and width, of 1. */
const STAGES: [number, number][][] = [
  [
    [1, 0.44],
    [0.83, 0.58],
    [0.47, 0.76],
    [0.2, 1],
  ],
  [
    [1, 0.56],
    [0.61, 0.74],
    [0.22, 1.02],
  ],
  [
    [1, 0.4],
    [0.9, 0.52],
    [0.66, 0.6],
    [0.38, 0.84],
    [0.13, 1.06],
  ],
];
/** What a stage lets down: a few long thick runs, and many thin ones between them. */
const THICK = 7;
const THIN = 17;

/** The same uneven number (0 to 1) every time for the same i and k. */
const uneven = (i: number, k: number) => {
  const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
/** How high a stage's edge stands at an angle: it has sagged where the wax went over. */
const edge = (form: number, stage: number, top: number, a: number) =>
  stage === 0
    ? top - 0.006 * (1 + Math.sin(2 * a + form))
    : top + 0.026 * Math.sin(2 * a + form * 2 + stage * 3) + 0.012 * Math.sin(5 * a + stage);

/** How far a candle has bent over in its own heat, at a height: sideways, for a width of 1. */
export const waxLean = (form: number, y: number): [number, number] => [
  [0.5, -0.75, 0.62][form] * Math.sin(y * [2.5, 3.6, 4.4][form]) * y,
  [0.3, 0.35, -0.55][form] * Math.sin(y * [4.1, 2.8, 3.1][form]) * y,
];

interface Drip {
  a: number;
  from: number;
  to: number;
  half: number;
  out: number;
}
/** Every drip of a form: it leaves a stage's edge and ends in a round drop. */
export const RUNS: Drip[][] = STAGES.map((stages, f) =>
  stages.flatMap(([top], s) =>
    Array.from({ length: THICK + THIN }, (_, i) => {
      const n = f * 100 + s * 31 + i;
      const thick = i < THICK;
      const many = thick ? THICK : THIN;
      const a = (((thick ? i : i - THICK) + 0.9 * uneven(n, 2)) / many) * TAU;
      const long = thick ? 0.12 + 0.42 * uneven(n, 1) : 0.03 + 0.24 * uneven(n, 1) ** 2;
      const from = edge(f, s, top, a) - 0.004;
      return {
        a,
        from,
        to: Math.max(0.012, from - long),
        half: thick ? 0.12 + 0.06 * uneven(n, 3) : 0.06 + 0.04 * uneven(n, 3),
        out: thick ? 0.1 + 0.07 * uneven(n, 4) : 0.045 + 0.045 * uneven(n, 4),
      };
    }),
  ),
);

/** How wide a candle is at a height `y` (0 to 1) and an angle, for a width of 1: its stages, each
 * with a soft shoulder, the wax that ran down over them, and the pool it stands in. */
export function waxWide(form: number, y: number, a: number): number {
  let r = 0;
  STAGES[form].forEach(([top, wide], s) => {
    const d = edge(form, s, top, a) - y;
    if (d <= 0) return;
    // It widens a little on its way down.
    r = Math.max(r, wide * Math.min(1, d / 0.05) ** 0.42 * (0.94 + 0.3 * Math.min(0.4, d)));
  });
  let ran = 0;
  for (const p of RUNS[form]) {
    if (y > p.from || y < p.to - 0.012) continue;
    let da = Math.abs(a - p.a) % TAU;
    if (da > Math.PI) da = TAU - da;
    if (da >= p.half * 1.3) continue;
    // Thin on its way, and round and heavy at its end.
    const u = (p.from - y) / (p.from - p.to);
    const tip = Math.sqrt(clamp01((y - p.to + 0.012) / 0.02));
    const drop = Math.exp(-(((y - p.to - 0.012) / 0.02) ** 2));
    const half = p.half * (0.8 - 0.15 * u + 0.4 * drop) * tip;
    if (da >= half) continue;
    ran = Math.max(ran, p.out * (0.62 + 0.55 * drop) * tip * Math.sqrt(1 - (da / half) ** 2));
  }
  const pool =
    Math.exp(-y / 0.02) * (1 + 0.3 * Math.sin(3 * a + form) + 0.18 * Math.sin(7 * a + form * 2));
  return r * (1 + 0.03 * Math.sin(4 * a + y * 7)) + ran + pool;
}

/** A point of a candle out on the plain: at a height (0 to 1), an angle of its own and so far out
 * from its middle line (of its width), over its foot. */
export function onCandle(c: Candle, y: number, a: number, out: number): [number, number, number] {
  const [lx, lz] = waxLean(c.form, y);
  const [x, z] = [(lx + Math.sin(a) * out) * c.r, (lz + Math.cos(a) * out) * c.r];
  const [s, k] = [Math.sin(c.turn), Math.cos(c.turn)];
  return [c.x + x * k + z * s, y * c.high, c.z - x * s + z * k];
}

/** Where a flame burns, over its candle's foot, and how tall it is (m). */
export const flameOf = (c: Candle): { at: [number, number, number]; tall: number } => ({
  at: onCandle(c, 0.988, 0, 0),
  tall: 2.2 + c.r * 0.62,
});

/* ── The soft watches ─────────────────────────────────────── */

/** A dead tree with a watch run soft over its branch. */
export interface DeadTree {
  x: number;
  z: number;
  turn: number;
  /** How big it is: about nine metres high at 1. */
  size: number;
  /** How big its watch is. */
  watch: number;
}
export const TREES: DeadTree[] = [
  { x: -940, z: 3300, turn: 0.5, size: 1.5, watch: 3.2 },
  { x: -1118, z: 3318, turn: 3.6, size: 1.2, watch: 2.6 },
  { x: -806, z: 3420, turn: 5.2, size: 1.35, watch: 2.9 },
];

/** What of it a ship or a rider runs into. You may wade through the lagoon. */
export function daliLandSolids(ground: number): MarsSolid[] {
  const column = (x: number, z: number, r: number, high: number): MarsSolid => ({
    kind: 'column',
    x,
    z,
    r,
    y0: ground,
    y1: ground + high,
    tag: 'dali',
  });
  const h = HOURGLASS;
  return [
    ...CANDLES.map((c) => column(c.x, c.z, c.r * 1.25, c.high)),
    column(h.x, h.z, h.high * 0.3, h.high),
    ...TREES.map((t) => column(t.x, t.z, t.size, t.size * 9)),
  ];
}

/** The middle of the whole land and how far it reaches (m). */
export const DALI_LAND: { at: Vec2; r: number } = { at: [-1040, 3400], r: 420 };
