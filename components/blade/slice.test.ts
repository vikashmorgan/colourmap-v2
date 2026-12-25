import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { HALF_LIFE, Halves } from './slice';

const box = () => {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial()));
  g.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.ShaderMaterial()));
  g.position.y = 1;
  return g;
};
const cut = () =>
  new Halves(box(), new THREE.Vector3(0, 1, 0), new THREE.Vector3(1, 0, 0), new THREE.Vector3());

describe('cut in two', () => {
  it('makes two halves of the body and leaves its light out', () => {
    const h = cut();
    expect(h.group.children).toHaveLength(2);
    for (const half of h.group.children) expect(half.children).toHaveLength(1);
  });

  it('parts them, to either side of the cut', () => {
    const h = cut();
    for (let i = 0; i < 20; i++) h.update(1 / 60);
    const [a, b] = h.group.children;
    expect(a.position.x).toBeGreaterThan(0.3);
    expect(b.position.x).toBeLessThan(-0.3);
  });

  it('cools, rests on the floor, and is gone in time', () => {
    const h = cut();
    expect(h.heat).toBe(1);
    let t = 0;
    while (h.update(1 / 60)) t += 1 / 60;
    expect(t).toBeCloseTo(HALF_LIFE, 1);
    expect(h.heat).toBe(0);
    h.dispose();
  });
});
