import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { ROOM } from '@/lib/art/sky-lab';
import { labLight } from './colour';
import { room } from './room';

const count = (g: THREE.Group) => {
  let n = 0;
  g.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const { index, attributes } = o.geometry as THREE.BufferGeometry;
    const p = attributes.position.array;
    for (let i = 0; i < p.length; i += 31) expect(Number.isFinite(p[i])).toBe(true);
    n +=
      ((index?.count ?? attributes.position.count) / 3) *
      (o instanceof THREE.InstancedMesh ? o.count : 1);
  });
  return n;
};

describe('the room of the lab', () => {
  const light = labLight();
  const phone = room(new THREE.Texture(), light, false);

  it('is sound, and lighter on a phone', () => {
    expect(count(phone.group)).toBeLessThan(count(room(new THREE.Texture(), light, true).group));
    expect(count(phone.group)).toBeLessThan(150_000);
  });
  it('leaves the eye of the roof open', () => {
    const up = new THREE.Raycaster(new THREE.Vector3(0.3, 3, 0.2), new THREE.Vector3(0, 1, 0));
    up.far = ROOM.high;
    phone.group.updateMatrixWorld(true);
    expect(up.intersectObject(phone.group, true)).toHaveLength(0);
  });
  it('sends a wave of light out when a theme is chosen', () => {
    const waves: THREE.IUniform<number>[] = [];
    phone.group.traverse((o) => {
      if (o instanceof THREE.Mesh && o.material instanceof THREE.ShaderMaterial)
        for (const u of Object.values(o.material.uniforms)) if (u.value === 99) waves.push(u);
    });
    expect(waves).toHaveLength(1);
    phone.choose();
    expect(waves[0].value).toBe(0);
    phone.update(0.5);
    expect(waves[0].value).toBe(0.5);
  });
});
