/**
 * The abandoned passage (docs/specs/drive-canyon-race.md): a long round tunnel of old plaster over the
 * way after the mine, half full of sand, with round windows the sun falls through slantwise. Asked
 * 2026-12-28: "Passage like tunnels w round windows and diagonal light coming thru. Sandy abandonned".
 * Where its windows are and how the light falls. Pure; the looks are
 * components/space/canyon-passage.ts.
 *
 * Its own measures: `left` metres to the left of its middle, `up` over it, `way` metres along.
 */

import {
  besideCanyon,
  canyonAt,
  canyonProfile,
  PASSAGE,
  PASSAGE_WALL,
  type Side,
  type Spot3,
} from './space-canyon-land';

/** Metres from one window to the next, how wide a window is (its half), and how high over the
 * tunnel's middle. */
export const WINDOW = { every: 27, r: 6.8, up: 23 };
/** How far to the side the wall stands there. */
export const WINDOW_OUT = Math.sqrt(PASSAGE.radius ** 2 - WINDOW.up ** 2);
export const LONG = PASSAGE.to - PASSAGE.from;
/** The middles of the windows along the way, the same on both sides. */
export const WINDOWS = Array.from(
  { length: Math.floor(LONG / WINDOW.every) },
  (_, i) => (i + 0.5) * WINDOW.every,
);

/** The way bends to the left all through it, so these windows of its right wall are closed with planks
 * and scrap, for whoever rides high on the outside. Asked 2026-12-28: "a few windows … as if they had
 * been closed … or just metal scraps". The sun comes in on the other side. */
export const CLOSED = { side: PASSAGE_WALL.side, from: 4, to: 14 };

/** From the tunnel's own measures to a place over the desert floor. */
export function passageAt(way: number, left: number, up: number): Spot3 {
  const s = PASSAGE.from + way;
  const [x, z] = besideCanyon(s, left);
  return [x, canyonProfile(s, 0) + PASSAGE.lift + up, z];
}

/** A direction in the world, as the tunnel sees it there: left, up, along. */
export function asSeen(way: number, d: Spot3): Spot3 {
  const { yaw } = canyonAt(PASSAGE.from + way);
  const [c, n] = [Math.cos(yaw), Math.sin(yaw)];
  return [d[0] * c - d[2] * n, d[1], d[0] * n + d[2] * c];
}

/** The wall the sun comes through. */
export const sunSide = (sun: Spot3): Side => (asSeen(LONG / 2, sun)[0] > 0 ? 1 : -1);

/** Where the middle of a window's light comes down on a floor `up` high (its own measures), and how
 * far from the window that is. */
export function landsAt(
  way: number,
  sun: Spot3,
  up: number,
): { way: number; left: number; far: number } {
  const [l, u, a] = asSeen(way, sun);
  const far = (WINDOW.up - up) / u;
  return { way: way - a * far, left: Math.sign(l) * WINDOW_OUT - l * far, far };
}
