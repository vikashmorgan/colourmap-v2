/**
 * The forgotten ones in the miners' pit (docs/specs/drive-small-robots.md): where each of them creeps
 * about, on the two broad steps round the fight. Pure: no three.js.
 */

import { BOWLS, clearOfWay, LOW_STEPS, SEATS } from './miners-pit';
import type { Vec2 } from './small-follow';

/** Between these they walk (m from the middle): outside the fires, before the seats. */
export const RING = { from: LOW_STEPS[0].r + 0.7, to: SEATS.from - 0.8 };

/** How high the floor is there. The two ways through the steps lie as low as the fight. */
export function pitFloor(x: number, z: number): number {
  const r = Math.hypot(x, z);
  if (r < LOW_STEPS[0].r || Math.abs(x) < Math.sin(clearOfWay(r)) * r) return 0;
  return r < LOW_STEPS[1].r ? LOW_STEPS[0].y : LOW_STEPS[1].y;
}

/** The nearest place to it that is not in a fire. */
export function pitHold([x, z]: Vec2): Vec2 {
  for (const [bx, bz] of BOWLS) {
    const d = Math.hypot(x - bx, z - bz);
    if (d < HOT)
      return d > 0 ? [bx + ((x - bx) / d) * HOT, bz + ((z - bz) / d) * HOT] : [bx + HOT, bz];
  }
  return [x, z];
}
/** How near a fire it goes (m). */
const HOT = 1.3;

/** Which way the home of each lies (radians, -π/2 is the far side as the fight opens). The
 * second and the third are in the picture then. */
export const HOMES = [-0.3, -0.95, -2.2, -2.85, 1.0];
/** How far round from home one goes (radians). */
const ROAM = 0.24;

/** The places that the `i`-th knows, all on its own side of the ways. */
export function haunts(i: number): Vec2[] {
  const home = HOMES[i % HOMES.length];
  return Array.from({ length: 7 }, (_, k) => {
    const a = home + ROAM * ((k / 6) * 2 - 1);
    const r = RING.from + (RING.to - RING.from) * ((k * 0.41 + i * 0.27) % 1);
    return [Math.cos(a) * r, Math.sin(a) * r];
  });
}
