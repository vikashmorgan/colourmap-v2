/**
 * How the camera sees the ride over the still water of the yellow hall
 * (docs/specs/drive-canyon-race.md, "Over the water"). Asked 2026-12-29: "a better view of the moment
 * when you ride above the water on the crystal cave." Pure; the scene adds it to its chase.
 */

import { HALL, WATER } from './space-canyon-land';

/** What it adds to the chase at its fullest: metres back, up, to the side, its look lifted, and degrees wider. */
export const WATER_SHOT = { back: 4.6, up: -0.3, side: 2.6, lift: 3, fov: 10 } as const;
/** Never nearer to the water than this (m): under it there is only a painted mirror. */
export const DRY = WATER + 1.4;

const ease = (a: number, b: number, s: number) => {
  const u = Math.max(0, Math.min(1, (s - a) / (b - a)));
  return u * u * (3 - 2 * u);
};

/** 0 as anywhere else, 1 over the water; `s` is how far along the loop you are. */
export const waterShot = (s: number) =>
  ease(HALL.from - 40, HALL.from + 40, s) * (1 - ease(HALL.to - 75, HALL.to + 5, s));
