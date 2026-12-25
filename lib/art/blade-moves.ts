/**
 * Light blade moves (docs/specs/drive-blade.md): how long each cut takes, when it lands, how far it
 * carries you, and the shape of the body through it. Pure: no three.js.
 *
 * Asked 2026-12-24: "lightsabers can have like a good feeling to the fights and a realistic feeling",
 * "front flips, back flips … even double front flips … then you can attack through it", "how to make
 * it flow, so check different times that you make it flow well".
 *
 * A cut is a run of keys: where the hilt is, where the blade points, how the body turns under it.
 * The keys crowd round the moment it lands, so the blade is slow to load, a blur through the middle,
 * and heavy as it stops. Each chained cut starts where the last one ended.
 */

/** Right, up, ahead of the hips (a body 1.8 m tall; the view scales it). */
export type V3 = [number, number, number];
/** A foot on the floor: right, ahead of the hips. */
export type Foot = [number, number];

export interface Pose {
  hilt: V3;
  /** Where the blade points (any length). */
  blade: V3;
  /** Shoulders turned (+ to the right), leaned forward, tipped to the right (radians). */
  twist: number;
  lean: number;
  side: number;
  /** The whole body turned round on its feet (radians), for spins. */
  turn: number;
  /** How far the hips sink (m), and how tightly the knees are pulled up in the air (0..1). */
  drop: number;
  tuck: number;
  left: Foot;
  right: Foot;
  /** The left hand off the hilt, thrown to here (a push), or null while both hands hold it. */
  palm: V3 | null;
}

export type MoveId =
  | 'cut1'
  | 'cut2'
  | 'cut3'
  | 'whirl'
  | 'dash'
  | 'fall'
  | 'wheel'
  | 'comet'
  | 'back'
  | 'finish';

export interface Move {
  name: string;
  /** Whole length, the moment it lands, and from when the next move may take over (s). */
  time: number;
  hit: number;
  chain: number;
  /** How far it can carry you to its target (m), and how close to them it stops. */
  carry: number;
  gap: number;
  /** It reaches this far, this wide either side (radians). */
  reach: number;
  arc: number;
  damage: number;
  /** What it takes from a guard, and whether it goes through one. */
  poise: number;
  breaks: boolean;
  knock: number;
  /** The world holds still this long as it lands (s). */
  stop: number;
  /** Out of the air: how far it turns you before it lands (radians; 0 stays upright). */
  spin: number;
  /** Lands with a ring that shoves everyone this near (m; 0 none). */
  burst: number;
}

const GROUND = { gap: 1.9, reach: 3.1, arc: 1.15, breaks: false, spin: 0, burst: 0 };
const TAU = Math.PI * 2;

/**
 * The timings after five passes (see the spec's table): a cut every 0.27 to 0.31 s while you chain,
 * then one long, heavy whirl to end on. Faster than this the blows blur into one; slower and the
 * chain stops between cuts.
 */
export const MOVES: Record<MoveId, Move> = {
  cut1: {
    ...GROUND,
    name: 'Falling cut',
    time: 0.56,
    hit: 0.17,
    chain: 0.28,
    carry: 2.2,
    damage: 10,
    poise: 14,
    knock: 2.2,
    stop: 0.055,
  },
  cut2: {
    ...GROUND,
    name: 'Cross cut',
    time: 0.54,
    hit: 0.15,
    chain: 0.27,
    carry: 1.8,
    damage: 10,
    poise: 14,
    knock: 2.2,
    stop: 0.055,
  },
  cut3: {
    ...GROUND,
    name: 'Rising cut',
    time: 0.58,
    hit: 0.17,
    chain: 0.31,
    carry: 1.8,
    damage: 13,
    poise: 18,
    knock: 3,
    stop: 0.07,
  },
  whirl: {
    ...GROUND,
    name: 'Whirl',
    time: 0.95,
    hit: 0.4,
    chain: 0.62,
    carry: 2.6,
    arc: Math.PI,
    damage: 22,
    poise: 34,
    knock: 8,
    stop: 0.12,
  },
  dash: {
    ...GROUND,
    name: 'Dash',
    time: 0.66,
    hit: 0.25,
    chain: 0.4,
    carry: 6,
    damage: 16,
    poise: 22,
    knock: 5,
    stop: 0.08,
  },
  fall: {
    ...GROUND,
    name: 'Drop cut',
    time: 0.72,
    hit: 0.32,
    chain: 0.48,
    carry: 4,
    damage: 18,
    poise: 26,
    knock: 4,
    stop: 0.1,
  },
  wheel: {
    ...GROUND,
    name: 'Wheel cut',
    time: 0.86,
    hit: 0.46,
    chain: 0.64,
    carry: 7,
    arc: 1.4,
    damage: 28,
    poise: 50,
    breaks: true,
    knock: 7,
    stop: 0.13,
    spin: Math.PI * 1.2,
  },
  comet: {
    ...GROUND,
    name: 'Comet',
    time: 1.15,
    hit: 0.62,
    chain: 0.9,
    carry: 9,
    arc: Math.PI,
    damage: 44,
    poise: 90,
    breaks: true,
    knock: 12,
    stop: 0.18,
    spin: Math.PI * 2.6,
    burst: 5.5,
  },
  back: {
    ...GROUND,
    name: 'Return',
    time: 0.8,
    hit: 0.36,
    chain: 0.56,
    carry: 9,
    damage: 24,
    poise: 34,
    knock: 6,
    stop: 0.11,
  },
  finish: {
    ...GROUND,
    name: 'Last cut',
    time: 1.35,
    hit: 0.7,
    chain: 1.2,
    carry: 9,
    gap: 1.7,
    damage: 80,
    poise: 0,
    breaks: true,
    knock: 9,
    stop: 0.2,
    spin: TAU * 1.6,
  },
};

/** The ground chain: press on and each cut follows from the last. */
export const CHAIN: MoveId[] = ['cut1', 'cut2', 'cut3', 'whirl'];

/** A move that comes down out of the air. */
export const fromAir = (id: MoveId) =>
  id === 'fall' || id === 'wheel' || id === 'comet' || id === 'back' || id === 'finish';

/* ── Poses ─────────────────────────────────────────────────── */

const STAND: Pose = {
  hilt: [0.1, 0.24, 0.36],
  blade: [-0.16, 0.86, 0.5],
  twist: 0.22,
  lean: 0.1,
  side: 0,
  turn: 0,
  drop: 0.1,
  tuck: 0,
  left: [-0.17, 0.3],
  right: [0.2, -0.24],
  palm: null,
};

const pose = (p: Partial<Pose>): Pose => ({ ...STAND, ...p });

/** Ready: the blade up in front, knees soft. */
export const READY = pose({});
/** Walking about with nobody near: the blade low at your side in one hand. */
export const EASY = pose({
  hilt: [0.36, -0.02, 0.12],
  blade: [0.3, -0.62, 0.72],
  twist: 0,
  lean: 0.03,
  drop: 0.03,
  left: [-0.12, 0.04],
  right: [0.12, -0.04],
  palm: [-0.34, -0.12, 0.08],
});
/** Guard: the blade across the body. */
export const GUARD = pose({
  hilt: [0.24, 0.2, 0.42],
  blade: [-0.82, 0.62, 0.12],
  twist: 0.1,
  lean: 0.02,
  drop: 0.18,
});
/** In the air, arms up and ready to cut. */
export const RISE = pose({
  hilt: [0.16, 0.62, 0.2],
  blade: [0.12, 0.9, -0.45],
  lean: 0.12,
  tuck: 0.55,
});
/** Turning over: folded tight, the blade out to one side so it draws the circle. */
export const TUCKED = pose({
  hilt: [0.2, 0.14, 0.42],
  blade: [0.3, 0.5, 0.85],
  lean: 0.55,
  tuck: 1,
});
export const BACKWARD = pose({
  hilt: [0.2, 0.1, 0.36],
  blade: [0.45, 0.25, 0.85],
  lean: -0.12,
  tuck: 0.8,
});
/** Knocked back. */
export const REEL = pose({
  hilt: [0.34, 0.12, 0.22],
  blade: [0.75, 0.5, -0.2],
  twist: 0.5,
  lean: -0.3,
  side: 0.12,
  drop: 0.14,
  left: [-0.14, 0.34],
  right: [0.18, -0.36],
});
/** Guard broken: on one knee, the blade hanging. */
export const OPEN = pose({
  hilt: [0.36, -0.12, 0.26],
  blade: [0.5, -0.45, 0.6],
  twist: 0.25,
  lean: 0.42,
  side: 0.1,
  drop: 0.42,
  left: [-0.18, 0.36],
  right: [0.16, -0.38],
  palm: [-0.22, -0.18, 0.4],
});
/** Two blades locked, everything behind it. */
export const LOCKED = pose({
  hilt: [0.06, 0.3, 0.44],
  blade: [-0.42, 0.8, 0.3],
  twist: 0.05,
  lean: 0.34,
  drop: 0.24,
  left: [-0.16, 0.38],
  right: [0.18, -0.5],
});

export interface Key extends Partial<Pose> {
  /** When, as seconds before (-) or after (+) the blow lands; 'start' and 'end' are the ends. */
  at: number;
}

const L_AHEAD = { left: [-0.16, 0.46] as Foot, right: [0.2, -0.34] as Foot };
const R_AHEAD = { left: [-0.2, -0.32] as Foot, right: [0.16, 0.48] as Foot };

/** Each move's keys, timed from the moment it lands. */
export const KEYS: Record<MoveId, Key[]> = {
  // Down from the right shoulder to the left hip.
  cut1: [
    { at: -0.09, hilt: [0.3, 0.72, 0.02], blade: [0.4, 0.62, -0.7], twist: 0.75, lean: -0.02 },
    { at: -0.035, hilt: [0.22, 0.66, 0.32], blade: [0.3, 0.9, 0.35], twist: 0.4, lean: 0.12 },
    {
      at: 0.005,
      hilt: [0.02, 0.36, 0.6],
      blade: [-0.05, 0.12, 1],
      twist: -0.1,
      lean: 0.28,
      drop: 0.2,
      ...R_AHEAD,
    },
    {
      at: 0.06,
      hilt: [-0.28, 0.04, 0.4],
      blade: [-0.75, -0.55, 0.4],
      twist: -0.7,
      lean: 0.3,
      drop: 0.23,
      ...R_AHEAD,
    },
    {
      at: 0.17,
      hilt: [-0.34, 0.02, 0.28],
      blade: [-0.86, -0.42, -0.1],
      twist: -0.85,
      lean: 0.24,
      drop: 0.2,
      ...R_AHEAD,
    },
  ],
  // Back across from the left, flat.
  cut2: [
    { at: -0.08, hilt: [-0.38, 0.3, 0.18], blade: [-0.9, 0.08, -0.5], twist: -0.95, ...R_AHEAD },
    { at: -0.03, hilt: [-0.24, 0.36, 0.46], blade: [-0.85, 0.12, 0.45], twist: -0.5 },
    {
      at: 0.005,
      hilt: [0.02, 0.36, 0.62],
      blade: [0.05, 0.06, 1],
      twist: 0.05,
      lean: 0.2,
      drop: 0.2,
      ...L_AHEAD,
    },
    {
      at: 0.055,
      hilt: [0.36, 0.34, 0.36],
      blade: [0.92, 0.0, 0.15],
      twist: 0.7,
      lean: 0.16,
      drop: 0.2,
      ...L_AHEAD,
    },
    {
      at: 0.16,
      hilt: [0.4, 0.2, 0.14],
      blade: [0.8, -0.3, -0.5],
      twist: 0.95,
      lean: 0.14,
      drop: 0.18,
      ...L_AHEAD,
    },
  ],
  // Up from low on the right.
  cut3: [
    {
      at: -0.09,
      hilt: [0.36, -0.06, 0.06],
      blade: [0.5, -0.6, -0.55],
      twist: 0.9,
      lean: 0.32,
      drop: 0.32,
      ...L_AHEAD,
    },
    { at: -0.035, hilt: [0.26, 0.0, 0.4], blade: [0.4, -0.75, 0.45], twist: 0.45, drop: 0.28 },
    {
      at: 0.005,
      hilt: [0.06, 0.32, 0.62],
      blade: [0.02, 0.05, 1],
      twist: -0.1,
      lean: 0.08,
      drop: 0.12,
      ...R_AHEAD,
    },
    {
      at: 0.06,
      hilt: [-0.16, 0.74, 0.38],
      blade: [-0.4, 0.88, 0.2],
      twist: -0.5,
      lean: -0.1,
      drop: 0.02,
      ...R_AHEAD,
    },
    {
      at: 0.19,
      hilt: [-0.18, 0.84, 0.12],
      blade: [-0.45, 0.6, -0.6],
      twist: -0.62,
      lean: -0.14,
      drop: 0.02,
      ...R_AHEAD,
    },
  ],
  // A whole turn on the spot, the blade out flat, ending low.
  whirl: [
    {
      at: -0.34,
      hilt: [-0.2, 0.62, 0.2],
      blade: [-0.7, 0.4, -0.5],
      twist: -0.7,
      turn: 0,
      drop: 0.16,
      ...R_AHEAD,
    },
    {
      at: -0.18,
      hilt: [0.1, 0.42, 0.44],
      blade: [-0.5, 0.15, 0.85],
      twist: -0.5,
      turn: Math.PI * 0.85,
      drop: 0.24,
      left: [-0.2, 0.1],
      right: [0.2, -0.1],
    },
    {
      at: 0.0,
      hilt: [0.0, 0.3, 0.62],
      blade: [-0.1, 0.02, 1],
      twist: 0.05,
      turn: TAU * 0.97,
      lean: 0.26,
      drop: 0.28,
      ...L_AHEAD,
    },
    {
      at: 0.07,
      hilt: [0.36, 0.12, 0.4],
      blade: [0.9, -0.28, 0.2],
      twist: 0.75,
      turn: TAU,
      lean: 0.3,
      drop: 0.32,
      ...L_AHEAD,
    },
    {
      at: 0.24,
      hilt: [0.42, 0.04, 0.18],
      blade: [0.82, -0.4, -0.35],
      twist: 0.95,
      turn: TAU,
      lean: 0.24,
      drop: 0.28,
      ...L_AHEAD,
    },
  ],
  // Low and fast, the blade trailing, then through.
  dash: [
    {
      at: -0.17,
      hilt: [0.38, 0.08, -0.02],
      blade: [0.45, -0.18, -0.88],
      twist: 0.95,
      lean: 0.5,
      drop: 0.3,
      ...L_AHEAD,
    },
    { at: -0.05, hilt: [0.36, 0.14, 0.26], blade: [0.85, -0.05, 0.1], twist: 0.7, lean: 0.52 },
    {
      at: 0.005,
      hilt: [0.04, 0.3, 0.64],
      blade: [-0.05, 0.06, 1],
      twist: -0.1,
      lean: 0.44,
      drop: 0.28,
      ...R_AHEAD,
    },
    {
      at: 0.06,
      hilt: [-0.32, 0.34, 0.4],
      blade: [-0.9, 0.2, 0.2],
      twist: -0.8,
      lean: 0.34,
      drop: 0.26,
      ...R_AHEAD,
    },
    {
      at: 0.2,
      hilt: [-0.4, 0.4, 0.16],
      blade: [-0.8, 0.3, -0.5],
      twist: -1,
      lean: 0.22,
      drop: 0.2,
      ...R_AHEAD,
    },
  ],
  // Straight down out of a jump.
  fall: [
    {
      at: -0.2,
      hilt: [0.06, 0.86, 0.0],
      blade: [0.05, 0.4, -0.92],
      twist: 0.1,
      lean: -0.24,
      tuck: 0.7,
    },
    { at: -0.05, hilt: [0.04, 0.78, 0.36], blade: [0, 0.95, 0.3], lean: 0.15, tuck: 0.35 },
    {
      at: 0.005,
      hilt: [0, 0.3, 0.62],
      blade: [0, -0.05, 1],
      twist: 0,
      lean: 0.46,
      drop: 0.36,
      ...R_AHEAD,
    },
    {
      at: 0.05,
      hilt: [-0.06, 0.0, 0.5],
      blade: [-0.1, -0.5, 0.86],
      lean: 0.55,
      drop: 0.44,
      ...R_AHEAD,
    },
    {
      at: 0.2,
      hilt: [-0.08, -0.02, 0.44],
      blade: [-0.16, -0.42, 0.88],
      lean: 0.48,
      drop: 0.4,
      ...R_AHEAD,
    },
  ],
  // The blade locked out over the head: the body's own turn swings it.
  wheel: [
    { at: -0.38, hilt: [0.08, 0.74, 0.2], blade: [0.12, 0.9, -0.3], lean: 0.1, tuck: 0.95 },
    { at: -0.12, hilt: [0.04, 0.84, 0.22], blade: [0.05, 0.98, 0.05], lean: 0.05, tuck: 0.8 },
    {
      at: 0.005,
      hilt: [0, 0.32, 0.62],
      blade: [0, 0.0, 1],
      twist: 0,
      lean: 0.45,
      drop: 0.36,
      ...L_AHEAD,
    },
    {
      at: 0.055,
      hilt: [0.02, -0.02, 0.5],
      blade: [0, -0.55, 0.84],
      lean: 0.58,
      drop: 0.46,
      ...L_AHEAD,
    },
    {
      at: 0.24,
      hilt: [0.04, -0.04, 0.44],
      blade: [0.05, -0.45, 0.88],
      lean: 0.5,
      drop: 0.42,
      ...L_AHEAD,
    },
  ],
  comet: [
    { at: -0.55, hilt: [0.1, 0.4, 0.34], blade: [0.2, 0.8, 0.5], lean: 0.5, tuck: 1 },
    { at: -0.16, hilt: [0.05, 0.84, 0.2], blade: [0.05, 0.98, -0.05], lean: 0.05, tuck: 0.9 },
    {
      at: 0.005,
      hilt: [0, 0.3, 0.6],
      blade: [0, -0.08, 1],
      twist: 0,
      lean: 0.5,
      drop: 0.44,
      left: [-0.24, 0.42],
      right: [0.22, -0.42],
    },
    {
      at: 0.06,
      hilt: [0, -0.1, 0.46],
      blade: [0, -0.66, 0.76],
      lean: 0.7,
      drop: 0.54,
      left: [-0.26, 0.42],
      right: [0.2, -0.46],
    },
    {
      at: 0.36,
      hilt: [0.02, -0.1, 0.42],
      blade: [0.03, -0.62, 0.8],
      lean: 0.62,
      drop: 0.52,
      left: [-0.26, 0.42],
      right: [0.2, -0.46],
    },
  ],
  // Lands from a back flip and shoots straight back in, point first.
  back: [
    {
      at: -0.2,
      hilt: [0.34, 0.3, -0.06],
      blade: [0.12, 0.05, 1],
      twist: 0.9,
      lean: 0.2,
      drop: 0.4,
      ...L_AHEAD,
    },
    { at: -0.06, hilt: [0.3, 0.32, 0.1], blade: [0.06, 0.02, 1], twist: 0.6, lean: 0.42 },
    {
      at: 0.0,
      hilt: [0.06, 0.42, 0.68],
      blade: [0, 0.02, 1],
      twist: -0.55,
      lean: 0.48,
      drop: 0.32,
      ...R_AHEAD,
    },
    {
      at: 0.1,
      hilt: [0.02, 0.42, 0.66],
      blade: [-0.05, 0.05, 1],
      twist: -0.6,
      lean: 0.46,
      drop: 0.32,
      ...R_AHEAD,
    },
    {
      at: 0.26,
      hilt: [0.3, 0.34, 0.4],
      blade: [0.8, 0.3, 0.4],
      twist: 0.3,
      lean: 0.2,
      drop: 0.2,
      ...R_AHEAD,
    },
  ],
  finish: [
    { at: -0.6, hilt: [0.1, 0.4, 0.34], blade: [0.2, 0.8, 0.5], lean: 0.5, tuck: 1 },
    { at: -0.16, hilt: [0.26, 0.8, 0.1], blade: [0.4, 0.85, -0.3], twist: 0.5, tuck: 0.8 },
    {
      at: 0.005,
      hilt: [0.02, 0.34, 0.62],
      blade: [-0.12, 0.05, 1],
      twist: -0.05,
      lean: 0.42,
      drop: 0.34,
      ...R_AHEAD,
    },
    {
      at: 0.06,
      hilt: [-0.3, -0.02, 0.4],
      blade: [-0.8, -0.5, 0.3],
      twist: -0.8,
      lean: 0.46,
      drop: 0.42,
      ...R_AHEAD,
    },
    {
      at: 0.42,
      hilt: [-0.38, -0.02, 0.2],
      blade: [-0.88, -0.36, -0.3],
      twist: -0.95,
      lean: 0.32,
      drop: 0.36,
      ...R_AHEAD,
    },
  ],
};

/* ── In between ────────────────────────────────────────────── */

const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
const lerpV = (a: V3, b: V3, u: number): V3 => [
  lerp(a[0], b[0], u),
  lerp(a[1], b[1], u),
  lerp(a[2], b[2], u),
];
const lerpF = (a: Foot, b: Foot, u: number): Foot => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];

const unit = (v: V3): V3 => {
  const l = Math.hypot(...v) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};

/** Turns one direction into another along the arc between them, so a blade never shortens. */
export function arc(a: V3, b: V3, u: number): V3 {
  const p = unit(a);
  const q = unit(b);
  const c = Math.max(-1, Math.min(1, p[0] * q[0] + p[1] * q[1] + p[2] * q[2]));
  const w = Math.acos(c);
  if (w < 1e-3 || Math.PI - w < 1e-3) return unit(lerpV(p, q, u));
  const s = Math.sin(w);
  const i = Math.sin((1 - u) * w) / s;
  const j = Math.sin(u * w) / s;
  return [p[0] * i + q[0] * j, p[1] * i + q[1] * j, p[2] * i + q[2] * j];
}

/** Part of the way from one pose to another. */
export function mix(a: Pose, b: Pose, u: number): Pose {
  // A hand let go of the hilt leaves from it, and comes back to it.
  const rest = (p: Pose): V3 => p.palm ?? p.hilt;
  const palm = a.palm || b.palm ? lerpV(rest(a), rest(b), u) : null;
  return {
    hilt: lerpV(a.hilt, b.hilt, u),
    blade: arc(a.blade, b.blade, u),
    twist: lerp(a.twist, b.twist, u),
    lean: lerp(a.lean, b.lean, u),
    side: lerp(a.side, b.side, u),
    turn: lerp(a.turn, b.turn, u),
    drop: lerp(a.drop, b.drop, u),
    tuck: lerp(a.tuck, b.tuck, u),
    left: lerpF(a.left, b.left, u),
    right: lerpF(a.right, b.right, u),
    palm: u >= 1 && !b.palm ? null : palm,
  };
}

const smooth = (u: number) => u * u * (3 - 2 * u);

/** The keys of a move as whole poses: what a key leaves out carries over from the one before. */
const FULL = Object.fromEntries(
  Object.entries(KEYS).map(([id, keys]) => {
    let last = READY;
    return [
      id,
      keys.map(({ at, ...rest }) => {
        // Knees come up for the air and go down for the landing, never by carry-over.
        last = { ...last, tuck: 0, ...rest };
        return { at, pose: last };
      }),
    ];
  }),
) as Record<MoveId, { at: number; pose: Pose }[]>;

/**
 * The body `t` seconds from the moment the move lands (negative: before), coming out of `from`.
 * Loading eases in and out; from the load to the end of the cut it never slows, then it settles.
 */
export function movePose(id: MoveId, t: number, from: Pose): Pose {
  const keys = FULL[id];
  const move = MOVES[id];
  if (t <= keys[0].at) {
    const start = -move.hit;
    const span = keys[0].at - start;
    const u = span > 0 ? Math.max(0, Math.min(1, (t - start) / span)) : 1;
    return mix(from, keys[0].pose, smooth(u));
  }
  const last = keys[keys.length - 1];
  if (t >= last.at) {
    const end = move.time - move.hit;
    const u = Math.max(0, Math.min(1, (t - last.at) / Math.max(0.01, end - last.at)));
    const back = { ...READY, turn: last.pose.turn };
    return mix(last.pose, back, smooth(u));
  }
  let i = 0;
  while (t > keys[i + 1].at) i++;
  const u = (t - keys[i].at) / (keys[i + 1].at - keys[i].at);
  // Into the cut: gathers speed. Out of it: spends it.
  const eased = i === 0 ? u * u * 0.6 + u * 0.4 : i === keys.length - 2 ? 1 - (1 - u) ** 2 : u;
  return mix(keys[i].pose, keys[i + 1].pose, eased);
}

/** A push: the left hand draws back, then goes out with everything behind it. */
export const PUSH = { time: 0.52, out: 0.15 };
const PUSH_LOAD = pose({
  hilt: [0.38, 0.0, -0.05],
  blade: [0.5, -0.4, -0.76],
  twist: -0.6,
  lean: -0.08,
  drop: 0.2,
  palm: [-0.2, 0.4, 0.06],
  ...R_AHEAD,
});
const PUSH_OUT = pose({
  hilt: [0.42, 0.02, -0.16],
  blade: [0.55, -0.35, -0.76],
  twist: 0.75,
  lean: 0.3,
  drop: 0.26,
  palm: [-0.04, 0.5, 0.72],
  ...L_AHEAD,
});

export function pushPose(t: number, from: Pose): Pose {
  if (t < PUSH.out * 0.7) return mix(from, PUSH_LOAD, smooth(t / (PUSH.out * 0.7)));
  if (t < PUSH.out + 0.03)
    return mix(PUSH_LOAD, PUSH_OUT, (t - PUSH.out * 0.7) / (PUSH.out * 0.3 + 0.03));
  const hold = PUSH.time - 0.16;
  if (t < hold) return PUSH_OUT;
  return mix(PUSH_OUT, READY, smooth(Math.min(1, (t - hold) / 0.16)));
}

/** How a cut's plane is tipped: 0 flat, a quarter turn straight down (radians). */
export const TILT: Record<MoveId, number> = {
  cut1: -0.7,
  cut2: 0.05,
  cut3: 0.75,
  whirl: -0.15,
  dash: 0.12,
  fall: 1.45,
  wheel: 1.5,
  comet: 1.5,
  back: 0.2,
  finish: -0.65,
};
