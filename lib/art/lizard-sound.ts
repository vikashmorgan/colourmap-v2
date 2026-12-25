/** What the lizard ride sounds like (docs/specs/drive-lizard.md): the crabs' cues and its own. */

import { crabCue } from './crab-sound';
import type { RideEvent } from './lizard-ride';
import type { Cue, Ear } from './space-sound';

export function rideCue(e: RideEvent, ear: Ear): Cue | null {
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
    case 'mount':
    case 'dismount':
      return own('bump', 0.3, 1.3);
    default:
      return crabCue(e, ear);
  }
}
