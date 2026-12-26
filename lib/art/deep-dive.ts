/**
 * The ride behind every gate: a fall down a deep shaft (docs/specs/drive-space.md, "The deep dive").
 * Asked 2026-12-25: "a feeling of going deep, deep, deep down into the earth, or … into the jungle.
 * Just a feeling of moving down, down, down". This is its plan: how fast you fall, how the shaft
 * bends, and where the one ledge that winds down its wall stands. The picture is
 * `components/space/deep-dive.ts`.
 */

/** What the shaft goes through: rock and ore, or grass and jungle. */
export type Ground = 'earth' | 'jungle';

/** Seconds from the gate to the other side, and when (in the dark) the other place is swapped in. */
export const DIVE_TIME = 6;
export const DIVE_SWAP = 0.95;

/** Metres between you and the shaft's mouth as the ride starts. */
const RUN_UP = 170;
const SLOW = 230;
const PUSH = 200;

const ease = (x: number) => {
  const k = Math.min(1, Math.max(0, x));
  return k * k * (3 - 2 * k);
};

/** How deep you are `u` seconds in: 0 at the mouth, below zero before it. Fastest half way. */
export function fallAt(u: number): number {
  const turn = (2 * Math.PI) / DIVE_TIME;
  return SLOW * u + (PUSH / 2) * (u - Math.sin(turn * u) / turn) - RUN_UP;
}

/** How far the ground has opened before you: well open before you reach it. */
const OPENING = 0.64;
/** Metres a second you fly at either end of the ride, and how far short of the way out you start. */
const FLYING = 70;
const RUN_OUT = 90;

/** How wide the ground has opened `u` seconds in: 0 shut, 1 the whole shaft. */
export const openAt = (u: number) => ease(u / OPENING);

/**
 * How far the view of the world has moved `u` seconds in, so it never stands still round the shaft:
 * on toward the opening as you go in (above zero), and up to where you come out at the end (below
 * zero, and 0 as the ride ends, at flying speed).
 */
export function driftAt(u: number): number {
  if (u < DIVE_TIME / 2) return FLYING * u + PUSH * 0.45 * u * u;
  const left = Math.max(0, DIVE_TIME - u);
  return -RUN_OUT * (1 - Math.exp((-FLYING * left) / RUN_OUT));
}

/** How deep the shaft is: you leave its open bottom as the ride ends. */
export const SHAFT_DEEP = fallAt(DIVE_TIME) + 6;

/** The shaft repeats itself every so many metres, so a ride can go on for as long as it must. */
export const LAP = 900;
/** The shaft's mean radius, and how far down one turn of its ledge goes. */
export const SHAFT_R = 31;
export const COIL = 60;

const TAU = Math.PI * 2;
const DOWN = TAU / LAP;

/** How wide the bare wall is at an angle and a depth. Goes round, and repeats every LAP. */
export function wallAt(a: number, d: number): number {
  const z = d * DOWN;
  return (
    SHAFT_R +
    3.2 * Math.sin(2 * a + 5 * z + 0.7) +
    2.4 * Math.sin(3 * a - 9 * z + 2.1) +
    1.3 * Math.sin(5 * a + 22 * z) +
    0.8 * Math.sin(9 * a - 41 * z + 1.3) +
    0.5 * Math.sin(14 * a + 63 * z + 4)
  );
}

/** How far the ledge stands out from the wall there: broad in some places, nearly gone in others. */
export function ledgeAt(a: number, d: number): number {
  const z = d * DOWN;
  const wide =
    5.6 +
    4.5 * Math.sin(a + 7 * z + 1.1) +
    3 * Math.sin(3 * a - 4 * z) +
    1.4 * Math.sin(8 * a + 17 * z + 2);
  return Math.min(13, Math.max(1.2, wide));
}

/** The depth of the ledge at an angle (0 to a full turn), on its `coil`th turn. */
export function ledgeDepth(a: number, coil: number): number {
  return (((coil - a / TAU) * COIL) % LAP) + (coil - a / TAU < 0 ? LAP : 0);
}

/** How much the shaft may bend at a depth: straight at its mouth and above its open bottom. */
export function bendAt(d: number, bottom: number): number {
  return ease((d - 20) / 240) * ease((bottom - d - 60) / 320);
}

/** Where the middle of the shaft is at a depth, across and along. */
export function middleAt(d: number, bottom: number): [number, number] {
  const z = d * DOWN;
  const k = bendAt(d, bottom);
  return [
    k * (15 * Math.sin(2 * z) + 4 * Math.sin(5 * z + 1)),
    k * (11 * Math.sin(3 * z + 0.8) + 4 * Math.sin(4 * z + 2)),
  ];
}
