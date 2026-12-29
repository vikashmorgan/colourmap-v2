/**
 * Who comes to the start of a race on Mars (docs/specs/drive-race-start.md): the fans who spill onto
 * the way before the start with their red smoke, and the few flag bearers in front of the riders. Asked
 * 2026-12-29: "people with flags in front, agitation, crazy fans", and "fans with the red smoke
 * like tifosi on the soccer stadiums". They stand close while everybody waits; once you are gone they
 * go back to the edges, so on the later laps the way is as wide as ever. Pure; drawn by
 * components/space/race-fans.ts.
 * Then, once he saw it: "no flags on the tifosi. They can have … the red fire stuff, but no flags, or else
 * it makes too much chaos."
 */

import type { RaceTrack } from './race-track';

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
  /** Metres from the start line along the way, and to its left: while they crowd the riders, and once
   * they have gone back. */
  close: [along: number, left: number];
  back: [along: number, left: number];
  /** Arms up, or one that pumps. */
  mood: 'cheer' | 'wave';
  /** Holds up a red smoke torch. */
  torch: boolean;
  look: number;
  beat: number;
}

interface Ground {
  /** Metres from the middle to the first row, by the riders, and to where nobody rides. */
  close: number;
  back: number;
  /** What stands among them already: along, left, and how much room it takes. */
  clear: [number, number, number][];
}
export const GROUNDS: Record<RaceTrack['id'], Ground> = {
  canyon: { close: 36, back: 79, clear: [[13, 33, 6]] },
  rally: { close: 42, back: 62, clear: [] },
};

/** From where to where they stand along the way, how far apart, and how many rows. */
export const CROWD = { from: -84, to: 58, every: 2.7, rows: 3, deep: 2.5 };

const hash = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/** On a phone two of five come. */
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
        if (e > (along < 14 ? 0.86 : 0.86 - (along - 14) / 75)) continue;
        if (phone && seed % 5 > 1) continue;
        // They lean in past the line, as at a mountain race.
        const lean = 5 * Math.max(0, Math.min(1, along / 40));
        const left = side * (g.close - lean + row * CROWD.deep + (b - 0.5) * 1.3);
        if (g.clear.some(([s, o, r]) => Math.hypot(along - s, left - o) < r)) continue;
        const u = (along - CROWD.from) / (CROWD.to - CROWD.from);
        out.push({
          close: [along, left],
          back: [-108 + 120 * u, side * (g.back + row * 2.2 + b * 1.4)],
          mood: c < 0.55 ? 'cheer' : 'wave',
          torch: row < 2 && d > 0.88,
          look: a,
          beat: e,
        });
      }
  return out;
}

/** The flag bearers: round and round in front of the riders, then off to both sides for the count. */
export const PARADE = { along: -4, long: 6.5, wide: 23, pace: 3, many: 8, phone: 6 };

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
