import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { SULFUR } from '@/lib/art/mars-sulfur';
import { sulfurGround, sulfurLakes } from './sulfur';

describe('drawing the sulfur lakes', () => {
  it('draws one sheet for each field, as wide as the plan says, thin over the sand', () => {
    for (const f of SULFUR) {
      const box = new THREE.Box3().setFromBufferAttribute(
        sulfurGround(f).attributes.position as THREE.BufferAttribute,
      );
      expect(box.max.x - f.x).toBeCloseTo(f.r, 0);
      expect(f.z - box.min.z).toBeCloseTo(f.r, 0);
      expect(box.max.y).toBeLessThan(12);
    }
  });

  it('sets beige and orange stones round each, all in the Mars air', () => {
    const group = sulfurLakes();
    const meshes = group.children as THREE.Mesh[];
    expect(meshes.filter((m) => m.userData.sulfur)).toHaveLength(SULFUR.length);
    expect(meshes).toHaveLength(SULFUR.length * 3);
    for (const m of meshes) expect((m.material as THREE.Material).userData.air).toBe(true);
    const tris = meshes.reduce((n, m) => n + (m.geometry.index?.count ?? 0) / 3, 0);
    expect(tris).toBeLessThan(170000);
  });
});
