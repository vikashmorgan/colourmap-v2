import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { CRYSTAL_LOOKS, crystalShards } from '@/lib/art/crystals';
import { crystal, crystalGeometry, crystalSkin } from './crystals';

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

  it('draws one of many without looking for its neighbours, and a far one plainly', () => {
    const { faces } = crystalGeometry(crystalShards('sprig'));
    const defines = (detail: 'solo' | 'near' | 'far', air = false) =>
      Object.keys(crystalSkin(faces, 8, CRYSTAL_LOOKS[0], { detail, air }).defines);
    expect(defines('solo')).toContain('SOLO');
    expect(defines('near')).not.toContain('SOLO');
    expect(defines('far')).toContain('FAR');
    expect(defines('near', true)).toContain('AIR');
  });
});
