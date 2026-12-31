/**
 * The little robots with the flags at the start of a race on Mars (docs/specs/drive-race-start.md, "The
 * three lights and the little ones"). Asked 2026-12-29: "I need little robots in front that run out
 * when it begins and that wave the flags". They run in before the riders for the count, wave, and at the
 * last light they are off to both sides. Pure; drawn by components/space/race-kids.ts.
 */

import type { RaceTrack } from './race-track';
import { type FlagOf, GROUNDS, PARADE, paradeAt } from './space-race-fans';

export interface Kid {
  /** Which small robot (small-robots.ts), and how it walks with its hands full. */
  id: string;
  walk: string;
  flag: FlagOf;
  /** Before the riders: metres along from the line, and to its left. */
  front: [along: number, left: number];
  beat: number;
}

/** How much bigger than on the road: seen from the back of the grid, they are still little. */
export const KID_SIZE = 4.2;
/** Seconds before the go when they take to their heels: the last light comes on. */
export const OFF = 0.85;
/** How fast they run (m/s). */
export const RUN = 25;

const WHO: Pick<Kid, 'id' | 'walk'>[] = [
  { id: 'clink', walk: 'waddle' },
  { id: 'tock', walk: 'march' },
  { id: 'nib', walk: 'hop' },
  { id: 'moth', walk: 'tiptoe' },
  { id: 'crumb', walk: 'waddle' },
  { id: 'dibs', walk: 'hop' },
];
/** From the outside in, left and right in turn; never where a fire of the lights comes up. */
const FRONT: [number, number][] = [
  [-28, 3.4],
  [-28, -3.4],
  [-31, 7],
  [-31, -7],
  [-18.5, 10.5],
  [-18.5, -10.5],
];

/** Four come on a phone. */
export const kidsAt = (phone = false): Kid[] =>
  WHO.slice(0, phone ? 4 : 6).map((k, i) => ({
    ...k,
    front: FRONT[i],
    // Checks for the start on every other one.
    flag: {
      kind: i % 4 === 1 || i % 4 === 2 ? 'checks' : i % 4 ? 'sun' : 'plain',
      size: 4.6,
      paint: i % 4,
    },
    beat: (i * 0.618) % 1,
  }));

export type Doing = 'wait' | 'march' | 'front' | 'off' | 'back';

/** What they are at. In the canyon the soldiers have the way while the drone films, so they wait. */
export function doingNow(
  id: RaceTrack['id'],
  now: { film: boolean; clear: boolean; count: number; racing: boolean; back: boolean },
): Doing {
  if (now.racing) return now.back ? 'back' : 'off';
  if (now.film && !now.clear) return id === 'canyon' ? 'wait' : 'march';
  return now.count <= OFF ? 'off' : 'front';
}

/** Where kid `i` of `n` belongs: along and left. `t` is how long they have marched. */
export function kidTo(
  id: RaceTrack['id'],
  kid: Kid,
  i: number,
  n: number,
  doing: Doing,
  t: number,
): [number, number] {
  const side = Math.sign(kid.front[1]);
  const { line, open, back } = GROUNDS[id];
  const row = Math.floor(i / 2);
  if (doing === 'march') return paradeAt(i, n, t).at;
  if (doing === 'front') return kid.front;
  if (doing === 'back') return [PARADE.along + 4 * row, side * (back - 3)];
  if (doing === 'wait') return [4 + 4 * row, side * (line - 2)];
  // Right through the crowd, which opens after them.
  return [kid.front[0] + 6 + 2 * row, side * (open + 3 - row)];
}
