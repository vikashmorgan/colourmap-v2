import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { MARS_EGGS } from '@/lib/art/mars-eggs';
import { MARS_GROUND } from '@/lib/art/space';
import { AIR } from './mars-air';
import { eggGold, marsEggs } from './mars-eggs';

describe('the golden eggs in the desert', () => {
  const eggs = marsEggs();

  it('are one drawing, each egg at its own place and size', () => {
    expect(eggs.count).toBe(MARS_EGGS.length);
    const m = new THREE.Matrix4();
    const [p, size] = [new THREE.Vector3(), new THREE.Vector3()];
    MARS_EGGS.forEach(([x, y, z, half], i) => {
      eggs.getMatrixAt(i, m);
      m.decompose(p, new THREE.Quaternion(), size);
      expect(p.toArray()).toEqual([x, MARS_GROUND + y, z]);
      expect(size.x).toBeCloseTo(half, 4);
    });
  });

  it('share their gold with the ones Dalí paints, wet or dry', () => {
    const [dry, wet] = [eggGold(), eggGold(true)];
    expect(dry.fragmentShader).toBe((eggs.material as THREE.ShaderMaterial).fragmentShader);
    expect(dry.defines).not.toHaveProperty('WET');
    expect(wet.defines).toHaveProperty('WET');
    expect(wet.uniforms.uSun).toBe(AIR.uSun);
    expect(wet.uniforms.uDone).not.toBe(dry.uniforms.uDone);
  });

  it('move and mirror by the one clock and sky of Mars', () => {
    const { uniforms } = eggs.material as THREE.ShaderMaterial;
    expect(uniforms.uAirT).toBe(AIR.uAirT);
    expect(uniforms.uSun).toBe(AIR.uSun);
  });
});
