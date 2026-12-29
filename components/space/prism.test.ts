import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { Forge } from './copper';
import { archLines, prism } from './prism';

const made = (build: (f: Forge) => void) => {
  const f = new Forge();
  build(f);
  const g = f.finish(new THREE.Vector3(1, 0.3, 0), [], [], new THREE.MeshBasicMaterial());
  const m = g.children[0] as THREE.Mesh;
  m.updateMatrixWorld();
  return m;
};
const hits = (m: THREE.Mesh, from: [number, number, number], way: [number, number, number]) =>
  new THREE.Raycaster(new THREE.Vector3(...from), new THREE.Vector3(...way)).intersectObject(m);

describe('a wall between two lines', () => {
  it('cuts a round arch through a wall, and closes the wall round it', () => {
    const [a, b] = archLines(5, 10, 9, 20);
    expect(a).toHaveLength(b.length);
    const m = made((f) => prism(f, a, b, 6, 'copper'));
    const front = (x: number, y: number) => hits(m, [x, y, 50], [0, 0, -1]).length > 0;
    expect(front(0, 5)).toBe(false);
    expect(front(0, 14.5)).toBe(false);
    expect(front(4.6, 14.2)).toBe(true);
    expect(front(0, 16)).toBe(true);
    // Out to its corners, and no further.
    expect(front(8.8, 19.8)).toBe(true);
    expect(front(9.2, 15)).toBe(false);
  });

  it('faces outward on every side', () => {
    const [a, b] = archLines(5, 10, 9, 20);
    const m = made((f) => prism(f, a, b, 6, 'copper'));
    // A one-sided material is only hit from its front.
    expect(hits(m, [0, 5, 0], [0, 1, 0])[0].point.y).toBeCloseTo(15, 1);
    expect(hits(m, [0, 50, 0.4], [0, -1, 0])[0].point.y).toBeCloseTo(20, 1);
    expect(hits(m, [50, 5, 0.4], [-1, 0, 0])[0].point.x).toBeCloseTo(9, 1);
    expect(hits(m, [7, 5, -50], [0, 0, 1])[0].point.z).toBeCloseTo(-3, 1);
  });
});
