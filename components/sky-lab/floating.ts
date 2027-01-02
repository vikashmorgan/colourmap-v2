/** What every bench of the Sky Maps lab has floating over it (docs/specs/drive-sky-lab.md). */

import type * as THREE from 'three';
import type { V3 } from '@/lib/art/sky-lab-shapes';

export interface Floating {
  readonly group: THREE.Group;
  /** Which of the three ideas of its bench it shows. */
  way: number;
  /** How far it has been turned, in steps: a card, a window, an eighth of a round. */
  turn: number;
  /** `hand` is where you touch it, in its own metres. */
  update(t: number, dt: number, theme: number, hand: V3 | null): void;
}
