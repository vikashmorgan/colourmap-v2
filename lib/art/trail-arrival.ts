/**
 * Riding into a town (docs/specs/drive-trails.md): on the last crest the camera draws back until the
 * whole skyline stands in the picture and a guitar plays; then the blown sand closes and the town
 * opens behind it. Pure: when each of it happens, not how it looks.
 */

import { sandAt, TRAIL } from './rebel-trail';

/** Seconds the camera takes to draw back: it stands still on the guitar's last chord. */
export const PULL = 2.75;
/** Seconds it takes to come back to you when you turn round. */
const BACK = 1.2;
/** How long it stays out there, however long you wait (s). */
const LONGEST = 14;
/** How far beside the road you may be for it. */
const BESIDE = 26;
/** Seconds the sand has everything before the town opens. */
const HIDDEN = 0.25;

export interface Arrival {
  /** How far the camera has drawn back, 0 to 1 at an even pace. */
  pull: number;
  /** How much of the picture the sand has. */
  sand: number;
  /** Seconds since it began; -1 when it has not. */
  since: number;
  /** It can begin again: you have been far enough back. */
  armed: boolean;
  hidden: number;
  open: boolean;
}

export interface Rider {
  /** Along the road, and beside it (m). */
  x: number;
  off: number;
  /** How fast you go along it (m/s). */
  along: number;
  /** From the middle of the town (m). */
  far: number;
  /** Something is after you, or you are in the middle of something else. */
  busy: boolean;
}

export type ArrivalEvent = 'sting' | 'enter';

export const newArrival = (): Arrival => ({
  pull: 0,
  sand: 0,
  since: -1,
  armed: true,
  hidden: 0,
  open: false,
});

export function stepArrival(a: Arrival, r: Rider, dt: number): ArrivalEvent[] {
  const out: ArrivalEvent[] = [];
  if (a.open) return out;
  const { wide, end } = TRAIL;
  if (r.x < wide - 60) a.armed = true;
  const near = Math.abs(r.off) < BESIDE;
  if (a.since < 0) {
    if (a.armed && near && !r.busy && r.along > 3 && r.x > wide && r.x < wide + 40) {
      a.since = 0;
      a.armed = false;
      out.push('sting');
    }
  } else {
    a.since += dt;
    const turned = r.along < -2 || r.x < wide - 8;
    if (turned || r.busy || Math.abs(r.off) > BESIDE * 1.8 || (a.since > LONGEST && r.x < end - 60))
      a.since = -1;
  }
  a.pull =
    a.since >= 0
      ? Math.min(1, a.since / PULL)
      : Math.max(0, a.pull - (dt * a.pull) / BACK - dt / 8);
  a.sand = sandAt(r.far);
  a.hidden = a.sand >= 1 ? a.hidden + dt : 0;
  if (a.hidden >= HIDDEN) {
    a.open = true;
    out.push('enter');
  }
  return out;
}
