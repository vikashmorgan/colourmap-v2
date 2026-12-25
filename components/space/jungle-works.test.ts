import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { GASWORKS, PUMPS } from '@/lib/art/jungle-land';
import { jungleWorks } from './jungle-works';

const corners = (g: THREE.Object3D) => {
  let n = 0;
  g.traverse((o) => {
    if (o instanceof THREE.Mesh) n += o.geometry.attributes.position.count;
  });
  return n;
};

describe('the pumps, the gas works and the hive towers', () => {
  it('moves: pistons, bells and wheels are somewhere else a moment later', () => {
    const w = jungleWorks();
    const at = () => {
      const out: number[] = [];
      for (const o of w.group.children)
        out.push(...o.position.toArray(), ...o.quaternion.toArray());
      return out;
    };
    w.update(0);
    const a = at();
    w.update(2.3);
    const b = at();
    expect(b.filter((v, i) => Math.abs(v - a[i]) > 1e-3).length).toBeGreaterThan(8);
    expect(b.every(Number.isFinite)).toBe(true);
    const box = new THREE.Box3().setFromObject(w.group);
    for (const p of [PUMPS, GASWORKS])
      expect(box.containsPoint(new THREE.Vector3(p.x, p.y + 20, p.z))).toBe(true);
    expect(w.vents.length).toBeGreaterThan(0);
    expect(w.spills.length).toBeGreaterThan(0);
    // The copy for a phone is far lighter.
    expect(corners(jungleWorks(true).group)).toBeLessThan(corners(w.group) * 0.5);
  });
});
