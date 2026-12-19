import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { fireById } from '@/lib/art/drive-design';
import { HULL_HALF, RAIDER_HALF } from '@/lib/art/space';
import { CRUISER_HALF } from '@/lib/art/space-mission';
import { carrier, cruiser, dreadnought, plume, SIDE_FIRE, skullDecal } from './capital-ships';

const size = (g: THREE.Object3D) => new THREE.Box3().setFromObject(g).getSize(new THREE.Vector3());

const flames = (g: THREE.Object3D) => {
  const out: THREE.ShaderMaterial[] = [];
  g.traverse((o) => {
    if (o instanceof THREE.Mesh && o.material instanceof THREE.ShaderMaterial) out.push(o.material);
  });
  return out;
};

const skulls = (g: THREE.Object3D) => {
  let n = 0;
  g.traverse((o) => {
    if (o.userData.skull) n++;
  });
  return n;
};

describe('the Drive flame on big engines', () => {
  it('burns longer and hotter as asked', () => {
    const p = plume(fireById(SIDE_FIRE.raider), 10, 1);
    expect(p.group.scale.x).toBe(10);
    const [outer] = flames(p.group);
    p.update(1, 2, 1);
    const short = outer.uniforms.uLenK.value;
    p.update(2, 5, 1.5);
    expect(outer.uniforms.uLenK.value).toBeGreaterThan(short);
    expect(outer.uniforms.uPower.value).toBe(1.5);
    expect(outer.uniforms.uTime.value).toBe(2);
  });

  it('gives your side the warm red fire and the pirates the white-hot one', () => {
    expect(SIDE_FIRE.ember).toBe('blaze');
    expect(SIDE_FIRE.raider).toBe('whiteHot');
  });
});

describe('the pirate skull', () => {
  it('lies flat, facing up, about the size asked', () => {
    const s = skullDecal(10);
    const box = size(s);
    expect(s.userData.skull).toBe(true);
    expect(box.y).toBeLessThan(0.5);
    expect(box.x).toBeGreaterThan(9);
    expect(box.z).toBeGreaterThan(8);
  });
});

describe('the capital ships', () => {
  it('builds the pirate dreadnought to its rule size, winged, with a skull and many engines', () => {
    const d = dreadnought(null);
    const box = size(d.group);
    expect(box.z).toBeGreaterThan(RAIDER_HALF * 1.8);
    expect(box.z).toBeLessThan(RAIDER_HALF * 2.4);
    // The wings reach far out to each side.
    expect(box.x).toBeGreaterThan(RAIDER_HALF);
    expect(skulls(d.group)).toBe(1);
    expect(flames(d.group).length).toBeGreaterThanOrEqual(16);
    d.update(1.5);
  });

  it('builds an escort cruiser with a shield projector and its own skull', () => {
    const c = cruiser(null);
    expect(size(c.group).z).toBeGreaterThan(CRUISER_HALF * 1.6);
    let projector = 0;
    c.group.traverse((o) => {
      if (o.userData.projector) projector++;
    });
    expect(projector).toBe(1);
    expect(skulls(c.group)).toBe(1);
    c.update(1);
  });

  it('builds your carrier as the Wing carrier or the Ark, both about your hull size', () => {
    for (const id of ['wing', 'ark'] as const) {
      const v = carrier(id, null);
      const box = size(v.group);
      expect(box.z).toBeGreaterThan(HULL_HALF * 1.6);
      expect(box.z).toBeLessThan(HULL_HALF * 2.6);
      expect(flames(v.group).length).toBeGreaterThan(0);
      expect(skulls(v.group)).toBe(0);
      v.update(1);
    }
    expect(size(carrier('wing', null).group).x).not.toBe(size(carrier('ark', null).group).x);
  });
});
