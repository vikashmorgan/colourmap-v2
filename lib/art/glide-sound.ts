/** What flying over Mars in free roam sounds like (docs/specs/drive-free-roam.md). */

import type { GlideEvent } from './glide';
import { type RoamShip, SHIP_TOP, type ShipEvent } from './roam-ship';
import { type Cue, type EngineTone, HEAR } from './space-sound';

const bump = (hard: number): Cue => ({
  kind: 'bump',
  gain: Math.min(1, 0.3 + 0.5 * hard),
  pan: 0,
  pitch: 0.8,
});

export const glideCue = (e: GlideEvent): Cue =>
  e.type === 'dash' ? { kind: 'sonic', gain: 0.5, pan: 0, pitch: 0.9 } : bump(e.hard);

/** Null for a shot that lands too far off to hear. */
export function shipCue(e: ShipEvent): Cue | null {
  if (e.type === 'bump') return bump(e.hard);
  if (e.type === 'shot') return { kind: 'laser', gain: 0.4, pan: 0, pitch: 1 };
  if (e.type === 'boost') return { kind: 'sonic', gain: 0.3, pan: 0, pitch: 1.3 };
  if (e.type !== 'hit') return { kind: 'sonic', gain: 0.8, pan: 0, pitch: 1 };
  const far = e.far / HEAR;
  return far >= 1 ? null : { kind: 'boom', gain: 0.45 * (1 - far), pan: 0, pitch: 1.2, far };
}

/** Your ship's engine: a hum that rises with its speed, and roars for as long as it boosts. */
export function shipTone(s: Pick<RoamShip, 'speed' | 'boosting'>): EngineTone {
  const u = Math.min(1, s.speed / SHIP_TOP);
  return {
    freq: 62 + 110 * u,
    gain: 0.09 + 0.12 * u,
    rumble: s.boosting ? 0.4 + 0.3 * u : 0.08 + 0.2 * u,
  };
}
