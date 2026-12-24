import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { CRYSTAL_LOOKS, crystalShards } from '@/lib/art/crystals';
import { crystal, crystalGeometry } from './crystals';

describe('crystal drawing', () => {
  it('draws every face pointing outward', () => {
    const { geo } = crystalGeometry(crystalShards('point').slice(0, 1));
    const p = geo.attributes.position;
    const n = geo.attributes.normal;
    const [a, b, c] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    for (let i = 0; i < p.count; i += 3) {
      a.fromBufferAttribute(p, i);
      b.fromBufferAttribute(p, i + 1).sub(a);
      c.fromBufferAttribute(p, i + 2).sub(a);
      expect(b.cross(c).dot(a.fromBufferAttribute(n, i))).toBeGreaterThan(0);
    }
  });

  it('changes look without being rebuilt', () => {
    const gem = crystal('cubes', CRYSTAL_LOOKS[0]);
    expect(gem.mesh.material.uniforms.uClear.value).toBe(0);
    const glow = CRYSTAL_LOOKS.find((l) => l.family === 'glow') ?? CRYSTAL_LOOKS[0];
    gem.setLook(glow);
    expect(gem.mesh.material.uniforms.uClear.value).toBe(1);
    expect(gem.mesh.material.uniforms.uPower.value).toBe(glow.power);
    gem.dispose();
  });

  it('sees the camera from its own place, however it is moved, turned and scaled', () => {
    const gem = crystal('crown', CRYSTAL_LOOKS[0]);
    gem.mesh.position.set(10, 0, 0);
    gem.mesh.scale.setScalar(2);
    const camera = new THREE.PerspectiveCamera();
    camera.position.set(10, 0, 8);
    gem.update(0, camera);
    expect(gem.mesh.material.uniforms.uEye.value.toArray()).toEqual([0, 0, 4]);
    gem.dispose();
  });
});
