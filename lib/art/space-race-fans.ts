/**
 * Who comes to the start of a race on Mars (docs/specs/drive-race-start.md): the fans who spill onto
 * the way before the start with their red smoke, and how the flags march round in front of the riders
 * (who carries them: space-race-kids.ts). Asked
 * 2026-12-29: "people with flags in front, agitation, crazy fans", and "fans with the red smoke
 * like tifosi on the soccer stadiums". They stand close while everybody waits; once you are gone they
 * go back to the edges, so on the later laps the way is as wide as ever. Pure; drawn by
 * components/space/race-fans.ts.
 * Then, once he saw it: "no flags on the tifosi. They can have … the red fire stuff, but no flags, or else
 * it makes too much chaos."
 * Asked 2026-12-31: "puts the crowd closer and the bikers closer at the start so that it's more dense. A
 * bit like in the Tour de France". So they press in to an arm's length of the riders, and as the riders
 * come the crowd opens before them like a wave.
 */

import type { RaceTrack } from './race-track';
import { DECK, STATIONS } from './space-race-stations';

/** What is painted on a flag: plain, checks for the start, a sun, stripes, a cross of two paints. */
export type FlagKind = 'plain' | 'checks' | 'sun' | 'stripes' | 'cross';
export const FLAG_KINDS: FlagKind[] = ['plain', 'checks', 'sun', 'stripes', 'cross'];

export interface FlagOf {
  kind: FlagKind;
  /** Metres of cloth out from the pole. */
  size: number;
  /** Which two paints (race-fans.ts). */
  paint: number;
}

export interface Fan {
  /** Metres from the start line along the way, and to its left: while they crowd the riders, once they have
   * jumped aside, and once they have gone back. */
  close: [along: number, left: number];
  open: [along: number, left: number];
  back: [along: number, left: number];
  /** Arms up, or one that pumps. */
  mood: 'cheer' | 'wave';
  /** Holds up a red smoke torch. */
  torch: boolean;
  look: number;
  beat: number;
}

interface Ground {
  /** Metres from the middle to the first row: by the riders, right at the line, where the soldiers and
   * the fires of the lights are, and up the way, where they leave only a lane. */
  press: number;
  line: number;
  lane: number;
  /** And once the riders come, and to where nobody rides. */
  open: number;
  back: number;
  /** Where the mouths of fire stand behind them. */
  fires: number;
  /** What stands among them already: along, left, and how much room it takes. */
  clear: [number, number, number][];
  /** Ways up to the teams' stations: along, and which side. Nobody stands before them once the riders are
   * gone. */
  doors: { along: number; side: 1 | -1 }[];
}
/** Half of the way they leave free there (m). */
const DOOR = DECK.broad / 2 + 1;
export const GROUNDS: Record<RaceTrack['id'], Ground> = {
  canyon: {
    press: 9.3,
    line: 24.5,
    lane: 9.5,
    open: 28,
    back: 44,
    fires: 47,
    clear: [[13, 33, 6]],
    doors: [...STATIONS],
  },
  rally: { press: 11, line: 21, lane: 10, open: 30, back: 62, fires: 53, clear: [], doors: [] },
};

/** From where to where they stand along the way, how far apart, and how many rows. */
export const CROWD = { from: -88, to: 84, every: 1.9, rows: 4, deep: 1.9 };
/** The stretch at the line that belongs to the soldiers, the little robots and the fires. */
const LINE = { from: -14, to: 7 };

const slide = (a: number, b: number, k: number) => a + (b - a) * smooth(k);
const smooth = (x: number) => {
  const k = Math.max(0, Math.min(1, x));
  return k * k * (3 - 2 * k);
};
/** How near to the middle the first row stands while everybody waits (m). */
export function pressAt(id: RaceTrack['id'], along: number): number {
  const { press, line, lane } = GROUNDS[id];
  if (along < LINE.to) return slide(press, line, (along - LINE.from + 6) / 6);
  return slide(line, lane, (along - LINE.to) / 26);
}

/** How far ahead of the first rider they begin to jump aside, and over how many metres of the way the wave
 * runs. */
const WAVE = { ahead: 75, long: 50, wakes: 0.6 };
/** 0 while they press in, 1 once they have made way: `lead` is how far along the first rider is, `time`
 * the seconds since the go. */
export const openAt = (along: number, lead: number, time: number) =>
  time <= 0 ? 0 : smooth((lead + WAVE.ahead * Math.min(1, time / WAVE.wakes) - along) / WAVE.long);

const hash = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/** On a phone every other one of the first two rows comes. */
export function fansAt(id: RaceTrack['id'], phone = false): Fan[] {
  const g = GROUNDS[id];
  const out: Fan[] = [];
  const many = Math.floor((CROWD.to - CROWD.from) / CROWD.every);
  let n = 0;
  for (const side of [1, -1])
    for (let row = 0; row < CROWD.rows; row++)
      for (let i = 0; i < many; i++) {
        const seed = ++n;
        const [a, b, c, d, e] = [1, 2, 3, 4, 5].map((k) => hash(seed * 5 + k));
        // Thickest by the riders and the line, thinning out ahead.
        const along = CROWD.from + (i + 0.5 + (a - 0.5) * 0.7 + 0.5 * (row % 2)) * CROWD.every;
        if (e > (along < 44 ? 0.92 : 0.92 - (along - 44) / 60)) continue;
        if (phone && (row > 1 || seed % 2)) continue;
        const deep = row * CROWD.deep + b * 1.1;
        const left = side * (pressAt(id, along) + deep);
        if (g.clear.some(([s, o, r]) => Math.hypot(along - s, left - o) < r)) continue;
        const u = (along - CROWD.from) / (CROWD.to - CROWD.from);
        let home = -108 + 120 * u;
        const door = g.doors.find((d) => d.side === side && Math.abs(home - d.along) < DOOR);
        if (door) home = door.along + (home < door.along ? -1 : 1) * (DOOR + 1.5 * a);
        out.push({
          close: [along, left],
          // At the line the soldiers step back before them.
          open: [along, side * (g.open + deep + (along > LINE.from && along < LINE.to ? 6 : 0))],
          back: [home, side * (g.back + row * 1.8 + b * 1.4)],
          mood: c < 0.55 ? 'cheer' : 'wave',
          torch: row < 2 && d > 0.93,
          look: a,
          beat: e,
        });
      }
  return out;
}

/** The march with the flags: round and round in front of the riders. */
export const PARADE = { along: -4, long: 6.5, wide: 12, pace: 3 };

/** Where bearer `i` of `n` walks after `t` seconds: along, left, and which way (radians to the left of
 * the way itself). */
export function paradeAt(i: number, n: number, t: number): { at: [number, number]; turn: number } {
  const { along, long, wide, pace } = PARADE;
  const round = Math.PI * (3 * (long + wide) - Math.sqrt((3 * long + wide) * (long + 3 * wide)));
  const a = ((t * pace) / round + i / n) * Math.PI * 2;
  return {
    at: [along + long * Math.sin(a), wide * Math.cos(a)],
    turn: Math.atan2(-wide * Math.sin(a), long * Math.cos(a)),
  };
}
