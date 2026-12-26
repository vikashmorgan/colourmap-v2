import * as THREE from 'three';
import { expect, it } from 'vitest';
import { GoldShot, SHOT_TIME } from './gold-shot';

it('hangs in the sky for a moment, ending in you, and is gone', () => {
  const s = new GoldShot();
  expect(s.group.visible).toBe(false);
  const you = new THREE.Vector3(5, 6, 7);
  s.fire(you);
  s.group.updateMatrixWorld();
  expect(s.on && s.group.visible).toBe(true);
  // The end of the beam, a unit long in its own size, is where you are.
  expect(
    new THREE.Vector3(0, 0.5, 0).applyMatrix4(s.group.matrixWorld).distanceTo(you),
  ).toBeLessThan(0.01);
  s.update(SHOT_TIME);
  expect(s.on || s.group.visible).toBe(false);
});
