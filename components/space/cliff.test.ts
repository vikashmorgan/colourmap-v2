import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { beds, cliffSlab } from './cliff';

const SUN = new THREE.Vector3(1, 0.4, 0).normalize();
const slab = { x0: -200, x1: 0, z0: 0, z1: 400, high: 300, seed: 5 };

const points = (g: THREE.BufferGeometry) => {
  const [p, b] = [g.attributes.position, g.attributes.aBake];
  return Array.from({ length: p.count }, (_, i) => ({
    x: p.getX(i),
    y: p.getY(i),
    z: p.getZ(i),
    near: b.getX(i),
    ore: b.getW(i),
  }));
};

describe('the layered cliff', () => {
  it('lies in beds from the floor to the top with no gap, some hard and some worn back', () => {
    const all = beds(300, 5);
    expect(all[0].y0).toBe(0);
    expect(all[all.length - 1].y1).toBe(300);
    all.slice(1).forEach((b, i) => {
      expect(b.y0).toBe(all[i].y1);
    });
    expect(all.some((b) => b.out > 0)).toBe(true);
    expect(all.some((b) => b.out < -5)).toBe(true);
  });

  it('fills its footprint, broken by dark cracks, with sand spread at its foot', () => {
    const all = points(cliffSlab(slab, SUN, [], []));
    const high = all.filter((p) => p.y > 120);
    expect(Math.max(...high.map((p) => p.x))).toBeLessThan(40);
    expect(Math.min(...all.map((p) => p.x))).toBeLessThan(-180);
    expect(Math.max(...all.map((p) => p.y))).toBeGreaterThan(280);
    expect(all.some((p) => p.near < 0.4)).toBe(true);
    const foot = all.filter((p) => p.y < 10).map((p) => p.x);
    expect(Math.max(...foot)).toBeGreaterThan(Math.max(...high.map((p) => p.x)) + 10);
  });

  it('is the same every time, and glows only at the end that was cut', () => {
    const [a, b] = [0, 1].map(() => cliffSlab({ ...slab, ore: 'z1' }, SUN, [], []));
    expect(a.attributes.position.array).toEqual(b.attributes.position.array);
    const lit = points(a).filter((p) => p.ore > 0.6);
    expect(lit.length).toBeGreaterThan(20);
    for (const p of lit) expect(p.z).toBeGreaterThan(280);
    expect(points(cliffSlab(slab, SUN, [], [])).every((p) => p.ore === 0)).toBe(true);
  });

  it('drops boulders on the sand before the face', () => {
    const plain = cliffSlab(slab, SUN, [], []).attributes.position.count;
    const strewn = points(cliffSlab(slab, SUN, [], [], 12)).slice(plain);
    expect(strewn.length).toBeGreaterThan(12 * 8);
    for (const p of strewn) expect(p.x).toBeGreaterThan(0);
  });
});
