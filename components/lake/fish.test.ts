import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { SHOAL, swimmer, TANK } from '@/lib/art/jack-lake';
import { piranha, Shoal } from './fish';
import { skin } from './kit';

const at = (m: THREE.InstancedMesh, i: number) => {
  const k = new THREE.Matrix4();
  m.getMatrixAt(i, k);
  return new THREE.Vector3().setFromMatrixPosition(k);
};

describe('the piranhas', () => {
  it('are longer than high, glow by themselves, and cost little on a phone', () => {
    const g = piranha(false);
    g.computeBoundingBox();
    const s = (g.boundingBox as THREE.Box3).getSize(new THREE.Vector3());
    expect(s.x).toBeGreaterThan(s.y);
    expect(s.y).toBeGreaterThan(s.z);
    expect(g.getAttribute('aLook').getZ(0)).toBeGreaterThan(0.5);
    expect((g.index?.count ?? 0) / 3).toBeLessThan(1500);
  });

  it('swim where the plan says, and some in the tank', () => {
    const shoal = new Shoal(skin(null, false), false);
    shoal.update(12);
    const [lake, tank] = shoal.group.children as THREE.InstancedMesh[];
    expect(lake.count).toBe(SHOAL);
    const s = swimmer(3, 12);
    expect(at(lake, 3).distanceTo(new THREE.Vector3(s.x, s.y, s.z))).toBeLessThan(1e-3);
    for (let i = 0; i < tank.count; i++) {
      const p = at(tank, i);
      expect(Math.hypot(p.x - TANK.x, p.z - TANK.z)).toBeLessThan(TANK.r);
    }
  });
});
