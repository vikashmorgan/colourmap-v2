import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { describe, expect, it } from 'vitest';
import { coarsen } from './coarse';

describe('coarsen', () => {
  it('keeps the shape and drops more than half of its triangles', () => {
    const ball = new THREE.SphereGeometry(0.2, 80, 60);
    const before = ball.index?.count ?? 0;
    const g = coarsen(ball, 0.02);
    expect(g.index?.count).toBeLessThan(before / 2);
    g.computeBoundingBox();
    const size = (g.boundingBox as THREE.Box3).getSize(new THREE.Vector3());
    for (const s of size.toArray()) expect(s).toBeCloseTo(0.4, 1);
    expect(g.attributes.uv.count).toBe(g.attributes.position.count);
  });

  it('keeps every sharp corner of a box', () => {
    const g = coarsen(new THREE.BoxGeometry(1, 1, 1), 0.01);
    expect(g.index?.count).toBe(36);
    expect(g.attributes.position.count).toBe(24);
  });

  it('takes a shape without an index', () => {
    const g = coarsen(new THREE.BoxGeometry(1, 1, 1).toNonIndexed(), 0.01);
    expect(g.index?.count).toBe(36);
    expect(g.attributes.position.count).toBe(24);
  });

  it('keeps a plate that lies on another part, and gives the mark back', () => {
    const [a, b] = [new THREE.PlaneGeometry(1, 1), new THREE.PlaneGeometry(1, 1)];
    b.translate(0, 0, 0.001);
    const both = mergeGeometries([a, b]);
    expect(coarsen(both.clone(), 0.1).index?.count).toBe(6 * 2);
    expect(coarsen(both.clone(), 0.1).attributes.position.count).toBe(4);
    both.setAttribute('part', new THREE.Float32BufferAttribute([1, 1, 1, 1, 2, 2, 2, 2], 1));
    const g = coarsen(both, 0.1);
    expect(g.attributes.position.count).toBe(8);
    expect(g.attributes.part).toBeUndefined();
  });
});
