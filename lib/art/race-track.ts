/**
 * What the race's rules ask of the ground they run on, so the Mars Rally and the Canyon Race are one
 * game on two tracks (docs/specs/drive-canyon-race.md). The rules are space-rally.ts. Pure.
 */

import type { MarsSolid } from './mars-city';
import { CANYON_DECKS, type Deck, RALLY_DECKS } from './race-decks';
import {
  CANYON_GATE_LIST,
  CANYON_LENGTH,
  CANYON_PACE,
  canyonAt,
  canyonFloor,
  canyonHold,
  canyonLine,
  canyonWater,
  inPassage,
  onCanyon,
  streamShore,
  WATER,
} from './space-canyon-land';
import { shipHold, shipLine } from './space-canyon-ship';
import { rallyCrystalSolids } from './space-rally-crystals';
import {
  COURSE_LENGTH,
  campSolids,
  courseAt,
  GATES,
  hotAt,
  LAKE,
  lakeAt,
  onCourse,
  rallyFloor,
  rallySolids,
} from './space-rally-land';
import { RALLY_PACE, wreckHold, wreckLine } from './space-rally-ship';
import { worksSolids } from './space-rally-works';

export interface TrackGate {
  x: number;
  z: number;
  yaw: number;
  /** Metres along the loop. */
  s: number;
  half: number;
}

export type RivalId =
  | 'rust'
  | 'ox'
  | 'needle'
  | 'nine'
  | 'hask'
  | 'velvet'
  | 'comrade'
  | 'hound'
  | 'fathom';

export interface RaceTrack {
  id: 'rally' | 'canyon';
  name: string;
  /** What a gate is called on the way, and what the bright ground beside it does. */
  gate: string;
  hot: string;
  back: string;
  /** What you are told as the last lap begins, where it is more than that. */
  last?: string;
  /** Times round it to win. */
  laps: number;
  length: number;
  gates: TrackGate[];
  rivals: RivalId[];
  /** Where each waits for the go, metres back from the line and to the right of the middle: three rivals
   * and you, then any more. A tight pack, as in the Tour de France (drive-race-start.md). */
  grid: [back: number, right: number][];
  /** The lane each takes once it races, in the same order. And how far a rival wanders. */
  lanes: number[];
  sway: number;
  at(s: number): { x: number; z: number; yaw: number };
  on(x: number, z: number): { s: number; off: number };
  /** Heights from the desert floor. */
  floor(x: number, z: number): number;
  /** How fast everybody goes on it, of what they can do (RACERS in space-rally.ts): 1 unless told. */
  pace?: number;
  /** How hard a racer holds the ground when it falls away (m/s²): past that it flies. As light as
   * it falls, unless told. */
  hug?: number;
  /** How hard it falls once it flies, where hills would keep it up too long (m/s²). */
  pull?: number;
  /** How deep in water a place is (0 dry), and its surface. */
  water(x: number, z: number): number;
  level: number;
  /** Metres from the edge of what fills your flame: under 0 is on it. */
  hotAt(s: number, off: number): number;
  solids(ground: number): MarsSolid[];
  /** Walls all along the way: where they let you be at a height over the desert floor, and which way
   * they push. */
  hold?(
    x: number,
    z: number,
    r: number,
    y: number,
  ): { x: number; z: number; nx: number; nz: number; soft?: boolean } | null;
  /** Where the ground itself is a round trough that swings you from side to side: 0 to 1. */
  trough?(s: number): number;
  /** Pipes and high roads to ride on top of. */
  decks?: Deck[];
  /** The lane that goes round what stands in the way, nearest the one asked for. */
  line?(s: number, lane: number): number;
}

export const RALLY_TRACK: RaceTrack = {
  id: 'rally',
  name: 'Mars Rally',
  gate: 'Gate',
  hot: 'Magma fills your flame',
  back: 'Turn back to the flags',
  last: 'Last lap. The wind rises',
  laps: 2,
  length: COURSE_LENGTH,
  gates: GATES,
  rivals: ['rust', 'ox', 'needle'],
  grid: [
    [53, -6],
    [53, 6],
    [44, 0],
    [62, 3],
  ],
  lanes: [-24, 10, -8, 26],
  sway: 16,
  at: courseAt,
  on: onCourse,
  floor: rallyFloor,
  // As far off the dunes as at full speed, so a little longer in the air.
  pace: RALLY_PACE,
  hug: 40,
  pull: 21,
  water: lakeAt,
  level: LAKE.level,
  hotAt,
  solids: (ground) => [
    ...rallySolids(ground),
    ...campSolids(ground),
    ...worksSolids(ground),
    ...rallyCrystalSolids(ground),
  ],
  decks: RALLY_DECKS,
  hold: wreckHold,
  // Lanes count to the right, the loop's sides to the left.
  line: (s, lane) => -wreckLine(s, -lane),
};

export const CANYON_TRACK: RaceTrack = {
  id: 'canyon',
  name: 'Canyon Race',
  gate: 'Gate',
  hot: 'The bright stream fills your flame',
  back: 'Turn back to the canyon',
  last: 'Last lap. The wind rises',
  laps: 3,
  length: CANYON_LENGTH,
  gates: CANYON_GATE_LIST,
  rivals: ['nine', 'hask', 'velvet', 'comrade', 'hound', 'fathom'],
  grid: [
    [47, -3],
    [47, 3],
    [53.6, 0],
    [60, 3],
    [53.6, 6],
    [53.6, -6],
  ],
  lanes: [-20, 8, -6, 22, 18, -22],
  sway: 9,
  // "Racing is too fast in canyon race" (2026-12-28): between walls everything goes by closer.
  pace: CANYON_PACE,
  // As far off a crest and over the gap as before, so a little longer in the air.
  hug: 12,
  pull: 15,
  at: canyonAt,
  on: onCanyon,
  floor: (x, z) => canyonFloor(x, z) ?? 0,
  water: canyonWater,
  level: WATER,
  hotAt: streamShore,
  solids: () => [],
  decks: CANYON_DECKS,
  trough: inPassage,
  hold: (x, z, r, y) => shipHold(x, z, r, y) ?? canyonHold(x, z, r),
  // Lanes count to the right, the loop's sides to the left.
  line: (s, lane) => -canyonLine(s, shipLine(s, -lane)),
};

export const TRACKS = { rally: RALLY_TRACK, canyon: CANYON_TRACK };

/** The ground anything on Mars drives, flies or throws its shadow over: the canyon behind the cliff
 * city, or the rally's plain, or 0. */
export const raceFloor = (x: number, z: number) => canyonFloor(x, z) ?? rallyFloor(x, z);
