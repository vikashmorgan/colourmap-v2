import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { shadesHead } from './shades-head';

const build = () => {
  const g = shadesHead(null);
  g.updateMatrixWorld(true);
  const part = (name: string) => g.children.filter((c) => c.userData.part === name) as THREE.Mesh[];
  return { g, part };
};
const box = (o: THREE.Object3D) => new THREE.Box3().setFromObject(o);

describe('the head of Shades', () => {
  it('wears two round glasses in front of the eyes, one on each side', () => {
    const { part } = build();
    const lenses = part('lens').map(box);
    const eyes = part('eye').map(box);
    expect(lenses).toHaveLength(2);
    lenses.forEach((lens, i) => {
      expect(lens.min.z).toBeGreaterThan(eyes[i].max.z);
      const size = lens.getSize(new THREE.Vector3());
      expect(size.x / size.y).toBeCloseTo(1, 1);
    });
    expect(lenses[0].max.x).toBeLessThan(lenses[1].min.x);
  });

  it('shows his eyes: nothing but the glass is in front of them', () => {
    const { g, part } = build();
    for (const pupil of part('pupil')) {
      const at = pupil.getWorldPosition(new THREE.Vector3());
      const ray = new THREE.Raycaster(at.clone().setZ(2), new THREE.Vector3(0, 0, -1));
      const seen = ray.intersectObject(g).map((h) => h.object.userData.part);
      expect(seen.slice(0, 2)).toEqual(['lens', 'pupil']);
    }
  });

  it('has hair over the skull and longer at the nape, and a clear face', () => {
    const { g, part } = build();
    const [hair, face] = [box(part('hair')[0]), box(part('face')[0])];
    expect(hair.max.y).toBeGreaterThan(face.max.y);
    expect(hair.min.z).toBeLessThan(face.min.z);
    const first = (from: THREE.Vector3, to: THREE.Vector3) =>
      new THREE.Raycaster(from, to).intersectObject(g)[0].object.userData.part;
    expect(first(new THREE.Vector3(0.002, -0.1, -2), new THREE.Vector3(0, 0, 1))).toBe('hair');
    expect(first(new THREE.Vector3(0.002, -0.1, 2), new THREE.Vector3(0, 0, -1))).toBe('face');
  });

  it('has the same hair every time', () => {
    const at = () => Array.from(build().part('hair')[0].geometry.attributes.position.array);
    expect(at()).toEqual(at());
  });
});
