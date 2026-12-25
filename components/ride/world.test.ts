import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { looseRocks } from './world';

// The whole world is built and ridden through in scene.test.ts; building it twice is slow.
describe('the loose rocks of the ride', () => {
  it('are walls where each one is drawn, as wide as it is', () => {
    const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1), undefined, 2);
    const at = (x: number, z: number, k: number) =>
      new THREE.Matrix4().makeScale(k, k, k).setPosition(x, 0, z);
    mesh.setMatrixAt(0, at(10, 20, 4));
    mesh.setMatrixAt(1, at(-5, 7, 1));
    const rocks = looseRocks(new THREE.Group().add(mesh));
    expect(rocks.map((r) => [r.x, r.z])).toEqual([
      [10, 20],
      [-5, 7],
    ]);
    expect(rocks[0].r).toBeCloseTo(3, 1);
    expect(rocks[1].r).toBeCloseTo(0.75, 1);
  });
});
