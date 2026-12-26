/** What the lizard ride sounds like (docs/specs/drive-lizard.md): the crabs' cues and its own. */

import type { BladeCue } from './blade-sound';
import { crabCue } from './crab-sound';
import type { EggEvent } from './dali-eggs';
import type { RideEvent } from './lizard-ride';
import type { Cue, Ear } from './space-sound';

export function rideCue(e: RideEvent | EggEvent, ear: Ear): Cue | null {
  const own = (kind: Cue['kind'], gain: number, pitch: number): Cue => ({
    kind,
    gain,
    pan: 0,
    pitch,
  });
  switch (e.type) {
    case 'leap':
      return own('sonic', 0.25, 1.6);
    case 'touch':
      return own('bump', 0.4 + 0.3 * e.hard, 0.7);
    case 'dig':
      // Sand breaking open: the same thud as a landing, softer and higher.
      return crabCue({ ...e, type: 'land' }, ear);
    case 'spit':
      return own('boom', 0.28, 2.2);
    case 'burn':
      return crabCue({ type: 'pop', pos: e.pos, kind: 'scuttler', id: 0 }, ear);
    case 'swipe':
      return own(e.hit ? 'hitYou' : 'sonic', e.hit ? 0.45 : 0.1, e.hit ? 1.5 : 2.6);
    case 'wings':
      return own('sonic', 0.5, 0.8);
    case 'flip':
      return own('sonic', 0.35, 2.1);
    case 'over':
      return own('boom', 0.8, 0.6);
    case 'stand':
      return own('bump', 0.3, 0.8);
    case 'jump':
      return own('sonic', 0.3, 1.3);
    case 'caught':
      return own('sonic', 0.4, 1.1);
    // Your blade has recordings of its own: saberCue.
    case 'draw':
    case 'slash':
    case 'cut':
    case 'wild':
      return null;
    case 'snail':
      if (e.what === 'out') return null;
      if (e.what === 'roll') return crabCue({ type: 'land', pos: e.pos, kind: 'brute' }, ear);
      return crabCue({ type: 'land', pos: e.pos, kind: 'scuttler' }, ear);
    case 'thud':
      return crabCue({ type: 'land', pos: [e.pos[0], ear.pos[1], e.pos[1]], kind: 'brute' }, ear);
    case 'crack':
      return own('bump', 0.45, 2.2);
    case 'bubble': {
      // Soft and small, and higher for a smaller one.
      const at: [number, number, number] = [e.pos[0], ear.pos[1], e.pos[1]];
      const near = crabCue({ type: 'land', pos: at, kind: 'scuttler' }, ear);
      return near && { ...near, pitch: 2.4 - 0.12 * e.half };
    }
    case 'solved':
      return own('sonic', 0.5, 1.4);
    case 'mount':
    case 'dismount':
      return own('bump', 0.3, 1.3);
    default:
      return crabCue(e, ear);
  }
}

/** What your blade sounds like, from the light blade fights' recordings. */
export function saberCue(e: RideEvent | EggEvent): BladeCue | null {
  const own = (kind: BladeCue['kind'], gain: number, pitch: number): BladeCue => ({
    kind,
    gain,
    pitch,
    pan: 0,
  });
  switch (e.type) {
    case 'draw':
      return e.weapon === 'saber' ? own('ignite', 0.8, 1) : null;
    case 'slash':
      return own('swing', 0.6, e.side > 0 ? 1 : 1.08);
    case 'cut':
      return e.down ? own('slice', 0.8, 1) : own('hit', 0.7, 0.9);
    default:
      return null;
  }
}
