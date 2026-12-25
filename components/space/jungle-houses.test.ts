import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { HOUSES } from '@/lib/art/jungle-city';
import { HOUSE_KINDS, houses, lampOf } from './jungle-houses';

const drawn = (o: THREE.Object3D) => {
  let n = 0;
  o.traverse((m) => {
    if (m instanceof THREE.InstancedMesh) n += m.count * m.geometry.attributes.position.count;
  });
  return n;
};

describe('the houses of the jungle', () => {
  it('has a shape for every kind the plan asks for', () => {
    for (const h of HOUSES) expect(h.kind).toBeLessThan(HOUSE_KINDS);
  });

  it('draws a whole neighbourhood in a handful of drawings, plain from far off or on a phone', () => {
    const middle = new THREE.Vector3(5, 6, 7);
    const list = HOUSES.slice(0, 300);
    const full = houses(list, middle, 900);
    expect(full.levels).toHaveLength(2);
    expect(full.levels[1].distance).toBe(900);
    expect(drawn(full.levels[1].object)).toBeLessThan(drawn(full.levels[0].object) / 2);
    expect(full.levels[0].object.children.length).toBeLessThan(HOUSE_KINDS * 6);
    // Each stands where the plan says, though the group hangs round its middle.
    full.updateMatrixWorld(true);
    const m = full.levels[0].object.children[0] as THREE.InstancedMesh;
    const at = new THREE.Matrix4();
    m.getMatrixAt(0, at);
    const p = new THREE.Vector3().setFromMatrixPosition(at).applyMatrix4(m.matrixWorld);
    expect(list.some((h) => Math.hypot(h.x - p.x, h.y - p.y, h.z - p.z) < 0.01)).toBe(true);
    expect(houses(list, middle, 900, true).levels).toHaveLength(1);
  });

  it('hangs a lamp close to its house', () => {
    const h = HOUSES[0];
    expect(lampOf(h).distanceTo(new THREE.Vector3(h.x, h.y, h.z))).toBeLessThan(16);
  });
});
