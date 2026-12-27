import type * as THREE from 'three';
import { expect, it } from 'vitest';
import { BELOW_SUN, MARS_BELOW, marsBelow } from './mars-below';

it('fills the lower sky without touching you, half in the light, its storm turning', () => {
  const g = marsBelow();
  const { far, r, dir } = MARS_BELOW;
  expect(r).toBeLessThan(far);
  expect(dir.y).toBeLessThan(0);
  expect(g.position.length()).toBeCloseTo(far);
  // The side toward you is in the sun.
  expect(BELOW_SUN.dot(dir)).toBeLessThan(0);
  const mars = g.getObjectByName('mars') as THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  g.userData.tick(12);
  expect(mars.material.uniforms.uT.value).toBe(12);
});
