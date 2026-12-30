import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { fringe, type Strand, strands, trail } from './fringe';

const list: Strand[] = Array.from({ length: 10 }, (_, i) => ({
  root: new THREE.Vector3(0.1, -i * 0.02, 0),
  out: new THREE.Vector3(1, 0, 0),
  long: 0.2,
}));

describe('leather fringes', () => {
  it('fall from their root for their whole length, and stand a little out', () => {
    const g = strands(list, '#7c5636', 5);
    g.computeBoundingBox();
    const box = g.boundingBox as THREE.Box3;
    expect(box.max.y).toBeCloseTo(0, 5);
    expect(box.min.y).toBeCloseTo(-0.18 - 0.2, 5);
    expect(box.max.x).toBeGreaterThan(0.11);
    expect(box.max.x).toBeLessThan(0.2);
  });

  it('are as wide as they are asked to be', () => {
    const wide = (w?: number) => {
      const g = strands([{ ...list[0], wide: w }], '#7c5636', 5);
      const p = g.attributes.position;
      return Math.hypot(p.getX(0) - p.getX(1), p.getZ(0) - p.getZ(1));
    };
    expect(wide(0.01)).toBeCloseTo(0.02, 5);
    expect(wide()).toBeLessThan(0.01);
  });

  it('trail behind what moves, and never fly up', () => {
    const v = trail(new THREE.Vector3(1, 0, 0));
    expect(v.x).toBeLessThan(0);
    expect(trail(new THREE.Vector3(50, 0, 0)).length()).toBeLessThan(1);
    expect(trail(new THREE.Vector3()).length()).toBe(0);
  });

  it('are half as many on a phone', () => {
    const on = new THREE.Group();
    const many = (fine: boolean) =>
      fringe(on, list, '#7c5636', null, fine).geometry.attributes.position.count;
    expect(many(false)).toBeLessThan(many(true) / 2);
    expect(on.children).toHaveLength(2);
  });
});
