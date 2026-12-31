/** What every station has: a floor over the sand with a ramp to the way, and how one is written down. */

import * as THREE from 'three';
import type { Kit } from '@/components/lake/kit';
import type { RacerId } from '@/lib/art/racers';
import { DECK, PLOT, type TeamId } from '@/lib/art/space-race-stations';
import type { CampForge } from '../canyon-camp';
import type { Glow, Paint, Tone } from '../copper';
import { V } from '../town-kit';
import type { Person } from './people';

export interface StationLook {
  id: TeamId;
  tones: Record<Tone, string>;
  lights: Record<Glow, [string, number]>;
  /** Its racer, whose own machine stands in it. */
  racer: Exclude<RacerId, 'you'>;
  /** Its house, in the metal, cloth and lamps of the canyon: x 0, z 0 is its middle, y 0 the sand. */
  build(f: CampForge): void;
  /** What stands in it, in finer stuff; y 0 is its floor. */
  things?(k: Kit): void;
  /** Pictures, screens, bikes and whatever else brings its own drawing; y 0 is its floor. */
  extras?(env: THREE.Texture | null, fine: boolean): THREE.Object3D[];
  people: Person[];
}

export const FRONT = -PLOT.deep / 2;
export const BACK = PLOT.deep / 2;
export const HALF_WIDE = PLOT.wide / 2;
/** The floor. */
export const UP = DECK.up;

export function deck(f: CampForge, floor: Paint, edge: Paint, plate = 2) {
  f.box([PLOT.deep, UP + 1.5, PLOT.wide], [0, -1.5, 0], floor, { plate });
  f.box([0.3, 0.34, PLOT.wide + 0.3], [FRONT - 0.1, UP - 0.3, 0], edge);
  const slope = Math.atan2(UP, DECK.ramp);
  const q = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), slope);
  f.at(FRONT - DECK.ramp / 2, UP / 2 - 0.27, 0, q, () => {
    f.box([DECK.ramp + 0.5, 0.26, DECK.broad], [0, 0, 0], floor, { plate });
    for (const s of [-1, 1])
      f.box([DECK.ramp + 0.5, 0.4, 0.22], [0, 0, (s * DECK.broad) / 2], edge);
  });
}

/** A lamp hanging from a wire at `top`, its shade a cone. */
export function hanging(
  f: CampForge,
  [x, y, z]: [number, number, number],
  top: number,
  reach = 12,
  power = 1.6,
  shade: Paint = 'iron',
) {
  f.bar(V(x, top, z), V(x, y + 0.3, z), 0.035, 'iron', 3);
  f.shaft([0.55, 0.1, 0.36], [x, y, z], shade, { seg: 14 });
  f.add(new THREE.SphereGeometry(0.2, 10, 8).translate(x, y, z), 'neon');
  f.lamp(x, y - 0.2, z, reach, power, 3);
}
