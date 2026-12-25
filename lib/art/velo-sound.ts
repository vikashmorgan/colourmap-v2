/** What the petit vélo sounds like (docs/specs/drive-velo.md): the crabs' cues and its own. */

import { crabCue } from './crab-sound';
import type { Cue, Ear } from './space-sound';
import type { VeloEvent } from './velo-ride';

export function veloCue(e: VeloEvent, ear: Ear): Cue | null {
  const own = (kind: Cue['kind'], gain: number, pitch: number): Cue => ({
    kind,
    gain,
    pan: 0,
    pitch,
  });
  switch (e.type) {
    case 'bell':
      return own('chime', 0.7, 1.9);
    case 'hop':
      return own('sonic', 0.12, 2.6);
    case 'rockets':
      return own('sonic', 0.5, 1.3);
    case 'touch':
      return own('bump', 0.15 + 0.3 * e.hard, 1.5);
    case 'dig':
      // Sand breaking open: the same thud as a landing.
      return crabCue({ ...e, type: 'land' }, ear);
    case 'fling':
      return own('sonic', 0.16, 2.9);
    case 'pop':
      return crabCue({ ...e, id: 0 }, ear);
    case 'clear':
      return crabCue(e, ear);
    default:
      return crabCue(e, ear);
  }
}
