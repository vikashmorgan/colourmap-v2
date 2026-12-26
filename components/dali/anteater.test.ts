import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { buildAnteater } from './anteater';

const triangles = (o: THREE.Object3D) => {
  let n = 0;
  o.traverse((x) => {
    if (!(x instanceof THREE.Mesh)) return;
    const g = x.geometry as THREE.BufferGeometry;
    const all = g.index?.count ?? g.attributes.position.count;
    n += Math.min(all, g.drawRange.count) / 3;
  });
  return n;
};
const legs = (o: THREE.Object3D) => {
  const out: number[] = [];
  o.traverse((x) => {
    if (x instanceof THREE.Group) out.push(x.rotation.x);
  });
  return out;
};

describe('the anteater', () => {
  const pet = buildAnteater(null, { fine: false });

  it('stands on the ground, longer than it is tall, and light enough for a phone', () => {
    pet.update(0, 0, 0);
    const b = new THREE.Box3().setFromObject(pet.group);
    expect(Math.abs(b.min.y)).toBeLessThan(0.1);
    expect(b.max.z - b.min.z).toBeGreaterThan(2 * (b.max.y - b.min.y));
    expect(triangles(pet.group)).toBeLessThan(60000);
  });

  it('walks on four legs that do not all go together', () => {
    pet.update(0, 0.3, 1);
    const at = legs(pet.group).filter((x) => x !== 0);
    expect(at).toHaveLength(4);
    expect(Math.max(...at)).toBeGreaterThan(0);
    expect(Math.min(...at)).toBeLessThan(0);
  });

  it('hangs its legs when it lies in his arms', () => {
    pet.lie(0);
    expect(legs(pet.group).filter((x) => Math.abs(x) > 0.6)).toHaveLength(4);
  });

  it('thins its fur far off, and gets it all back', () => {
    const all = triangles(pet.group);
    pet.thin(0.1);
    expect(triangles(pet.group)).toBeLessThan(all * 0.6);
    pet.thin(1);
    expect(triangles(pet.group)).toBe(all);
  });

  it('wears its air bottles only on Mars', () => {
    const bare = buildAnteater(null, { fine: false, bottles: false });
    const top = (o: THREE.Object3D) => new THREE.Box3().setFromObject(o).max.y;
    expect(bare.group.children.length).toBeGreaterThan(0);
    expect(top(bare.group)).not.toBe(top(pet.group));
    bare.dispose();
    pet.dispose();
  });
});
