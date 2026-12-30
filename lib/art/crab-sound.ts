/**
 * What a space crab invasion sounds like (docs/specs/drive-mothership.md, "Space crabs"), in the
 * space game's own sounds: which cue each event plays, and how loud and from which side you hear it.
 */

import type { CrabEvent, Vec3 } from './space-crabs';
import { type Cue, type CueKind, type Ear, panOf } from './space-sound';

/** The hall is small next to space: a sound halves at this many metres. */
const HALF = 40;

export function crabCue(e: CrabEvent, ear: Ear): Cue | null {
  const at = (kind: CueKind, pos: Vec3, gain: number, pitch: number): Cue => {
    const d = Math.hypot(pos[0] - ear.pos[0], pos[2] - ear.pos[2]);
    return { kind, gain: gain / (1 + (d / HALF) ** 2), pan: panOf(ear, pos), pitch };
  };
  const own = (kind: CueKind, gain: number, pitch: number): Cue => ({ kind, gain, pan: 0, pitch });
  switch (e.type) {
    case 'shot':
      if (e.big) return own('cannon', 0.6, 0.75);
      return e.gun === 'ray' ? own('laser', 0.5, 0.8) : own('laserAlly', 0.28, 1.35);
    case 'hit':
      // The thump of a strong one: deep, and near.
      if (e.big) return own('boom', 0.7, 0.45);
      return at('hit', e.pos, e.gun === 'ray' ? 0.5 : 0.25, 1);
    case 'pop':
      return at('boom', e.pos, e.kind === 'brute' ? 0.9 : 0.6, e.kind === 'brute' ? 0.9 : 1.5);
    case 'land':
      return at('bump', e.pos, 0.6, 1);
    case 'nip':
      return own('hitYou', 0.6, 1);
    case 'wave':
      return own('jam', 0.3, 1);
    case 'clear':
      return own('chime', 0.4, 1);
    default:
      return null;
  }
}
