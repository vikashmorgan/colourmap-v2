import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { FALLEN_RING } from '@/lib/art/mars-ring';
import { fallenRing } from './fallen-ring';

describe('the fallen ring', () => {
  it('is one great copper ring in the Mars air, with a lighter copy for far away', () => {
    const g = fallenRing();
    expect(g.position.x).toBe(FALLEN_RING.x);
    let lod: THREE.LOD | null = null;
    g.traverse((o) => {
      if (o instanceof THREE.LOD) lod = o;
      if (o instanceof THREE.Mesh && o.material instanceof THREE.MeshStandardMaterial)
        expect(o.material.userData.air).toBe(true);
    });
    const levels = (lod as unknown as THREE.LOD).levels;
    const corners = (o: THREE.Object3D) => {
      let n = 0;
      o.traverse((m) => {
        if (m instanceof THREE.Mesh) n += m.geometry.getAttribute('position').count;
      });
      return n;
    };
    expect(corners(levels[1].object)).toBeLessThan(corners(levels[0].object) / 3);
    const size = new THREE.Box3().setFromObject(levels[0].object).getSize(new THREE.Vector3());
    expect(size.y).toBeGreaterThan(FALLEN_RING.r * 1.9);
  });
});
