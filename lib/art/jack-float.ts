/**
 * Crocodile Jack's yoga on the water (docs/specs/drive-jack-float.md): small wooden platforms on his
 * lake, he in the middle, women round him who stretch, and his men who keep watch. Where everything
 * stands. Pure, no three.js. The middle of his platform is 0,0 and the water's level is 0; you come
 * over the jetty from +z.
 */

import type { Post } from './jack-lake';
import type { Look } from './jack-yoga';

/** How high the planks lie over the water. */
export const PLANKS = 1.15;
export interface Raft {
  x: number;
  z: number;
  yaw: number;
  wide: number;
  long: number;
}
/** His own first, then the small ones round it. */
export const RAFTS: Raft[] = [
  { x: 0, z: -0.6, yaw: 0, wide: 10.4, long: 7.6 },
  { x: -9.2, z: -6.2, yaw: 0.16, wide: 4.6, long: 4.4 },
  { x: 8.6, z: -6.4, yaw: -0.2, wide: 4.6, long: 4.4 },
  { x: -5.8, z: -12, yaw: 0.1, wide: 4.6, long: 4.2 },
  { x: 5.6, z: -12, yaw: -0.08, wide: 4.6, long: 4.2 },
  { x: -9.4, z: 1.6, yaw: 0.2, wide: 4.2, long: 4 },
  { x: 9.6, z: 1.8, yaw: -0.2, wide: 4.2, long: 4 },
];
/** The jetty you come over, to his platform. */
export const PIER = { x: 0.6, wide: 2.6, from: 3, to: 46 } as const;

const facing = (x: number, z: number, to: [number, number]): Post => ({
  x,
  z,
  yaw: Math.atan2(to[0] - x, to[1] - z),
});
const YOU: [number, number] = [0.6, 16];
export const FLOATER: Post = { x: 0.4, z: -0.9, yaw: -Math.PI / 2 + 0.3 };
export interface Stretching extends Post {
  /** SPORTY by number, and after them CYBORGS (components/lake/stretch.ts). */
  who: number;
  pose: 'tree' | 'lunge' | 'bend';
  mirror?: boolean;
}
/** Each on a raft of her own. */
export const WOMEN: Stretching[] = [
  { ...facing(-9.2, -6.2, YOU), who: 1, pose: 'lunge' },
  { ...facing(8.6, -6.4, YOU), who: 7, pose: 'lunge', mirror: true },
  { ...facing(-5.8, -12, YOU), who: 0, pose: 'tree' },
  { ...facing(5.6, -12, YOU), who: 8, pose: 'bend', mirror: true },
  { ...facing(9.6, 1.8, YOU), who: 2, pose: 'bend' },
];
/** His men: on the earpiece, with the suitcase, with the Tommy gun. They look outward, left and right. */
export interface Watchman extends Post {
  who: 'crocodile' | 'suitcase' | 'tommy';
}
export const WATCH: Watchman[] = [
  { ...facing(-9.4, 1.6, [-8, 14]), who: 'suitcase' },
  { ...facing(-3.8, 1.9, [-5, 12]), who: 'crocodile' },
  { ...facing(4.4, 1.9, [7, 13]), who: 'tommy' },
];
export const JUICE_CART: Post = { x: -3.6, z: -3.2, yaw: 0.3 };
export const FLOAT_CASH: Post = { x: 3.5, z: -3, yaw: -0.2 };

/** Coming over the jetty: Jack in the middle, the others round him; the narrower, the further off. */
export function floatLook(aspect: number): Look {
  return aspect < 1
    ? {
        at: [0, PLANKS + 2.6, -1.4],
        far: Math.max(22.5, 12.6 / aspect),
        round: 0.04,
        up: 0.25,
        fov: 64,
      }
    : { at: [0, PLANKS + 2.1, -1.4], far: 18.5, round: 0.03, up: 0.24, fov: 44 };
}
