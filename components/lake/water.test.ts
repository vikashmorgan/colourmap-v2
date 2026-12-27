import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { sandAt } from '@/lib/art/jack-lake';
import { juice, lakeWater, MOON, nightSky, shoreSand, tankWater } from './water';

describe('the water and what is round it', () => {
  it('lies flat at 0, and moves by the clock it is given', () => {
    const clock = { value: 0 };
    const m = lakeWater(clock);
    const b = new THREE.Box3().setFromObject(m);
    expect(Math.abs(b.max.y)).toBeLessThan(0.1);
    for (const s of [
      m.material as THREE.ShaderMaterial,
      juice(clock, true),
      tankWater(clock, 0, 4),
    ])
      expect(Object.values(s.uniforms)).toContain(clock);
  });

  it('has sand under it from the middle out, so that no edge shows', () => {
    const p = shoreSand().geometry.getAttribute('position');
    let near = Number.POSITIVE_INFINITY;
    for (let i = 0; i < p.count; i++) {
      near = Math.min(near, Math.hypot(p.getX(i), p.getZ(i) + 32));
      if (i % 97 === 0) expect(p.getY(i)).toBeCloseTo(sandAt(p.getX(i), p.getZ(i)), 1);
    }
    expect(near).toBeLessThan(5);
  });

  it('has one moon, over the house as you come in', () => {
    expect(MOON.length()).toBeCloseTo(1);
    expect(MOON.z).toBeLessThan(-0.8);
    expect(nightSky()).toBeInstanceOf(THREE.Mesh);
  });
});
