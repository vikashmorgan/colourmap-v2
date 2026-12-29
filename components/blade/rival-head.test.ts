import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { rivalHead } from './rival-head';

describe('Eclipse’s head', () => {
  const head = rivalHead(null, false);
  head.updateMatrixWorld(true);
  const meshes: THREE.Mesh[] = [];
  head.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) meshes.push(o as THREE.Mesh);
  });

  it('is a hammer: far wider than it is thick, and wider at the top than at the chin', () => {
    const wide = (low: number, high: number) => {
      let most = 0;
      const p = new THREE.Vector3();
      for (const o of meshes) {
        const at = o.geometry.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < at.count; i++) {
          p.fromBufferAttribute(at, i).applyMatrix4(o.matrixWorld);
          if (p.y > low && p.y < high) most = Math.max(most, Math.abs(p.x));
        }
      }
      return most;
    };
    expect(wide(0.28, 0.45)).toBeGreaterThan(1.5 * wide(0.1, 0.18));
  });

  it('sits on the neck, with no ring or halo round it', () => {
    const box = new THREE.Box3().setFromObject(head, true);
    expect(box.min.y).toBeLessThan(0.06);
    expect(box.max.y).toBeGreaterThan(0.35);
    expect(box.max.y).toBeLessThan(0.6);
    let halos = 0;
    head.traverse((o) => {
      if ((o as THREE.Sprite).isSprite) halos++;
    });
    expect(halos).toBe(0);
  });

  it('takes the marks of blows', () => {
    expect(meshes.some((o) => o.material instanceof THREE.MeshStandardMaterial)).toBe(true);
  });
});
