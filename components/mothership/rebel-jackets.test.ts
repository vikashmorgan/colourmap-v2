import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { bones } from './cowboy';
import { captainCoat, pilotJacket } from './rebel-jackets';
import { stuffs } from './tailor';

const LEATHER = { base: '#6a4326' };
const parts = (g: THREE.Object3D) => {
  const names = new Set<string>();
  g.traverse((o) => {
    if (o.userData.part) names.add(o.userData.part);
  });
  return names;
};

describe("the robots' jackets", () => {
  it('hang a captain’s coat in one piece, with no gap at the waist where it swings', () => {
    const b = bones();
    const tails = captainCoat(b.chest, b.arms, stuffs(null), LEATHER, { base: '#8a5f34' }, 0.7);
    expect(tails).toHaveLength(2);
    b.root.updateMatrixWorld(true);
    // Straight in from behind, just over, at and under the waist: there is always coat.
    const waist = tails[0].getWorldPosition(new THREE.Vector3()).y;
    for (const side of [-1, 1])
      for (const dy of [-0.3, -0.02, -0.002, 0.002, 0.02, 0.2]) {
        const from = new THREE.Vector3(side * 0.06, waist + dy, -3);
        const ray = new THREE.Raycaster(from, new THREE.Vector3(0, 0, 1), 0, 3);
        expect(ray.intersectObject(b.root, true).length, `${side} ${dy}`).toBeGreaterThan(0);
      }
    // Its tails come down to about the knee.
    const low = new THREE.Box3().setFromObject(tails[0], true).min.y;
    expect(waist - low).toBeGreaterThan(0.6);
  });

  it('ends a pilot’s jacket at the belt, with less sheepskin on a phone', () => {
    const count = (fine: boolean) => {
      const b = bones();
      pilotJacket(b.chest, b.arms, stuffs(null), LEATHER, null, fine);
      let n = 0;
      b.root.traverse((o) => {
        if (o.userData.part === 'fleece hair')
          n += ((o as THREE.Mesh).geometry.index as THREE.BufferAttribute).count / 3;
      });
      expect(parts(b.root).has('tail soft')).toBe(false);
      return n;
    };
    const [fine, phone] = [count(true), count(false)];
    expect(phone).toBeGreaterThan(500);
    expect(phone).toBeLessThan(fine / 5);
  });
});
