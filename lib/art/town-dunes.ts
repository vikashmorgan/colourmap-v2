/**
 * The dunes round a town (docs/specs/drive-towns.md; asked 2026-12-26: "we need dunes around them").
 * They are the ones the sand's own picture shows (lizard-land.ts), standing higher here, so a town
 * lies in a hollow among them and you see all of it from the first crest. Pure.
 */

import { fromTown, inTown, SHIP_HALL, TOWNS, type TownSide } from './faction-towns';
import { duneLift } from './lizard-land';
import { drift } from './rebel-plan';

/** How much higher than on the open plain they stand. */
export const TALLER = 3.4;
/** Where they have died away again into sand that is only painted (m from the town). */
export const DUNES_END = 1500;

/** The level of water and bank there (m over the sand). */
const TRODDEN = 0.25;

const ease = (a: number, b: number, v: number) => {
  const k = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return k * k * (3 - 2 * k);
};

/** How level the sand lies at a place on Mars: 1 in the town and by its water, 0 out in the dunes. */
export function levelAt(
  side: TownSide,
  x: number,
  z: number,
  lake?: { x: number; z: number; r: number },
): number {
  const t = TOWNS[side].at;
  const town = 1 - ease(t.r - 20, t.r + 60, Math.hypot(x - t.x, z - t.z));
  const shore = lake ? 1 - ease(lake.r - 20, lake.r + 70, Math.hypot(x - lake.x, z - lake.z)) : 0;
  if (side !== 'rebel') return Math.max(town, shore);
  // The floor of the hall in their ship, which runs out past the edge of the town.
  const [a, b] = inTown(t, SHIP_HALL.x, SHIP_HALL.z);
  return Math.max(town, 1 - ease(SHIP_HALL.r, SHIP_HALL.r + 45, Math.hypot(x - a, z - b)));
}

/** How high the sand stands there over the desert's floor (m). */
export function duneAt(
  side: TownSide,
  x: number,
  z: number,
  lake?: { x: number; z: number; r: number },
): number {
  const t = TOWNS[side].at;
  const far = 1 - ease(700, DUNES_END, Math.hypot(x - t.x, z - t.z));
  const dune = Math.max(0, duneLift(x, z, levelAt(side, x, z, lake)) - 0.12) * TALLER * far;
  return side === 'rebel' ? Math.max(dune, drift(...fromTown(t, x, z))) : dune;
}

/** How high a lake lies beside a town. On Mars its banks stand 4 m over the water; where a town was
 * built they were trodden and dug level, so nothing on the shore is buried in them. */
export function shoreAt(side: TownSide, x: number, z: number, y: number): number {
  const t = TOWNS[side].at;
  const wild = ease(t.r + 10, t.r + 110, Math.hypot(x - t.x, z - t.z));
  return TRODDEN + (y - TRODDEN) * wild;
}
