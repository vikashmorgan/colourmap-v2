import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import {
  ball,
  body,
  carve,
  egg,
  Hose,
  joint,
  letGo,
  lock,
  melt,
  rod,
  sheet,
  skinOf,
  smooth,
  uneven,
  V,
} from './solids';

describe('solids', () => {
  it('knows inside from outside', () => {
    expect(ball([1, 0, 0], 0.5)(1, 0, 0)).toBeCloseTo(-0.5);
    expect(egg([0, 0, 0], [1, 2, 1])(0, 2, 0)).toBeCloseTo(0);
    expect(egg([0, 0, 0], [1, 2, 1])(0, 0, 0)).toBe(-1);
    const r = rod([0, 0, 0], [0, 2, 0], 0.5, 0.1);
    expect(r(0.5, 0, 0)).toBeCloseTo(0);
    expect(r(0.1, 2, 0)).toBeCloseTo(0);
  });

  it('melts two into one, and carves one out of another', () => {
    expect(melt(1, 1, 0.4)).toBeLessThan(1);
    expect(melt(0.1, 5, 0.4)).toBe(0.1);
    const two = body([
      [ball([0, 0, 0], 1), 0],
      [ball([3, 0, 0], 1), 0.1],
    ]);
    expect(two(3, 0, 0)).toBeCloseTo(-1);
    expect(two(1.5, 0, 0)).toBeGreaterThan(0);
    expect(carve(-1, 0.5, 0.01)).toBeCloseTo(0.5);
  });

  it('eases, and is uneven the same way every time', () => {
    expect([smooth(0, 1, -1), smooth(0, 1, 0.5), smooth(1, 0, 0)]).toEqual([0, 0.5, 1]);
    expect(uneven(3, 1)).toBe(uneven(3, 1));
    expect(uneven(3, 1)).not.toBe(uneven(4, 1));
  });

  it('turns a solid into a closed skin on its surface, facing out', () => {
    const g = skinOf(
      ball([0.1, 0, 0], 0.5),
      [-0.7, -0.7, -0.7],
      [0.8, 0.7, 0.7],
      0.05,
      () => new THREE.Color('red'),
    );
    const [p, n, i] = [
      g.attributes.position,
      g.attributes.normal,
      g.index as THREE.BufferAttribute,
    ];
    const v = V(0, 0, 0);
    for (let k = 0; k < p.count; k++) {
      v.fromBufferAttribute(p, k).sub(V(0.1, 0, 0));
      expect(Math.abs(v.length() - 0.5)).toBeLessThan(0.01);
      expect(v.normalize().dot(V(n.getX(k), n.getY(k), n.getZ(k)))).toBeGreaterThan(0.99);
    }
    // Every edge has a triangle on both sides, and they wind outward.
    const edges = new Map<string, number>();
    for (let k = 0; k < i.count; k += 3) {
      const t = [i.getX(k), i.getX(k + 1), i.getX(k + 2)];
      for (const [a, b] of [
        [0, 1],
        [1, 2],
        [2, 0],
      ])
        edges.set(`${t[a]},${t[b]}`, 1);
      const [a, b, c] = t.map((q) => V(p.getX(q), p.getY(q), p.getZ(q)));
      const out = b.sub(a).cross(c.sub(a));
      expect(out.dot(a.sub(V(0.1, 0, 0)))).toBeGreaterThanOrEqual(0);
    }
    for (const e of edges.keys()) expect(edges.has(e.split(',').reverse().join())).toBe(true);
    expect(g.attributes.color.getX(0)).toBe(1);
  });
});

describe('tubes, joints and locks', () => {
  it('lays a tube along its line, as thick as asked', () => {
    const h = new Hose(10, 8, () => 0.1).lay([V(0, 0, 0), V(0, 1, 0), V(0, 2, 0)], V(0, 0, 1));
    const p = h.geo.attributes.position;
    for (let k = 0; k < p.count; k++) expect(Math.hypot(p.getX(k), p.getZ(k))).toBeCloseTo(0.1);
    h.lay([V(5, 0, 0), V(5, 1, 0)], V(0, 0, 1));
    expect(p.getX(0)).toBeCloseTo(5);
  });

  it('bends an elbow at the right lengths, the way asked, even out of reach', () => {
    const [a, b] = [V(0, 0, 0), V(0, 1, 0)];
    const e = joint(a, b, 0.7, 0.6, V(1, 0, 0));
    expect(e.distanceTo(a)).toBeCloseTo(0.7);
    expect(e.distanceTo(b)).toBeCloseTo(0.6);
    expect(e.x).toBeGreaterThan(0);
    expect(
      joint(a, V(0, 9, 0), 0.7, 0.6, V(1, 0, 0))
        .toArray()
        .every(Number.isFinite),
    ).toBe(true);
  });

  it('draws a lock to a tip, and cloth between lines', () => {
    const g = lock(
      [
        [0, 0, 1],
        [0, 1, 1],
      ],
      0.1,
      0.02,
      V(0, 0, 0),
      { fine: false },
    );
    g.computeBoundingBox();
    expect((g.boundingBox as THREE.Box3).max.x).toBeCloseTo(0.1, 2);
    expect(
      sheet([
        [V(0, 0, 0), V(1, 0, 0)],
        [V(0, 1, 0), V(1, 1, 0)],
      ]).index?.count,
    ).toBe(6);
  });

  it('gives back what it drew with', () => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial());
    const [a, b] = [vi.spyOn(mesh.geometry, 'dispose'), vi.spyOn(mesh.material, 'dispose')];
    letGo(new THREE.Group().add(mesh));
    expect(a).toHaveBeenCalled();
    expect(b).toHaveBeenCalled();
  });
});
