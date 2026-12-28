/**
 * What the Mars Rally took over from the Canyon Race (docs/specs/drive-space.md, "The rally learns from
 * the canyon"). Asked 2026-12-28: "use the improvements we made for the race in the mines
 * to the other race on Mars". Two long pieces of wreck lie along its bends, with the round floor and
 * the round windows of the canyon's ship (space-canyon-ship.ts), and rows of orange lamps run ahead of
 * you. Pure; drawn by components/space/canyon-ship.ts and canyon-rows.ts.
 */

import { type DeckLand, RALLY_DECKS } from './race-decks';
import type { RowLight } from './space-canyon-rows';
import { hullsOn, shipHold, shipLine } from './space-canyon-ship';
import {
  beside,
  COURSE_LENGTH,
  courseAt,
  onCourse,
  rallyFloor,
  WAY_HALF,
} from './space-rally-land';

/** How fast everybody goes here, of what they can do: calmer than it was, and still quicker than
 * between the canyon's walls (CANYON_PACE), for the plain is wide. */
export const RALLY_PACE = 0.8;

export const RALLY_LAND: DeckLand = {
  length: COURSE_LENGTH,
  at: courseAt,
  on: onCourse,
  floor: rallyFloor,
};

/** Each lies up on the outside of its bend, so the inside stays open for whoever goes past. */
export const RALLY_HULLS = hullsOn(RALLY_DECKS, RALLY_LAND, -1);

export const wreckHold = (x: number, z: number, r: number, y: number) =>
  shipHold(x, z, r, y, RALLY_HULLS);
export const wreckLine = (s: number, off: number) => shipLine(s, off, RALLY_HULLS);

/** Where the lamps run: out of the first wreck, out of the second and over the dune, and home over the
 * line (past the loop's end it goes on from its start). */
export const RALLY_ROWS = [
  { from: 3270, to: 3606 },
  { from: 5172, to: 5472 },
  { from: 7280, to: COURSE_LENGTH + 236 },
];
/** Metres between two, further than in the canyon as you go faster, and from the middle of the way. */
export const RALLY_LAMP = { every: 12, off: WAY_HALF + 3 };

export const RALLY_LIGHTS: RowLight[] = RALLY_ROWS.flatMap((r) =>
  Array.from({ length: Math.floor((r.to - r.from) / RALLY_LAMP.every) + 1 }, (_, i) => {
    const s = (r.from + i * RALLY_LAMP.every) % COURSE_LENGTH;
    return ([1, -1] as const).map((side): RowLight => {
      const p = beside(s, side * RALLY_LAMP.off);
      return { at: [p.x, rallyFloor(p.x, p.z), p.z], s, side };
    });
  }).flat(),
);
