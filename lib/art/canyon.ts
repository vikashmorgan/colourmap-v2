/**
 * The canyon behind the lizard men's camp (docs/specs/drive-story.md, "The canyon"): where its crags
 * stand, and who stands on them. Pure: no three.js.
 */

import { inTown, OUTPOST } from './faction-towns';
import type { Post } from './lizard-land';
import type { Vec2 } from './lizard-ride';
import { MARS_GROUND } from './space';

/** One crag: its middle, how wide its foot is and how high it stands over the plain (m). */
export interface Crag {
  x: number;
  z: number;
  r: number;
  high: number;
}
/** The one he stands on is the first. The way from the camp to the mouth stays free between them. */
export const CRAGS: readonly Crag[] = [
  { x: -702, z: 2836, r: 10, high: 53 },
  // On the right, in front of the smooth hill.
  { x: -716, z: 2806, r: 16, high: 37 },
  { x: -731, z: 2796, r: 17, high: 41 },
  { x: -738, z: 2822, r: 22, high: 72 },
  // On the left, from the camp to the mouth.
  { x: -616, z: 2824, r: 11, high: 17 },
  { x: -607, z: 2847, r: 16, high: 33 },
  { x: -611, z: 2880, r: 17, high: 45 },
  { x: -586, z: 2866, r: 18, high: 38 },
  // Beyond the mouth, on its far side.
  { x: -640, z: 2914, r: 16, high: 39 },
  { x: -672, z: 2926, r: 19, high: 30 },
  { x: -705, z: 2936, r: 20, high: 33 },
];
const LOOKOUT = CRAGS[0];
/** Where the boots of the one who watches are. */
export const WATCHER: [number, number, number] = [
  LOOKOUT.x,
  MARS_GROUND + LOOKOUT.high * 1.005,
  LOOKOUT.z,
];
/** From here he stands before the moon. */
export const SEEN_FROM: Vec2 = [-627, 2712];
/** The fires that show the way in: from the gap (m), how wide, how high, and how far each is behind the
 * others in its flicker (s). */
export const TORCHES = [
  { off: [-30, 2], r: 1.8, high: 8, lag: 0 },
  { off: [-74, 10], r: 3, high: 13, lag: 1.4 },
  { off: [26, -20], r: 1.6, high: 7, lag: 2.3 },
] as const;

/** What you cannot walk through on the way there. */
export const canyonPosts = (): Post[] => [
  ...CRAGS.map(({ x, z, r }) => ({ x, z, r: r * 1.12 })),
  // The end of the near ridge.
  ...[-128, -118, -108].map((x) => {
    const [wx, wz] = inTown(OUTPOST, x, -14);
    return { x: wx, z: wz, r: 9 };
  }),
];
