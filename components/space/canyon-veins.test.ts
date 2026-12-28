import type * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { canyonHalf, inCave, onCanyon } from '@/lib/art/space-canyon-land';
import { veinsView } from './canyon-veins';

describe('the veins of ore', () => {
  const v = veinsView();
  const p = v.mesh.geometry.attributes.position;

  it('lie on the rock of the mine, never over the way', () => {
    expect(p.count).toBeGreaterThan(1000);
    for (let i = 0; i < p.count; i += 7) {
      expect(Number.isFinite(p.getX(i) + p.getY(i) + p.getZ(i))).toBe(true);
      const { s, off } = onCanyon(p.getX(i), p.getZ(i));
      expect(inCave(s)).toBeGreaterThan(-10);
      expect(Math.abs(off)).toBeLessThan(canyonHalf(s) + 60);
    }
  });

  it('follow you', () => {
    v.update(4744);
    expect((v.mesh.material as THREE.ShaderMaterial).uniforms.uYou.value).toBe(4744);
  });
});
