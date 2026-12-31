/**
 * What the main racers ride (docs/specs/drive-bike-racers.md, "The six"): their own machines, which nobody
 * else has and the garage does not show, or one of the bikes in the paint they came with.
 */

import type * as THREE from 'three';
import type { BikeView } from '@/components/ride/bike-kit';
import { buildHoverBike } from '@/components/ride/hover-bike';
import type { BikeCoat, BikeId } from '@/lib/art/bikes';
import { coatFor, type RacerId, racerOf } from '@/lib/art/racers';
import { pickaxes } from '../miner';
import { flankStar } from './flank-star';
import { hog } from './hog';
import { redSpeeder } from './red-speeder';
import { violet } from './violet';

type Build = (env: THREE.Texture | null, fine: boolean, coat: BikeCoat) => BikeView;
const OWN: Partial<Record<RacerId, Build>> = {
  comrade: (env, fine, coat) => {
    const v = buildHoverBike(env, fine, 'racer', coat);
    for (const side of [1, -1] as const)
      flankStar(v.group, side, 0.9, 0.848, 0.2, env, fine ? 130 : 56);
    return v;
  },
  hound: hog,
  nine: redSpeeder,
  velvet: violet,
  fathom: (env, fine, coat) => {
    const v = buildHoverBike(env, fine, 'nomad', coat);
    pickaxes(v, env, fine);
    return v;
  },
};

/** `bike` 'own' is the machine that racer came with. */
export function buildMount(
  who: RacerId,
  bike: BikeId | 'own',
  env: THREE.Texture | null,
  fine: boolean,
  coat?: BikeCoat,
): BikeView {
  const { own } = racerOf(who);
  if (bike !== 'own') return buildHoverBike(env, fine, bike, coat ?? coatFor(who, bike));
  if (!own) throw new Error(`${who} has no machine of their own`);
  return OWN[who]?.(env, fine, own.coat) ?? buildHoverBike(env, fine, own.bike, own.coat);
}
