/*
 * Round 11: dogfights that flow (docs/specs/drive-space.md, "Round 11"). Asked 2026-12-21: "cooler
 * lock and chases … like the WWII Spitfire style … the flow, not jerky". A pirate fighter you sit on
 * the tail of does not just weave: after a moment it throws a real manoeuvre, a hard break turn, a
 * climbing loop over the top, a scissors or a split-S dive, then rests before the next. Every AI
 * fighter turns with eased rates (it rolls into a turn, holds it, and rolls out) instead of
 * snapping to its aim.
 *
 * Pure: no three.js. The battle (lib/art/space.ts) calls these from its pilots.
 */

import type { Vec3 } from './space';

export type MoveKind = 'break' | 'loop' | 'scissors' | 'split';
export const MOVE_KINDS: MoveKind[] = ['break', 'loop', 'scissors', 'split'];

/** A manoeuvre under way: which, how long it has run, and which way it turns. */
export interface Move {
  kind: MoveKind;
  t: number;
  dir: 1 | -1;
}

/** How long each manoeuvre lasts, in seconds. */
export const MOVE_TIME: Record<MoveKind, number> = {
  break: 2.2,
  loop: 3.4,
  scissors: 3,
  split: 2.8,
};
/** How long you must sit on its tail before it acts, and how long it rests after one. */
export const MOVE_AFTER = 1;
export const MOVE_REST = 2.2;
/** How much tighter it turns during a manoeuvre than when it cruises. */
export const MOVE_RATE = 1.7;

/** The manoeuvre a fighter picks: by its number and the clock, so the pack mixes them. */
export function pickMove(id: number, time: number): Move {
  const n = Math.floor(time * 0.7) + id * 3;
  return { kind: MOVE_KINDS[n % MOVE_KINDS.length], t: 0, dir: (id + n) % 2 === 0 ? 1 : -1 };
}

const fwd = (yaw: number, pitch: number): Vec3 => [
  Math.sin(yaw) * Math.cos(pitch),
  Math.sin(pitch),
  Math.cos(yaw) * Math.cos(pitch),
];

/**
 * Where a fighter in a manoeuvre steers for now, from its place, heading and the move:
 * - break: a hard level turn to one side, dropping a little;
 * - loop: pull up steeply, then come back over the top the other way (an Immelmann);
 * - scissors: hard turns one way and the other, crossing your nose;
 * - split: roll and dive, then pull out the other way.
 */
export function moveGoal(pos: Vec3, yaw: number, m: Move, startYaw: number): Vec3 {
  const at = (dir: Vec3, k: number): Vec3 => [
    pos[0] + dir[0] * k,
    pos[1] + dir[1] * k,
    pos[2] + dir[2] * k,
  ];
  const half = m.t > MOVE_TIME[m.kind] / 2;
  if (m.kind === 'break') return at(fwd(yaw + m.dir * 1.4, -0.2), 120);
  if (m.kind === 'loop') {
    if (!half) return at(fwd(startYaw, 1.2), 120);
    return at(fwd(startYaw + Math.PI, 0.1), 120);
  }
  if (m.kind === 'scissors') {
    const side = Math.sin(m.t * 3.2) >= 0 ? m.dir : -m.dir;
    return at(fwd(yaw + side * 1.1, 0), 100);
  }
  if (!half) return at(fwd(startYaw + m.dir * 0.4, -1.2), 120);
  return at(fwd(startYaw + Math.PI, -0.1), 120);
}

/**
 * Eased turning: the turn rate it wants (proportional to how far off its aim it is, capped at
 * `rate`), and how the turn rate it has moves toward that, so turns roll in and out smoothly.
 */
export function easeTurn(current: number, off: number, rate: number, dt: number): number {
  const want = Math.max(-rate, Math.min(rate, off * 2.4));
  return current + (want - current) * Math.min(1, dt * 3.5);
}
