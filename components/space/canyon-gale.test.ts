import * as THREE from 'three';
import { expect, it } from 'vitest';
import { galeView, SHELLS } from './canyon-gale';

it('draws the flying sand of the storm only while it blows, all round you', () => {
  const v = galeView();
  expect(v.mesh.visible).toBe(false);
  v.update(0.6);
  expect(v.mesh.visible).toBe(true);
  v.update(0);
  expect(v.mesh.visible).toBe(false);
  const box = new THREE.Box3().setFromBufferAttribute(
    v.mesh.geometry.attributes.position as THREE.BufferAttribute,
  );
  expect(box.max.x).toBeCloseTo(SHELLS[1], 0);
  expect(box.min.z).toBeCloseTo(-SHELLS[1], 0);
});
