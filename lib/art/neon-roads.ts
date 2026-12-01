/**
 * The Neon District's second roads (2026-11-30). Pure: no three.js, no DOM.
 *
 * - **The under-city** (地下, `under`): "a tunnel that is below the main track like an alternate path.
 *   long". Off the left edge, through a dark arch and down under the city, 1.5 km in all, 700 m of it roofed,
 *   then up again onto the left lane. Laid as Chinatown's side roads are (lib/art/chinatown-roads.ts
 *   keyframes), every NEON_ROAD_PERIOD m.
 * - **The high line** (`sky`): "after big jump you have to try to reach for a second higher track
 *   that has more jumps and you try to align all the jumps to keep on playing on that higher track.
 *   make wide at first then a bit thinner with more technique like having to jump from one side to
 *   the other of the main road below … and that higher road also goes higher". Off the big jump,
 *   five open decks hang over the road itself, left, right, left, right, then the middle; each
 *   narrower and higher than the last, climbing along its length to a kicker at its end, the next
 *   one starting just under that kicker's lip across a gap. No walls: miss one and you drop to the
 *   road below. The last comes down to just over the road and ends.
 */

import { type RoadDef, roadAtX, type SideRoad } from './chinatown-roads';
import { jumpRise } from './track-data';

/** The Neon District's features repeat every this many metres (lib/art/tracks/neon.json). */
export const NEON_ROAD_PERIOD = 3600;

/** The big jump the high line leaves from: its gap's start in the period, its length and the drop of
 * its landing (lib/art/tracks/neon.json). */
export const BIG_JUMP = { AT: 2850, LENGTH: 120, DOWN: 30 } as const;

/** The under-city tunnel (m into the period, keys as Chinatown's: [x, gap, half-width, floor, roof]). */
export const NEON_UNDER: RoadDef = {
  id: 'under',
  from: 1150,
  length: 1500,
  keys: [
    [0, -10, 5, null, null],
    [160, 0, 5, null, null],
    // The arch, then down under the city.
    [400, 18, 6, 0, 9],
    [540, 18, 7, -12, 10],
    // The long run under it.
    [960, 18, 7, -12, 10],
    // Up and out.
    [1100, 18, 6, 0, 9],
    [1340, 0, 5, null, null],
    [1500, -10, 5, null, null],
  ],
};

/** One deck of the high line: m past the big jump's gap start, its middle across the road (u, +
 * left) and half-width, its floor's height over the road's datum at its start and before its
 * kicker, and where it comes down (the last). */
export interface Deck {
  from: number;
  to: number;
  c: number;
  w: number;
  z0: number;
  z1: number;
  /** The last deck: it holds z1 to `hold`, then comes down to `down` m by its end. */
  hold?: number;
  down?: number;
}

/** The kicker at each deck's end: this many metres up over the last KICK.LEN m. */
export const KICK = { H: 3, LEN: 35 } as const;

export const DECKS: readonly Deck[] = [
  { from: 90, to: 330, c: 4, w: 9, z0: 11, z1: 13 },
  { from: 385, to: 560, c: -7, w: 6, z0: 15, z1: 18 },
  { from: 620, to: 780, c: 7, w: 4.5, z0: 20, z1: 23 },
  { from: 845, to: 1000, c: -7, w: 4, z0: 25, z1: 28 },
  { from: 1065, to: 1500, c: 0, w: 4, z0: 30, z1: 30, hold: 1260, down: 4 },
];

const smooth = (k: number) => {
  const x = Math.min(1, Math.max(0, k));
  return x * x * (3 - 2 * x);
};

/** A deck's floor over the datum x m past the big jump's gap start. */
export function deckFloor(d: Deck, x: number): number {
  if (d.hold !== undefined && d.down !== undefined) {
    if (x <= d.hold) return d.z0 + (d.z1 - d.z0) * smooth((x - d.from) / (d.hold - d.from));
    return d.z1 + (d.down - d.z1) * smooth((x - d.hold) / (d.to - d.hold));
  }
  const kickFrom = d.to - KICK.LEN;
  const base = d.z0 + (d.z1 - d.z0) * smooth((x - d.from) / (kickFrom - d.from));
  if (x <= kickFrom) return base;
  const k = (x - kickFrom) / KICK.LEN;
  return base + KICK.H * k * k;
}

const mod = (a: number, n: number) => ((a % n) + n) % n;

/** The deck at x m past the big jump's gap start, or null. */
export function deckAt(x: number): Deck | null {
  return DECKS.find((d) => x >= d.from && x <= d.to) ?? null;
}

/**
 * The Neon District's second roads at s beside a road `half` wide, its crown at `e` and its left
 * edge at `edge` (as chinatown-roads' `sideRoads`).
 */
export function neonRoads(s: number, half: number, e: number, edge: number): SideRoad[] {
  if (!Number.isFinite(s) || s < 0) return [];
  const out: SideRoad[] = [];
  const p = mod(s, NEON_ROAD_PERIOD);
  const xu = mod(p - NEON_UNDER.from, NEON_ROAD_PERIOD);
  if (xu <= NEON_UNDER.length && s - xu >= 0) out.push(roadAtX(NEON_UNDER, xu, half, e, edge));
  // The high line: its floors over the road's own datum (the big jump's drop taken back out).
  const xs = mod(p - BIG_JUMP.AT, NEON_ROAD_PERIOD);
  const d = deckAt(xs);
  if (d && s - xs >= 0) {
    const datum = e - jumpRise(xs, BIG_JUMP.LENGTH, BIG_JUMP.DOWN);
    out.push({
      id: 'sky',
      x: xs - d.from,
      c: d.c,
      w: d.w,
      z: datum + deckFloor(d, xs),
      roof: null,
      joined: false,
      join: 0,
      open: true,
    });
  }
  return out;
}

/** Every deck start between s0 and s1 (absolute m), for the dressing. */
export function decksBetween(s0: number, s1: number): { s: number; deck: Deck }[] {
  const out: { s: number; deck: Deck }[] = [];
  for (let n = Math.floor((s0 - 2000) / NEON_ROAD_PERIOD); n * NEON_ROAD_PERIOD < s1; n++)
    for (const deck of DECKS) {
      const a = n * NEON_ROAD_PERIOD + BIG_JUMP.AT + deck.from;
      const b = n * NEON_ROAD_PERIOD + BIG_JUMP.AT + deck.to;
      if (a >= 0 && b >= s0 && a < s1) out.push({ s: a, deck });
    }
  return out;
}

/** Where the under-city starts between s0 and s1 (absolute m). */
export function underBetween(s0: number, s1: number): number[] {
  const out: number[] = [];
  for (let n = Math.floor((s0 - 1600) / NEON_ROAD_PERIOD); n * NEON_ROAD_PERIOD < s1; n++) {
    const a = n * NEON_ROAD_PERIOD + NEON_UNDER.from;
    if (a >= 0 && a + NEON_UNDER.length >= s0 && a < s1) out.push(a);
  }
  return out;
}
