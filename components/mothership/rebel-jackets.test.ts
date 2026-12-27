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
const within = (group: THREE.Object3D, o: THREE.Object3D | null): boolean =>
  !!o && (o === group || within(group, o.parent));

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

  it('keeps the whole edge of a captain’s lapel clear of the arms', () => {
    const b = bones();
    const green = { base: '#00ff00', worn: '#00ff00', deep: '#00ff00' };
    captainCoat(b.chest, b.arms, stuffs(null), LEATHER, green, 0.84, true);
    b.root.updateMatrixWorld(true);
    // Straight in from the front, from the middle outwards, at the chest and the ribs.
    for (const y of [0.2, 0.3, 0.38]) {
      const seen = Array.from({ length: 80 }, (_, i) => {
        const from = new THREE.Vector3(i * 0.005, b.hips.position.y + y, 3);
        const [hit] = new THREE.Raycaster(from, new THREE.Vector3(0, 0, -1)).intersectObject(
          b.root,
          true,
        );
        if (!hit?.face) return 'air';
        const c = new THREE.Color().fromBufferAttribute(
          (hit.object as THREE.Mesh).geometry.attributes.color as THREE.BufferAttribute,
          hit.face.a,
        );
        if (within(b.arms[0].group, hit.object)) return 'arm';
        return c.g > c.r * 2 ? 'lapel' : 'coat';
      });
      const edge = seen.lastIndexOf('lapel');
      expect(edge, `${y}`).toBeGreaterThan(0);
      // Then the leather of the coat itself, before anything of the arm.
      expect(new Set(seen.slice(edge + 1, edge + 6)), `${y}`).toEqual(new Set(['coat']));
    }
  });

  it('stands an officer’s collar up to the jaw, open in front', () => {
    const top = (kind: 'captain' | 'officer') => {
      const b = bones();
      const green = { base: '#00ff00', worn: '#00ff00', deep: '#00ff00' };
      captainCoat(b.chest, b.arms, stuffs(null), LEATHER, green, 0.84, false, kind);
      b.root.updateMatrixWorld(true);
      const hits = (from: THREE.Vector3, to: THREE.Vector3) =>
        new THREE.Raycaster(from, to).intersectObject(b.root, true).length;
      const y = b.hips.position.y + 0.77;
      return {
        behind: hits(new THREE.Vector3(0, y, -3), new THREE.Vector3(0, 0, 1)),
        beside: hits(new THREE.Vector3(3, y, 0), new THREE.Vector3(-1, 0, 0)),
        // From the middle of the neck out to the front.
        front: hits(new THREE.Vector3(0, y, 0), new THREE.Vector3(0, 0, 1)),
      };
    };
    const officer = top('officer');
    expect(officer.behind).toBeGreaterThan(0);
    expect(officer.beside).toBeGreaterThan(0);
    expect(officer.front).toBe(0);
    expect(top('captain').behind).toBe(0);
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
