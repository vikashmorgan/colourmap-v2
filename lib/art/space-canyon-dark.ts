/**
 * The dark passage of the old mine and the lights round it (docs/specs/drive-canyon-race.md, "What
 * you feel in the mine"). Asked 2026-12-28: "a passage section of darkness", "and some flashing ones
 * like old broken lights". Where it is black, where veins of ore run through the rock, and which
 * lamps are dead or broken, with the beat they flicker in. Pure; the looks are
 * components/space/canyon-lamps.ts and canyon-veins.ts, the dark itself is in mars-air.ts.
 */

import { FRAMES } from './space-canyon-frames';
import { besideCanyon, EXIT, HALL, inCave, roundCanyon, type Side } from './space-canyon-land';

const smooth = (a: number, b: number, v: number) => {
  const u = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return u * u * (3 - 2 * u);
};

/** The stretch with no light at all, and how many metres it takes to get dark and light again. */
export const BLACK = { from: 4650, to: EXIT.from, edge: 34 };
/** How black it is at a place along the loop, 0 to 1. */
export const blackAt = (s: number) => {
  const at = roundCanyon(s);
  return (
    smooth(BLACK.from, BLACK.from + BLACK.edge, at) * smooth(BLACK.to, BLACK.to - BLACK.edge, at)
  );
};
/** The passage as a line on the map, for the shader: corners a stride apart. */
export const BLACK_WAY = Array.from({ length: 5 }, (_, i) => {
  const s = BLACK.from + ((BLACK.to - BLACK.from) * i) / 4;
  return { s, at: besideCanyon(s, 0) };
});

/* ── The lamps ─────────────────────────────────────────────── */

export type LampKind = 'lit' | 'broken' | 'dead';
/** From here to the dark, no lamp burns well any more. */
export const FAILING = HALL.to + 10;
/** What the lamp under joint `k` (0 or 1) of frame `i` still does. */
export function lampOf(i: number, k: number): LampKind {
  const { s } = FRAMES[i];
  if (blackAt(s) > 0.02) return (i * 5 + k * 3) % 13 === 0 ? 'broken' : 'dead';
  if (s > FAILING && inCave(s) > 0) return s > BLACK.to ? 'lit' : 'broken';
  return (i * 7 + k * 4) % 11 === 5 ? 'broken' : 'lit';
}

/** A number of its own for every whole step and lamp, 0 to 1. */
const chanceAt = (n: number, seed: number) => {
  const v = Math.sin(n * 127.1 + seed * 311.7) * 43758.5453;
  return v - Math.floor(v);
};
const drift = (t: number, seed: number) => {
  const n = Math.floor(t);
  return chanceAt(n, seed) + (chanceAt(n + 1, seed) - chanceAt(n, seed)) * smooth(0, 1, t - n);
};
/** How bright a broken lamp burns: it comes and goes unevenly, with a soft tremble, and never
 * flashes three times in a second. */
export function flicker(t: number, seed: number): number {
  const on = smooth(0.3, 0.62, drift(t * 1.7, seed));
  return 0.05 + 0.95 * on * (0.78 + 0.22 * drift(t * 3.1, seed + 40));
}

/* ── The ore ───────────────────────────────────────────────── */

/** A vein in the rock: from where, how far along, and between which heights of the wall (0 is the
 * roof's middle, 1 its foot). */
export interface Vein {
  s: number;
  long: number;
  side: Side;
  low: number;
  high: number;
  wide: number;
  seed: number;
}
const run = (from: number, to: number, every: number, seed: number): Vein[] =>
  Array.from({ length: Math.floor((to - from) / every) }, (_, i) => {
    const r = (k: number) => chanceAt(i * 9 + k, seed);
    const low = 0.78 + 0.16 * r(1);
    return {
      s: from + i * every + 6 * r(0),
      long: 26 + 30 * r(2),
      side: i % 2 ? 1 : -1,
      low,
      high: low - 0.22 - 0.4 * r(3),
      wide: 1 + 0.9 * r(4),
      seed: seed + i,
    };
  });
/** Close together in the dark, a few in the working mine, none in the yellow hall. */
export const VEINS: Vein[] = [
  ...run(3870, HALL.from - 90, 34, 11),
  ...run(BLACK.from - 30, BLACK.to - 30, 9, 50),
];
/** How brightly a vein glows `ahead` metres before you (behind you: negative). */
export const veinGlow = (ahead: number) =>
  0.1 + 0.9 * Math.exp(-(((ahead - 22) / (ahead > 22 ? 46 : 30)) ** 2));
