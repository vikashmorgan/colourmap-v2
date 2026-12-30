/**
 * The narrator (docs/specs/drive-story.md, "The narrator"): which lines of the first mission are spoken,
 * and where each recording is. A line is spoken by whoever tells the story, so never one with a `who`.
 * The recordings are made by scripts/narrator/, and how long each is lies in narrator-takes.ts.
 */

import { TAKES } from './narrator-takes';
import { LIGHT_LINES, THOUGHTS } from './outpost-tale';
import {
  DISH_LINES,
  FIGHT_LINES,
  FILM_LINES,
  type Line,
  ROAD,
  RUSH_LINES,
  SOUTH,
  STEP_LINES,
} from './story';

export const NARRATOR_AT = '/sounds/narrator/';

const his = (lines: Line[]) => lines.filter((l) => !l.who).map((l) => l.text);

/** Everything he says in the first mission, in the order you come to it. */
export const NARRATED: readonly string[] = [
  ...Object.values(FIGHT_LINES).flatMap(his),
  ...Object.values(FILM_LINES).flatMap(his),
  ...Object.values(STEP_LINES).flatMap(his),
  ...Object.values(RUSH_LINES).flatMap(his),
  ...THOUGHTS.map((t) => t.text),
  ...his(LIGHT_LINES),
  ...ROAD,
  ...his(DISH_LINES),
  ...SOUTH,
];

/** A line's file is named by its words, so a line that changes can never keep its old recording. */
export const takeName = (text: string) =>
  text
    .toLowerCase()
    .replace(/’/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

/** Where a line's recording is, or null for one that is only written. */
export const takeOf = (text: string): string | null =>
  text in TAKES ? `${NARRATOR_AT}${takeName(text)}.mp3` : null;
