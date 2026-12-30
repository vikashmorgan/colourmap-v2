/**
 * How your ship moves in the space game: the Drive game's own feel (docs/specs/drive-space.md,
 * "Round 39"). Asked 2026-12-25: "more tilt to the movements of ship like in the drive game same
 * dynamics as drive game". The numbers are the hover ship's on the Drive's Mars
 * (lib/art/vehicle.ts), so the two stay alike. Right is positive, as on the pad. Pure.
 */

import { clamp, ease } from './drive';
import { AIR_LEAN, MARS_HANDLING, SHIP_LEAN } from './vehicle';

/** The most it leans into a turn (radians, about 60 degrees). */
export const FULL_LEAN = SHIP_LEAN * MARS_HANDLING.lean;
/** How much of the ship's lean the camera takes. */
export const CAMERA_LEAN = 0.35;
/** Share of the steering kept in a jump, and of the turn the flight follows there. */
export const AIR_STEER = MARS_HANDLING.air ?? 0;

/** How a ride handles in a race, each against your ship's 1: how tight it turns, how quickly it goes over
 * and into the turn, how soon its way follows its nose, and how much speed a slide costs it. */
export interface Handling {
  turn: number;
  quick: number;
  grip: number;
  scrub: number;
}
export const SHIP_HANDLING: Handling = { turn: 1, quick: 1, grip: 1, scrub: 1 };

/** The turn rate, easing toward what the stick asks: it swings in and swings out. */
export function swingTo(rate: number, want: number, air: boolean, dt: number, quick = 1): number {
  return ease(rate, want, (air ? 3 : 8) * MARS_HANDLING.turn * quick, dt);
}

/** The lean, from the share of its full turn it makes now (-1..1). In a jump it follows the stick
 * and goes a little further; on the ground `slope` tips it with the land under it. */
export function leanTo(
  roll: number,
  turning: number,
  air: boolean,
  dt: number,
  slope = 0,
  quick = 1,
): number {
  const most = FULL_LEAN * (air ? AIR_LEAN : 1);
  return ease(roll, clamp(turning, -1, 1) * most + (air ? 0 : slope), (air ? 4 : 6) * quick, dt);
}
