import * as THREE from 'three';
import { expect, it } from 'vitest';
import { paints } from './paint';
import { RIFLE, rayRifle } from './rifle';

it('is as long as it says, from its butt to its mouth', () => {
  const box = new THREE.Box3().setFromObject(rayRifle(paints(null, true)));
  expect(box.min.y).toBeCloseTo(-RIFLE.butt);
  expect(box.max.y).toBeCloseTo(RIFLE.mouth);
});
