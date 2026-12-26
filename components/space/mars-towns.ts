/**
 * The cliff city, the crater city and the mesa towns together (docs/specs/drive-space.md, "Mars:
 * the cliff city, the crater city and the mesa towns"), drawn from the plan in
 * lib/art/mars-towns.ts. The cliff city is in cliff-city.ts, the other two in dome-towns.ts.
 */

import * as THREE from 'three';
import { cliffCity } from './cliff-city';
import { craterCity, mesaTowns } from './dome-towns';
import { later } from './slices';

export interface MarsTownsView {
  group: THREE.Group;
}

/** All three, set on the Mars floor at `ground`. */
export function marsTowns(ground: number): MarsTownsView {
  const group = new THREE.Group();
  for (const town of [cliffCity, craterCity, mesaTowns]) later(() => group.add(town()));
  group.position.y = ground;
  group.userData.marsTowns = true;
  return { group };
}
