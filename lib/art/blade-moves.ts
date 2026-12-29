/**
 * Light blade moves (docs/specs/drive-blade.md): how long each cut takes, when it lands, how far it
 * carries you, and the shape of the body through it. Pure: no three.js.
 *
 * Asked 2026-12-24: "lightsabers can have like a good feeling to the fights and a realistic feeling",
 * "front flips, back flips … even double front flips … then you can attack through it", "how to make
 * it flow, so check different times that you make it flow well".
 *
 * A cut is a run of keys: where the hilt is, where the blade points, how the body turns under it, with
 * one smooth curve drawn through them all. The blade never stops and never turns back on itself: out of
 * one cut it swings round behind you and that swing is the start of the next (asked 2026-12-25: "cool
 * transitions where he's like swinging his sword like left and right in between … continuous movement").
 * Left alone, a cut swings on round to ready: its last keys play while you already walk.
 */

import type { Manner } from './blade-gait';
import { LANCE_KEYS, LANCE_MOVES, type LanceMoveId } from './lance-keys';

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
  /** The right foot off the floor for a kick: right, up, ahead of the hips, and how much it is there (0..1). */
  kick?: Kick;
}
export type Kick = [number, number, number, number];

export type MoveId =
  | 'cut1'
  | 'cut2'
  | 'cut3'
  | 'rise'
  | 'whirl'
  | 'dash'
  | 'fall'
  | 'wheel'
  | 'comet'
  | 'back'
  | 'finish'
  /* Asked 2026-12-27: "more finishing moves, more kind of attacks, stylish attacks". */
  | 'spin'
  | 'lunge'
  | 'reap'
  | 'part'
  | 'round'
  | 'throw'
  | 'hammer'
  | 'pass'
  | 'lift'
  | 'vault'
  /* The great moves of the combos (blade-craft.ts), asked 2026-12-29: "super cool combos". */
  | 'moon'
  | 'moonfall'
  | 'cyclone'
  | 'quiet'
  /* Asked 2026-12-29: "a few simple buttons, but a very aesthetic, varied fighting experience". */
  | 'moulinet'
  | 'ghost'
  | 'crescent'
  | 'petal'
  | 'butterfly'
  /* Asked 2026-12-29: "a button … that does like special attacks or kicks or like cool stuff". */
  | 'kick'
  | 'roundhouse'
  | 'axe'
  | 'heel'
  | 'flykick'
  | LanceMoveId;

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
  /** Nearer than this the point is already past them (m). */
  inside?: number;
  /** A thrust: it is turned aside, never held. */
  point?: boolean;
  /**
   * Another way than straight at them: `away` from them, `round` to their side, `through` to behind
   * them, `over` their head, or not at all: `fling`, the blade goes alone and comes back.
   */
  path?: 'away' | 'round' | 'through' | 'over' | 'fling';
  /** Blows on the way to the last one (s). */
  early?: number[];
}

const GROUND = { gap: 1.9, reach: 3.1, arc: 1.15, breaks: false, spin: 0, burst: 0 };
const TAU = Math.PI * 2;

/**
 * A cut every 0.36 to 0.4 s while you chain, then one long, heavy whirl to end on. The blade goes all
 * the way round between two cuts: any faster and the eye loses it (see the spec's table).
 */
export const MOVES: Record<MoveId, Move> = {
  cut1: {
    ...GROUND,
    name: 'Falling cut',
    time: 0.62,
    hit: 0.2,
    chain: 0.36,
    carry: 2.2,
    damage: 12,
    poise: 14,
    knock: 2.2,
    stop: 0.055,
  },
  cut2: {
    ...GROUND,
    name: 'Answering cut',
    time: 0.62,
    hit: 0.2,
    chain: 0.36,
    carry: 1.8,
    damage: 12,
    poise: 14,
    knock: 2.2,
    stop: 0.055,
  },
  cut3: {
    ...GROUND,
    name: 'Level cut',
    time: 0.68,
    hit: 0.22,
    chain: 0.4,
    carry: 1.8,
    damage: 15,
    poise: 18,
    knock: 3,
    stop: 0.07,
  },
  rise: {
    ...GROUND,
    name: 'Rising cut',
    time: 0.6,
    hit: 0.2,
    chain: 0.36,
    carry: 1.8,
    damage: 13,
    poise: 16,
    knock: 2.6,
    stop: 0.06,
  },
  whirl: {
    ...GROUND,
    name: 'Whirl',
    time: 1.02,
    hit: 0.46,
    chain: 0.7,
    carry: 2.6,
    arc: Math.PI,
    damage: 25,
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
    time: 1.24,
    hit: 0.76,
    chain: 0.98,
    carry: 8,
    arc: 1.4,
    damage: 28,
    poise: 50,
    breaks: true,
    knock: 7,
    stop: 0.13,
    spin: Math.PI * 0.7,
  },
  comet: {
    ...GROUND,
    name: 'Comet',
    time: 1.4,
    hit: 0.82,
    chain: 1.12,
    carry: 9,
    arc: Math.PI,
    damage: 44,
    poise: 90,
    breaks: true,
    knock: 12,
    stop: 0.18,
    spin: Math.PI * 1.3,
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
  spin: {
    ...GROUND,
    name: 'Turnabout',
    time: 1.02,
    hit: 0.46,
    chain: 0.7,
    carry: 2.6,
    arc: Math.PI,
    damage: 25,
    poise: 36,
    knock: 8,
    stop: 0.12,
  },
  lunge: {
    ...GROUND,
    name: 'Lunge',
    time: 0.74,
    hit: 0.24,
    chain: 0.44,
    carry: 3.4,
    gap: 2.2,
    reach: 3.5,
    arc: 0.6,
    damage: 19,
    poise: 24,
    knock: 5,
    stop: 0.09,
  },
  reap: {
    ...GROUND,
    name: 'Reaping cut',
    time: 1.06,
    hit: 0.46,
    chain: 0.72,
    carry: 2.4,
    arc: Math.PI,
    damage: 23,
    poise: 30,
    knock: 6,
    stop: 0.12,
  },
  part: {
    ...GROUND,
    name: 'Parting cut',
    time: 0.8,
    hit: 0.24,
    chain: 0.5,
    carry: 2.6,
    reach: 3.8,
    damage: 13,
    poise: 16,
    knock: 5,
    stop: 0.07,
    path: 'away',
  },
  round: {
    ...GROUND,
    name: 'Side step',
    time: 0.78,
    hit: 0.32,
    chain: 0.48,
    carry: 4,
    arc: 1.4,
    damage: 17,
    poise: 24,
    knock: 4,
    stop: 0.08,
    path: 'round',
  },
  throw: {
    ...GROUND,
    name: 'Thrown blade',
    time: 1.02,
    hit: 0.42,
    chain: 0.86,
    carry: 0,
    reach: 9.5,
    arc: 0.24,
    damage: 24,
    poise: 34,
    knock: 6,
    stop: 0.08,
    path: 'fling',
  },
  hammer: {
    ...GROUND,
    name: 'Hammer',
    time: 1.3,
    hit: 0.52,
    chain: 0.95,
    carry: 3.4,
    damage: 30,
    poise: 60,
    breaks: true,
    knock: 10,
    stop: 0.16,
    burst: 4,
  },
  pass: {
    ...GROUND,
    name: 'Walk through',
    time: 1.7,
    hit: 0.78,
    chain: 1.5,
    carry: 9,
    gap: 2.3,
    reach: 3.4,
    arc: Math.PI,
    damage: 80,
    poise: 0,
    breaks: true,
    knock: 3,
    stop: 0.2,
    path: 'through',
  },
  lift: {
    ...GROUND,
    name: 'Raised',
    time: 1.75,
    hit: 1.05,
    chain: 1.6,
    carry: 9,
    damage: 80,
    poise: 0,
    breaks: true,
    knock: 11,
    stop: 0.2,
  },
  vault: {
    ...GROUND,
    name: 'Over the top',
    time: 1.45,
    hit: 0.82,
    chain: 1.3,
    carry: 9,
    gap: 2,
    arc: Math.PI,
    damage: 80,
    poise: 0,
    breaks: true,
    knock: 9,
    stop: 0.2,
    spin: TAU * 0.9,
    path: 'over',
  },
  moon: {
    ...GROUND,
    name: 'Moonrise',
    time: 0.62,
    hit: 0.22,
    chain: 0.5,
    carry: 2.6,
    arc: 1.4,
    damage: 14,
    poise: 24,
    breaks: true,
    knock: 0,
    stop: 0.1,
  },
  moonfall: {
    ...GROUND,
    name: 'Moonfall',
    time: 1.4,
    hit: 0.82,
    chain: 1.12,
    carry: 9,
    arc: Math.PI,
    damage: 28,
    poise: 44,
    breaks: true,
    knock: 12,
    stop: 0.2,
    spin: Math.PI * 1.3,
    burst: 5,
  },
  cyclone: {
    ...GROUND,
    name: 'Cyclone',
    time: 1.56,
    hit: 0.96,
    chain: 1.24,
    carry: 3.4,
    reach: 3.8,
    arc: Math.PI,
    damage: 24,
    poise: 40,
    knock: 11,
    stop: 0.16,
    early: [0.4, 0.68],
  },
  quiet: {
    ...GROUND,
    name: 'Silent cut',
    time: 1.7,
    hit: 0.94,
    chain: 1.4,
    carry: 9,
    gap: 2.3,
    reach: 3.6,
    arc: Math.PI,
    damage: 26,
    poise: 34,
    knock: 6,
    stop: 0.2,
    path: 'through',
    early: [0.62, 0.71, 0.8],
  },
  moulinet: {
    ...GROUND,
    name: 'Flourish',
    time: 0.98,
    hit: 0.5,
    chain: 0.66,
    carry: 2.2,
    damage: 10,
    poise: 13,
    knock: 2.4,
    stop: 0.06,
    early: [0.24],
  },
  ghost: {
    ...GROUND,
    name: 'Turned back',
    time: 1.12,
    hit: 0.46,
    chain: 0.7,
    carry: 2.4,
    arc: 1.6,
    damage: 13,
    poise: 14,
    knock: 3,
    stop: 0.09,
  },
  crescent: {
    ...GROUND,
    name: 'New moon',
    time: 0.94,
    hit: 0.4,
    chain: 0.6,
    carry: 2.4,
    damage: 13,
    poise: 14,
    knock: 3,
    stop: 0.09,
  },
  petal: {
    ...GROUND,
    name: 'Falling petal',
    time: 1.6,
    hit: 0.64,
    chain: 1.04,
    carry: 2.8,
    damage: 23,
    poise: 31,
    knock: 7,
    stop: 0.15,
  },
  butterfly: {
    ...GROUND,
    name: 'Butterfly',
    time: 1.5,
    hit: 0.7,
    chain: 1,
    carry: 3.4,
    arc: Math.PI,
    damage: 22,
    poise: 29,
    knock: 9,
    stop: 0.14,
    early: [0.42],
  },
  kick: {
    ...GROUND,
    name: 'Side kick',
    time: 0.96,
    hit: 0.36,
    chain: 0.7,
    carry: 4,
    gap: 1.35,
    reach: 2.5,
    damage: 26,
    poise: 70,
    breaks: true,
    knock: 14,
    stop: 0.18,
  },
  roundhouse: {
    ...GROUND,
    name: 'Roundhouse',
    time: 1.06,
    hit: 0.44,
    chain: 0.86,
    carry: 4,
    gap: 1.35,
    reach: 2.5,
    damage: 26,
    poise: 74,
    breaks: true,
    knock: 13,
    stop: 0.18,
  },
  axe: {
    ...GROUND,
    name: 'Axe kick',
    time: 1.0,
    hit: 0.5,
    chain: 0.8,
    carry: 4,
    gap: 1.35,
    reach: 2.5,
    damage: 30,
    poise: 90,
    breaks: true,
    knock: 9,
    stop: 0.2,
  },
  heel: {
    ...GROUND,
    name: 'Spinning back kick',
    time: 1.1,
    hit: 0.46,
    chain: 0.84,
    carry: 4,
    gap: 1.35,
    reach: 2.5,
    damage: 28,
    poise: 84,
    breaks: true,
    knock: 16,
    stop: 0.2,
  },
  flykick: {
    ...GROUND,
    name: 'Flying side kick',
    time: 1.1,
    hit: 0.6,
    chain: 0.9,
    carry: 16,
    gap: 1.35,
    reach: 2.5,
    damage: 30,
    poise: 90,
    breaks: true,
    knock: 17,
    stop: 0.2,
  },
  ...LANCE_MOVES,
};

/** A foot, not the blade: no guard is in its way, and it cuts nobody in two. */
const FEET = new Set<MoveId>(['kick', 'roundhouse', 'axe', 'heel', 'flykick']);
export const isKick = (id: MoveId) => FEET.has(id);

/** The ways to end somebody whose guard is broken; they take turns. */
export const FINISHERS: MoveId[] = ['finish', 'pass', 'lift', 'vault'];
export const isFinish = (id: MoveId) => FINISHERS.includes(id);
/** When you go through them, and the cut is made: they only fall once you stand behind them (s). */
export const PASSING = { from: 0.3, to: 0.48 };
/** The hand raises them, holds them there, and only then you go (s before the cut). */
export const RAISE = { up: 0.12, go: 0.62 };
/** The blade leaves the hand, and is back in it (s of the throw). */
export const FLIGHT = { out: 0.16, home: 0.8 };
/** Where a thrown blade is: 0 in the hand, 1 as far as it goes. */
export function flown(t: number): number {
  const { hit } = MOVES.throw;
  if (t <= FLIGHT.out || t >= FLIGHT.home) return 0;
  if (t < hit) return Math.sin((((t - FLIGHT.out) / (hit - FLIGHT.out)) * Math.PI) / 2);
  const u = (t - hit) / (FLIGHT.home - hit);
  return 1 - u * u * (3 - 2 * u);
}

/** The ground chain: press on and each cut follows from the last. */
export const CHAIN: MoveId[] = ['cut1', 'cut2', 'cut3', 'whirl'];
/** Every other time it goes another way: down, back up the same line, down again, and round. */
export const CHAIN_UP: MoveId[] = ['cut1', 'rise', 'cut1', 'whirl'];
/** The third ends the other way round, the back to them and the blade out of nowhere. */
export const CHAIN_TURN: MoveId[] = ['cut1', 'cut2', 'cut3', 'spin'];
/** The fourth goes in point first, then takes the legs. */
export const CHAIN_LOW: MoveId[] = ['cut1', 'cut2', 'lunge', 'reap'];
/** What the others string together: always these four, so that you can learn to read them. */
export const FOE_CHAINS = [CHAIN, CHAIN_UP, CHAIN_TURN, CHAIN_LOW];
/** Yours alone. Down, round the wrong way with the back to them, up off the floor, and falling on one knee. */
export const CHAIN_DANCE: MoveId[] = ['cut1', 'ghost', 'crescent', 'petal'];
/** The blade wheels on one side and the other, two cuts, and over in the air, lying flat. */
export const CHAIN_FLOURISH: MoveId[] = ['moulinet', 'cut1', 'cut2', 'butterfly'];
/** Up off the floor first, down, round, and the air again. */
export const CHAIN_MOON: MoveId[] = ['crescent', 'cut1', 'ghost', 'butterfly'];
export const CHAINS = [CHAIN, CHAIN_DANCE, CHAIN_FLOURISH, CHAIN_TURN, CHAIN_MOON, CHAIN_UP];
/** The chain a fighter is in: they take turns. */
export const chainOf = (time: number, yours = true) => {
  const all = yours ? CHAINS : FOE_CHAINS;
  return all[time % all.length];
};

/** A move that comes down out of the air. */
export const fromAir = (id: MoveId) =>
  id === 'fall' ||
  id === 'wheel' ||
  id === 'comet' ||
  id === 'moonfall' ||
  id === 'back' ||
  id === 'finish' ||
  id === 'vault' ||
  id === 'flykick' ||
  id === 'pounce';

/* ── Poses ─────────────────────────────────────────────────── */

const STAND: Pose = {
  hilt: [0.13, 0.2, 0.34],
  blade: [-0.2, 0.86, 0.46],
  twist: 0.34,
  lean: 0.12,
  side: 0,
  turn: 0,
  drop: 0.2,
  tuck: 0,
  left: [-0.15, 0.38],
  right: [0.24, -0.34],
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
/** Your strut: the blade over your right shoulder, in one hand. */
export const STRUT = pose({
  ...EASY,
  hilt: [0.33, 0.2, 0.24],
  blade: [0.28, 0.6, -0.75],
  palm: [-0.4, -0.06, 0.06],
});
/** Eclipse's prowl: the blade held away behind it, the other hand out to the side. */
export const PROWL = pose({
  ...EASY,
  hilt: [0.44, 0.08, -0.02],
  blade: [0.42, -0.42, -0.8],
  palm: [-0.48, 0.06, 0.04],
});
/** The cowboy's: both hands out by the hips, the blade low on the right like a holster. */
export const COWBOY = pose({
  ...EASY,
  hilt: [0.47, -0.03, 0.06],
  blade: [0.24, -0.62, 0.75],
  palm: [-0.5, -0.06, 0.05],
});
/** The loose one's: the blade hangs from the hand, and the other arm just hangs. */
export const LOOSE = pose({
  ...EASY,
  hilt: [0.42, -0.06, 0.1],
  blade: [0.32, -0.62, 0.36],
  palm: [-0.4, -0.2, 0.06],
});
/** Running with nobody near: the blade trails low behind on the right, the left arm swings. */
export const RUN = pose({
  hilt: [0.4, 0.02, -0.08],
  blade: [0.3, -0.34, -0.88],
  twist: 0.06,
  lean: 0.08,
  drop: 0.04,
  left: [-0.12, 0.04],
  right: [0.12, -0.04],
  palm: [-0.32, 0.0, 0.12],
});
/** Guard: the blade across the body, tip to the left. */
export const GUARD = pose({
  hilt: [0.26, 0.1, 0.42],
  blade: [-0.52, 0.84, 0.16],
  twist: 0.12,
  lean: 0.04,
  drop: 0.18,
});
const GUARD_LEFT = pose({
  hilt: [-0.24, 0.1, 0.42],
  blade: [0.52, 0.84, 0.16],
  twist: -0.3,
  lean: 0.04,
  drop: 0.18,
  ...{ left: [-0.2, -0.24] as Foot, right: [0.17, 0.3] as Foot },
});
const GUARD_LEVEL = pose({
  hilt: [-0.16, 0.04, 0.44],
  blade: [0.06, 0.99, 0.14],
  twist: -0.34,
  lean: 0.06,
  drop: 0.2,
});
const GUARD_HIGH = pose({
  hilt: [0.3, 0.6, 0.36],
  blade: [-0.97, 0.16, 0.18],
  twist: 0.1,
  lean: -0.06,
  drop: 0.3,
});
/** Leaving the floor: everything long, the push still in the toes. */
export const LAUNCH = pose({
  hilt: [0.1, 0.5, 0.32],
  blade: [0.04, 0.98, 0.16],
  twist: 0.1,
  lean: -0.06,
});
/** Out of a flip: opened long, the blade back over the head, looking for the floor. */
export const SPREAD = pose({
  hilt: [0.36, 0.66, 0.12],
  blade: [0.34, 0.7, -0.62],
  twist: 0.1,
  lean: -0.16,
  tuck: 0.12,
});
/** Down from a double flip: on one knee, the left hand on the floor, the blade swept out behind. */
export const LAND = pose({
  hilt: [0.44, 0.2, -0.1],
  blade: [0.72, 0.42, -0.55],
  twist: 0.42,
  lean: 0.78,
  drop: 0.9,
  left: [-0.22, 0.34],
  right: [0.28, -0.34],
  palm: [-0.16, -0.3, 0.44],
});
/** In the air, arms up and ready to cut. */
export const RISE = pose({
  hilt: [0.34, 0.6, 0.18],
  blade: [0.3, 0.9, -0.32],
  lean: 0.12,
  tuck: 0.55,
});
/**
 * Turning over, and each flip its own way. Once: long and open, one leg ahead and one behind, arms wide.
 * Twice: folded tight, the blade out to one side so it draws the circle. Three times: a ball, the blade
 * held flat against the turn in front of the shins, a wheel of light round him.
 */
export const LAYOUT = pose({
  hilt: [0.42, 0.56, 0.16],
  blade: [0.62, 0.74, -0.2],
  twist: 0.12,
  lean: -0.2,
  tuck: 0.2,
  palm: [-0.5, 0.52, 0.06],
  kick: [0.12, -0.2, 0.68, 1],
});
export const TUCKED = pose({
  hilt: [0.36, 0.14, 0.4],
  blade: [0.5, 0.3, 0.82],
  lean: 0.7,
  tuck: 1,
});
export const BALL = pose({
  hilt: [0.12, 0.08, 0.52],
  blade: [0.16, -0.72, 0.68],
  lean: 1.05,
  tuck: 1,
});
export const FLIPS = [LAYOUT, TUCKED, BALL];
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
/** Swinging in on each other up there: both blades out in front, to meet between the two. */
export const MEET = pose({
  hilt: [0.1, 0.44, 0.54],
  blade: [0.34, 0.8, 0.5],
  twist: -0.12,
  lean: 0.34,
  tuck: 0.42,
});
/** Two blades met in the air: the arms flung up and back, the chest after them, the legs left behind. */
export const FLUNG = pose({
  hilt: [0.44, 0.5, 0.0],
  blade: [0.66, 0.5, -0.56],
  twist: 0.45,
  lean: -0.72,
  side: 0.16,
  tuck: 0.28,
  palm: [-0.5, 0.6, 0.1],
});
/** Going over backwards out of it. */
export const TUMBLE = pose({
  hilt: [0.4, 0.2, 0.3],
  blade: [0.66, 0.3, 0.68],
  twist: 0.2,
  lean: 0.3,
  tuck: 0.92,
  palm: [-0.34, 0.1, 0.36],
});
/** Feet out for the floor. */
export const BRACE = pose({
  hilt: [0.44, 0.3, 0.0],
  blade: [0.74, 0.3, -0.58],
  twist: 0.4,
  lean: 0.34,
  tuck: 0.3,
  palm: [-0.4, 0.3, 0.3],
});
/** Sliding back to a stop: low and wide, a hand down on the floor, the blade out behind. */
export const SKID = pose({
  hilt: [0.46, 0.2, -0.08],
  blade: [0.8, 0.34, -0.48],
  twist: 0.5,
  lean: 0.7,
  drop: 0.72,
  left: [-0.3, 0.42],
  right: [0.34, -0.4],
  palm: [-0.2, -0.2, 0.46],
});

/**
 * Meeting in the air (`u` under 0), then thrown back through it, `u` of the way (0..1); `over`: it
 * turns right over on the way.
 */
export function blownPose(u: number, over: boolean): Pose {
  if (u < 0) return MEET;
  if (u < (over ? 0.3 : 0.6)) return FLUNG;
  return over && u < 0.68 ? TUMBLE : BRACE;
}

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
/**
 * Held poses, for the moments in between and from far off (asked 2026-12-26: "more like power pauses in
 * between the fights … when they're in the distance"). Yours are ready to begin; Eclipse's have all
 * the time in the world.
 */
export const POWER: Record<'you' | 'rival', Pose[]> = {
  you: [
    // The blade level over the head, its point on them; the other hand out after it.
    pose({
      hilt: [0.42, 0.72, -0.02],
      blade: [-0.12, 0.1, 1],
      twist: 0.75,
      lean: -0.04,
      side: 0.06,
      drop: 0.34,
      left: [-0.16, 0.56],
      right: [0.26, -0.46],
      palm: [-0.1, 0.46, 0.62],
    }),
    // Down on a bent knee, the blade swept low behind, the hand open in front of the face.
    pose({
      hilt: [0.46, 0.04, -0.18],
      blade: [0.62, -0.06, -0.78],
      twist: 0.7,
      lean: 0.4,
      drop: 0.62,
      left: [-0.2, 0.52],
      right: [0.36, -0.52],
      palm: [-0.2, 0.42, 0.5],
    }),
    // Upright, the blade held straight up at the shoulder in both hands.
    pose({
      hilt: [0.36, 0.42, 0.12],
      blade: [0.1, 0.99, -0.1],
      twist: 0.5,
      lean: -0.02,
      drop: 0.26,
      left: [-0.24, 0.4],
      right: [0.3, -0.38],
    }),
    // Side on, the arm and the blade one long line at them.
    pose({
      hilt: [0.22, 0.5, 0.6],
      blade: [-0.08, 0.06, 1],
      twist: -0.85,
      lean: 0.12,
      drop: 0.4,
      left: [-0.22, -0.52],
      right: [0.14, 0.5],
      palm: [-0.62, 0.52, -0.1],
    }),
  ],
  rival: [
    // Arms wide, the blade low at its side: come, then.
    pose({
      hilt: [0.6, 0.16, 0.06],
      blade: [0.62, -0.62, 0.48],
      twist: 0.02,
      lean: -0.14,
      drop: 0.04,
      left: [-0.24, 0.06],
      right: [0.24, -0.06],
      palm: [-0.62, 0.2, 0.1],
    }),
    // The blade level behind the shoulders, the hand held out to take you.
    pose({
      hilt: [0.46, 0.48, -0.12],
      blade: [0.9, 0.22, -0.36],
      twist: 0.62,
      lean: 0.1,
      drop: 0.3,
      left: [-0.18, 0.54],
      right: [0.28, -0.44],
      palm: [-0.16, 0.44, 0.64],
    }),
    // Crouched long and low like something about to spring.
    pose({
      hilt: [0.5, 0.3, -0.16],
      blade: [0.5, 0.62, -0.6],
      twist: 0.8,
      lean: 0.62,
      drop: 0.8,
      left: [-0.26, 0.6],
      right: [0.4, -0.6],
      palm: [-0.24, -0.02, 0.52],
    }),
    // Drawn up tall, the blade raised over the shoulder, pointing at the sky.
    pose({
      hilt: [0.44, 0.7, 0.04],
      blade: [0.36, 0.92, -0.14],
      twist: 0.36,
      lean: -0.1,
      drop: 0.06,
      left: [-0.14, 0.2],
      right: [0.18, -0.2],
      palm: [-0.4, -0.06, 0.16],
    }),
  ],
};
/** How long a pose is held before the blade goes round again (s). */
export const POWER_HOLD = 2.3;

/** Pose `n`, `t` seconds in: he sinks a little into it and breathes. */
export function powerPose(who: 'you' | 'rival', n: number, t: number): Pose {
  const p = POWER[who][n % POWER[who].length];
  const settle = 0.05 * (1 - Math.exp(-2.2 * t));
  const breath = Math.sin(t * 2.4) * 0.012;
  return {
    ...p,
    hilt: [p.hilt[0], p.hilt[1] + breath, p.hilt[2]],
    lean: p.lean + breath,
    drop: p.drop + settle,
  };
}

/** Two blades locked, everything behind it. */
export const LOCKED = pose({
  hilt: [0.1, 0.42, 0.44],
  blade: [0.46, 0.84, 0.16],
  twist: 0.06,
  lean: 0.36,
  side: 0.05,
  drop: 0.26,
  left: [-0.18, 0.4],
  right: [0.2, -0.58],
});
/** Winning it: up over the other one, all the weight behind the hands. */
export const PRESSING = pose({
  hilt: [0.08, 0.5, 0.52],
  blade: [0.4, 0.78, 0.42],
  twist: 0.16,
  lean: 0.56,
  side: 0.02,
  drop: 0.2,
  left: [-0.18, 0.52],
  right: [0.2, -0.66],
});
/** Losing it: bent back and down, the blade pushed in toward the face. */
export const YIELDING = pose({
  hilt: [0.12, 0.36, 0.3],
  blade: [0.5, 0.84, -0.12],
  twist: -0.12,
  lean: -0.14,
  side: 0.12,
  drop: 0.52,
  left: [-0.24, 0.3],
  right: [0.26, -0.52],
});

/** Two blades locked, won by `press` (-1..1): both strain, in surges and with a tremble. */
export function lockPose(press: number, t: number): Pose {
  const k = Math.max(-1, Math.min(1, press));
  const p = mix(LOCKED, k > 0 ? PRESSING : YIELDING, Math.abs(k));
  const heave = Math.sin(t * 7.3) * 0.5 + Math.sin(t * 11.9 + 1) * 0.5;
  const shake = Math.sin(t * 71) * 0.6 + Math.sin(t * 97 + 2) * 0.4;
  return {
    ...p,
    hilt: [p.hilt[0] + shake * 0.006, p.hilt[1] + shake * 0.004, p.hilt[2] + heave * 0.025],
    lean: p.lean + heave * 0.035 + shake * 0.004,
    twist: p.twist + heave * 0.05,
    drop: p.drop + heave * 0.02,
  };
}

export interface Key extends Partial<Pose> {
  /** When, as seconds before (-) or after (+) the blow lands; 'start' and 'end' are the ends. */
  at: number;
}

const L_AHEAD = { left: [-0.16, 0.46] as Foot, right: [0.2, -0.34] as Foot };
const R_AHEAD = { left: [-0.2, -0.32] as Foot, right: [0.16, 0.48] as Foot };

/** Ready, but for how far a turn has brought you round: that stays. */
const { turn: _, ...SETTLED } = READY;

/** Swinging on round to ready, once a cut is over: from the left, and from the right. */
const homeLeft = (at: number): Key[] => [
  { at, hilt: [-0.24, 0.38, 0.18], blade: [-0.45, 0.62, -0.62], twist: -0.55, drop: 0.12 },
  { at: at + 0.13, hilt: [-0.04, 0.34, 0.34], blade: [-0.24, 0.96, 0.12], twist: -0.1, ...R_AHEAD },
  { at: at + 0.32, ...SETTLED },
];
const homeRight = (at: number): Key[] => [
  { at, hilt: [0.32, 0.38, 0.16], blade: [0.5, 0.6, -0.6], twist: 0.7, drop: 0.12 },
  { at: at + 0.13, hilt: [0.18, 0.32, 0.34], blade: [0.12, 0.98, 0.1], twist: 0.35, ...L_AHEAD },
  { at: at + 0.32, ...SETTLED },
];
/** Out of a cut that ended low in front: scooped back on the right, and round. */
const homeLow = (at: number): Key[] => [
  { at, hilt: [0.28, 0.02, 0.28], blade: [0.62, -0.72, -0.1], twist: 0.6, lean: 0.24, drop: 0.24 },
  { at: at + 0.12, hilt: [0.36, 0.14, 0.14], blade: [0.6, -0.1, -0.78], twist: 0.8, lean: 0.12 },
  ...homeRight(at + 0.25),
];

/** Each move's keys, timed from the moment it lands. */
const OWN: Record<
  Exclude<MoveId, 'moon' | 'moonfall' | 'cyclone' | 'quiet' | KickId | FlowId>,
  Key[]
> = {
  // Down from the right shoulder to the left hip, and on round behind the left.
  cut1: [
    { at: -0.2, hilt: [0.22, 0.4, 0.26], blade: [0.2, 0.95, -0.05], twist: 0.4, drop: 0.12 },
    { at: -0.1, hilt: [0.3, 0.64, 0.08], blade: [0.42, 0.6, -0.68], twist: 0.72, lean: -0.02 },
    { at: -0.035, hilt: [0.2, 0.6, 0.34], blade: [0.28, 0.9, 0.34], twist: 0.35, lean: 0.12 },
    {
      at: 0,
      hilt: [0.02, 0.4, 0.55],
      blade: [-0.05, 0.2, 1],
      twist: -0.1,
      lean: 0.26,
      drop: 0.2,
      ...R_AHEAD,
    },
    {
      at: 0.045,
      hilt: [-0.2, 0.12, 0.44],
      blade: [-0.55, -0.56, 0.6],
      twist: -0.55,
      lean: 0.3,
      drop: 0.23,
    },
    { at: 0.1, hilt: [-0.32, 0.06, 0.26], blade: [-0.8, -0.52, -0.15], twist: -0.8, lean: 0.26 },
    {
      at: 0.16,
      hilt: [-0.32, 0.16, 0.14],
      blade: [-0.72, -0.05, -0.7],
      twist: -0.85,
      lean: 0.18,
      drop: 0.18,
    },
    ...homeLeft(0.27),
  ],
  // Up behind the left shoulder and down across to the right hip.
  cut2: [
    {
      at: -0.2,
      hilt: [-0.32, 0.16, 0.14],
      blade: [-0.72, -0.05, -0.7],
      twist: -0.85,
      lean: 0.18,
      drop: 0.18,
      ...R_AHEAD,
    },
    { at: -0.1, hilt: [-0.26, 0.54, 0.12], blade: [-0.48, 0.58, -0.66], twist: -0.75, lean: 0.02 },
    { at: -0.035, hilt: [-0.18, 0.58, 0.35], blade: [-0.3, 0.9, 0.32], twist: -0.35, lean: 0.12 },
    {
      at: 0,
      hilt: [0, 0.4, 0.55],
      blade: [0.05, 0.2, 1],
      twist: 0.05,
      lean: 0.26,
      drop: 0.2,
      ...L_AHEAD,
    },
    {
      at: 0.045,
      hilt: [0.22, 0.14, 0.44],
      blade: [0.55, -0.56, 0.6],
      twist: 0.5,
      lean: 0.28,
      drop: 0.23,
    },
    { at: 0.1, hilt: [0.35, 0.06, 0.26], blade: [0.8, -0.52, -0.15], twist: 0.85, lean: 0.24 },
    {
      at: 0.16,
      hilt: [0.37, 0.14, 0.13],
      blade: [0.74, -0.08, -0.68],
      twist: 0.95,
      lean: 0.16,
      drop: 0.18,
    },
    ...homeRight(0.27),
  ],
  // The first cut taken back: scooped low on the left and up through them to the right.
  rise: [
    {
      at: -0.2,
      hilt: [-0.32, 0.16, 0.14],
      blade: [-0.72, -0.05, -0.7],
      twist: -0.85,
      lean: 0.18,
      drop: 0.2,
      ...R_AHEAD,
    },
    { at: -0.1, hilt: [-0.3, 0, 0.18], blade: [-0.6, -0.72, -0.34], twist: -0.75, drop: 0.38 },
    { at: -0.035, hilt: [-0.17, 0.04, 0.42], blade: [-0.4, -0.62, 0.66], twist: -0.4, lean: 0.24 },
    {
      at: 0,
      hilt: [0.02, 0.24, 0.56],
      blade: [0.02, 0.02, 1],
      twist: 0.05,
      lean: 0.16,
      drop: 0.22,
      ...L_AHEAD,
    },
    { at: 0.045, hilt: [0.2, 0.46, 0.46], blade: [0.48, 0.58, 0.66], twist: 0.5, lean: 0.04 },
    { at: 0.1, hilt: [0.3, 0.58, 0.28], blade: [0.5, 0.86, 0.04], twist: 0.75, lean: -0.04 },
    {
      at: 0.16,
      hilt: [0.24, 0.45, 0.22],
      blade: [0.26, 0.94, -0.2],
      twist: 0.55,
      lean: 0.02,
      drop: 0.12,
    },
    { at: 0.38, ...SETTLED },
  ],
  // Level, from behind the right, everything turning to the left behind it.
  cut3: [
    {
      at: -0.22,
      hilt: [0.37, 0.14, 0.13],
      blade: [0.74, -0.08, -0.68],
      twist: 0.95,
      lean: 0.16,
      drop: 0.18,
      ...L_AHEAD,
    },
    { at: -0.12, hilt: [0.38, 0.36, 0.08], blade: [0.62, 0.26, -0.76], twist: 1.05, lean: 0.1 },
    { at: -0.04, hilt: [0.32, 0.38, 0.32], blade: [0.86, 0.14, 0.35], twist: 0.6, lean: 0.14 },
    {
      at: 0,
      hilt: [0.05, 0.36, 0.56],
      blade: [0.12, 0.05, 1],
      twist: 0.02,
      lean: 0.2,
      drop: 0.22,
      ...R_AHEAD,
    },
    { at: 0.045, hilt: [-0.22, 0.33, 0.44], blade: [-0.8, 0, 0.52], twist: -0.6, lean: 0.18 },
    { at: 0.1, hilt: [-0.35, 0.3, 0.22], blade: [-0.95, 0, -0.25], twist: -0.95, lean: 0.14 },
    {
      at: 0.18,
      hilt: [-0.34, 0.28, 0.12],
      blade: [-0.62, 0.08, -0.78],
      twist: -1.05,
      lean: 0.1,
      drop: 0.16,
    },
    ...homeLeft(0.31),
  ],
  // The turn goes on: once right round on the spot, and the blade comes through last and heaviest.
  whirl: [
    {
      at: -0.46,
      hilt: [-0.34, 0.28, 0.12],
      blade: [-0.62, 0.08, -0.78],
      twist: -1.05,
      lean: 0.1,
      drop: 0.16,
      turn: 0,
      ...R_AHEAD,
    },
    {
      at: -0.29,
      hilt: [0.02, 0.62, 0.42],
      blade: [-0.12, 0.98, 0.14],
      twist: -0.3,
      turn: -Math.PI * 0.42,
      drop: 0.1,
      left: [-0.16, 0.12],
      right: [0.18, -0.12],
    },
    {
      at: -0.15,
      hilt: [0.36, 0.42, 0.18],
      blade: [0.86, 0.3, -0.4],
      twist: 0.65,
      turn: -Math.PI * 1.2,
      drop: 0.2,
      left: [-0.18, -0.1],
      right: [0.2, 0.14],
    },
    {
      at: -0.045,
      hilt: [0.32, 0.36, 0.34],
      blade: [0.9, 0.08, 0.36],
      twist: 0.55,
      turn: -Math.PI * 1.82,
      lean: 0.2,
      drop: 0.26,
      ...L_AHEAD,
    },
    {
      at: 0,
      hilt: [0.04, 0.32, 0.56],
      blade: [0.1, -0.03, 1],
      twist: 0,
      turn: -TAU * 0.985,
      lean: 0.28,
      drop: 0.28,
      ...R_AHEAD,
    },
    {
      at: 0.055,
      hilt: [-0.25, 0.18, 0.42],
      blade: [-0.84, -0.28, 0.4],
      twist: -0.7,
      turn: -TAU,
      lean: 0.32,
      drop: 0.32,
    },
    { at: 0.12, hilt: [-0.35, 0.1, 0.22], blade: [-0.88, -0.36, -0.3], twist: -0.95, lean: 0.28 },
    { at: 0.24, hilt: [-0.34, 0.14, 0.13], blade: [-0.68, -0.12, -0.72], twist: -1, lean: 0.18 },
    ...homeLeft(0.38),
  ],
  // Low and fast, the blade trailing, then through and on round.
  dash: [
    {
      at: -0.25,
      hilt: [0.3, 0.2, 0.2],
      blade: [0.5, 0.4, -0.5],
      twist: 0.6,
      lean: 0.24,
      drop: 0.2,
    },
    {
      at: -0.15,
      hilt: [0.36, 0.1, 0.06],
      blade: [0.5, -0.12, -0.86],
      twist: 1,
      lean: 0.46,
      drop: 0.3,
      ...L_AHEAD,
    },
    { at: -0.045, hilt: [0.33, 0.18, 0.32], blade: [0.88, -0.05, 0.3], twist: 0.6, lean: 0.48 },
    {
      at: 0,
      hilt: [0.04, 0.32, 0.57],
      blade: [0.05, 0.06, 1],
      twist: -0.05,
      lean: 0.42,
      drop: 0.28,
      ...R_AHEAD,
    },
    { at: 0.045, hilt: [-0.22, 0.34, 0.43], blade: [-0.8, 0.15, 0.5], twist: -0.6, lean: 0.36 },
    { at: 0.11, hilt: [-0.35, 0.34, 0.2], blade: [-0.92, 0.18, -0.3], twist: -1, lean: 0.24 },
    {
      at: 0.19,
      hilt: [-0.33, 0.34, 0.12],
      blade: [-0.62, 0.24, -0.74],
      twist: -1.05,
      lean: 0.16,
      drop: 0.18,
    },
    ...homeLeft(0.32),
  ],
  // Straight down out of a jump.
  fall: [
    { at: -0.32, hilt: [0.34, 0.6, 0.18], blade: [0.3, 0.9, -0.32], lean: 0, tuck: 0.6 },
    { at: -0.18, hilt: [0.36, 0.76, 0.02], blade: [0.3, 0.42, -0.86], lean: -0.24, tuck: 0.7 },
    { at: -0.05, hilt: [0.2, 0.74, 0.36], blade: [0.2, 0.93, 0.3], lean: 0.15, tuck: 0.35 },
    {
      at: 0,
      hilt: [0, 0.32, 0.56],
      blade: [0, -0.02, 1],
      twist: 0,
      lean: 0.46,
      drop: 0.36,
      ...R_AHEAD,
    },
    { at: 0.05, hilt: [-0.04, 0.04, 0.46], blade: [-0.05, -0.5, 0.86], lean: 0.55, drop: 0.44 },
    { at: 0.17, hilt: [0.02, 0.0, 0.42], blade: [0.08, -0.55, 0.82], lean: 0.46, drop: 0.38 },
    ...homeLow(0.29),
  ],
  // Asked 2026-12-29: "a bit more clean … a bit more fluid", not "narrow" and "condensed". One leg leads and
  // the other trails, the arms are wide, and the body's own turn brings the blade over the top.
  wheel: [
    { at: -0.76, ...LAYOUT },
    {
      at: -0.44,
      hilt: [0.4, 0.64, 0.12],
      blade: [0.44, 0.86, -0.3],
      lean: 0.04,
      tuck: 0.34,
      kick: [0.12, -0.24, 0.6, 1],
    },
    {
      at: -0.2,
      hilt: [0.26, 0.78, 0.14],
      blade: [0.2, 0.92, -0.42],
      lean: -0.1,
      tuck: 0.4,
      palm: null,
      kick: [0.1, -0.4, 0.55, 1],
    },
    { at: -0.07, hilt: [0.12, 0.72, 0.36], blade: [0.1, 0.95, 0.28], lean: 0.12, tuck: 0.3 },
    {
      at: 0,
      hilt: [0, 0.34, 0.56],
      blade: [0, 0.02, 1],
      twist: 0,
      lean: 0.45,
      drop: 0.36,
      ...L_AHEAD,
    },
    { at: 0.07, hilt: [0.02, 0.02, 0.46], blade: [0, -0.55, 0.84], lean: 0.6, drop: 0.5 },
    { at: 0.27, hilt: [0.04, 0.0, 0.42], blade: [0.08, -0.55, 0.82], lean: 0.5, drop: 0.44 },
    ...homeLow(0.42),
  ],
  // Twice round: folded, then long over the top of it.
  comet: [
    { at: -0.82, hilt: [0.36, 0.2, 0.4], blade: [0.5, 0.36, 0.8], lean: 0.5, tuck: 0.95 },
    { at: -0.6, hilt: [0.38, 0.4, 0.34], blade: [0.52, 0.66, 0.5], lean: 0.34, tuck: 0.85 },
    {
      at: -0.26,
      hilt: [0.28, 0.76, 0.16],
      blade: [0.22, 0.92, -0.4],
      lean: -0.1,
      tuck: 0.45,
      kick: [0.1, -0.36, 0.55, 1],
    },
    { at: -0.08, hilt: [0.12, 0.72, 0.36], blade: [0.1, 0.95, 0.24], lean: 0.12, tuck: 0.35 },
    {
      at: 0,
      hilt: [0, 0.32, 0.55],
      blade: [0, -0.05, 1],
      twist: 0,
      lean: 0.5,
      drop: 0.44,
      left: [-0.24, 0.42],
      right: [0.22, -0.42],
    },
    { at: 0.06, hilt: [0, -0.04, 0.42], blade: [0, -0.66, 0.76], lean: 0.7, drop: 0.54 },
    { at: 0.34, hilt: [0.02, -0.04, 0.4], blade: [0.05, -0.64, 0.78], lean: 0.6, drop: 0.5 },
    ...homeLow(0.5),
  ],
  // Lands from a back flip and shoots straight back in, point first.
  back: [
    { at: -0.36, hilt: [0.24, 0.2, 0.24], blade: [0.3, 0.4, 0.85], twist: 0.4, tuck: 0.5 },
    {
      at: -0.2,
      hilt: [0.32, 0.3, 0.04],
      blade: [0.12, 0.05, 1],
      twist: 0.9,
      lean: 0.2,
      drop: 0.4,
      ...L_AHEAD,
    },
    { at: -0.06, hilt: [0.28, 0.32, 0.16], blade: [0.06, 0.02, 1], twist: 0.6, lean: 0.42 },
    {
      at: 0,
      hilt: [0.06, 0.4, 0.58],
      blade: [0, 0.02, 1],
      twist: -0.4,
      lean: 0.48,
      drop: 0.32,
      ...R_AHEAD,
    },
    { at: 0.08, hilt: [0.02, 0.4, 0.56], blade: [0.02, 0.04, 1], twist: -0.45, lean: 0.46 },
    { at: 0.17, hilt: [0.3, 0.3, 0.36], blade: [0.86, 0.1, 0.4], twist: 0.4, lean: 0.24 },
    { at: 0.25, hilt: [0.36, 0.26, 0.14], blade: [0.75, 0, -0.66], twist: 0.95, lean: 0.14 },
    ...homeRight(0.37),
  ],
  finish: [
    { at: -0.7, hilt: [0.36, 0.2, 0.4], blade: [0.5, 0.36, 0.8], lean: 0.5, tuck: 1 },
    { at: -0.52, hilt: [0.36, 0.36, 0.36], blade: [0.48, 0.66, 0.56], lean: 0.5, tuck: 1 },
    { at: -0.15, hilt: [0.38, 0.7, 0.12], blade: [0.44, 0.8, -0.36], twist: 0.6, tuck: 0.8 },
    { at: -0.04, hilt: [0.26, 0.62, 0.38], blade: [0.3, 0.9, 0.34], twist: 0.35, tuck: 0.3 },
    {
      at: 0,
      hilt: [0.02, 0.36, 0.56],
      blade: [-0.08, 0.1, 1],
      twist: -0.05,
      lean: 0.42,
      drop: 0.34,
      ...R_AHEAD,
    },
    { at: 0.05, hilt: [-0.22, 0.06, 0.42], blade: [-0.62, -0.55, 0.55], twist: -0.65, drop: 0.42 },
    { at: 0.12, hilt: [-0.34, 0.02, 0.22], blade: [-0.85, -0.45, -0.25], twist: -0.95, lean: 0.4 },
    { at: 0.45, hilt: [-0.35, 0.05, 0.15], blade: [-0.8, -0.3, -0.5], twist: -1, lean: 0.3 },
    ...homeLeft(0.62),
  ],
  // The whirl the other way: the back to them for a moment, and the blade comes round from the left.
  spin: [
    {
      at: -0.46,
      hilt: [-0.34, 0.28, 0.12],
      blade: [-0.62, 0.08, -0.78],
      twist: -1.05,
      lean: 0.1,
      drop: 0.16,
      turn: 0,
      ...R_AHEAD,
    },
    {
      at: -0.3,
      hilt: [-0.16, 0.5, 0.38],
      blade: [-0.42, 0.86, 0.1],
      twist: -0.5,
      turn: Math.PI * 0.45,
      drop: 0.12,
      left: [-0.16, 0.12],
      right: [0.18, -0.12],
    },
    {
      at: -0.15,
      hilt: [-0.3, 0.4, 0.2],
      blade: [-0.88, 0.32, -0.3],
      twist: -0.8,
      turn: Math.PI * 1.2,
      drop: 0.22,
      left: [-0.18, 0.12],
      right: [0.2, -0.1],
    },
    {
      at: -0.045,
      hilt: [-0.28, 0.36, 0.36],
      blade: [-0.9, 0.12, 0.38],
      twist: -0.55,
      turn: Math.PI * 1.82,
      lean: 0.2,
      drop: 0.26,
      ...R_AHEAD,
    },
    {
      at: 0,
      hilt: [0, 0.34, 0.56],
      blade: [-0.05, 0.04, 1],
      twist: 0,
      turn: TAU * 0.985,
      lean: 0.26,
      drop: 0.28,
      ...L_AHEAD,
    },
    {
      at: 0.055,
      hilt: [0.25, 0.4, 0.42],
      blade: [0.84, 0.28, 0.4],
      twist: 0.7,
      turn: TAU,
      lean: 0.2,
      drop: 0.24,
    },
    { at: 0.12, hilt: [0.36, 0.4, 0.24], blade: [0.9, 0.3, -0.25], twist: 0.95, lean: 0.12 },
    { at: 0.24, hilt: [0.36, 0.34, 0.14], blade: [0.66, 0.2, -0.72], twist: 1, lean: 0.08 },
    ...homeRight(0.38),
  ],
  // Point first, one arm and the blade one line, the other hand thrown out behind.
  lunge: [
    {
      at: -0.24,
      hilt: [0.37, 0.14, 0.13],
      blade: [0.74, -0.08, -0.68],
      twist: 0.95,
      lean: 0.12,
      drop: 0.2,
      ...L_AHEAD,
    },
    { at: -0.15, hilt: [0.4, 0.28, 0.0], blade: [0.72, 0.1, 0.4], twist: 1.05, lean: 0.06 },
    { at: -0.07, hilt: [0.32, 0.34, 0.14], blade: [0.12, 0.05, 1], twist: 0.8, lean: 0.2 },
    {
      at: 0,
      hilt: [0.1, 0.44, 0.62],
      blade: [0, 0.03, 1],
      twist: -0.5,
      lean: 0.44,
      drop: 0.42,
      left: [-0.24, -0.62],
      right: [0.14, 0.6],
      palm: [-0.52, 0.34, -0.3],
    },
    { at: 0.08, hilt: [0.1, 0.44, 0.64], blade: [0.01, 0.05, 1], twist: -0.55, lean: 0.46 },
    {
      at: 0.17,
      hilt: [0.3, 0.32, 0.4],
      blade: [0.84, 0.2, 0.5],
      twist: 0.3,
      lean: 0.26,
      drop: 0.28,
      palm: null,
    },
    {
      at: 0.24,
      hilt: [0.38, 0.24, 0.16],
      blade: [0.8, 0, -0.6],
      twist: 0.95,
      lean: 0.16,
      drop: 0.22,
      ...L_AHEAD,
    },
    ...homeRight(0.36),
  ],
  // Down to the floor and once round on the bent leg, the blade out long and low.
  reap: [
    {
      at: -0.46,
      hilt: [0.37, 0.14, 0.13],
      blade: [0.74, -0.08, -0.68],
      twist: 0.95,
      lean: 0.16,
      drop: 0.2,
      turn: 0,
      ...L_AHEAD,
    },
    {
      at: -0.3,
      hilt: [0.36, 0.1, 0.2],
      blade: [0.88, -0.1, -0.4],
      twist: 0.7,
      turn: -Math.PI * 0.35,
      lean: 0.44,
      drop: 0.62,
      left: [-0.2, 0.16],
      right: [0.24, -0.14],
      palm: [-0.42, 0.14, 0.2],
    },
    {
      at: -0.15,
      hilt: [0.4, 0.05, 0.24],
      blade: [0.96, -0.16, -0.1],
      twist: 0.6,
      turn: -Math.PI * 1.15,
      lean: 0.56,
      drop: 0.84,
      left: [-0.22, 0.3],
      right: [0.4, -0.3],
      palm: [-0.4, -0.04, 0.3],
    },
    {
      at: -0.045,
      hilt: [0.36, 0.06, 0.38],
      blade: [0.86, -0.14, 0.46],
      twist: 0.4,
      turn: -Math.PI * 1.8,
      lean: 0.58,
      drop: 0.86,
    },
    {
      at: 0,
      hilt: [0.12, 0.08, 0.56],
      blade: [0.12, -0.16, 1],
      twist: 0,
      turn: -TAU * 0.98,
      lean: 0.56,
      drop: 0.84,
      left: [-0.24, 0.44],
      right: [0.42, -0.4],
    },
    {
      at: 0.06,
      hilt: [-0.18, 0.1, 0.46],
      blade: [-0.82, -0.1, 0.5],
      twist: -0.6,
      turn: -TAU,
      lean: 0.5,
      drop: 0.76,
      palm: null,
    },
    { at: 0.14, hilt: [-0.34, 0.16, 0.24], blade: [-0.95, 0.1, -0.2], twist: -0.95, drop: 0.55 },
    {
      at: 0.26,
      hilt: [-0.34, 0.24, 0.13],
      blade: [-0.66, 0.2, -0.72],
      twist: -1,
      lean: 0.16,
      drop: 0.28,
    },
    ...homeLeft(0.4),
  ],
  // Going: a last cut thrown across them on the way out, and the blade carried on round.
  part: [
    {
      at: -0.24,
      hilt: [0.34, 0.34, 0.12],
      blade: [0.6, 0.4, -0.7],
      twist: 0.9,
      lean: 0.06,
      drop: 0.2,
      ...R_AHEAD,
    },
    { at: -0.12, hilt: [0.36, 0.5, 0.14], blade: [0.7, 0.62, -0.36], twist: 0.95, lean: 0 },
    { at: -0.04, hilt: [0.28, 0.44, 0.4], blade: [0.76, 0.3, 0.55], twist: 0.5, lean: 0.12 },
    {
      at: 0,
      hilt: [0.1, 0.36, 0.6],
      blade: [0.16, 0, 1],
      twist: 0,
      lean: 0.3,
      drop: 0.3,
      left: [-0.2, 0.52],
      right: [0.2, -0.42],
      palm: [-0.5, 0.3, -0.1],
    },
    { at: 0.05, hilt: [-0.16, 0.24, 0.52], blade: [-0.8, -0.2, 0.56], twist: -0.45, lean: 0.2 },
    { at: 0.12, hilt: [-0.3, 0.2, 0.3], blade: [-0.92, -0.24, -0.26], twist: -0.85, lean: 0.06 },
    {
      at: 0.24,
      hilt: [-0.26, 0.26, 0.16],
      blade: [-0.6, 0.1, -0.78],
      twist: -0.9,
      lean: -0.06,
      drop: 0.18,
      palm: null,
    },
    ...homeLeft(0.38),
  ],
  // Round to their side in one long step, the blade held back and then through them from there.
  round: [
    {
      at: -0.32,
      hilt: [0.3, 0.2, 0.2],
      blade: [0.5, 0.4, -0.5],
      twist: 0.6,
      lean: 0.16,
      drop: 0.24,
      ...R_AHEAD,
    },
    {
      at: -0.18,
      hilt: [0.4, 0.2, -0.02],
      blade: [0.62, 0, -0.78],
      twist: 1.1,
      lean: 0.3,
      side: 0.24,
      drop: 0.42,
      left: [-0.36, 0.1],
      right: [0.3, 0.1],
    },
    { at: -0.05, hilt: [0.34, 0.26, 0.32], blade: [0.9, 0.06, 0.3], twist: 0.6, side: 0.12 },
    {
      at: 0,
      hilt: [0.06, 0.32, 0.57],
      blade: [0.08, 0.03, 1],
      twist: 0,
      lean: 0.3,
      side: 0,
      drop: 0.28,
      ...L_AHEAD,
    },
    { at: 0.045, hilt: [-0.2, 0.36, 0.44], blade: [-0.78, 0.2, 0.52], twist: -0.6, lean: 0.24 },
    { at: 0.11, hilt: [-0.34, 0.38, 0.22], blade: [-0.9, 0.26, -0.3], twist: -0.95, lean: 0.16 },
    { at: 0.2, hilt: [-0.33, 0.34, 0.13], blade: [-0.62, 0.2, -0.76], twist: -1, drop: 0.18 },
    ...homeLeft(0.33),
  ],
  // Side-arm and let go. The hand stays out for it, and it comes home into the palm.
  throw: [
    { at: -0.42, hilt: [0.38, 0.0, -0.05], blade: [0.5, -0.4, -0.76], twist: 0.5, drop: 0.2 },
    {
      at: -0.33,
      hilt: [0.46, 0.34, -0.12],
      blade: [0.8, 0.2, -0.5],
      twist: 1.05,
      lean: 0.02,
      drop: 0.26,
      palm: [-0.2, 0.42, 0.5],
      ...L_AHEAD,
    },
    {
      at: -0.26,
      hilt: [0.36, 0.4, 0.4],
      blade: [0.6, 0.08, 0.8],
      twist: 0.2,
      lean: 0.24,
      drop: 0.3,
      palm: [-0.44, 0.3, 0.1],
      ...R_AHEAD,
    },
    { at: -0.18, hilt: [0.2, 0.44, 0.58], blade: [0.3, 0.1, 0.95], twist: -0.35, lean: 0.34 },
    { at: 0.2, hilt: [0.24, 0.46, 0.54], blade: [0.5, 0.2, 0.84], twist: -0.3, lean: 0.24 },
    { at: 0.38, hilt: [0.34, 0.46, 0.4], blade: [0.7, 0.4, 0.5], twist: 0.2, lean: 0.04 },
    {
      at: 0.46,
      hilt: [0.4, 0.34, 0.16],
      blade: [0.7, 0.5, -0.5],
      twist: 0.8,
      drop: 0.16,
      palm: null,
    },
    ...homeRight(0.58),
  ],
  // Both hands, all the way up and back, and down into the floor.
  hammer: [
    { at: -0.52, hilt: [0.2, 0.3, 0.3], blade: [0.2, 0.9, 0.2], twist: 0.3, drop: 0.1 },
    {
      at: -0.34,
      hilt: [0.26, 0.74, 0.02],
      blade: [0.24, 0.5, -0.84],
      twist: 0.4,
      lean: -0.26,
      drop: 0.04,
      left: [-0.16, 0.5],
      right: [0.2, -0.3],
    },
    { at: -0.14, hilt: [0.26, 0.78, 0.0], blade: [0.24, 0.36, -0.9], twist: 0.35, lean: -0.32 },
    { at: -0.045, hilt: [0.18, 0.72, 0.36], blade: [0.16, 0.94, 0.3], twist: 0.15, lean: 0.14 },
    {
      at: 0,
      hilt: [0, 0.32, 0.56],
      blade: [0, 0, 1],
      twist: 0,
      lean: 0.5,
      drop: 0.4,
      left: [-0.24, 0.56],
      right: [0.24, -0.46],
    },
    { at: 0.05, hilt: [-0.02, 0.0, 0.44], blade: [0, -0.6, 0.8], lean: 0.66, drop: 0.5 },
    { at: 0.36, hilt: [0.02, -0.02, 0.42], blade: [0.05, -0.58, 0.8], lean: 0.58, drop: 0.46 },
    ...homeLow(0.5),
  ],
  // One stride through them, too fast to see. Then he stands with his back to them, and they fall.
  pass: [
    { at: -0.78, hilt: [0.2, 0.2, 0.3], blade: [0.2, 0.7, 0.5], twist: 0.3, drop: 0.2 },
    {
      at: -0.6,
      hilt: [0.36, 0.06, -0.06],
      blade: [0.4, -0.14, -0.9],
      twist: 1.05,
      lean: 0.5,
      drop: 0.5,
      ...L_AHEAD,
    },
    { at: -0.48, hilt: [0.36, 0.1, 0.0], blade: [0.56, -0.08, -0.82], twist: 1.1, lean: 0.56 },
    {
      at: -0.4,
      hilt: [0.16, 0.26, 0.54],
      blade: [0.5, 0.02, 0.86],
      twist: 0.2,
      lean: 0.44,
      drop: 0.4,
      ...R_AHEAD,
    },
    {
      at: -0.33,
      hilt: [-0.2, 0.3, 0.44],
      blade: [-0.86, 0.1, 0.42],
      twist: -0.7,
      lean: 0.32,
      drop: 0.44,
    },
    {
      at: -0.24,
      hilt: [0.1, 0.42, 0.56],
      blade: [-0.3, 0.6, 0.72],
      twist: -0.4,
      lean: 0.2,
      drop: 0.5,
      left: [-0.24, -0.5],
      right: [0.18, 0.56],
    },
    // Down and out to the side in one hand, and quite still.
    {
      at: -0.1,
      hilt: [0.48, 0.14, 0.22],
      blade: [0.74, -0.5, 0.42],
      twist: 0.12,
      lean: 0.16,
      drop: 0.5,
      palm: [-0.4, 0.06, 0.12],
    },
    { at: 0.5, hilt: [0.5, 0.14, 0.18], blade: [0.76, -0.54, 0.34], twist: 0.1, lean: 0.1 },
    {
      at: 0.72,
      hilt: [0.42, 0.2, 0.2],
      blade: [0.6, 0.1, 0.7],
      twist: 0.4,
      drop: 0.2,
      palm: null,
      ...L_AHEAD,
    },
    { at: 0.92, ...SETTLED },
  ],
  // The open hand raises them off the floor. He lets them hang there, then goes and ends it.
  lift: [
    { at: -1.05, hilt: [0.3, 0.1, 0.16], blade: [0.5, -0.2, 0.6], twist: 0.3, drop: 0.2 },
    {
      at: -0.88,
      hilt: [0.46, 0.0, -0.06],
      blade: [0.6, -0.5, -0.5],
      twist: 0.7,
      lean: 0.1,
      drop: 0.36,
      palm: [-0.1, 0.0, 0.56],
      ...L_AHEAD,
    },
    {
      at: -0.62,
      hilt: [0.48, 0.06, -0.12],
      blade: [0.7, -0.3, -0.62],
      twist: 0.8,
      lean: -0.06,
      drop: 0.14,
      palm: [-0.1, 0.66, 0.52],
    },
    { at: -0.4, hilt: [0.46, 0.2, -0.1], blade: [0.76, 0.1, -0.6], twist: 0.85, lean: 0.04 },
    {
      at: -0.2,
      hilt: [0.38, 0.5, 0.0],
      blade: [0.5, 0.5, -0.7],
      twist: 1,
      lean: 0.1,
      drop: 0.26,
      palm: null,
    },
    { at: -0.05, hilt: [0.32, 0.5, 0.32], blade: [0.84, 0.4, 0.3], twist: 0.6, lean: 0.12 },
    {
      at: 0,
      hilt: [0.04, 0.48, 0.56],
      blade: [0.08, 0.3, 1],
      twist: 0,
      lean: 0.16,
      drop: 0.2,
      ...R_AHEAD,
    },
    { at: 0.05, hilt: [-0.22, 0.4, 0.44], blade: [-0.8, 0.12, 0.54], twist: -0.65, lean: 0.2 },
    { at: 0.12, hilt: [-0.35, 0.3, 0.22], blade: [-0.94, -0.1, -0.28], twist: -1, drop: 0.3 },
    { at: 0.42, hilt: [-0.35, 0.24, 0.16], blade: [-0.8, -0.2, -0.5], twist: -1, lean: 0.14 },
    ...homeLeft(0.6),
  ],
  // Over their head, turning as he goes, and the blade is through them before they have looked round.
  vault: [
    { at: -0.82, hilt: [0.2, 0.3, 0.36], blade: [0.3, 0.8, 0.4], lean: 0.3, tuck: 0.4 },
    { at: -0.6, hilt: [0.3, 0.5, 0.3], blade: [0.6, 0.7, 0.2], lean: 0.1, tuck: 0.7 },
    { at: -0.34, hilt: [0.36, 0.3, 0.3], blade: [0.8, 0.3, 0.4], twist: 0.4, tuck: 0.95 },
    { at: -0.16, hilt: [0.4, 0.34, 0.04], blade: [0.72, 0.16, -0.6], twist: 1, tuck: 0.4 },
    {
      at: -0.045,
      hilt: [0.33, 0.28, 0.34],
      blade: [0.9, 0.05, 0.34],
      twist: 0.6,
      lean: 0.3,
      tuck: 0.1,
    },
    {
      at: 0,
      hilt: [0.04, 0.3, 0.56],
      blade: [0.08, 0, 1],
      twist: 0,
      lean: 0.4,
      drop: 0.5,
      ...R_AHEAD,
    },
    { at: 0.05, hilt: [-0.24, 0.26, 0.43], blade: [-0.84, 0.05, 0.44], twist: -0.7, drop: 0.6 },
    { at: 0.12, hilt: [-0.35, 0.26, 0.22], blade: [-0.94, 0.1, -0.3], twist: -1, lean: 0.36 },
    { at: 0.4, hilt: [-0.35, 0.26, 0.16], blade: [-0.84, 0.12, -0.5], twist: -1, drop: 0.5 },
    ...homeLeft(0.56),
  ],
  ...LANCE_KEYS,
};

/** One turn of the cyclone: the blade far out, all of him leaning against it, on the toes of one foot. */
const gale = (at: number, turn: number, up: number, more: Partial<Pose> = {}): Key => ({
  at,
  hilt: [0.4, 0.3 + up * 0.3, 0.22],
  blade: [0.92, up, 0.2],
  twist: 0.5,
  turn: -TAU * turn,
  side: -0.16,
  lean: 0.14,
  drop: 0.26 - up * 0.2,
  left: [-0.16, turn % 0.5 < 0.25 ? 0.16 : -0.16],
  right: [0.18, turn % 0.5 < 0.25 ? -0.16 : 0.16],
  palm: [-0.62, 0.42 - up * 0.3, -0.06],
  ...more,
});

/** Side on to them the blade goes across the chest and away, so that nothing is in front of the leg. */
const ASIDE = {
  hilt: [-0.08, 0.4, 0.34],
  blade: [-0.66, 0.7, 0.1],
  palm: [-0.5, 0.06, 0.02],
} satisfies Partial<Pose>;
/** On the way there it goes up past the shoulder, never down through the floor. */
const OVER = {
  hilt: [0.14, 0.42, 0.3],
  blade: [0.08, 0.98, 0.1],
  palm: [-0.5, 0.2, 0.1],
} satisfies Partial<Pose>;
type KickId = 'kick' | 'roundhouse' | 'axe' | 'heel' | 'flykick';
/** The blade out of the way on the right, the other arm out for balance: how he stands to kick. */
const POISED: Partial<Pose> = {
  hilt: [0.42, 0.16, -0.02],
  blade: [0.56, 0.6, -0.58],
  palm: [-0.52, 0.3, 0.14],
  left: [-0.05, 0.04],
  right: [0.16, -0.3],
};
/**
 * The kicks, after taekwondo. Asked 2026-12-29, once the first ones were seen: "makes the kicks more kung fu,
 * more accentuated … like taekwondo kicks". Each has three clear parts: the knee comes up high, the leg goes
 * out straight and fast with the body tipped away from it, and there it is held for a moment.
 */
const KICKS: Record<KickId, Key[]> = {
  // The side to them, the knee to the chest, and the sole out as high as the chest.
  kick: [
    { at: -0.36, ...POISED, twist: 0.5, lean: 0.24, drop: 0.32, turn: 0 },
    {
      at: -0.2,
      ...POISED,
      ...OVER,
      twist: 0.3,
      lean: 0.04,
      drop: 0.1,
      side: -0.15,
      turn: -0.9,
      kick: [0.32, 0.12, 0.3, 1],
    },
    {
      at: -0.09,
      ...POISED,
      ...ASIDE,
      twist: 0.35,
      lean: 0,
      drop: 0.04,
      side: -0.45,
      turn: -1.45,
      kick: [0.4, 0.32, 0.2, 1],
    },
    {
      at: 0,
      ...POISED,
      ...ASIDE,
      twist: 0.4,
      lean: 0,
      drop: 0,
      side: -0.95,
      turn: -Math.PI / 2,
      kick: [0.83, 0.46, 0.02, 1],
    },
    {
      at: 0.17,
      ...POISED,
      ...ASIDE,
      twist: 0.42,
      lean: 0,
      drop: 0,
      side: -1,
      turn: -1.6,
      kick: [0.82, 0.5, 0.02, 1],
    },
    {
      at: 0.31,
      ...POISED,
      ...ASIDE,
      twist: 0.3,
      lean: 0.04,
      drop: 0.08,
      side: -0.35,
      turn: -1.2,
      kick: [0.36, 0.16, 0.26, 1],
    },
    {
      at: 0.5,
      ...POISED,
      twist: 0.2,
      lean: 0.2,
      drop: 0.26,
      turn: 0,
      side: 0,
      palm: null,
      ...R_AHEAD,
    },
    ...homeRight(0.62),
  ],
  // The leg comes round from the side at the height of the head, and takes him once round with it.
  roundhouse: [
    { at: -0.44, ...POISED, twist: 0.7, lean: 0.2, drop: 0.32, turn: 0.3 },
    {
      at: -0.25,
      ...POISED,
      ...OVER,
      twist: 0.3,
      lean: 0,
      drop: 0.1,
      side: -0.3,
      turn: -0.25,
      kick: [0.46, 0.08, -0.06, 1],
    },
    {
      at: -0.12,
      ...POISED,
      ...ASIDE,
      twist: 0.1,
      lean: 0,
      drop: 0.02,
      side: -0.62,
      turn: -0.8,
      kick: [0.84, 0.4, -0.12, 1],
    },
    {
      at: 0,
      ...POISED,
      ...ASIDE,
      twist: -0.2,
      lean: 0,
      drop: 0,
      side: -0.85,
      turn: -1.35,
      kick: [0.72, 0.6, 0.2, 1],
    },
    {
      at: 0.11,
      ...POISED,
      ...ASIDE,
      twist: -0.3,
      lean: 0,
      drop: 0.02,
      side: -0.8,
      turn: -2.2,
      kick: [0.6, 0.54, 0.5, 1],
    },
    {
      at: 0.27,
      ...POISED,
      twist: 0,
      lean: 0.1,
      drop: 0.14,
      side: -0.3,
      turn: -4.3,
      kick: [0.24, -0.04, 0.5, 1],
    },
    {
      at: 0.46,
      ...POISED,
      twist: 0.2,
      lean: 0.2,
      drop: 0.26,
      turn: -TAU,
      side: 0,
      palm: null,
      ...R_AHEAD,
    },
    ...homeRight(0.58),
  ],
  // Straight up past his own face, a breath up there, and down like an axe.
  axe: [
    { at: -0.5, ...POISED, twist: 0.5, lean: 0.3, drop: 0.36 },
    { at: -0.3, ...POISED, twist: 0.1, lean: 0.02, drop: 0.08, kick: [0.12, 0.24, 0.62, 1] },
    { at: -0.17, ...POISED, twist: 0, lean: -0.26, drop: 0, kick: [0.05, 0.88, 0.32, 1] },
    { at: -0.08, ...POISED, twist: 0, lean: -0.24, drop: 0, kick: [0.04, 0.92, 0.26, 1] },
    { at: 0, ...POISED, twist: 0, lean: 0.06, drop: 0, kick: [0.02, 0.52, 0.8, 1] },
    { at: 0.08, ...POISED, twist: -0.1, lean: 0.34, drop: 0.14, kick: [0.02, -0.12, 0.92, 1] },
    { at: 0.2, ...POISED, twist: -0.2, lean: 0.46, drop: 0.42, ...R_AHEAD },
    {
      at: 0.4,
      ...POISED,
      twist: 0.2,
      lean: 0.26,
      drop: 0.3,
      turn: 0,
      side: 0,
      palm: null,
      ...R_AHEAD,
    },
    ...homeRight(0.54),
  ],
  // Round on the front foot, the back to them, and the heel comes up out of nowhere.
  heel: [
    { at: -0.46, ...POISED, twist: -0.6, lean: 0.16, drop: 0.34, turn: 0 },
    {
      at: -0.26,
      ...POISED,
      twist: 0.4,
      lean: 0.2,
      drop: 0.12,
      turn: Math.PI * 0.45,
      kick: [0.14, 0.04, 0.3, 1],
    },
    {
      at: -0.14,
      ...POISED,
      twist: 0.5,
      lean: 0.6,
      drop: 0.04,
      turn: Math.PI * 0.85,
      kick: [0.1, 0.1, -0.2, 1],
    },
    {
      at: -0.04,
      ...POISED,
      twist: 0.5,
      lean: 1.02,
      drop: 0,
      turn: Math.PI,
      kick: [0.04, 0.42, -0.85, 1],
    },
    {
      at: 0.16,
      ...POISED,
      twist: 0.5,
      lean: 1.06,
      drop: 0,
      turn: Math.PI * 1.03,
      kick: [0.04, 0.46, -0.83, 1],
    },
    {
      at: 0.33,
      ...POISED,
      twist: 0.2,
      lean: 0.36,
      drop: 0.14,
      turn: Math.PI * 1.56,
      kick: [0.18, -0.2, -0.1, 0.9],
    },
    {
      at: 0.52,
      ...POISED,
      twist: 0.2,
      lean: 0.2,
      drop: 0.26,
      turn: TAU,
      side: 0,
      palm: null,
      ...R_AHEAD,
    },
    ...homeRight(0.64),
  ],
  // Down into the knees, up, and the whole of him lies along the leg in the air.
  flykick: [
    { at: -0.6, ...POISED, twist: 0.6, lean: 0.44, drop: 0.6 },
    {
      at: -0.42,
      ...POISED,
      ...OVER,
      twist: 0.3,
      lean: 0.1,
      drop: 0.04,
      tuck: 0.8,
      turn: -0.6,
      kick: [0.28, 0.14, 0.4, 1],
    },
    {
      at: -0.24,
      ...POISED,
      ...ASIDE,
      twist: 0.35,
      lean: 0,
      tuck: 1,
      side: -0.6,
      turn: -1.45,
      kick: [0.86, 0.16, 0.04, 1],
    },
    {
      at: 0,
      ...POISED,
      ...ASIDE,
      twist: 0.4,
      lean: 0,
      tuck: 1,
      side: -0.7,
      turn: -Math.PI / 2,
      kick: [0.93, 0.14, 0.02, 1],
    },
    {
      at: 0.1,
      ...POISED,
      ...ASIDE,
      twist: 0.4,
      lean: 0.05,
      drop: 0.2,
      side: -0.55,
      turn: -1.5,
      kick: [0.9, 0.1, 0.04, 1],
    },
    { at: 0.27, ...POISED, twist: 0.2, lean: 0.4, side: -0.1, drop: 0.56, turn: -0.6, ...R_AHEAD },
    {
      at: 0.44,
      ...POISED,
      twist: 0.2,
      lean: 0.26,
      drop: 0.34,
      turn: 0,
      side: 0,
      palm: null,
      ...R_AHEAD,
    },
    ...homeRight(0.58),
  ],
};

/** Each move's keys, the great moves of the combos made out of what is there. */
type FlowId = 'moulinet' | 'ghost' | 'crescent' | 'petal' | 'butterfly';
/** Where the turned back cut ends and the rising one begins: the arm long, the blade far out to the right. */
const OUT = {
  hilt: [0.42, 0.26, 0.1],
  blade: [0.8, 0.06, -0.6],
  twist: 0.95,
} satisfies Partial<Pose>;
/** The blade up at the right shoulder, ready to fall: where the first cut begins. */
const SHOULDER = {
  hilt: [0.22, 0.42, 0.25],
  blade: [0.2, 0.95, -0.08],
  twist: 0.4,
} satisfies Partial<Pose>;
/** The free hand behind the back, as a fencer has it. */
const BEHIND: V3 = [-0.12, -0.04, -0.28];
/**
 * Asked 2026-12-29: "the fighting is simple, but the moves are really elaborate and cool and flow well and
 * natural". Each begins where another ends, so any of them can follow.
 */
const FLOWS: Record<FlowId, Key[]> = {
  // One hand, upright: the blade wheels past the left side and up through them, then past the right.
  moulinet: [
    { at: -0.5, ...SHOULDER, lean: 0.06, drop: 0.12, palm: BEHIND, ...R_AHEAD },
    { at: -0.408, hilt: [0, 0.5, 0.36], blade: [-0.2, 0.7, -0.68], twist: -0.1, lean: 0.02 },
    { at: -0.332, hilt: [-0.16, 0.3, 0.32], blade: [-0.42, -0.62, -0.66], twist: -0.45, lean: 0.1 },
    {
      at: -0.261,
      hilt: [-0.08, 0.22, 0.52],
      blade: [-0.16, -0.12, 0.98],
      twist: -0.25,
      lean: 0.18,
      drop: 0.2,
      palm: BEHIND,
      ...L_AHEAD,
    },
    { at: -0.196, hilt: [0.03, 0.44, 0.46], blade: [0.04, 0.96, 0.28], twist: 0.05, lean: 0.06 },
    { at: -0.13, hilt: [0.18, 0.46, 0.26], blade: [0.3, 0.34, -0.89], twist: 0.4, lean: 0 },
    { at: -0.065, hilt: [0.28, 0.26, 0.28], blade: [0.36, -0.88, -0.3], twist: 0.55, lean: 0.1 },
    {
      at: 0,
      hilt: [0.14, 0.24, 0.55],
      blade: [0.1, 0, 1],
      twist: 0.15,
      lean: 0.22,
      drop: 0.24,
      palm: BEHIND,
      ...R_AHEAD,
    },
    { at: 0.06, hilt: [0.1, 0.46, 0.48], blade: [0, 0.86, 0.5], twist: 0.1, lean: 0.08 },
    { at: 0.16, ...SHOULDER, lean: 0.04, drop: 0.12, palm: BEHIND },
    { at: 0.46, ...SETTLED },
  ],
  // Round the wrong way, low, the blade hidden behind the turn, and out level at the end of a long arm.
  ghost: [
    {
      at: -0.46,
      hilt: [-0.32, 0.16, 0.14],
      blade: [-0.72, -0.05, -0.7],
      twist: -0.85,
      lean: 0.18,
      drop: 0.2,
      turn: 0,
      ...R_AHEAD,
    },
    {
      at: -0.32,
      hilt: [-0.3, 0.12, 0.2],
      blade: [-0.84, -0.2, -0.5],
      twist: -0.95,
      lean: 0.32,
      drop: 0.46,
      turn: Math.PI * 0.42,
      left: [-0.18, 0.12],
      right: [0.2, -0.14],
    },
    {
      at: -0.18,
      hilt: [-0.26, 0.22, 0.3],
      blade: [-0.94, 0.02, -0.34],
      twist: -0.9,
      lean: 0.3,
      drop: 0.48,
      turn: Math.PI * 1.14,
      left: [-0.22, -0.16],
      right: [0.22, 0.2],
    },
    {
      at: -0.055,
      hilt: [-0.16, 0.34, 0.42],
      blade: [-0.92, 0.08, 0.38],
      twist: -0.6,
      lean: 0.2,
      drop: 0.4,
      turn: Math.PI * 1.8,
      ...L_AHEAD,
    },
    {
      at: 0,
      hilt: [0.1, 0.4, 0.58],
      blade: [0.02, 0.06, 1],
      twist: 0.05,
      lean: 0.14,
      drop: 0.36,
      turn: TAU * 0.985,
      palm: [-0.4, 0.3, 0.1],
      left: [-0.2, 0.6],
      right: [0.28, -0.5],
    },
    {
      at: 0.05,
      hilt: [0.34, 0.42, 0.46],
      blade: [0.84, 0.06, 0.54],
      twist: 0.55,
      lean: 0.08,
      turn: TAU,
      palm: [-0.56, 0.38, -0.06],
    },
    {
      at: 0.12,
      hilt: [0.48, 0.38, 0.22],
      blade: [0.99, 0.06, -0.08],
      twist: 0.9,
      lean: 0.06,
      drop: 0.38,
      palm: [-0.62, 0.42, -0.04],
    },
    { at: 0.24, ...OUT, lean: 0.12, drop: 0.32, palm: [-0.5, 0.26, 0.1] },
    ...homeRight(0.4),
  ],
  // A hand down on the floor, the blade skims it, and all of him rises behind the cut until it points at the sky.
  crescent: [
    { at: -0.4, ...OUT, lean: 0.14, drop: 0.26, ...L_AHEAD },
    {
      at: -0.24,
      hilt: [0.44, 0.04, 0],
      blade: [0.72, -0.36, -0.6],
      twist: 1,
      lean: 0.52,
      drop: 0.7,
      left: [-0.22, 0.58],
      right: [0.3, -0.5],
      palm: [-0.26, -0.3, 0.42],
    },
    {
      at: -0.09,
      hilt: [0.36, -0.06, 0.3],
      blade: [0.78, -0.46, 0.42],
      twist: 0.6,
      lean: 0.5,
      drop: 0.64,
      palm: [-0.34, -0.2, 0.36],
    },
    {
      at: 0,
      hilt: [0.1, 0.18, 0.57],
      blade: [0.12, -0.08, 1],
      twist: 0.05,
      lean: 0.24,
      drop: 0.36,
      ...R_AHEAD,
    },
    {
      at: 0.05,
      hilt: [-0.02, 0.48, 0.5],
      blade: [-0.12, 0.66, 0.74],
      twist: -0.1,
      lean: 0,
      drop: 0.14,
    },
    {
      at: 0.12,
      hilt: [0.06, 0.74, 0.28],
      blade: [0, 1, 0.02],
      twist: 0.1,
      lean: -0.16,
      drop: 0,
      palm: [-0.52, 0.34, 0.08],
    },
    { at: 0.2, ...SHOULDER, hilt: [0.2, 0.52, 0.22], lean: -0.06, drop: 0.06 },
    { at: 0.46, ...SETTLED },
  ],
  // Up on one leg, round slowly with the blade over the head, and down with all the weight on one knee.
  petal: [
    {
      at: -0.64,
      ...SHOULDER,
      hilt: [0.2, 0.52, 0.22],
      lean: -0.04,
      drop: 0.08,
      turn: 0,
      ...R_AHEAD,
    },
    {
      at: -0.46,
      hilt: [0.2, 0.74, 0.16],
      blade: [0.66, 0.72, -0.2],
      twist: 0.4,
      lean: -0.08,
      drop: 0,
      turn: -Math.PI * 0.3,
      palm: [-0.5, 0.5, 0.12],
      kick: [0.14, -0.16, 0.36, 1],
      left: [-0.06, 0.02],
    },
    {
      at: -0.27,
      hilt: [0.2, 0.8, 0.12],
      blade: [0.72, 0.62, -0.32],
      twist: 0.4,
      lean: -0.1,
      drop: 0,
      turn: -Math.PI * 1.1,
      palm: [-0.54, 0.5, 0.08],
      kick: [0.14, -0.1, 0.4, 1],
    },
    {
      at: -0.09,
      hilt: [0.16, 0.8, 0.2],
      blade: [0.14, 0.88, -0.46],
      twist: 0.2,
      lean: -0.08,
      drop: 0,
      turn: -Math.PI * 1.82,
      palm: null,
      kick: [0.12, -0.42, 0.42, 0.8],
    },
    {
      at: 0,
      hilt: [0, 0.38, 0.57],
      blade: [0, 0.08, 1],
      twist: 0,
      lean: 0.4,
      drop: 0.46,
      turn: -TAU,
      left: [-0.2, 0.5],
      right: [0.22, -0.46],
    },
    { at: 0.06, hilt: [0.06, 0.06, 0.48], blade: [0.1, -0.44, 0.9], lean: 0.5, drop: 0.72 },
    {
      at: 0.18,
      hilt: [0.3, 0.02, 0.32],
      blade: [0.72, -0.36, 0.6],
      twist: 0.45,
      lean: 0.4,
      drop: 0.84,
      palm: [-0.5, 0.6, -0.06],
    },
    {
      at: 0.4,
      hilt: [0.4, 0.06, 0.16],
      blade: [0.92, -0.3, 0.2],
      twist: 0.7,
      lean: 0.32,
      drop: 0.8,
      palm: [-0.54, 0.62, -0.08],
    },
    ...homeRight(0.64),
  ],
  // Off the floor and flat in the air, turning like a top, the legs long behind; the blade goes round twice.
  butterfly: [
    {
      at: -0.7,
      ...OUT,
      hilt: [0.4, 0.2, 0.11],
      blade: [0.78, 0, -0.64],
      lean: 0.16,
      drop: 0.26,
      turn: 0,
      ...L_AHEAD,
    },
    {
      at: -0.54,
      hilt: [0.42, 0.08, -0.04],
      blade: [0.58, -0.3, -0.76],
      twist: 1,
      lean: 0.5,
      drop: 0.54,
      turn: 0.1,
      palm: [-0.5, 0.06, 0.24],
    },
    {
      at: -0.36,
      hilt: [0.44, 0.32, 0.28],
      blade: [0.98, 0.1, 0.14],
      twist: 0.6,
      lean: 1.05,
      drop: 0,
      tuck: 0.6,
      turn: -Math.PI * 0.62,
      palm: [-0.62, 0.3, 0.1],
      kick: [0.24, 0.05, -0.84, 1],
    },
    {
      at: -0.2,
      hilt: [0.42, 0.36, 0.32],
      blade: [0.96, 0.12, 0.24],
      twist: 0.5,
      lean: 1.25,
      drop: 0,
      tuck: 0.72,
      turn: -Math.PI * 1.24,
      palm: [-0.62, 0.34, 0.06],
      kick: [0.24, 0.14, -0.86, 1],
    },
    {
      at: -0.07,
      hilt: [0.36, 0.4, 0.32],
      blade: [0.92, 0.18, 0.34],
      twist: 0.5,
      lean: 0.62,
      drop: 0.04,
      tuck: 0.5,
      turn: -Math.PI * 1.78,
      palm: null,
      kick: [0.2, -0.4, -0.3, 0.7],
    },
    {
      at: 0,
      hilt: [0.05, 0.34, 0.57],
      blade: [0.12, 0, 1],
      twist: 0,
      lean: 0.32,
      drop: 0.36,
      tuck: 0,
      turn: -TAU * 0.985,
      ...R_AHEAD,
    },
    {
      at: 0.055,
      hilt: [-0.25, 0.2, 0.43],
      blade: [-0.84, -0.24, 0.44],
      twist: -0.7,
      turn: -TAU,
      lean: 0.34,
      drop: 0.5,
    },
    {
      at: 0.13,
      hilt: [-0.35, 0.12, 0.22],
      blade: [-0.9, -0.32, -0.28],
      twist: -0.95,
      lean: 0.3,
      drop: 0.56,
      left: [-0.24, -0.5],
      right: [0.2, 0.54],
    },
    {
      at: 0.3,
      hilt: [-0.34, 0.14, 0.14],
      blade: [-0.72, -0.1, -0.7],
      twist: -1,
      lean: 0.2,
      drop: 0.4,
    },
    ...homeLeft(0.46),
  ],
};
export const KEYS: Record<MoveId, Key[]> = {
  ...OWN,
  ...FLOWS,
  ...KICKS,
  moon: OWN.rise,
  moonfall: OWN.comet,
  // Behind them a little longer, and quite still, while the light opens.
  quiet: OWN.pass.map((k) =>
    k.at < -0.2 ? { ...k, at: Math.round((k.at - 0.16) * 100) / 100 } : k,
  ),
  // Low, level, high, each turn quicker than the last; then the blade comes down through all of it.
  cyclone: [
    {
      at: -0.96,
      hilt: [0.35, 0.06, 0.26],
      blade: [0.8, -0.52, -0.15],
      twist: 0.85,
      lean: 0.24,
      drop: 0.23,
      turn: 0,
      ...L_AHEAD,
    },
    gale(-0.74, 0.35, -0.34),
    gale(-0.58, 0.85, -0.2),
    gale(-0.45, 1.35, -0.02),
    gale(-0.32, 1.85, 0.14),
    gale(-0.21, 2.35, 0.3, { drop: 0.06 }),
    {
      at: -0.09,
      hilt: [0.28, 0.6, 0.24],
      blade: [0.6, 0.78, 0.1],
      twist: 0.45,
      turn: -TAU * 2.82,
      drop: 0.06,
      palm: null,
      ...L_AHEAD,
    },
    {
      at: 0,
      hilt: [0.04, 0.32, 0.56],
      blade: [0.1, -0.03, 1],
      twist: 0,
      turn: -TAU * 2.985,
      lean: 0.32,
      drop: 0.36,
      ...R_AHEAD,
    },
    {
      at: 0.055,
      hilt: [-0.25, 0.14, 0.42],
      blade: [-0.8, -0.36, 0.42],
      twist: -0.7,
      turn: -TAU * 3,
      lean: 0.36,
      drop: 0.44,
    },
    { at: 0.13, hilt: [-0.36, 0.1, 0.2], blade: [-0.88, -0.36, -0.3], twist: -0.98, lean: 0.3 },
    // Held low a moment: that was it.
    { at: 0.3, hilt: [-0.37, 0.12, 0.13], blade: [-0.74, -0.16, -0.66], twist: -1.02, lean: 0.2 },
    ...homeLeft(0.46),
  ],
};

/**
 * Between blows, with room to do it: the blade turns easily through a figure of eight, once round on
 * your left, once on your right. Its last key is its first.
 */
const FLOW: Key[] = [
  { at: 0, hilt: [0.06, 0.28, 0.4], blade: [-0.1, 0.9, 0.42], twist: 0.05 },
  { at: 0.28, hilt: [-0.1, 0.22, 0.42], blade: [-0.5, 0.05, 0.86], twist: -0.25 },
  { at: 0.52, hilt: [-0.22, 0.1, 0.3], blade: [-0.62, -0.76, 0.05], twist: -0.5 },
  { at: 0.78, hilt: [-0.25, 0.16, 0.18], blade: [-0.5, -0.1, -0.85], twist: -0.6 },
  { at: 1.02, hilt: [-0.14, 0.34, 0.26], blade: [-0.28, 0.86, -0.4], twist: -0.35 },
  { at: 1.2, hilt: [0.04, 0.3, 0.4], blade: [0.08, 0.92, 0.38], twist: 0 },
  { at: 1.48, hilt: [0.22, 0.22, 0.42], blade: [0.5, 0.05, 0.86], twist: 0.3 },
  { at: 1.72, hilt: [0.34, 0.1, 0.28], blade: [0.62, -0.76, 0.05], twist: 0.65 },
  { at: 1.98, hilt: [0.36, 0.16, 0.15], blade: [0.5, -0.1, -0.85], twist: 0.8 },
  { at: 2.22, hilt: [0.26, 0.34, 0.24], blade: [0.3, 0.86, -0.4], twist: 0.5 },
  { at: 2.4, hilt: [0.06, 0.28, 0.4], blade: [-0.1, 0.9, 0.42], twist: 0.05 },
];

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

interface Placed {
  at: number;
  pose: Pose;
}

/**
 * Gestures, for stepping back between the blows (asked 2026-12-27: "gestures in between the attacks when
 * you move back into cool gestures"). They go on while you go back, and give way to anything you do.
 */
const PROPELLER = (at: number, last: Partial<Pose> = {}): Key[] =>
  // Once round beside him in the right hand: forward over the top, down in front, back up behind.
  [
    { at, hilt: [0.42, 0.24, 0.24], blade: [0.22, 0.95, 0.2] as V3, twist: 0.2, ...last },
    { at: at + 0.1, hilt: [0.44, 0.2, 0.3], blade: [0.24, 0.1, 0.96] },
    { at: at + 0.2, hilt: [0.45, 0.17, 0.24], blade: [0.26, -0.94, 0.1] },
    { at: at + 0.3, hilt: [0.44, 0.21, 0.18], blade: [0.26, -0.05, -0.96] },
  ];
const GESTURE_KEYS: Record<'you' | 'boss', Key[][]> = {
  you: [
    // The blade twice round at the wrist, then low behind him, the other hand up between them.
    [
      ...PROPELLER(0, { drop: 0.12, lean: 0.04, palm: [-0.4, 0.16, 0.2] }),
      ...PROPELLER(0.4),
      { at: 0.8, hilt: [0.42, 0.26, 0.2], blade: [0.3, 0.9, -0.2], twist: 0.5 },
      {
        at: 1.05,
        hilt: [0.48, 0.1, -0.14],
        blade: [0.6, -0.3, -0.74],
        twist: 0.7,
        lean: 0.12,
        drop: 0.3,
        palm: [-0.14, 0.42, 0.58],
      },
      { at: 1.9, hilt: [0.48, 0.1, -0.15], blade: [0.6, -0.32, -0.74], twist: 0.72 },
    ],
    // Up onto the shoulder, and the free hand says: come on, twice.
    [
      {
        at: 0,
        hilt: [0.36, 0.3, 0.34],
        blade: [0.5, 0.8, 0.3],
        twist: 0.2,
        palm: [-0.3, 0.1, 0.3],
      },
      { at: 0.2, hilt: [0.4, 0.24, 0.3], blade: [0.5, 0.7, -0.5], drop: 0.06, lean: -0.08 },
      {
        at: 0.42,
        hilt: [0.38, 0.22, 0.26],
        blade: [0.42, 0.52, -0.74],
        twist: 0.1,
        palm: [-0.2, 0.3, 0.6],
      },
      { at: 0.62, hilt: [0.38, 0.22, 0.26], blade: [0.42, 0.52, -0.74], palm: [-0.24, 0.46, 0.4] },
      { at: 0.82, hilt: [0.38, 0.22, 0.26], blade: [0.42, 0.52, -0.74], palm: [-0.2, 0.3, 0.6] },
      { at: 1.02, hilt: [0.38, 0.22, 0.26], blade: [0.42, 0.52, -0.74], palm: [-0.24, 0.46, 0.4] },
      { at: 1.8, hilt: [0.38, 0.22, 0.26], blade: [0.42, 0.5, -0.75], palm: [-0.34, 0.1, 0.36] },
    ],
    // A salute: straight up before the face, held, then cut down and away.
    [
      { at: 0, hilt: [0.2, 0.3, 0.4], blade: [0.3, 0.9, 0.3], twist: 0.2 },
      {
        at: 0.26,
        hilt: [0.13, 0.4, 0.42],
        blade: [0.02, 1, 0.04],
        twist: 0.05,
        lean: -0.04,
        drop: 0.05,
      },
      { at: 0.75, hilt: [0.13, 0.41, 0.42], blade: [0.02, 1, 0.03], twist: 0.05 },
      {
        at: 0.92,
        hilt: [0.36, 0.3, 0.42],
        blade: [0.8, 0.2, 0.55],
        twist: 0.35,
        palm: [-0.2, 0.2, 0.3],
      },
      {
        at: 1.1,
        hilt: [0.5, 0.06, 0.14],
        blade: [0.66, -0.66, 0.2],
        twist: 0.3,
        palm: [-0.46, -0.04, 0.02],
      },
      { at: 1.9, hilt: [0.5, 0.05, 0.12], blade: [0.66, -0.68, 0.16], twist: 0.28 },
    ],
    // Round the back: the blade laid along behind his shoulders, a hand out for balance.
    [
      ...PROPELLER(0, { drop: 0.2, palm: [-0.3, 0.2, 0.36] }),
      { at: 0.42, hilt: [0.48, 0.34, 0.06], blade: [0.5, 0.72, -0.4], twist: 0.5, drop: 0.3 },
      {
        at: 0.68,
        hilt: [0.5, 0.42, -0.14],
        blade: [-0.8, 0.2, -0.5],
        twist: 0.75,
        lean: 0.2,
        drop: 0.42,
        palm: [-0.46, 0.36, 0.44],
      },
      { at: 1.8, hilt: [0.5, 0.42, -0.15], blade: [-0.8, 0.18, -0.52], twist: 0.78, drop: 0.46 },
    ],
  ],
  boss: [
    // The point of the blade at you, held there, then let down.
    [
      { at: 0, hilt: [0.36, 0.2, 0.3], blade: [0.6, 0.5, 0.4], twist: 0.3, palm: [-0.4, 0, 0.06] },
      {
        at: 0.35,
        hilt: [0.3, 0.46, 0.52],
        blade: [-0.06, 0.04, 1],
        twist: -0.35,
        lean: -0.06,
        drop: 0.05,
        palm: [-0.44, -0.02, -0.06],
      },
      { at: 1.15, hilt: [0.3, 0.47, 0.52], blade: [-0.06, 0.05, 1], twist: -0.38 },
      { at: 1.5, hilt: [0.52, 0.06, 0.12], blade: [0.5, -0.8, 0.3], twist: 0.1 },
      { at: 2.1, hilt: [0.52, 0.05, 0.1], blade: [0.5, -0.82, 0.26], twist: 0.1 },
    ],
    // One slow turn of the wrist, and both arms open: well?
    [
      ...PROPELLER(0, { drop: 0.04, lean: -0.06, palm: [-0.42, 0.02, 0.06] }),
      { at: 0.44, hilt: [0.5, 0.26, 0.16], blade: [0.5, 0.8, 0.1], twist: 0.1 },
      {
        at: 0.75,
        hilt: [0.6, 0.18, 0.06],
        blade: [0.7, -0.56, 0.44],
        twist: 0,
        lean: -0.16,
        palm: [-0.62, 0.22, 0.12],
      },
      { at: 2, hilt: [0.6, 0.19, 0.06], blade: [0.7, -0.56, 0.44], twist: 0 },
    ],
  ],
};

/** The kicking foot with nothing to do: under the knee, and not there at all. */
const DOWN: Kick = [0.12, -0.5, 0.2, 0];

/** The keys of a move as whole poses: what a key leaves out carries over from the one before. */
function whole(keys: Key[]): Placed[] {
  let last = READY;
  return keys.map(({ at, ...rest }) => {
    // Knees come up for the air and go down for the landing, never by carry-over; a turn made stays.
    last = { ...last, tuck: 0, kick: DOWN, ...rest, blade: unit(rest.blade ?? last.blade) };
    return { at, pose: last };
  });
}

const FULL = Object.fromEntries(
  Object.entries(KEYS).map(([id, keys]) => [id, whole(keys)]),
) as Record<MoveId, Placed[]>;
const GESTURES = {
  you: GESTURE_KEYS.you.map(whole),
  boss: GESTURE_KEYS.boss.map(whole),
};
export const GESTURE_COUNT = { you: GESTURES.you.length, boss: GESTURES.boss.length };
const EIGHT = whole(FLOW);
/** Once through the figure of eight (s). */
export const FLOW_TIME = EIGHT[EIGHT.length - 1].at;

/** One smooth curve through the keys: it passes each at its time and never turns a corner there. */
function along(keys: Placed[], t: number, round = false): Pose {
  const n = keys.length - 1;
  if (t <= keys[0].at) return keys[0].pose;
  if (t >= keys[n].at) return keys[n].pose;
  let i = 0;
  while (t > keys[i + 1].at) i++;
  const span = keys[n].at - keys[0].at;
  const near = (k: number): Placed => {
    if (k >= 0 && k <= n) return keys[k];
    if (!round) return keys[Math.max(0, Math.min(n, k))];
    // Before the first comes the last but one, a whole round earlier.
    const j = k < 0 ? n + k : k - n;
    return { at: keys[j].at + (k < 0 ? -span : span), pose: keys[j].pose };
  };
  const [a, b, c, d] = [near(i - 1), near(i), near(i + 1), near(i + 2)];
  const h = c.at - b.at;
  const u = (t - b.at) / h;
  const run = (w: number, x: number, y: number, z: number) => {
    const slope = (y - x) / h;
    const into = b.at - a.at;
    const out = d.at - c.at;
    const m0 = into > 0 ? (((x - w) / into) * h + slope * into) / (h + into) : 0;
    const m1 = out > 0 ? (slope * out + ((z - y) / out) * h) / (h + out) : 0;
    const u2 = u * u;
    const u3 = u2 * u;
    return (
      (2 * u3 - 3 * u2 + 1) * x +
      (u3 - 2 * u2 + u) * h * m0 +
      (3 * u2 - 2 * u3) * y +
      (u3 - u2) * h * m1
    );
  };
  const [p, q, r, s] = [a.pose, b.pose, c.pose, d.pose];
  const one = (k: 'twist' | 'lean' | 'side' | 'turn' | 'drop' | 'tuck') =>
    run(p[k], q[k], r[k], s[k]);
  const three = (k: 'hilt' | 'blade'): V3 => [
    run(p[k][0], q[k][0], r[k][0], s[k][0]),
    run(p[k][1], q[k][1], r[k][1], s[k][1]),
    run(p[k][2], q[k][2], r[k][2], s[k][2]),
  ];
  const foot = [p, q, r, s].map((o) => o.kick ?? DOWN);
  const kicks = foot.some((k) => k[3] > 0);
  return {
    ...(kicks && {
      kick: [0, 1, 2, 3].map((n) => {
        const v = run(foot[0][n], foot[1][n], foot[2][n], foot[3][n]);
        return n === 3 ? Math.max(0, Math.min(1, v)) : v;
      }) as Kick,
    }),
    hilt: three('hilt'),
    blade: unit(three('blade')),
    twist: one('twist'),
    lean: one('lean'),
    side: one('side'),
    turn: one('turn'),
    drop: Math.max(0, one('drop')),
    tuck: Math.max(0, Math.min(1, one('tuck'))),
    // Feet are set down, not swung: they go where the next key has them.
    left: r.left,
    right: r.right,
    // On its way back to the hilt it is not held out any more.
    palm: r.palm && lerpV(q.palm ?? r.palm, r.palm, smooth(u)),
  };
}

/** The body `t` seconds from the moment the move lands (negative: before), and on to ready. */
export const movePose = (id: MoveId, t: number): Pose => along(FULL[id], t);

/** How long after landing the blade is still swinging round to ready (s). */
export const settled = (id: MoveId) => FULL[id][FULL[id].length - 1].at;

/** Gesture `n` of this kind of fighter, `t` seconds in: its end is held. */
export function gesturePose(who: 'you' | 'boss', n: number, t: number): Pose {
  const all = GESTURES[who];
  return along(all[n % all.length], t);
}
/** How long it is before it has nothing more to say (s). */
export const gestureTime = (who: 'you' | 'boss', n: number) => {
  const all = GESTURES[who][n % GESTURES[who].length];
  return all[all.length - 1].at;
};

/** The easy figure of eight, `t` seconds in; it never ends. */
export const flowPose = (t: number): Pose => along(EIGHT, t % FLOW_TIME, true);

/** One whole turn of the blade beside it, in the second half of every other round of the walk. */
const wheeled = (rounds: number) => {
  const u = Math.max(0, Math.min(1, ((rounds % 2) - 1.05) / 0.9));
  return u * u * (3 - 2 * u);
};
/** Walking in its own manner, `rounds` into it: now and then the blade goes round like a cane. */
export function mannerPose(manner: Manner, rounds: number): Pose {
  if (manner === 'cowboy') return COWBOY;
  if (manner === 'loose') {
    // It swings with the arm, a little late.
    const s = Math.cos(TAU * (rounds - 0.08));
    const { hilt, blade } = LOOSE;
    return {
      ...LOOSE,
      hilt: [hilt[0], hilt[1] + 0.03 * Math.abs(s), hilt[2] + 0.15 * s],
      blade: unit([blade[0], blade[1], blade[2] + 0.5 * s]),
    };
  }
  const p = manner === 'strut' ? STRUT : PROWL;
  const u = wheeled(rounds);
  if (u === 0 || u === 1) return p;
  const [x, y, z] = p.blade;
  const long = Math.hypot(y, z);
  // Yours comes over the top and forward; Eclipse's the other way, up from behind the heel.
  const at = Math.atan2(y, z) - u * TAU * (manner === 'strut' ? 1 : -1);
  const out = Math.sin(Math.PI * u);
  return {
    ...p,
    hilt: [p.hilt[0] + 0.12 * out, p.hilt[1] + 0.06 * out, p.hilt[2] + 0.08 * out],
    blade: unit([x, Math.sin(at) * long, Math.cos(at) * long]),
  };
}

/** Ready, close to somebody: the blade is never quite still, tip drifting side to side. */
export function readyPose(t: number): Pose {
  const s = Math.sin(t * 2.3);
  const c = Math.sin(t * 4.6);
  const { hilt, blade } = READY;
  return {
    ...READY,
    hilt: [hilt[0] - 0.05 * s, hilt[1] + 0.02 * c, hilt[2]],
    blade: unit([blade[0] + 0.24 * s, blade[1], blade[2] + 0.1 * c]),
    twist: READY.twist - 0.1 * s,
  };
}

/**
 * A blade held in the way stops a cut this long before it would have landed (s): it meets it in the
 * air between the two of them, never through the body behind.
 */
const LEVEL: MoveId[] = ['cut3', 'whirl', 'dash', 'spin', 'reap', 'part', 'round', 'lunge'];
const short = (id: MoveId) => (LEVEL.includes(id) ? 0.018 : 0.032);
/** A cut on its way into a raised guard: it slows into the meeting. */
export function metPose(id: MoveId, t: number): Pose {
  const from = -0.1;
  if (t <= from) return movePose(id, t);
  return movePose(id, from + (Math.min(t, 0) - from) * (1 + short(id) / from));
}

/** A cut that met a blade: thrown back the way it came, then held there a moment. */
export const REBOUND = { time: 0.13, back: 0.075 };
export function reboundPose(id: MoveId, t: number): Pose {
  const u = Math.min(1, t / REBOUND.time);
  return movePose(id, -short(id) - REBOUND.back * Math.sin((u * Math.PI) / 2));
}

/** How a blow is met: the blade square across the line it comes down. */
export function guardPose(against: MoveId | null): Pose {
  switch (against) {
    case 'cut1':
    case 'rise':
    case 'moon':
    case 'finish':
      return GUARD_LEFT;
    case 'cut3':
    case 'whirl':
    case 'dash':
    case 'spin':
    case 'ghost':
    case 'butterfly':
    case 'reap':
    case 'part':
    case 'round':
    case 'lunge':
    case 'throw':
    case 'pass':
    case 'quiet':
    case 'cyclone':
    case 'lift':
    case 'vault':
    case 'jab':
    case 'scythe':
    case 'butt':
      return GUARD_LEVEL;
    case 'fall':
    case 'wheel':
    case 'petal':
    case 'moulinet':
    case 'crescent':
    case 'comet':
    case 'moonfall':
    case 'hammer':
    case 'stoop':
    case 'pounce':
      return GUARD_HIGH;
    default:
      return GUARD;
  }
}

/** Sand in the eyes: the free hand up to the face, bent over, the blade held off somewhere. */
export const BLINDED = pose({
  hilt: [0.44, 0.08, 0.2],
  blade: [0.7, -0.2, 0.66],
  twist: 0.3,
  lean: 0.36,
  side: -0.14,
  drop: 0.22,
  palm: [-0.03, 0.72, 0.26],
});
/**
 * Like a drunk, `t` seconds into it: the blade trails, an arm is out for balance, and the body goes
 * over one way, catches itself and goes over the other.
 */
export function drunkPose(t: number, blind = false): Pose {
  const roll = Math.sin(t * 2.6);
  const nod = Math.sin(t * 1.9 + 1);
  const arm = Math.sin(t * 3.1 + 0.6);
  return {
    ...BLINDED,
    hilt: [0.42 + 0.06 * arm, -0.02 + 0.16 * Math.max(0, roll), 0.16 + 0.1 * nod],
    blade: [0.62 + 0.3 * arm, -0.5 + 0.55 * Math.max(0, roll), 0.62 - 0.4 * arm],
    twist: 0.42 * Math.sin(t * 2.1 + 0.4),
    lean: 0.14 + 0.4 * nod,
    side: 0.52 * roll,
    drop: 0.16 + 0.12 * Math.abs(roll),
    left: [-0.2 - 0.06 * roll, 0.16 * arm],
    right: [0.2 - 0.06 * roll, -0.16 * arm],
    palm: blind ? BLINDED.palm : [-0.5 + 0.1 * nod, 0.24 - 0.34 * roll, 0.12 + 0.24 * arm],
  };
}
/** Down on one knee, the palm on the floor: the sand hears it. */
export const CALLING: Pose = LAND;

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

/** The hand goes down to the floor, stays while the sand runs out, and he stands up out of it. */
export function pulsePose(t: number): Pose {
  if (t < PUSH.out) return mix(READY, CALLING, smooth(t / PUSH.out));
  const hold = PUSH.time - 0.14;
  return t < hold ? CALLING : mix(CALLING, READY, smooth(Math.min(1, (t - hold) / 0.14)) * 0.6);
}

export function pushPose(t: number): Pose {
  const load = PUSH.out * 0.6;
  if (t < load) return PUSH_LOAD;
  if (t < PUSH.out + 0.03)
    return mix(PUSH_LOAD, PUSH_OUT, smooth((t - load) / (PUSH.out + 0.03 - load)));
  const hold = PUSH.time - 0.16;
  if (t < hold) return PUSH_OUT;
  return mix(PUSH_OUT, READY, smooth(Math.min(1, (t - hold) / 0.16)));
}

/** The way each blow drives a blade that stops it, as the one who guards sees it. */
export const DRIVE: Record<MoveId, V3> = {
  cut1: [0.7, -0.6, -0.4],
  cut2: [-0.7, -0.6, -0.4],
  cut3: [0.9, 0, -0.4],
  rise: [-0.6, 0.7, -0.4],
  whirl: [1, -0.1, -0.4],
  dash: [0.9, 0, -0.5],
  fall: [0, -0.9, -0.4],
  wheel: [0, -1, -0.4],
  comet: [0, -1, -0.4],
  back: [0.2, 0.2, -1],
  finish: [0.7, -0.7, -0.4],
  spin: [-1, 0.1, -0.4],
  lunge: [0.2, 0.2, -1],
  reap: [0.9, 0.2, -0.4],
  part: [0.8, 0, -0.3],
  round: [0.9, 0.1, -0.4],
  throw: [0.6, 0.1, -0.8],
  hammer: [0, -1, -0.5],
  pass: [1, 0, -0.2],
  lift: [0.9, 0.2, -0.4],
  vault: [0.9, 0, -0.4],
  jab: [0.7, 0.1, -1],
  stoop: [0.5, -0.6, -0.9],
  scythe: [-0.9, -0.2, -0.3],
  butt: [0, 0.3, -1],
  pounce: [0, -0.9, -0.5],
  moon: [-0.6, 0.7, -0.4],
  moonfall: [0, -1, -0.4],
  cyclone: [1, -0.1, -0.4],
  quiet: [1, 0, -0.2],
  moulinet: [0.2, 0.8, -0.5],
  ghost: [-1, 0, -0.4],
  crescent: [0.2, 0.9, -0.4],
  petal: [0, -1, -0.4],
  butterfly: [1, -0.1, -0.4],
  kick: [0, 0.3, -1],
  roundhouse: [-0.9, 0.2, -0.4],
  axe: [0, -1, -0.3],
  heel: [0, 0.3, -1],
  flykick: [0, 0.3, -1],
};

/** How a cut's plane is tipped: 0 flat, + from high on the right, a quarter turn straight down. */
export const TILT: Record<MoveId, number> = {
  cut1: 0.7,
  cut2: -0.7,
  cut3: 0.05,
  rise: 0.7,
  whirl: 0.2,
  dash: -0.12,
  fall: 1.45,
  wheel: 1.5,
  comet: 1.5,
  back: 0.2,
  finish: 0.65,
  spin: -0.2,
  lunge: 0.1,
  reap: 0.05,
  part: 0.2,
  round: -0.15,
  throw: 0.06,
  hammer: 1.5,
  pass: 0.04,
  lift: 0.25,
  vault: -0.08,
  jab: 1.2,
  stoop: 1.4,
  scythe: 0.05,
  butt: 0.3,
  pounce: 1.5,
  moon: 0.7,
  moonfall: 1.5,
  cyclone: 0.15,
  quiet: 0.04,
  moulinet: 1.4,
  ghost: -0.05,
  crescent: 1.2,
  petal: 1.5,
  butterfly: 0.12,
  kick: 0,
  roundhouse: 0,
  axe: 0,
  heel: 0,
  flykick: 0,
};
