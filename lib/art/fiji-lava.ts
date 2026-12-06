/**
 * Drive: Fiji's lava road and the fire it lights on you (2026-12-06: "make the tracks lava in the
 * volcano"; "when you drive on lava you get on fire after a certain point, and it stays for 20
 * seconds; for the moment just graphical, like your ship is in a ball of fire").
 *
 * Pure: where the road is lava (the spiral round the fire and the way down out of it), and how long
 * on it sets you burning. components/drive/track-view.ts draws the lava; the engine the fire ball.
 */

import { LAND_CHUNK } from './fiji-land';
import { lapX } from './fiji-volcano';

/** The lava road (lap m): from the spiral's start round the fire to the foot of its descent, on
 * chunk edges. */
export const LAVA_ROAD = { FROM: 11280, TO: 14640 };

/** Whether s is on the lava road. */
export function onLava(s: number): boolean {
  const x = lapX(s);
  return x >= LAVA_ROAD.FROM && x < LAVA_ROAD.TO;
}

/** Whether the chunk from s0 is drawn as lava. */
export function lavaChunk(s0: number): boolean {
  return onLava(s0 + LAND_CHUNK / 2);
}

/** The fire: seconds on lava before you catch, how long you burn (s) once you do, and how fast the
 * heat you have soaked up goes off you once you leave it (s of heat per s). */
export const BURN = { CATCH: 3, LAST: 20, COOL: 1.5 };

export interface Burn {
  /** Seconds of heat soaked up. */
  heat: number;
  /** When the fire goes out (s), or -Infinity. */
  until: number;
}

export const COLD: Burn = { heat: 0, until: Number.NEGATIVE_INFINITY };

/** One frame: on lava you soak up heat; at CATCH you catch fire for LAST s (more lava keeps it
 * going); off it the heat drains away. */
export function stepBurn(b: Burn, lava: boolean, t: number, dt: number): Burn {
  const heat = lava ? b.heat + dt : Math.max(0, b.heat - BURN.COOL * dt);
  if (heat >= BURN.CATCH) return { heat: BURN.CATCH, until: t + BURN.LAST };
  return { heat, until: b.until };
}

/** How fiercely you burn at t (0–1): full while it lasts, dying over its last 3 s. */
export function burning(b: Burn, t: number): number {
  const left = b.until - t;
  if (left <= 0) return 0;
  return Math.min(1, left / 3);
}
