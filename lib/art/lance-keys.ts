/**
 * What a lance does (docs/specs/drive-blade.md, "Lances"): how long each move takes, how far it
 * reaches and the shape of the body through it. Only numbers; `blade-moves.ts` takes them in with the
 * blade's own, and `lance-moves.ts` has how it is held in between.
 *
 * Asked 2026-12-27: "some real lizard men. And they have lances … make good fighting with lances and
 * how it works against us with the sword".
 *
 * The right hand holds the shaft behind, at the hip, and never lets it slip; the left is the one in
 * front, and the shaft runs through it. `hilt` is the right hand, `blade` the way the point goes.
 */

import type { Key, Move, Pose } from './blade-moves';

export type LanceMoveId = 'jab' | 'stoop' | 'scythe' | 'butt' | 'pounce';

/**
 * It keeps you at a distance: it lands from 4.5 m, where a blade needs 3.1. Nearer than `inside` the
 * point is already behind you.
 */
export const LANCE_MOVES: Record<LanceMoveId, Move> = {
  jab: {
    name: 'Thrust',
    time: 0.82,
    hit: 0.3,
    chain: 0.5,
    carry: 1.6,
    gap: 3.2,
    reach: 4.5,
    arc: 0.26,
    damage: 11,
    poise: 14,
    breaks: false,
    knock: 3,
    stop: 0.06,
    spin: 0,
    burst: 0,
    inside: 1.95,
    point: true,
  },
  stoop: {
    name: 'High thrust',
    time: 0.88,
    hit: 0.34,
    chain: 0.54,
    carry: 1.8,
    gap: 3.1,
    reach: 4.4,
    arc: 0.26,
    damage: 13,
    poise: 18,
    breaks: false,
    knock: 3.5,
    stop: 0.07,
    spin: 0,
    burst: 0,
    inside: 1.95,
    point: true,
  },
  scythe: {
    name: 'Low sweep',
    time: 1.2,
    hit: 0.52,
    chain: 0.8,
    carry: 1.4,
    gap: 2.9,
    reach: 4.3,
    arc: 1.3,
    damage: 16,
    poise: 30,
    breaks: false,
    knock: 7,
    stop: 0.1,
    spin: 0,
    burst: 0,
    inside: 1.5,
  },
  butt: {
    name: 'The other end',
    time: 0.72,
    hit: 0.24,
    chain: 0.5,
    carry: 0.9,
    gap: 1.7,
    reach: 2.7,
    arc: 0.9,
    damage: 6,
    poise: 20,
    breaks: false,
    knock: 13,
    stop: 0.08,
    spin: 0,
    burst: 0,
  },
  pounce: {
    name: 'Pounce',
    time: 1.35,
    hit: 0.72,
    chain: 1.1,
    carry: 7,
    gap: 2.3,
    reach: 3.4,
    arc: 0.8,
    damage: 22,
    poise: 44,
    breaks: true,
    knock: 7,
    stop: 0.14,
    spin: 0,
    burst: 2.6,
  },
};

/** Ready: side on, the point at your chest. */
export const LANCE_READY: Pose = {
  hilt: [0.27, 0.06, -0.06],
  blade: [-0.16, 0.14, 0.97],
  twist: 0.85,
  lean: 0.14,
  side: 0,
  turn: 0,
  drop: 0.3,
  tuck: 0,
  left: [-0.12, 0.46],
  right: [0.26, -0.42],
  palm: null,
};

const LONG = {
  left: [-0.14, 0.74] as [number, number],
  right: [0.26, -0.62] as [number, number],
};

/** Timed from the moment each lands, like the blade's. */
export const LANCE_KEYS: Record<LanceMoveId, Key[]> = {
  // Drawn back past the hip, then the whole body behind it, from the back foot out through the point.
  jab: [
    { ...LANCE_READY, at: -0.3 },
    {
      at: -0.13,
      hilt: [0.32, 0.1, -0.3],
      blade: [-0.16, 0.1, 0.98],
      twist: 1.2,
      lean: 0,
      drop: 0.4,
    },
    { at: -0.05, hilt: [0.28, 0.2, 0.06], blade: [-0.12, 0.08, 0.99], twist: 0.7, lean: 0.2 },
    {
      at: 0,
      hilt: [0.12, 0.34, 0.5],
      blade: [-0.03, 0.05, 1],
      twist: -0.12,
      lean: 0.4,
      drop: 0.44,
      ...LONG,
    },
    { at: 0.07, hilt: [0.11, 0.35, 0.53], blade: [-0.02, 0.05, 1], twist: -0.2, lean: 0.42 },
    { at: 0.24, hilt: [0.28, 0.14, -0.02], blade: [-0.14, 0.12, 0.98], twist: 0.8, lean: 0.16 },
    { ...LANCE_READY, at: 0.44 },
  ],
  // From over the shoulder, down past a guard.
  stoop: [
    { ...LANCE_READY, at: -0.34 },
    {
      at: -0.15,
      hilt: [0.36, 0.7, -0.16],
      blade: [-0.16, -0.02, 0.98],
      twist: 1.05,
      lean: -0.16,
      drop: 0.2,
    },
    { at: -0.05, hilt: [0.32, 0.74, 0.12], blade: [-0.14, -0.1, 0.98], twist: 0.6, lean: 0.1 },
    {
      at: 0,
      hilt: [0.16, 0.66, 0.5],
      blade: [-0.05, -0.2, 0.98],
      twist: -0.1,
      lean: 0.38,
      drop: 0.34,
      ...LONG,
    },
    { at: 0.07, hilt: [0.15, 0.63, 0.53], blade: [-0.04, -0.24, 0.97], twist: -0.18, lean: 0.42 },
    { at: 0.27, hilt: [0.32, 0.4, 0.0], blade: [-0.15, 0.1, 0.98], twist: 0.7, lean: 0.12 },
    { ...LANCE_READY, at: 0.5 },
  ],
  // Swung out to the right and round at the legs: over it, not through it.
  scythe: [
    { ...LANCE_READY, at: -0.52 },
    {
      at: -0.26,
      hilt: [0.36, 0.2, -0.06],
      blade: [0.94, 0.1, 0.3],
      twist: 1.25,
      lean: 0.14,
      drop: 0.42,
      ...LONG,
    },
    {
      at: -0.1,
      hilt: [0.36, 0.06, 0.12],
      blade: [0.93, -0.18, 0.36],
      twist: 0.9,
      lean: 0.34,
      drop: 0.58,
    },
    {
      at: 0,
      hilt: [0.16, 0.0, 0.42],
      blade: [0.1, -0.24, 0.97],
      twist: 0.1,
      lean: 0.46,
      drop: 0.66,
    },
    { at: 0.07, hilt: [-0.04, 0.04, 0.42], blade: [-0.76, -0.2, 0.62], twist: -0.5, lean: 0.42 },
    {
      at: 0.17,
      hilt: [-0.12, 0.12, 0.34],
      blade: [-0.98, -0.02, 0.18],
      twist: -0.8,
      lean: 0.28,
      drop: 0.48,
    },
    { at: 0.42, hilt: [0.16, 0.16, 0.12], blade: [-0.5, 0.2, 0.84], twist: 0.3, lean: 0.16 },
    { ...LANCE_READY, at: 0.66 },
  ],
  // You are inside its point: the shaft turns over and its foot comes up into you.
  butt: [
    { ...LANCE_READY, at: -0.24 },
    {
      at: -0.1,
      hilt: [0.34, 0.24, 0.04],
      blade: [-0.3, 0.88, 0.36],
      twist: 0.9,
      lean: 0.04,
      drop: 0.36,
    },
    {
      at: 0,
      hilt: [0.1, 0.24, 0.5],
      blade: [-0.2, 0.66, -0.72],
      twist: -0.55,
      lean: 0.34,
      drop: 0.36,
      left: [-0.2, -0.36],
      right: [0.18, 0.5],
    },
    { at: 0.08, hilt: [0.08, 0.28, 0.52], blade: [-0.2, 0.6, -0.78], twist: -0.65, lean: 0.36 },
    { at: 0.26, hilt: [0.26, 0.2, 0.16], blade: [-0.24, 0.88, 0.4], twist: 0.4, lean: 0.14 },
    { ...LANCE_READY, at: 0.46 },
  ],
  // Up, the lance over its head, and down behind the point.
  pounce: [
    { ...LANCE_READY, at: -0.72 },
    {
      at: -0.58,
      hilt: [0.3, 0.2, 0.0],
      blade: [-0.2, 0.5, 0.84],
      twist: 0.7,
      lean: 0.3,
      drop: 0.6,
    },
    {
      at: -0.36,
      hilt: [0.36, 0.76, -0.02],
      blade: [-0.14, 0.12, 0.98],
      twist: 0.8,
      lean: -0.24,
      tuck: 0.55,
      drop: 0.2,
    },
    {
      at: -0.1,
      hilt: [0.32, 0.8, 0.08],
      blade: [-0.12, -0.3, 0.95],
      twist: 0.5,
      lean: 0.04,
      tuck: 0.6,
    },
    {
      at: 0,
      hilt: [0.14, 0.52, 0.46],
      blade: [-0.05, -0.38, 0.92],
      twist: 0,
      lean: 0.5,
      drop: 0.56,
      ...LONG,
    },
    { at: 0.1, hilt: [0.13, 0.46, 0.48], blade: [-0.05, -0.4, 0.91], lean: 0.56, drop: 0.64 },
    {
      at: 0.34,
      hilt: [0.2, 0.36, 0.3],
      blade: [-0.1, -0.2, 0.97],
      twist: 0.3,
      lean: 0.36,
      drop: 0.5,
    },
    { ...LANCE_READY, at: 0.62 },
  ],
};
