/**
 * Drive: the side push and the barrel roll, on every road (docs/specs/drive-game.md, "Moves:
 * the side push and the barrel roll"). Asked 2026-12-05: "barrel rolls to the left and to the
 * right. Side push / side boost: a sudden burst sideways … mainly for slamming enemies so they
 * smash into the walls … rolls and pushes for all maps … think about playfulness so crashes are
 * part of racing."
 *
 * - Q pushes left, E pushes right: a burst straight across the road (`push`, m/s, positive to the
 *   left) on top of the driving, fading in about a quarter of a second. The road's edge hold lets
 *   go while it lasts, so a push near a wall reaches it.
 * - The same key twice within `ROLL.TAP` s, or once in the air, is a barrel roll: a hop, a full
 *   turn round the long axis, and a push of its own.
 * - Into a racer the push passes on, harder than it came (`PUSH.GIVE`, more out of a roll), and
 *   you stop most of yours.
 * - Into a wall faster than `SLAM.CRASH` m/s, you (or the racer you shoved) blow up. Slower is the
 *   wall you flow along, as ever. Pure: no three.js.
 */

import { clamp } from '@/lib/art/drive';
import { G, type Vehicle } from '@/lib/art/vehicle';

/** The push: its speed (m/s), how fast it fades (per s), the wait before the next (s), and what
 * reaches a racer: how far across (m), how far along (m), and how much harder it lands. */
export const PUSH = { SPEED: 28, FADE: 4, COOL: 0.5, ACROSS: 5, ALONG: 5.5, GIVE: 1.2 };

/** The roll: the hop (m/s up), how long the turn takes (s), its own push (m/s), the wait before
 * the next (s), the double-tap window (s), and how much harder a racer is thrown out of it. */
export const ROLL = { HOP: 5.5, TIME: 0.62, SIDE: 20, COOL: 0.9, TAP: 0.3, GIVE: 1.45 };

/** Into a wall this fast (m/s), counting the push, it is a crash: the car, or the racer. A push
 * with a wall closer than (PUSH.SPEED − CRASH) / FADE ≈ 3 m is the risk you take. */
export const SLAM = { CRASH: 16 };

/** How long after your shove a racer's crash is yours (s): a takedown. Only a racer shoved this
 * recently blows up on a wall; its own mistakes flow along it. */
export const TAKEDOWN = 2;

/** Whether a racer was shoved by you within the takedown window. */
export function shoved(at: number | undefined, t: number): boolean {
  return at !== undefined && t - at >= 0 && t - at < TAKEDOWN;
}

export type Move = 'push' | 'roll';

/** What a tap does: a roll if it is the second on that side in time, or you are in the air. */
export function moveFor(
  last: { side: number; t: number } | null,
  side: 1 | -1,
  t: number,
  air: boolean,
): Move {
  if (air) return 'roll';
  return last && last.side === side && t - last.t <= ROLL.TAP ? 'roll' : 'push';
}

/** Whether a move may start now, given when the last push and roll began. */
export function moveReady(move: Move, t: number, pushAt: number, rollAt: number): boolean {
  if (t - rollAt < ROLL.TIME) return false;
  return move === 'roll' ? t - rollAt >= ROLL.COOL : t - pushAt >= PUSH.COOL;
}

/** Starts a move on the vehicle: the push across, and for a roll the hop and the turn. */
export function startMove(v: Vehicle, move: Move, side: 1 | -1) {
  if (move === 'push') {
    v.push = side * PUSH.SPEED;
    return;
  }
  v.push = side * ROLL.SIDE;
  v.rollT = 0;
  v.rollDir = side;
  if (!v.air) {
    v.vz = Math.max(v.vz, ROLL.HOP);
    v.air = true;
    v.airTime = 0;
  }
}

/** The push fades; the roll runs its time. One sub-step of dt seconds. */
export function stepMoves(v: Vehicle, dt: number) {
  if (v.push) {
    v.push *= Math.exp(-PUSH.FADE * dt);
    if (Math.abs(v.push) < 0.3) v.push = 0;
  }
  if (v.rollT !== undefined && v.rollT >= 0) {
    v.rollT += dt;
    if (v.rollT >= ROLL.TIME) v.rollT = -1;
  }
}

/** How far round the roll is (radians, signed: positive rolls the roof to the left), eased in and
 * out so it whips through the middle. */
export function rollAngle(v: Vehicle): number {
  if (v.rollT === undefined || v.rollT < 0) return 0;
  const k = clamp(v.rollT / ROLL.TIME, 0, 1);
  const e = k * k * (3 - 2 * k);
  return (v.rollDir ?? 1) * e * Math.PI * 2;
}

/** Whether the vehicle is mid-roll. */
export function rolling(v: Vehicle): boolean {
  return v.rollT !== undefined && v.rollT >= 0;
}

/**
 * A push meeting a racer: given where the racer is from you along the road (ds) and across it
 * (du, positive left), the speed it is thrown across at (signed), or null if the push misses.
 * It must be on the side you push toward, close beside you.
 */
export function pushHits(push: number, ds: number, du: number, roll: boolean): number | null {
  if (Math.abs(push) < 8) return null;
  if (Math.abs(ds) > PUSH.ALONG) return null;
  const side = Math.sign(push);
  const across = du * side;
  if (across <= 0 || across > PUSH.ACROSS) return null;
  return push * (roll ? ROLL.GIVE : PUSH.GIVE);
}

/** How hard a vehicle meets a wall (m/s into it), counting its push: (nx, ny) is the wall's normal
 * (out of the wall), (rx, ry) the direction the push points (the road's left). */
export function slamSpeed(
  v: Pick<Vehicle, 'vx' | 'vy' | 'push'>,
  nx: number,
  ny: number,
  rx: number,
  ry: number,
): number {
  const p = v.push ?? 0;
  return Math.max(0, -((v.vx + p * rx) * nx + (v.vy + p * ry) * ny));
}

/** How long a roll's hop keeps the car up (s), for the tests: about the roll's own time. */
export function hopTime(airGravity = 1): number {
  return (2 * ROLL.HOP) / (G * airGravity);
}
