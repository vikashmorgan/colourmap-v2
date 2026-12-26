import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { limb, v3, Weld } from './parts';

describe('welding pieces', () => {
  it('makes one mesh for each material, with every piece where it was put', () => {
    const [a, b] = [new THREE.MeshBasicMaterial(), new THREE.MeshBasicMaterial()];
    const g = new Weld()
      .rod(a, [0, 0, 0], [0, 3, 0], 0.1)
      .ball(a, [5, 0, 0], 1)
      .tube(b, [[0, 0, 0], [0, 0, 1], [0, 1, 2]], 0.1) // biome-ignore format: three points
      .group();
    expect(g.children.map((m) => (m as THREE.Mesh).material)).toEqual([a, b]);
    const box = new THREE.Box3().setFromObject(g.children[0]);
    expect(box.max.x).toBeCloseTo(6, 1);
    expect(box.max.y).toBeCloseTo(3, 1);
  });
});

describe('a limb', () => {
  const ends = (reach: number) => {
    const l = limb(new THREE.Group(), 0.5, 0.4);
    l.reach(v3(0, 1, 0), v3(0, 1, reach), v3(0, 1, 0));
    return l;
  };
  it('bends its joint toward the pole to reach', () => {
    const l = ends(0.6);
    expect(l.end.position.z).toBeCloseTo(0.6);
    expect(l.lower.position.y).toBeGreaterThan(1.05);
    expect(l.lower.position.distanceTo(l.upper.position)).toBeCloseTo(0.5);
    expect(l.end.position.distanceTo(l.lower.position)).toBeCloseTo(0.4);
  });
  it('goes straight toward what is too far', () => {
    expect(ends(4).end.position.z).toBeCloseTo(0.9, 1);
  });
});
