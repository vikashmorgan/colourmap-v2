/**
 * The air over Mars, for your ship in free roam (docs/specs/drive-free-roam.md, "Your ship"): what it
 * must stay out of at any height, so that it may go over, under and between everything. Riders low
 * over the sand have roam-land.ts instead. Pure: no three.js.
 */

import { deepMineSolids } from './deep-mine-town';
import type { Land } from './lizard-ride';
import { marsCitySolids } from './mars-city';
import { mapOf } from './solid-map';
import { MARS_GROUND, type Vec3 } from './space';
import {
  canyonFloor,
  canyonSolids,
  caveTop,
  inCanyon,
  onCanyon,
  outOfCanyon,
  outOfPits,
} from './space-canyon-land';
import { rallyCrystalSolids } from './space-rally-crystals';
import { campSolids, rallySolids } from './space-rally-land';
import { worksSolids } from './space-rally-works';

export interface Sky {
  land: Land;
  /** Where something `r` wide really ends up: out of the ground and of everything that stands. */
  hold(p: Vec3, r: number): Vec3;
  /** The highest thing at a place: a roof, a wall's top, or the ground. */
  top(x: number, z: number, r: number): number;
  /** Whether it is down between the canyon's walls, where it follows them and not the tops. */
  deep(p: Vec3): boolean;
}

/** Nothing but the ground. */
export const openSky = (land: Land): Sky => ({
  land,
  hold: ([x, y, z], r) => [x, Math.max(y, land.floor(x, z) + r), z],
  top: (x, z) => land.floor(x, z),
  deep: () => false,
});

export function marsSky(land: Land): Sky {
  const G = MARS_GROUND;
  const solids = mapOf([
    ...marsCitySolids(G),
    ...rallySolids(G),
    ...campSolids(G),
    ...worksSolids(G),
    ...rallyCrystalSolids(G),
    ...deepMineSolids(G),
    ...canyonSolids(G),
  ]);
  return {
    land,
    hold(p, r) {
      let at = p;
      for (const to of solids.pushes(at, r)) at = to;
      const past = outOfPits([at[0], at[1] - G, at[2]]);
      if (past) at = [past[0], past[1] + G, past[2]];
      const free = outOfCanyon([at[0], at[1] - G, at[2]], r);
      if (free) return [free[0], free[1] + G, free[2]];
      // The canyon has answered for its own ground.
      if (canyonFloor(at[0], at[2]) !== null) return at;
      const least = land.floor(at[0], at[2]) + r;
      return at[1] < least ? [at[0], least, at[2]] : at;
    },
    top(x, z, r) {
      const cave = Number.isFinite(land.roof?.(x, z) ?? Number.POSITIVE_INFINITY);
      const rock = cave ? G + caveTop(onCanyon(x, z).s) : land.floor(x, z);
      return Math.max(rock, solids.top(x, z, r));
    },
    deep: ([x, y, z]) => inCanyon(x, z) && y < G + CREST,
  };
}

/** Under this height over the desert you are in the canyon, and not over it (m). */
const CREST = 95;
