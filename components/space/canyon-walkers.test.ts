import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { MARS_GROUND } from '@/lib/art/space';
import { PARTIES } from '@/lib/art/space-canyon-sights';
import { walkersView } from './canyon-walkers';

const place = (m: THREE.InstancedMesh, i: number) => {
  const to = new THREE.Matrix4();
  m.getMatrixAt(i, to);
  return {
    at: new THREE.Vector3().setFromMatrixPosition(to),
    looks: new THREE.Vector3(0, 0, 1).transformDirection(to),
  };
};
const walk = (
  v: ReturnType<typeof walkersView>,
  secs: number,
  you: [number, number, number] | null,
) => {
  for (let t = 0; t < secs; t += 0.05) v.update(0.05, you);
};

describe('the travellers in the scene', () => {
  it('are all there, on the desert floor', () => {
    const { mesh } = walkersView();
    expect(mesh.count).toBe(PARTIES.reduce((n, p) => n + p.many, 0));
    expect(mesh.position.y).toBe(MARS_GROUND);
    for (const key of ['aLit', 'aWho', 'aCoat'])
      expect(mesh.geometry.attributes[key].count).toBe(mesh.count);
  });

  it('walk while nobody comes', () => {
    const v = walkersView();
    walk(v, 0.1, null);
    const was = place(v.mesh, 0).at;
    walk(v, 3, null);
    const gone = place(v.mesh, 0).at.distanceTo(was);
    expect(gone).toBeGreaterThan(3);
    expect(gone).toBeLessThan(12);
  });

  it('stop and turn to you when you pass, then walk on', () => {
    const v = walkersView();
    walk(v, 0.1, null);
    const { at } = place(v.mesh, 0);
    const you: [number, number, number] = [at.x + 40, at.y, at.z + 12];
    walk(v, 2, you);
    const now = place(v.mesh, 0);
    const to = new THREE.Vector3(...you).sub(now.at).setY(0).normalize();
    expect(now.looks.dot(to)).toBeGreaterThan(0.98);
    walk(v, 1, you);
    expect(place(v.mesh, 0).at.distanceTo(now.at)).toBeLessThan(0.1);
    walk(v, 4, null);
    expect(place(v.mesh, 0).at.distanceTo(now.at)).toBeGreaterThan(3);
  });
});
