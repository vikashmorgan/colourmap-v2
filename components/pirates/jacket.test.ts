import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { V } from '@/components/dali/solids';
import { type Arm, type Cut, jacket, over, roomFor, scutes } from './jacket';
import { hide } from './leather';
import { paints } from './paint';

const arms: Arm[] = [-1, 1].map((s) => [
  V(s * 0.235, 1.505, 0),
  V(s * 0.35, 1.25, -0.1),
  V(s * 0.4, 1, 0.05),
]);
const pattern: Cut = {
  hem: 0.5,
  flare: 1,
  wide: [
    [0.34, 0.5],
    [0.24, 1.1],
    [0.25, 1.45],
    [0.13, 1.63],
  ],
  gap: () => 0.6,
  sleeve: 0.01,
  collar: 0.1,
};
const sew = (cut: Cut, fine = false, legs: THREE.Object3D[] = []) => {
  const p = paints(null, fine);
  const g = new THREE.Group();
  const skin = hide('croc', p, '#331111', '#882222', '#110505');
  const plain = new THREE.MeshStandardMaterial();
  const on = jacket(g, p, cut, { skin, lining: plain, trim: plain }, arms, roomFor(legs));
  const [left, right] = g.children.filter(
    (o) => (o as THREE.Mesh).material === skin,
  ) as THREE.Mesh[];
  return { g, on, halves: [left, right] };
};
/** Angles round the body, 0 at the front, that a sheet covers below a height. */
const covered = (m: THREE.Mesh, below: number) => {
  const at = m.geometry.attributes.position;
  const out: number[] = [];
  for (let i = 0; i < at.count; i++)
    if (at.getY(i) < below) out.push(Math.abs(Math.atan2(at.getX(i), at.getZ(i))));
  return out;
};

describe('a jacket', () => {
  it('hangs open down the front', () => {
    for (const h of sew(pattern).halves) expect(Math.min(...covered(h, 2))).toBeGreaterThan(0.5);
  });

  it('closes behind, unless it is slit for a tail', () => {
    for (const h of sew(pattern).halves)
      expect(Math.max(...covered(h, 0.7))).toBeCloseTo(Math.PI, 1);
    for (const h of sew({ ...pattern, vent: 1.1 }).halves) {
      expect(Math.max(...covered(h, 0.7))).toBeLessThan(Math.PI - 0.2);
      expect(Math.max(...covered(h, 2))).toBeCloseTo(Math.PI, 1);
    }
  });

  it('gives back where its cloth is, wider at the hem', () => {
    const { on } = sew(pattern);
    expect(on(Math.PI, 0.5).z).toBeLessThan(on(Math.PI, 1.1).z);
    expect(on(0, 1.1, 0.02).z).toBeGreaterThan(on(0, 1.1).z);
  });

  it('hangs round a leg that stands forward, never through it', () => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.8, 24, 20));
    leg.position.set(0.24, 0.6, 0.12);
    leg.rotation.x = -0.25;
    leg.updateMatrixWorld(true);
    const [with_, without] = [sew(pattern, false, [leg]).on, sew(pattern).on];
    const at = leg.geometry.attributes.position;
    const v = new THREE.Vector3();
    const through = (on: typeof with_) => {
      let n = 0;
      for (let i = 0; i < at.count; i++) {
        v.fromBufferAttribute(at, i).applyMatrix4(leg.matrixWorld);
        const a = Math.atan2(v.x, v.z + 0.005);
        if (v.y < pattern.hem || v.y > 0.88 || Math.abs(a) < 0.6) continue;
        // The lining is the inside of the cloth.
        let c = on(a, v.y, -0.012);
        const off = (q: THREE.Vector3) => Math.abs(Math.atan2(q.x, q.z + 0.005) - a);
        for (let k = -60; k <= 60; k++) {
          const q = on(a + k * 0.01, v.y, -0.012);
          if (off(q) < off(c)) c = q;
        }
        if (Math.hypot(v.x, v.z + 0.005) > Math.hypot(c.x, c.z + 0.005)) n++;
      }
      return n;
    };
    expect(through(without)).toBeGreaterThan(20);
    expect(through(with_)).toBe(0);
  });

  it('is finer on a computer', () => {
    const corners = (fine: boolean) =>
      sew(pattern, fine).halves[0].geometry.attributes.position.count;
    expect(corners(true)).toBeGreaterThan(corners(false) * 3);
  });

  it('is what hair falls on, and carries horn plates', () => {
    const cloth = over(arms, 0.95);
    expect(cloth(0, 1.4, 0)).toBeLessThan(0);
    expect(cloth(0, 1.4, 1)).toBeGreaterThan(0.5);
    const g = new THREE.Group();
    scutes(g, new THREE.MeshBasicMaterial(), [
      { p: V(0, 1, -0.2), n: V(0, 0, -1), along: V(0, 1, 0), k: 1 },
    ]);
    g.updateMatrixWorld(true);
    expect(new THREE.Box3().setFromObject(g).min.z).toBeCloseTo(-0.234, 2);
  });
});
