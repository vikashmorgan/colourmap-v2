import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { egg, skinOf } from '@/components/dali/solids';
import { OLD_ROAD } from '@/lib/art/lone-buildings';
import { LEFT_BIKES, rustyBike, scrapyard, slicesOf, tireShape } from './scrapyard';

const count = (g: THREE.Object3D) => {
  let [n, calls] = [0, 0];
  g.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const { index, attributes } = o.geometry;
    n +=
      ((index ?? attributes.position).count / 3) * (o instanceof THREE.InstancedMesh ? o.count : 1);
    calls++;
  });
  return { n, calls };
};

describe('the scrapyard by the Red Lamp Station', () => {
  const yard = scrapyard([-556, 224]);

  it('has the old road going by along its front, all the way', () => {
    const road = yard.getObjectByName('road') as THREE.Mesh;
    yard.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(road);
    expect(b.min.x).toBeCloseTo(-556, 0);
    expect(b.max.x).toBeCloseTo(224, 0);
    expect((b.min.z + b.max.z) / 2).toBeCloseTo(OLD_ROAD.z, 0);
  });

  it('is not too much for a phone', () => {
    const { n, calls } = count(yard);
    expect(calls).toBeLessThan(30);
    expect(n).toBeLessThan(700_000);
    expect(n).toBeGreaterThan(10_000);
  });

  it('has wrecks that are still bikes, but not whole ones', () => {
    expect(LEFT_BIKES.length).toBeGreaterThan(2);
    const g = rustyBike(LEFT_BIKES[0].id);
    g.computeBoundingBox();
    const size = (g.boundingBox as THREE.Box3).getSize(new THREE.Vector3());
    expect(Math.max(size.x, size.z)).toBeGreaterThan(1.5);
    expect(g.attributes.color).toBeDefined();
  });

  it('casts a wreck slice by slice with no seam and nothing twice', () => {
    const f = egg([0, 0, 0], [0.8, 0.6, 1.7]);
    const triangles = (n: number) =>
      slicesOf(
        [
          [-1, -1, -2],
          [1, 1, 2],
        ],
        0.1,
        n,
      ).reduce((all, [lo, hi]) => all + (skinOf(f, lo, hi, 0.1).index?.count ?? 0) / 3, 0);
    expect(triangles(1)).toBeGreaterThan(500);
    for (const n of [2, 5, 8]) expect(triangles(n)).toBe(triangles(1));
  });

  it('has round tires', () => {
    const g = tireShape(24);
    g.computeBoundingBox();
    const s = (g.boundingBox as THREE.Box3).getSize(new THREE.Vector3());
    const [a, b] = [s.x, s.y, s.z].sort((p, q) => q - p);
    expect(a / b).toBeCloseTo(1, 1);
  });
});
