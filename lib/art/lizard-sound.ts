/** What the lizard ride sounds like (docs/specs/drive-lizard.md): the crabs' cues and its own. */

import type { BladeCue } from './blade-sound';
import { crabCue } from './crab-sound';
import type { EggEvent } from './dali-eggs';
import type { RideEvent } from './lizard-ride';
import type { Vec3 } from './space-crabs';
import { type Cue, type Ear, panOf } from './space-sound';
import type { BossWhat } from './tantrum-boss';

/** Emperor Tantrum and his lobster (docs/specs/drive-tantrum.md). */
function bossCue(what: BossWhat, pos: Vec3, ear: Ear): Cue | null {
  const at = (kind: Cue['kind'], gain: number, pitch: number): Cue => {
    const d = Math.hypot(pos[0] - ear.pos[0], pos[2] - ear.pos[2]);
    return { kind, gain: gain / (1 + (d / 60) ** 2), pan: panOf(ear, pos), pitch };
  };
  const own = (kind: Cue['kind'], gain: number, pitch: number): Cue => ({
    kind,
    gain,
    pan: 0,
    pitch,
  });
  switch (what) {
    case 'hunt':
    case 'stare':
      return own('jam', 0.4, 0.6);
    case 'fight':
    case 'call':
    case 'dance':
    case 'rage':
      return own('jam', 0.4, 0.85);
    case 'wind':
      return at('sonic', 0.5, 0.6);
    case 'charge':
    case 'swing':
      return at('sonic', 0.6, 1);
    case 'block':
      return at('hit', 0.3, 2);
    case 'slam':
    case 'thud':
    case 'thrown':
      return at('boom', 0.8, 0.6);
    case 'beaten':
      return own('chime', 0.6, 0.8);
    case 'blast':
      return own('boom', 0.9, 0.3);
    case 'gone':
      return own('chime', 0.4, 1);
  }
}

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
    case 'fist':
      // Air, or iron on iron.
      if (e.what === 'swing') return own('sonic', 0.1, 2.4);
      return e.hard ? own('boom', 0.65, 0.5) : own('hitYou', 0.4, 1.3);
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
    case 'scorpion': {
      // A low stir under the sand, the sand thrown open, and the tail's crack.
      const thud = crabCue({ type: 'land', pos: e.pos, kind: 'brute' }, ear);
      if (!thud) return null;
      const [gain, pitch] = { stir: [1, 0.45], burst: [2, 0.6], stab: [1.3, 1.5], dive: [1, 0.7] }[
        e.what
      ];
      return { ...thud, gain: thud.gain * gain, pitch };
    }
    case 'raider': {
      // The gun cracks where he stands, near or far; a swing is only air.
      if (e.what === 'aim') return null;
      if (e.what === 'swing') return own('sonic', 0.12, 2.2);
      const thud = crabCue({ type: 'land', pos: e.from, kind: 'brute' }, ear);
      if (e.what === 'slam') return thud && { ...thud, gain: thud.gain * 1.6, pitch: 0.7 };
      return thud && { ...thud, kind: 'cannon', gain: Math.min(1, thud.gain * 2), pitch: 1.3 };
    }
    case 'boss':
      return bossCue(e.what, e.pos, ear);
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
