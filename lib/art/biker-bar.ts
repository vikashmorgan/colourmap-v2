/**
 * The bikers' bar in the wreck of the Rebel town (docs/specs/drive-biker-bar.md): where everything stands
 * and where you can walk. Pure, no three.js. The room is drawn in metres for robots of 1.8 m; in the game
 * everybody is about 3 m, so all of it stands `SIZE` times as big, and what is walked is in the game's own
 * metres.
 */

import { type Shot, shotIn } from './bar-shots';
import type { Spot } from './town-walk';

export const SIZE = 1.62;

/* ── The room, as it is drawn ─────────────────────────────── */

/** The hull: a barrel on its side, its middle under the floor. */
export const HULL = { r: 6, y: -1.1, from: -8, to: 9 } as const;
/** Where it tore open: how far along it, how high up its left side, and half its size both ways. */
export const HOLE = { z: 5, a: 0.42, wide: 2, high: 0.5 } as const;
export const BAR = { z: -5.1, high: 1.08, half: 3.7 } as const;
export const POOL = { long: 1.27, half: 0.7, high: 0.82 } as const;
export const POKER = { r: 0.78, high: 0.76, seat: 1.14 } as const;
/** Where things stand, and how they are turned. */
export const SPOTS = {
  pool: [-0.9, 0, 0.7, 0.16],
  poker: [3.05, 0, 2.9, 0],
  juke: [-4.55, 0, -2.5, 1.08],
  booth: [4.35, 0, -1.9, 0],
} as const;
/** The chopper over the pool table, with the lamp under it. */
export const LAMP = { x: -0.9, y: 2.42, z: 0.75 } as const;
export const CARD_LAMP = 1.98;
export const STOOLS = [-2.5, -1.45, -0.4, 0.65, 2.9] as const;
/** The wall of photographs. */
export const WALL = { x: 4.42, from: 0.7, to: 5.7 } as const;
/** Where the one who rode in has stopped, in the hole, leaving you the other half of it. */
export const RIDER = { x: -4.75, z: 6.25 } as const;

/** How high the hull is over a place this far from the middle. */
export const hullAt = (x: number) =>
  HULL.y + Math.sqrt(Math.max(0, HULL.r ** 2 - Math.min(HULL.r, Math.abs(x)) ** 2));

/* ── Walking in it (the game's metres) ────────────────────── */

/** How far the map of it reaches. */
export const REACH = Math.hypot(HULL.r, HULL.to) * SIZE + 2;
/** Two steps in from the hole, the whole room before you. */
export const COMES_IN = { x: -2.6 * SIZE, z: 4.5 * SIZE, yaw: 2.72 } as const;
/** Half the width you can walk: farther out the hull comes down on your head. */
const HALF = 4.55;

/** Where the hull stops you, and behind the bar. In the hole you can go as far as its edge. */
export function closedAt(gx: number, gz: number): boolean {
  const [x, z] = [gx / SIZE, gz / SIZE];
  if (z > HULL.to - 0.45 || z < BAR.z + 0.55) return true;
  if (x > (z > WALL.from - 0.3 && z < WALL.to + 0.3 ? WALL.x - 0.3 : HALF)) return true;
  const inHole = Math.abs(z - (HOLE.z - 0.4)) < 0.95;
  return x < (inHole ? -5.1 : -HALF);
}

const turned = (s: readonly number[], x: number, z: number): [number, number] => [
  s[0] + x * Math.cos(s[3]) + z * Math.sin(s[3]),
  s[2] - x * Math.sin(s[3]) + z * Math.cos(s[3]),
];
/** Everything round that stops you: middle x and z, and how wide. */
export function solids(): [number, number, number][] {
  const out: [number, number, number][] = [];
  for (const z of [-0.85, -0.3, 0.3, 0.85]) out.push([...turned(SPOTS.pool, 0, z), 0.8]);
  out.push([SPOTS.poker[0], SPOTS.poker[2], POKER.seat + 0.28]);
  for (const x of [-0.45, 0.45])
    for (const z of [-0.9, 0, 0.9]) out.push([SPOTS.booth[0] + x, SPOTS.booth[2] + z, 0.42]);
  out.push([SPOTS.juke[0], SPOTS.juke[2], 0.75]);
  for (const x of STOOLS) out.push([x, BAR.z + 1.05, 0.24]);
  for (const x of [-0.7, 0, 0.7]) out.push([RIDER.x + x, RIDER.z, 0.45]);
  return out.map(([x, z, r]) => [x * SIZE, z * SIZE, r * SIZE]);
}

/** How far the camera can go back from here before it is in the hull. */
export function backFrom(x: number, z: number, dx: number, dz: number, far: number): number {
  const [w, n, s] = [4.35 * SIZE, (HULL.from + 0.8) * SIZE, (HULL.to - 0.4) * SIZE];
  for (let d = 0.25; d < far; d += 0.25) {
    const [cx, cz] = [x + dx * d, z + dz * d];
    if (Math.abs(cx) > w || cz < n || cz > s) return Math.max(0.8, d - 0.25);
  }
  return far;
}
/** How high it may be there: under the hull and its pipes, the hanging bike and the card lamp. */
export function underRoof(gx: number, gz: number): number {
  const [x, z] = [gx / SIZE, gz / SIZE];
  const bike = Math.hypot(x - LAMP.x, z - LAMP.z) < 1.75 ? LAMP.y - 0.42 : 9;
  const cards = Math.hypot(x - SPOTS.poker[0], z - SPOTS.poker[2]) < 0.75 ? CARD_LAMP - 0.25 : 9;
  return Math.min(hullAt(x) - 0.65, bike, cards) * SIZE;
}
/** The room the camera keeps to, half its width and from end to end. */
export const KEEP = { half: 4.4, from: HULL.from + 0.7, to: HULL.to - 0.35 } as const;

/** Near enough to the hole to go out. */
export const atHole = ([x, z]: Spot) => x / SIZE < -3.7 && Math.abs(z / SIZE - HOLE.z) < 1.9;
/** Near enough to the jukebox to kick it. */
export const atJuke = ([x, z]: Spot) =>
  Math.hypot(x / SIZE - SPOTS.juke[0], z / SIZE - SPOTS.juke[2]) < 1.75;
/** How near the jukebox is: 0 at the far end of the room, 1 before it. */
export const nearJuke = ([x, z]: Spot) => {
  const far = Math.hypot(x / SIZE - SPOTS.juke[0], z / SIZE - SPOTS.juke[2]) - 1;
  return Math.min(1, Math.max(0, 1 - far / 11));
};

/* ── Sitting down ─────────────────────────────────────────── */

/** The pictures you see while you sit, one after the other, round and round. */
export const SHOTS: Shot[] = [
  { at: [1.15, 1.6, 7.7], to: [0.75, 1.55, 6.6], look: [-0.35, 1.6, -3], fov: 60, time: 11 },
  { at: [2.2, 1.95, 5.1], to: [1.9, 1.7, 4.7], look: [3.2, 1.0, 2.6], fov: 54, time: 10 },
  { at: [-2.9, 1.6, -1], to: [-2.2, 1.5, -1.5], look: [0.7, 1.75, -6], fov: 58, time: 11 },
  { at: [1.9, 1.6, -1.2], to: [1.6, 1.4, -1], look: [-1.7, 1.55, 1.7], fov: 60, time: 10 },
  { at: [-2.75, 1.25, -1.25], to: [-2.95, 1.2, -1.45], look: [-4.5, 1, -2.5], fov: 50, time: 8 },
  { at: [2.3, 1.35, -0.6], to: [2.6, 1.3, -0.9], look: [4.4, 0.85, -2.4], fov: 52, time: 8 },
];
export const shotAt = (t: number) => shotIn(SHOTS, t);
