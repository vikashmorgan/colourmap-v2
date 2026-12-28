import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { buildRecruit, RECRUITS } from './recruits';

const meshes = (g: THREE.Object3D) => {
  const all: THREE.Mesh[] = [];
  g.traverse((o) => {
    if (o instanceof THREE.Mesh) all.push(o);
  });
  return all;
};
const box = (g: THREE.Object3D) => new THREE.Box3().setFromObject(g);

describe.each(RECRUITS)('%s', (id) => {
  const v = buildRecruit(id, null, false);
  v.update(0.05);
  v.group.updateMatrixWorld(true);

  it('stands on the floor, light enough for a phone', () => {
    const { min, max } = box(v.group);
    expect(min.y).toBeGreaterThan(-0.05);
    expect(min.y).toBeLessThan(0.05);
    expect(max.y).toBeGreaterThan(1.8);
    expect(max.y).toBeLessThan(2.6);
    const n = meshes(v.group).reduce((all, m) => all + (m.geometry.index?.count ?? 0) / 3, 0);
    expect(n).toBeLessThan(125_000);
    expect(meshes(v.group).length).toBeLessThanOrEqual(45);
  });

  it('has no broken corner, and no mark left on its parts', () => {
    for (const { geometry } of meshes(v.group)) {
      expect(geometry.attributes.position.array.every((n) => Number.isFinite(n))).toBe(true);
      expect(geometry.attributes.part).toBeUndefined();
    }
  });

  it('holds a rifle in front of him, clear of the floor, when he stands guard', () => {
    const guard = buildRecruit(id, null, false, true);
    guard.update(0.05);
    guard.group.updateMatrixWorld(true);
    expect(box(guard.group).max.z).toBeGreaterThan(box(v.group).max.z + 0.4);
    expect(box(guard.group).min.y).toBeCloseTo(box(v.group).min.y, 1);
    guard.dispose();
  });

  it('goes forward only when he walks', () => {
    for (let t = 0.1; t < 2; t += 0.05) v.update(t, 0);
    expect(v.gone()).toBeLessThan(0.01);
    for (let t = 2; t < 4; t += 0.05) v.update(t, 1);
    expect(v.gone()).toBeGreaterThan(0.8);
  });
});
