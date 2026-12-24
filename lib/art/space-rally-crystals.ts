/**
 * The copper crystals along the Mars Rally's track (docs/specs/drive-space.md, "Round 28: the works
 * along the track"). Asked 2026-12-24: "along the track … play with those crystals", then, of all
 * the colours on Mars, "The copper colour crystal the only one that treally works. The others look
 * too disconnected". So one look only. They grow where the water is: the greatest on the lake's far
 * shore, the rest by the pipeline and the factories. Pure data; crystal-land.ts draws it.
 */

import type { MarsSolid } from './mars-city';
import { type Colony, type CrystalSpot, colony, crystalSolids } from './space-crystals';
import { lakeAt, rallyFloor } from './space-rally-land';
import { beside } from './space-rally-works';

/** The one crystal look that belongs on Mars. */
export const RALLY_LOOK = 'copper-stone';

/** Metres along the track, metres to its side (+ or -), the great one's size, and the spread. */
const PLACES: [s: number, off: number, size: number, spread: number][] = [
  // The first straight: one to see before the first turn.
  [240, -128, 58, 46],
  [1500, -130, 52, 45],
  // The open side before the second jump.
  [2450, 130, 76, 46],
  [2580, -128, 50, 44],
  // By the factories, across the track from them or behind their pumps.
  [3120, 172, 46, 42],
  [3720, 128, 60, 46],
  [4080, -157, 50, 44],
  [5040, 128, 56, 46],
  // The lake: its near shore, and the greatest of all on the far one.
  [5640, 158, 54, 44],
  [6135, 238, 104, 76],
  [6540, 130, 66, 46],
  // The way home, thinning out.
  [7030, -130, 58, 46],
  [7210, -128, 42, 42],
];

/** Every colony on its own, its crystals' heights over the desert floor. */
export const RALLY_CRYSTALS: { colony: Colony; spots: CrystalSpot[] }[] = PLACES.map(
  ([s, off, size, spread], i) => {
    const { x, z } = beside(s, off);
    const c: Colony = {
      x,
      z,
      size,
      spread,
      seed: 211 + i * 7,
      shape: 'spray',
      look: RALLY_LOOK,
      round: [RALLY_LOOK],
      mid: size > 70 ? 7 : 4,
      small: size > 70 ? 18 : 10,
    };
    // Each stands on the sand under it, none in the water.
    const spots = colony(c)
      .filter((p) => lakeAt(p.at[0], p.at[2]) === 0)
      .map(
        (p): CrystalSpot => ({
          ...p,
          at: [p.at[0], p.at[1] + rallyFloor(p.at[0], p.at[2]), p.at[2]],
        }),
      );
    return { colony: c, spots };
  },
);

export const rallyCrystalSolids = (ground: number): MarsSolid[] =>
  RALLY_CRYSTALS.flatMap((c) => crystalSolids(c.spots, ground));
