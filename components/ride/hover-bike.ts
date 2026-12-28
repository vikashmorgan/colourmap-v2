/**
 * The hover bikes you can ride (docs/specs/drive-bike.md, "The bikes"). Which there are and how
 * each one goes is lib/art/bikes.ts; how each one looks is a file in ./bikes.
 */

import type * as THREE from 'three';
import { type BikeCoat, type BikeId, OWN_COAT } from '@/lib/art/bikes';
import type { BikeView } from './bike-kit';
import { bagger } from './bikes/bagger';
import { bobber } from './bikes/bobber';
import { chopper } from './bikes/chopper';
import { cruiser } from './bikes/cruiser';
import { nomad } from './bikes/nomad';
import { racer } from './bikes/racer';
import { speeder } from './bikes/speeder';
import { vintage } from './bikes/vintage';
import { wanderer } from './bikes/wanderer';

type Build = (env: THREE.Texture | null, fine: boolean, coat?: BikeCoat) => BikeView;
const BUILD: Record<BikeId, Build> = {
  racer,
  cruiser,
  chopper,
  bobber,
  bagger,
  vintage,
  nomad,
  wanderer,
  speeder,
};

/** `fine` off on a phone. */
export const buildHoverBike = (
  env: THREE.Texture | null,
  fine: boolean,
  id: BikeId,
  coat: BikeCoat = OWN_COAT,
): BikeView => BUILD[id](env, fine, coat);
