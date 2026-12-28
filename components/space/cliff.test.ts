import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { beds, cliffSlab, dip } from './cliff';
import { BEDDED } from './mars-rock';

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

  it('fills its footprint, dark under its ledges, with sand spread at its foot', () => {
    const all = points(cliffSlab(slab, SUN, [], []));
    const high = all.filter((p) => p.y > 120);
    expect(Math.max(...high.map((p) => p.x))).toBeLessThan(40);
    expect(Math.min(...all.map((p) => p.x))).toBeLessThan(-180);
    expect(Math.max(...all.map((p) => p.y))).toBeGreaterThan(280);
    expect(all.some((p) => p.near < 0.45)).toBe(true);
    const foot = all.filter((p) => p.y < 10).map((p) => p.x);
    expect(Math.max(...foot)).toBeGreaterThan(Math.max(...high.map((p) => p.x)) + 10);
  });

  it('keeps its sand off the end a way runs past, and only there', () => {
    const reach = (way?: 'z1') => {
      const all = points(cliffSlab({ ...slab, way }, SUN, [], [])).filter(
        (p) => p.y > 3 && p.y < 60,
      );
      return [
        Math.max(...all.map((p) => p.z)) - slab.z1,
        Math.max(...all.map((p) => p.x)) - slab.x1,
      ];
    };
    const [end, face] = reach('z1');
    const [was, faceWas] = reach();
    expect(end).toBeLessThan(25);
    expect(was).toBeGreaterThan(45);
    expect(face).toBeCloseTo(faceWas);
  });

  it('is one wall: each bed runs from end to end, dipping the same way, and is never cut', () => {
    const g = cliffSlab(slab, SUN, [], []);
    const [p, uv] = [g.attributes.position, g.attributes.uv];
    // Follow one line of the face, well up the wall.
    const rows = new Map<number, { y: number; z: number; x: number }[]>();
    for (let i = 0; i < p.count; i++) {
      const bed = -uv.getX(i) - BEDDED;
      if (bed < 110 || bed > 190 || p.getX(i) < -60 || p.getZ(i) < 80 || p.getZ(i) > 320) continue;
      const key = Math.round(bed * 10);
      rows.set(key, [...(rows.get(key) ?? []), { x: p.getX(i), y: p.getY(i), z: p.getZ(i) }]);
    }
    expect(rows.size).toBeGreaterThan(4);
    for (const line of rows.values()) {
      line.sort((a, b) => a.z - b.z);
      expect(line.length).toBeGreaterThan(15);
      line.slice(1).forEach((q, i) => {
        expect(q.z - line[i].z).toBeLessThan(20);
        // No step up, down, in or out as big as a block's.
        expect(Math.abs(q.y - line[i].y)).toBeLessThan(9);
        expect(Math.abs(q.x - line[i].x)).toBeLessThan(13);
      });
    }
    expect(dip(0, 400)).toBeGreaterThan(dip(0, 0));
  });

  it('is the same every time, and glows only at the end that was cut', () => {
    const [a, b] = [0, 1].map(() => cliffSlab({ ...slab, ore: 'z1' }, SUN, [], []));
    expect(a.attributes.position.array).toEqual(b.attributes.position.array);
    const lit = points(a).filter((p) => p.ore > 0.6);
    expect(lit.length).toBeGreaterThan(20);
    for (const p of lit) expect(p.z).toBeGreaterThan(280);
    expect(points(cliffSlab(slab, SUN, [], [])).every((p) => p.ore === 0)).toBe(true);
  });

  it('wraps round a circle for a crater wall, open on ore at both ends', () => {
    const wall = { x0: -65, x1: 65, z0: 0, z1: 1500, high: 170, seed: 5, back: 15 };
    const all = points(cliffSlab({ ...wall, bend: 650, ore: 'both' }, SUN, [], []));
    for (const p of all.filter((q) => q.y > 100)) {
      const far = Math.hypot(p.x, p.z);
      expect(far).toBeGreaterThan(480);
      expect(far).toBeLessThan(700);
    }
    const lit = all.filter((p) => p.ore > 0.6).map((p) => Math.atan2(p.z, p.x));
    const end = 1500 / 650;
    expect(lit.some((a) => Math.abs(a) < 0.3)).toBe(true);
    expect(lit.some((a) => Math.abs(a - end) < 0.3)).toBe(true);
    expect(lit.some((a) => Math.abs(a - end / 2) < 0.4)).toBe(false);
  });

  it('stands as a drum for a mesa, wider at the foot, with a seam of ore up one side', () => {
    const drum = { x0: -200, x1: 200, z0: -200, z1: 200, high: 300, seed: 9, round: 199 };
    const all = points(cliffSlab({ ...drum, flare: 50, seam: [0.3, 0.05] }, SUN, [], []));
    const reach = (lo: number, hi: number) =>
      Math.max(...all.filter((p) => p.y > lo && p.y < hi).map((p) => Math.hypot(p.x, p.z)));
    expect(reach(0, 30)).toBeGreaterThan(reach(220, 290) + 30);
    const lit = all.filter((p) => p.ore > 0.6);
    expect(lit.length).toBeGreaterThan(10);
    expect(lit.length).toBeLessThan(all.length / 5);
  });

  it('drops boulders on the sand before the face', () => {
    const plain = cliffSlab(slab, SUN, [], []).attributes.position.count;
    const g = cliffSlab(slab, SUN, [], [], 12);
    const strewn = points(g).slice(plain);
    // Marked as loose stones, so no moss grows on them.
    for (let i = plain; i < g.attributes.uv.count; i++) expect(g.attributes.uv.getX(i)).toBe(-0.5);
    expect(strewn.length).toBeGreaterThan(12 * 8);
    for (const p of strewn) expect(p.x).toBeGreaterThan(0);
  });
});
