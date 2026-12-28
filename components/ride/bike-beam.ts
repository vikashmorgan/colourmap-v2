/**
 * What a hover bike lights up at night (docs/specs/drive-bike.md, "The lights"): its lamp throws a beam
 * down the road, and its jets a glow on the sand under it, both in the colour of its neon. Also by day
 * in the dark passage of the canyon's mine.
 */

import * as THREE from 'three';
import { AIR } from '@/components/space/mars-air';
import type { BikeView } from './bike-kit';

/** By day only a trace of them is seen. */
const DAY = 0.04;

export interface BikeBeam {
  /** `burn` is how hard its jets push, 0 to 1. */
  update(burn: number): void;
}

/** Hangs them on the bike; they go where it goes. */
export function bikeBeam({
  group,
  eye,
  light,
}: Pick<BikeView, 'group' | 'eye' | 'light'>): BikeBeam {
  const beam = new THREE.SpotLight(light, 0, 120, 0.6, 0.8, 1.1);
  beam.position.copy(eye).add(new THREE.Vector3(0, 0.1, 0.25));
  beam.target.position.set(0, -0.7, eye.z + 17);
  const under = new THREE.PointLight(light, 0, 11, 1.4);
  under.position.set(0, 0.35, -1.9);
  group.add(beam, beam.target, under);
  return {
    update(burn) {
      const night = Math.max(AIR.uNight.value, 0.6 * AIR.uSunset.value, AIR.uLamp.value.w);
      const dark = DAY + (1 - DAY) * night;
      beam.intensity = 420 * dark;
      under.intensity = (4 + 8 * burn) * dark;
    },
  };
}
