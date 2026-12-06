/**
 * Drive: Fiji's obstacles (docs/specs/drive-fiji.md, step 8). The rows themselves are in
 * lib/art/tracks/fiji.json, placed by the fairness checks (lib/art/drive-skill.ts
 * `obstacleProblems`) like every other world's. Each keeps the game's danger bands; what it is made
 * of follows where it stands: tall stone pillars in the shallows, low wide coral heads, lava rocks
 * on the spiral round the fire.
 */

import { lapX } from './fiji-volcano';

export type FijiRock = 'stone' | 'coral' | 'lava';

/** Where each kind stands (lap m): coral from CORAL.FROM to CORAL.TO, lava from LAVA on, stone
 * elsewhere. */
export const ROCK_ZONES = { CORAL: { FROM: 3000, TO: 4200 }, LAVA: 11120 };

/** The cores' colours (sRGB): sandstone, coral pink, dark basalt. */
export const ROCK_COLOUR: Record<FijiRock, number> = {
  stone: 0xb89a78,
  coral: 0xff7a6b,
  lava: 0x2a1c18,
};

/** What the obstacle at s is made of. */
export function fijiRock(s: number): FijiRock {
  const x = lapX(s);
  if (x >= ROCK_ZONES.LAVA) return 'lava';
  if (x >= ROCK_ZONES.CORAL.FROM && x < ROCK_ZONES.CORAL.TO) return 'coral';
  return 'stone';
}

/** The skin for components/drive/obstacles-view.ts: each core's colour. */
export function fijiObstacleSkin(o: { s: number }): number {
  return ROCK_COLOUR[fijiRock(o.s)];
}
