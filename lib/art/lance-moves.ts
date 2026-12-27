/**
 * How a lance is held between its thrusts (docs/specs/drive-blade.md, "Lances"): waiting, walking,
 * stopping a blade with the shaft, leaning on one, thrown back. The moves are in `lance-keys.ts`.
 * Pure: no three.js.
 */

import type { Manner } from './blade-gait';
import {
  LOCKED,
  type MoveId,
  mix,
  movePose,
  type Pose,
  PRESSING,
  REBOUND,
  YIELDING,
} from './blade-moves';
import { LANCE_READY, type LanceMoveId } from './lance-keys';

/** What a lancer strings together: one, then maybe another, then the sweep at your legs. */
export const LANCE_CHAIN: LanceMoveId[] = ['jab', 'stoop', 'scythe'];

/** From where it stands off, begins, uses the other end, and leaps (m). */
export const LANCER = {
  far: 5.3,
  near: 4,
  strikes: 5.6,
  inside: 2.4,
  leap: [4.8, 8.6],
  /** Its lance cut through: what is left of its guard, how long it staggers (s), how it is thrown (m/s). */
  left: 0.7,
  stagger: 0.8,
  thrown: 12,
} as const;

const held = (p: Partial<Pose>): Pose => ({ ...LANCE_READY, ...p });

/** Nobody near: the lance level at its side in one hand. */
const CARRY = held({
  hilt: [0.4, -0.08, 0.04],
  blade: [0.05, 0.1, 0.99],
  twist: 0,
  lean: 0.04,
  drop: 0.05,
  left: [-0.12, 0.04],
  right: [0.12, -0.04],
  palm: [-0.36, -0.12, 0.08],
});
/** Over the right shoulder, the point behind it, in no hurry. */
const SHOULDERED = held({
  ...CARRY,
  hilt: [0.33, 0.12, 0.3],
  blade: [0.12, 0.52, -0.85],
  palm: [-0.5, -0.06, 0.05],
});
/** Creeping: low and long beside it, the other hand out ahead. */
const STALKING = held({
  ...CARRY,
  hilt: [0.44, 0.02, -0.12],
  blade: [0.02, 0.06, 1],
  lean: 0.1,
  palm: [-0.42, 0.12, 0.3],
});

/** Held poses for the moments it stands off. */
const POSES: Pose[] = [
  // Stood on its foot like a flagpole, the other arm out: come, then.
  held({
    hilt: [0.42, 0.2, 0.16],
    blade: [0.04, 1, 0.04],
    twist: 0.1,
    lean: -0.06,
    drop: 0.06,
    left: [-0.2, 0.14],
    right: [0.22, -0.12],
    palm: [-0.56, 0.16, 0.16],
  }),
  // Over the head, the point down at you, a hand held out along it.
  held({
    hilt: [0.36, 0.76, -0.1],
    blade: [-0.12, -0.12, 0.98],
    twist: 0.95,
    lean: -0.1,
    drop: 0.34,
    left: [-0.18, 0.56],
    right: [0.28, -0.46],
  }),
  // Down on its haunches behind the point.
  held({
    hilt: [0.3, 0.12, -0.16],
    blade: [-0.12, 0.26, 0.96],
    twist: 1,
    lean: 0.5,
    drop: 0.72,
    left: [-0.22, 0.6],
    right: [0.38, -0.54],
  }),
];
export const LANCE_POSES = POSES.length;

const GUARDS = {
  /** Across, over its brow. */
  high: held({
    hilt: [0.36, 0.56, 0.4],
    blade: [-0.98, 0.14, 0.1],
    twist: 0.15,
    lean: -0.04,
    drop: 0.32,
  }),
  /** Upright before it. */
  upright: held({
    hilt: [0.06, -0.14, 0.42],
    blade: [-0.12, 0.98, 0.12],
    twist: 0.1,
    lean: 0.06,
    drop: 0.28,
  }),
  /** Across its thighs. */
  low: held({
    hilt: [0.36, 0.04, 0.4],
    blade: [-0.98, -0.16, 0.12],
    twist: 0.1,
    lean: 0.2,
    drop: 0.42,
  }),
  /** Slantwise: before it knows from where. */
  slant: held({
    hilt: [0.3, 0.06, 0.38],
    blade: [-0.72, 0.68, 0.14],
    twist: 0.2,
    lean: 0.04,
    drop: 0.28,
  }),
};

/** The shaft, square across the way your blade comes. */
export function lanceGuard(against: MoveId | null): Pose {
  switch (against) {
    case null:
      return GUARDS.slant;
    case 'cut3':
    case 'whirl':
    case 'spin':
    case 'dash':
    case 'part':
    case 'round':
    case 'throw':
    case 'lunge':
    case 'back':
      return GUARDS.upright;
    case 'rise':
    case 'reap':
      return GUARDS.low;
    default:
      return GUARDS.high;
  }
}

const REELED = held({
  hilt: [0.4, 0.2, 0.06],
  blade: [0.42, 0.82, 0.36],
  twist: 0.6,
  lean: -0.32,
  side: 0.14,
  drop: 0.16,
  left: [-0.14, 0.34],
  right: [0.18, -0.36],
  palm: [-0.46, 0.36, 0.22],
});
export const lanceReel = (): Pose => REELED;

/** Thrown back through the air: the lance held out wide to keep from turning over it. */
const FLYING = held({
  hilt: [0.44, 0.5, 0.0],
  blade: [0.55, 0.8, 0.1],
  twist: 0.4,
  lean: -0.6,
  tuck: 0.35,
  palm: [-0.5, 0.5, 0.1],
});
export const lanceFlung = (): Pose => FLYING;

/** The body of two locked blades, but the shaft level between both hands, your blade on it. */
export function lanceLock(press: number, t: number): Pose {
  const k = Math.max(-1, Math.min(1, press));
  const p = mix(LOCKED, k > 0 ? PRESSING : YIELDING, Math.abs(k));
  const heave = Math.sin(t * 6.7) * 0.5 + Math.sin(t * 12.3 + 1) * 0.5;
  const shake = Math.sin(t * 67) * 0.6 + Math.sin(t * 101 + 2) * 0.4;
  return {
    ...p,
    hilt: [0.34, p.hilt[1] + 0.02 + shake * 0.004, p.hilt[2] - 0.02 + heave * 0.025],
    blade: [-0.99, 0.1 + shake * 0.006, 0.08],
    twist: heave * 0.05,
    lean: p.lean + heave * 0.035,
    palm: null,
  };
}

/** Stopped by a blade: the point is beaten aside and up, and the arms give. */
export function lanceRebound(id: LanceMoveId, t: number): Pose {
  const p = movePose(id, Math.min(0, t));
  const u = Math.sin((Math.min(1, Math.max(0, t) / REBOUND.time) * Math.PI) / 2);
  const [x, y, z] = p.blade;
  return {
    ...p,
    hilt: [p.hilt[0] + 0.05 * u, p.hilt[1] + 0.03 * u, p.hilt[2] - 0.14 * u],
    blade: [x + 0.42 * u, y + 0.24 * u, z],
    twist: p.twist + 0.35 * u,
    lean: p.lean - 0.2 * u,
  };
}

const unit = (x: number, y: number, z: number): [number, number, number] => {
  const l = Math.hypot(x, y, z);
  return [x / l, y / l, z / l];
};

/** Waiting with the point on you: it draws small circles, and now and then feints. */
export function lanceReady(t: number): Pose {
  const { hilt, blade } = LANCE_READY;
  const feint = Math.max(0, Math.sin(t * 1.9)) ** 14;
  return {
    ...LANCE_READY,
    hilt: [hilt[0], hilt[1] + 0.02 * Math.sin(t * 2.7), hilt[2] + 0.22 * feint],
    blade: unit(blade[0] + 0.06 * Math.sin(t * 2.7), blade[1] + 0.05 * Math.cos(t * 2.7), blade[2]),
    twist: LANCE_READY.twist - 0.3 * feint,
    lean: LANCE_READY.lean + 0.12 * feint,
  };
}

/** With room, every `LANCE_ROUND` seconds the lance goes twice round over its head and comes down ready. */
export const LANCE_ROUND = 6.4;
const WHEEL = 2;
export function lanceFlourish(t: number): Pose {
  const u = (t % LANCE_ROUND) - (LANCE_ROUND - WHEEL);
  if (u < 0) return lanceReady(t);
  // Up in the first part, round, and down again in the last.
  const s = Math.max(0, Math.min(1, Math.min(u, WHEEL - u) / 0.45));
  const high = s * s * (3 - 2 * s);
  const v = u / WHEEL;
  const a = Math.PI * 4 * v * v * (3 - 2 * v);
  const from = lanceReady(t);
  const { hilt } = from;
  return {
    ...from,
    hilt: [
      hilt[0] + (0.22 - hilt[0]) * high,
      hilt[1] + (0.92 - hilt[1]) * high,
      hilt[2] + (0.1 - hilt[2]) * high,
    ],
    blade: unit(-Math.sin(a) - 0.16 * (1 - high), 0.14 - 0.06 * high, Math.cos(a)),
    twist: from.twist * (1 - 0.7 * high),
    lean: from.lean * (1 - high),
    palm: high > 0.3 && u < WHEEL * 0.8 ? [-0.5, 0.24, 0.2] : null,
  };
}

/** Pose `n`, `t` seconds in: it settles into it and breathes. */
export function lancePower(n: number, t: number): Pose {
  const p = POSES[n % POSES.length];
  const breath = Math.sin(t * 2.4) * 0.012;
  return {
    ...p,
    hilt: [p.hilt[0], p.hilt[1] + breath, p.hilt[2]],
    lean: p.lean + breath,
    drop: p.drop + 0.05 * (1 - Math.exp(-2.2 * t)),
  };
}

export const lanceWalk = (manner: Manner | null): Pose =>
  manner === 'cowboy' ? SHOULDERED : manner === 'prowl' ? STALKING : CARRY;
