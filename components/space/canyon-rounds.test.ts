import * as THREE from 'three';
import { expect, it } from 'vitest';
import { ROUNDS, SALOON } from '@/lib/art/space-canyon-start';
import { CampForge, settleCamp } from './canyon-camp';
import { ROUNDS_HALF, rounds } from './canyon-rounds';
import { COPPER } from './copper';

const made = (build: (f: CampForge) => void) => {
  const f = new CampForge(COPPER);
  build(f);
  const group = new THREE.Group();
  const lamps = settleCamp(group, f, 'made');
  return { lamps, box: new THREE.Box3().setFromObject(group) };
};

it('has round houses under wide roofs, in their own room beside the saloon', () => {
  const { lamps, box } = made(rounds);
  expect(box.max.z).toBeLessThan(ROUNDS_HALF + 1);
  expect(box.min.z).toBeGreaterThan(-ROUNDS_HALF - 1);
  expect(-box.min.x).toBeLessThan(ROUNDS.out);
  expect(box.max.y).toBeGreaterThan(14);
  // Their feet are in the sand.
  expect(box.min.y).toBeLessThan(-1);
  expect(lamps.length).toBeGreaterThan(2);
  expect(ROUNDS.s + ROUNDS_HALF).toBeLessThan(SALOON.s - SALOON.long / 2);
});
