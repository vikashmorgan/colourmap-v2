import type * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { canyonProfile, faceAt } from '@/lib/art/space-canyon-land';
import { dustView, GUSTS } from './canyon-dust';
import { WAKE } from './sun-shafts';

const parts = (g: THREE.Object3D) => {
  const out = new Map<string, THREE.Mesh | THREE.Points>();
  g.traverse((o) => {
    if (o.userData.dust) out.set(o.userData.dust, o as THREE.Mesh);
  });
  return out;
};

describe('the moving dust', () => {
  it('is three thin things, one draw each, with fewer grains on a phone', () => {
    const [desk, phone] = [parts(dustView().group), parts(dustView(true).group)];
    expect([...desk.keys()].sort()).toEqual(['grains', 'gusts', 'haze']);
    const n = (m: typeof desk) => m.get('grains')?.geometry.attributes.position.count ?? 0;
    expect(n(phone)).toBeLessThan(n(desk) / 2);
    for (const m of desk.values())
      expect(m.material).toMatchObject({ transparent: true, depthWrite: false });
  });

  it('blows sand off edges high on the walls, on both sides', () => {
    expect(new Set(GUSTS.map((g) => g.side)).size).toBe(2);
    for (const g of GUSTS) {
      expect(g.up).toBeGreaterThan(20);
      expect(Number.isFinite(canyonProfile(g.s, 0) + faceAt(g.s, g.side, g.up))).toBe(true);
    }
  });

  it('whirls behind whoever rides, harder the faster, and lies still again', () => {
    const v = dustView(true);
    v.update({ pos: [1, 2, 3], yaw: Math.PI / 2, speed: 55 });
    expect(WAKE.uWake.value.toArray()).toEqual([1, 2, 3, 0.5]);
    expect(WAKE.uWakeTo.value.x).toBeCloseTo(1);
    v.update({ pos: [1, 2, 3], yaw: 0, speed: 400 });
    expect(WAKE.uWake.value.w).toBe(1);
    v.update(null);
    expect(WAKE.uWake.value.w).toBe(0);
  });
});
