/**
 * What the bikers' mission sounds like (docs/specs/drive-story-rebels.md): which recording of the blade
 * fights and of space each moment plays, how loud and how high. Pure.
 */

import type { BladeCue, BladeSound } from './blade-sound';
import type { RaceEvent } from './gang-race';
import type { BarEvent } from './rebel-bar';
import type { PitEvent } from './rebel-pit';
import type { ShopEvent } from './rebel-shop';
import type { Cue } from './space-sound';

const own = (kind: BladeSound, gain: number, pitch = 1): BladeCue => ({
  kind,
  gain,
  pitch,
  pan: 0,
});

export function barCue(e: BarEvent | { type: 'burp' } | { type: 'over' }): BladeCue | null {
  if (e.type === 'burp') return own('blaze', 0.7, 0.8);
  if (e.type !== 'game') return null;
  if (e.event === 'won') return own('slam', 0.9, 0.9);
  if (e.event === 'lost') return own('slam', 0.6, 1.1);
  // He leans into it: iron on iron.
  if (e.event === 'pushes') return own('parry', 0.2, 0.55);
  return null;
}

export function shopCue(e: ShopEvent | { type: 'cough' | 'grind' }): BladeCue | null {
  if (e.type === 'cough') return own('slam', 0.35, 1.7);
  if (e.type === 'grind') return own('clash', 0.12, 1.5);
  return e.type === 'tune' ? own('parry', 0.3, 0.8) : null;
}

export function pitCue(e: PitEvent | { type: 'thud' } | { type: 'leave' }): BladeCue | null {
  switch (e.type) {
    case 'swish':
      return own('swing', 0.5, 0.7);
    case 'missed':
      return own('swing', 0.35, 1.2);
    case 'hit':
      if (e.punch === 'haymaker') return own('slam', 1, 0.8);
      return e.guarded ? own('parry', 0.3, 0.75) : own('hit', 0.35 + 0.5 * e.hard, 0.8);
    case 'hurt':
      return own('hit', 0.5 + 0.4 * e.hard, 0.6);
    case 'last':
      return own('bell', 0.4, 1);
    case 'thud':
      return own('land', 0.9, 0.6);
    default:
      return null;
  }
}

/** How loud the gang is round the pit (0 to 1). */
export const pitCrowd = (part: string, beat: string | undefined) => {
  if (part === 'fight') return 0.4;
  if (beat === 'falls' || beat === 'cheer' || part === 'done') return 0.75;
  return beat === 'ready' ? 0.5 : 0.08;
};
export const barCrowd = (part: string, beat: string | undefined) => {
  if (beat === 'applause' || beat === 'roar') return 0.7;
  return part === 'wrestle' ? 0.35 : 0.05;
};

export function raceCue(e: RaceEvent | { type: 'over' }): Cue | null {
  const cue = (gain: number, pitch: number): Cue => ({ kind: 'chime', gain, pitch, pan: 0 });
  if (e.type === 'count') return cue(0.5, 0.7);
  if (e.type === 'go') return cue(0.7, 1.4);
  if (e.type === 'mark') return cue(0.3, 1);
  if (e.type === 'ring') return cue(0.4, 1.7);
  return e.type === 'home' ? cue(0.6, 0.9) : null;
}
