/**
 * How each lizard man of the desert stands, runs and looks about him (docs/specs/drive-story.md, "How
 * they hold themselves"). Asked 2026-12-27: "They're cool, but their posture and so on maybe can be
 * improved". Numbers only, for a lizard of size 1; components/desert-lizards/body.ts wears them.
 */

import type { DesertLizard } from './desert-lizards';

/** Where a foot stands: to the left (+) and ahead (m), its turn, and how far its heel is up (rad). */
export type Stand = [x: number, z: number, yaw: number, heel: number];
/** A fist: where it is, and which way what it holds points. */
export type Hold = [x: number, y: number, z: number, a: number, b: number, c: number];

export interface Attitude {
  /** Left, then right. */
  feet: [Stand, Stand];
  /** How low he is in his knees (m), and his hips' own tip forward. */
  low: number;
  hips: number;
  /** His chest: how far forward, and which shoulder is ahead (+ the right one). */
  lean: number;
  twist: number;
  /** His head: how far it is stretched ahead (m), and how far its nose points down. */
  neck: number;
  chin: number;
  tilt: number;
  /** The leg that has his weight: 1 the left, -1 the right, 0 both; and how much that shows. */
  on: number;
  sway: number;
  /** What he holds, in his right fist, and where his left hand rests. */
  hold: Hold;
  rest: Hold;
  /** How he carries it at a walk, if not as he does at a run. */
  stroll?: Hold;
  /** How far he looks round, how long he holds each look (s), and how quickly his head goes there. */
  look: { far: number; every: number; quick: number };
  /** How deep he breathes, and how high he carries his tail (0 to 1). */
  breath: number;
  tail: number;
}

export const ATTITUDES: Record<DesertLizard, Attitude> = {
  // The hunter: folded low over his front leg, blade back, his nose out ahead of him.
  bare: {
    feet: [
      [0.2, 0.36, 0.12, 0],
      [-0.2, -0.3, -0.5, 0.5],
    ],
    low: 0.24,
    hips: 0.32,
    lean: 0.66,
    twist: -0.3,
    neck: 0.07,
    chin: 0.06,
    tilt: 0,
    on: 0.6,
    sway: 0.6,
    hold: [-0.52, 0.84, -0.2, -0.5, 0.25, -0.8],
    rest: [0.36, 0.56, 0.56, 0.2, -0.35, 0.9],
    look: { far: 0.5, every: 1.3, quick: 14 },
    breath: 1,
    tail: 0.75,
  },
  // The swaggerer: all his weight on one hip, the cleaver over his shoulder.
  scarf: {
    feet: [
      [0.2, 0.2, 0.55, 0],
      [-0.12, -0.05, -0.2, 0],
    ],
    low: 0.02,
    hips: -0.04,
    lean: -0.05,
    twist: 0.12,
    neck: 0.02,
    chin: -0.1,
    tilt: 0.13,
    on: -1,
    sway: 1.5,
    hold: [-0.32, 1.27, 0.24, -0.1, 0.5, -0.86],
    rest: [0.29, 0.99, 0.06, -0.25, -0.35, 0.9],
    look: { far: 0.35, every: 2.6, quick: 9 },
    breath: 0.8,
    tail: 0.2,
  },
  // The watchman: he hangs on his spear with both hands and has all day.
  cape: {
    feet: [
      [0.14, 0.24, 0.45, 0.35],
      [-0.13, -0.02, -0.15, 0],
    ],
    low: 0.03,
    hips: 0.02,
    lean: 0.14,
    twist: 0.22,
    neck: 0.04,
    chin: 0.02,
    tilt: -0.08,
    on: -1,
    sway: 1.4,
    hold: [-0.45, 1.2, 0.27, 0.07, 1, -0.08],
    rest: [-0.31, 1.0, 0.29, 0.07, 1, -0.08],
    look: { far: 0.65, every: 3.8, quick: 5 },
    breath: 0.8,
    tail: 0,
  },
  // The heavy one: wide, his head between his shoulders, the blade hanging from his hand.
  shawl: {
    feet: [
      [0.31, 0.12, 0.5, 0],
      [-0.31, -0.08, -0.5, 0],
    ],
    low: 0.13,
    hips: 0.12,
    lean: 0.34,
    twist: -0.08,
    neck: 0.06,
    chin: 0.14,
    tilt: 0,
    on: 0.25,
    sway: 0.8,
    hold: [-0.52, 0.86, 0.14, -0.3, -0.55, 0.78],
    rest: [0.52, 0.8, 0.16, 0.15, -0.3, 0.95],
    look: { far: 0.22, every: 4.5, quick: 3.5 },
    breath: 1.9,
    tail: 0.1,
  },
  // Their chief: straight as his staff, and he looks down at you.
  chief: {
    feet: [
      [0.15, 0.2, 0.4, 0],
      [-0.14, -0.08, -0.3, 0],
    ],
    low: -0.02,
    hips: -0.03,
    lean: -0.08,
    twist: 0.14,
    neck: 0.02,
    chin: 0.2,
    tilt: 0,
    on: -0.8,
    sway: 0.8,
    hold: [-0.58, 1.2, 0.2, 0, 1, 0.02],
    rest: [0.42, 0.97, 0.24, 0.1, 0.1, 1],
    stroll: [-0.52, 1.3, 0.3, 0.02, 1, 0.06],
    look: { far: 0.3, every: 5.5, quick: 2.4 },
    breath: 1.2,
    tail: 0,
  },
};

const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const ease = (x: number) => x * x * (3 - 2 * x);
const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));

/** The speed of a full run (m/s), for a lizard of size 1. */
export const PACE = 3.6;
/** How far a foot swings to each side of the hips (m), and what share of a step it is down. */
const reach = (run: number) => mix(0.2, 0.54, run);
const down = (run: number) => mix(0.64, 0.42, run);

/** How much further through his two steps he is after `dt` at `speed`, so that no foot slides. */
export function onward(speed: number, dt: number): number {
  const run = clamp(speed / PACE, 0, 1);
  return (dt * speed * down(run)) / (2 * reach(run));
}

export interface Footing {
  /** Ahead of the hips (m), off the ground, and how far the toes point down (rad). */
  z: number;
  lift: number;
  pitch: number;
  /** It carries him. */
  down: boolean;
}

/** One foot, `at` 0 to 1 through his two steps from where it lands; `run` 0 a walk to 1 a run. */
export function footing(at: number, run: number): Footing {
  const u = at - Math.floor(at);
  const [a, f] = [reach(run), down(run)];
  if (u < f) {
    const k = u / f;
    return {
      z: a - 2 * a * k,
      lift: 0,
      pitch: 0.6 * ease(clamp((k - 0.6) / 0.4, 0, 1)),
      down: true,
    };
  }
  const v = (u - f) / (1 - f);
  return {
    z: -a + 2 * a * ease(v),
    lift: Math.sin(Math.PI * v) * mix(0.09, 0.27, run),
    // The toes trail, then come up to meet the ground.
    pitch: mix(0.6, 1, run) * (1 - ease(clamp(v * 1.5, 0, 1))) - 0.28 * Math.sin(Math.PI * v) * v,
    down: false,
  };
}

/** Always the same number from -1 to 1 for the same whole one. */
const chance = (n: number) => {
  const s = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return (s - Math.floor(s)) * 2 - 1;
};

/**
 * Where he looks, as lizards do: the head goes there at once and stays. `turn` to his left and `cock`
 * to one side, in radians.
 */
export function gaze(own: Attitude['look'], t: number): { turn: number; cock: number } {
  const n = Math.floor(t / own.every);
  const k = 1 - Math.exp(-(t - n * own.every) * own.quick);
  // Every other look is back at you.
  const to = (i: number) => (i % 2 ? own.far * chance(i) : 0);
  const cock = (i: number) => (i % 3 === 1 ? 0.3 * own.far * chance(i + 40) : 0);
  return { turn: mix(to(n - 1), to(n), k), cock: mix(cock(n - 1), cock(n), k) };
}
