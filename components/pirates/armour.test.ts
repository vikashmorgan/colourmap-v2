import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { egg } from '@/components/dali/solids';
import { BELTS, belt, breastplate, PLATES } from './armour';
import { paints } from './paint';

const p = paints(null, false);
const body = egg([0, 1.35, 0], [0.2, 0.35, 0.13]);
const box = (o: THREE.Object3D) => new THREE.Box3().setFromObject(o);
const meshes = (g: THREE.Group) =>
  g.children.filter((o) => o instanceof THREE.Mesh) as THREE.Mesh[];

describe('armour', () => {
  it.each(PLATES)('%s covers the front of the chest and never glows', (kind) => {
    const g = new THREE.Group();
    breastplate(g, p, kind, body, '#7d746c', '#8d8278');
    const b = box(g);
    expect(b.max.z).toBeGreaterThan(0.13);
    expect(b.max.y).toBeGreaterThan(1.45);
    expect(b.max.y).toBeLessThan(1.6);
    expect(b.min.y).toBeLessThan(1.2);
    for (const m of meshes(g)) {
      expect(m.material).not.toBeInstanceOf(THREE.MeshBasicMaterial);
      const { array } = m.geometry.attributes.position;
      expect(array.every((n) => Number.isFinite(n))).toBe(true);
    }
  });

  it.each(BELTS)('%s goes all the way round the hips, buckle to the front', (kind) => {
    const g = new THREE.Group();
    belt(g, p, kind, '#7d746c', '#8d8278');
    const b = box(g);
    expect(b.min.x).toBeLessThan(-0.17);
    expect(b.max.x).toBeGreaterThan(0.17);
    expect(b.max.z).toBeGreaterThan(-b.min.z);
    expect(b.getCenter(new THREE.Vector3()).y).toBeCloseTo(1, 0);
  });
});
