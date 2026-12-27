/**
 * The golden eggs over Mars (docs/specs/drive-space.md, "Round 44"). Asked 2026-12-26, of the ones
 * that float in Dalí's throne room: "the golden eggs are really cool, so we can put more golden eggs
 * floating around on the surface of Mars." Pure: where each hangs, how it stirs and what of it is
 * solid. The view is components/space/mars-eggs.ts.
 */

import type { MarsSolid } from './mars-city';

/** One egg: its middle (x, height over the desert floor, z) and half its length, in metres. */
export type Egg = [x: number, y: number, z: number, half: number];

/** An egg's widest is this much of its length, a little below its middle. */
export const EGG = { wide: 0.74, blunt: 0.13 };

/** In small families, a great one with its little ones, out where the desert is empty. The ones at
 * the lizard's dunes are small and hang ahead of the rider. */
export const MARS_EGGS: Egg[] = [
  // West, past the crystals.
  [-2904, 45, -581, 27],
  [-2986, 35, -647, 10],
  [-2824, 74, -598, 13],
  [-3024, 63, -549, 8],
  // Below the gate home.
  [-1183, 56, -631, 36],
  [-1290, 66, -596, 11],
  [-1167, 48, -538, 19],
  [-1329, 65, -549, 12],
  [-1669, 114, 379, 37],
  [-1790, 102, 288, 13],
  [-1677, 101, 204, 18],
  [-1149, 109, 700, 21],
  [-1192, 31, 766, 10],
  [-1184, 44, 655, 8],
  [-2137, 72, 1311, 29],
  [-2200, 73, 1250, 13],
  [-2194, 77, 1356, 11],
  // The middle of the plain.
  [369, 82, -255, 41],
  [242, 37, -86, 13],
  [-133, 76, -1368, 32],
  [-257, 54, -1297, 10],
  [-50, 83, -1489, 15],
  // Beside the race: the first three hang ahead of you on the grid.
  [-1040, 134, -3461, 26],
  [-1002, 116, -3448, 9],
  [-1086, 114, -3458, 11],
  [1221, 60, -2623, 27],
  [1177, 49, -2711, 10],
  [1088, 51, -2677, 9],
  [-2586, 70, -2656, 30],
  [-2495, 58, -2641, 9],
  // East, before the sun.
  [3198, 63, -1810, 43],
  [3363, 64, -1750, 18],
  [3099, 38, -1983, 21],
  [3272, 69, -1917, 13],
  [1823, 86, 926, 31],
  [1886, 79, 1030, 19],
  [1664, 65, 960, 18],
  [1701, 52, 1003, 16],
  // Round the oasis.
  [1558, 52, 2008, 33],
  [1587, 37, 1841, 17],
  [1493, 67, 2063, 13],
  [1467, 46, 2144, 14],
  [2592, 87, 1498, 33],
  [2701, 29, 1458, 9],
  [2480, 90, 1554, 15],
  [2599, 44, 3329, 21],
  [2550, 45, 3403, 11],
  [2546, 45, 3256, 8],
  [2642, 58, 3277, 10],
  // Over the lizard's dunes.
  [-620, 50, 2788, 17],
  [-655, 45, 2815, 6],
  [-584, 58, 2806, 10],
  [-644, 62, 2762, 4],
];

/** Half its width at a height along it (-1 blunt end, 1 pointed end), for a length of 2. */
export const eggWide = (up: number) =>
  Math.sqrt(Math.max(0, 1 - up * up)) * EGG.wide * (1 - EGG.blunt * up);

/** How far an egg rises and sinks as it floats, for its size (m either way). */
export const eggBob = (half: number) => 1 + half * 0.07;

/** What you bump into: a ball in each, a little inside its ends. */
export function eggSolids(ground: number): MarsSolid[] {
  return MARS_EGGS.map(([x, y, z, half]) => ({
    kind: 'ball',
    pos: [x, ground + y, z],
    r: half * 0.86,
    tag: 'egg',
  }));
}
