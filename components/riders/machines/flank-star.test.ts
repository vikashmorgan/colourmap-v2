import * as THREE from 'three';
import { expect, it } from 'vitest';
import { flankStar } from './flank-star';

it('lies just over the flank it is painted on, and nowhere the flank is not', () => {
  const bike = new THREE.Group();
  bike.add(new THREE.Mesh(new THREE.BoxGeometry(0.6, 1, 0.3), new THREE.MeshStandardMaterial()));
  flankStar(bike, 1, 0, 0, 0.2, null, 41);
  const star = bike.children[1] as THREE.Mesh;
  const at = star.geometry.attributes.position;
  const used = new Set(star.geometry.index?.array);
  expect(used.size).toBeGreaterThan(100);
  for (const i of used) {
    expect(at.getX(i)).toBeCloseTo(0.304);
    expect(Math.abs(at.getZ(i))).toBeLessThanOrEqual(0.151);
    expect(Math.abs(at.getY(i))).toBeLessThanOrEqual(0.201);
  }
});
