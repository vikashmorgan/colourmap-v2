import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { PUFFS, redSmoke } from './race-smoke';

const torches = (n: number) =>
  Array.from({ length: n }, (_, i) => ({ at: new THREE.Vector3(i, 1, 0), size: 1 }));

describe('the red smoke', () => {
  it('is one drawing for every torch, lighter on a phone', () => {
    const many = (phone: boolean) =>
      (redSmoke(torches(4), phone).mesh.geometry as THREE.InstancedBufferGeometry).instanceCount;
    expect(many(false)).toBe(4 * (PUFFS.desk + 1));
    expect(many(true)).toBe(4 * (PUFFS.phone + 1));
  });

  it('comes from where each torch is now, and burns down', () => {
    const own = torches(2);
    const v = redSmoke(own);
    own[1].at.set(7, 8, 9);
    v.update(0.5);
    const at = v.mesh.geometry.getAttribute('aAt');
    const last = at.count - 1;
    expect([at.getX(last), at.getY(last), at.getZ(last)]).toEqual([7, 8, 9]);
    expect((v.mesh.material as THREE.ShaderMaterial).uniforms.uBurn.value).toBe(0.5);
  });
});
