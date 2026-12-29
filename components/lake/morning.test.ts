import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { Birds, HAZE, morningSky, morningWater } from './morning';

describe('the morning over the lake', () => {
  it('moves its clouds and its water by the clock it is given', () => {
    const clock = { value: 0 };
    for (const m of [morningSky(clock), morningWater(clock)])
      expect(Object.values((m.material as THREE.ShaderMaterial).uniforms)).toContain(clock);
  });

  it('is light, and lies flat on the water', () => {
    const c = new THREE.Color(HAZE).getHSL({ h: 0, s: 0, l: 0 });
    expect(c.l).toBeGreaterThan(0.45);
    const b = new THREE.Box3().setFromObject(morningWater({ value: 0 }));
    expect(Math.abs(b.max.y)).toBeLessThan(0.1);
  });

  it('sends a few birds over, high up', () => {
    const birds = new Birds(5);
    const at = (t: number) => {
      birds.update(t);
      const m = new THREE.Matrix4();
      birds.mesh.getMatrixAt(2, m);
      return new THREE.Vector3().setFromMatrixPosition(m);
    };
    const [a, b] = [at(1), at(3)];
    expect(a.y).toBeGreaterThan(20);
    expect(a.distanceTo(b)).toBeGreaterThan(4);
  });
});
