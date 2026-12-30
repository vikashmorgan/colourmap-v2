/**
 * The go of a race on Mars (docs/specs/drive-race-start.md, "The go"): the engines rev on 3, 2, 1, then
 * fire explodes behind every racer and columns of it run on ahead along both sides. Asked 2026-12-29:
 * "the moment when they start the race is not epic enough … It needs to have like fire exploding, more
 * fire behind their engines". Only what is seen: the rules of the race do not know about it. Pure; drawn
 * by components/space/race-launch.ts.
 */

import type { RaceTrack } from './race-track';
import { GROUNDS } from './space-race-fans';
import type { Rally } from './space-rally';

/** How long the explosion and its smoke last (s), and how long the engines burn harder after the go. */
export const BANG = 3.4;
export const ROAR = 3.2;

/** Fire mouths behind the crowd: metres along from the line, the same on both sides, and how far
 * behind the first row; in the canyon the first pair is between two stations. The last ones stand where
 * nobody stands before them, so nearer. */
const ALONG = [-39.5, -6, 22, 50, 84, 118];
const BEHIND = 11;
/** How fast the fire runs from one to the next (m/s), and how strong each is, of a full blast. */
const RUNS = 150;
const STRONG = 0.72;

export interface Column {
  along: number;
  left: number;
}
export function columnsAt(id: RaceTrack['id']): Column[] {
  const { close } = GROUNDS[id];
  return ALONG.flatMap((along) =>
    [1, -1].map((side) => ({ along, left: side * (close + (along > 60 ? 2 : BEHIND)) })),
  );
}

/** What goes off when: `count` is the number just called, 0 for the go. */
export function columnsOn(count: number): { column: number; after: number; strong: number }[] {
  if (count > 0)
    // One small pair for each number, coming nearer to the line.
    return count > 3
      ? []
      : [0, 1].map((k) => ({ column: 2 * (3 - count) + k, after: 0, strong: 0.2 }));
  return ALONG.flatMap((along, i) =>
    [0, 1].map((k) => ({
      column: 2 * i + k,
      after: (along - ALONG[0]) / RUNS,
      strong: STRONG,
    })),
  );
}

/** How hard the engines are driven beyond the race's own flame, 0 to 1. */
export function revAt(rally: Pick<Rally, 'phase' | 'count' | 'time'>, film = false): number {
  if (rally.phase === 'grid') {
    if (film) return 0.08;
    // A stab of the throttle on each number, and full on the last breath before the go.
    const since = Math.ceil(rally.count) - rally.count;
    const stab = (0.3 + 0.12 * (3 - Math.min(3, Math.ceil(rally.count)))) * Math.exp(-3.2 * since);
    return Math.max(0.12 + stab, 1 - rally.count / 0.35);
  }
  if (rally.phase !== 'race' || rally.time > ROAR) return 0;
  const left = 1 - rally.time / ROAR;
  return Math.min(1, left * 1.6);
}

/** Seconds since the explosion, or -1 when there is none. */
export const bangAt = (rally: Pick<Rally, 'phase' | 'time'>) =>
  rally.phase === 'race' && rally.time < BANG ? rally.time : -1;

/** The three lights in a row over the start: how long they blaze on after the go (s). */
export const BLAZE = 4.5;

/** Seconds since each came on, first to last, or -1 while it is dark; and since the go, or -1. One comes
 * on with each number, and at the go they all blaze. */
export function lampsAt(rally: Pick<Rally, 'phase' | 'count' | 'time'> | null): {
  since: [number, number, number];
  go: number;
} {
  const from = (n: number) => {
    if (!rally) return -1;
    if (rally.phase === 'grid') return rally.count < n ? n - rally.count : -1;
    return rally.phase === 'race' && rally.time < BLAZE ? n + rally.time : -1;
  };
  const go = rally?.phase === 'race' && rally.time < BLAZE ? rally.time : -1;
  return { since: [from(3), from(2), from(1)], go };
}
