/**
 * The miners at work in the old mine (docs/specs/drive-canyon-race.md, "What you feel in the mine").
 * Asked 2026-12-28: "Do the what u feel ones", of a list that had "miners jump aside and wave their
 * lamps". Where each stands and what he does as you come. Pure; the looks are
 * components/space/canyon-miners.ts.
 */

import { besideCanyon, canyonHalf, canyonProfile, type Side } from './space-canyon-land';

export type MinerJob = 'pick' | 'lamp';
export interface Miner {
  s: number;
  side: Side;
  job: MinerJob;
  /** His own beat, 0 to 1. */
  beat: number;
}

/** Along both walls, clear of the crew who have places of their own (POSTS). */
export const MINERS: Miner[] = (
  [
    [3576, -1, 'lamp'],
    [3611, 1, 'pick'],
    [3650, -1, 'pick'],
    [3690, 1, 'lamp'],
    [3730, -1, 'pick'],
    [3778, 1, 'pick'],
    [3820, -1, 'lamp'],
    [3860, 1, 'pick'],
    [3904, -1, 'pick'],
    [3932, 1, 'lamp'],
    [3990, -1, 'lamp'],
    [4006, 1, 'pick'],
    [4062, 1, 'lamp'],
    [4130, 1, 'pick'],
    [4200, 1, 'lamp'],
    [4562, 1, 'pick'],
    [4594, 1, 'lamp'],
    [4632, -1, 'lamp'],
  ] as const
).map(([s, side, job], i) => ({ s, side, job, beat: (i * 0.618) % 1 }));

/** How far in from the edge of the way he works, and how far he jumps (m). */
const WORKS = 5;
const LEAP = 6.5;
/** He jumps when you are this near before him, and stays aside until you are past (m). */
export const NEAR = { before: 150, after: 25 };
const AWAY = 0.45;
const BACK = 2.4;

export interface MinerNow {
  /** 0 at his work, 1 out of your way. */
  aside: number;
  /** Going (1), or coming back or standing (0). */
  going: number;
}
export const atWork = (): MinerNow => ({ aside: 0, going: 0 });

/** Moves him on. `ahead` is how far before you he stands (m), or null when nobody races by. */
export function stepMiner(m: MinerNow, ahead: number | null, dt: number) {
  const scared = ahead !== null && ahead < NEAR.before && ahead > -NEAR.after;
  m.going = scared && m.aside < 1 ? 1 : 0;
  m.aside = Math.max(0, Math.min(1, m.aside + (scared ? dt / AWAY : -dt / BACK)));
}

/** Where he stands now, over the desert floor: he jumps in an arc and walks back. */
export function minerAt(m: Miner, now: MinerNow): [number, number, number] {
  const off = m.side * (canyonHalf(m.s) - WORKS + LEAP * now.aside);
  const [x, z] = besideCanyon(m.s, off);
  const arc = now.going ? 1.9 * Math.sin(Math.PI * now.aside) : 0;
  return [x, canyonProfile(m.s, off) + arc, z];
}

/** Seconds from one blow of the pick to the next. */
export const BLOW = 1.15;
/** How far round the pick is swung (radians, + up), and how long since it struck (s). */
export function pickAt(t: number, beat: number): { swing: number; since: number } {
  const u = (((t / BLOW + beat) % 1) + 1) % 1;
  // Slowly up, a moment of rest, and hard down onto the rock at the end.
  const up = u < 0.7 ? Math.sin((u / 0.7) * (Math.PI / 2)) : 1 - ((u - 0.7) / 0.3) ** 2;
  return { swing: 1.9 * up, since: u * BLOW };
}
