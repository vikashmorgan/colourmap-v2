import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { buildRebel } from '@/components/mothership/rebels';
import { SCAVENGERS } from './cast';
import type { ScavengerName } from './heads';

const NAMES = Object.keys(SCAVENGERS) as ScavengerName[];
const build = (name: ScavengerName) =>
  buildRebel(SCAVENGERS[name].kind, null, SCAVENGERS[name].choice, false);
const meshes = (o: THREE.Object3D) => {
  const all: THREE.Mesh[] = [];
  o.traverse((m) => {
    if (m instanceof THREE.Mesh) all.push(m);
  });
  return all;
};
const triangles = (o: THREE.Object3D) =>
  meshes(o).reduce((n, { geometry: g }) => n + (g.index ?? g.attributes.position).count / 3, 0);
const sound = (o: THREE.Object3D) =>
  meshes(o).every((m) =>
    (m.geometry.attributes.position.array as Float32Array).every(Number.isFinite),
  );

describe('the Scavengers', () => {
  it.each(NAMES)('%s crouches and runs on the floor, whole, light enough for a phone', (name) => {
    const v = build(name);
    for (const [t, walk] of [
      [0, 0],
      [0.3, 1],
      [0.8, 1],
    ]) {
      v.update(t, walk);
      v.group.updateMatrixWorld(true);
      const all = new THREE.Box3().setFromObject(v.group, true);
      expect(Math.abs(all.min.y)).toBeLessThan(0.12);
      expect(all.max.y).toBeGreaterThan(1.7);
      expect(sound(v.group)).toBe(true);
    }
    expect(triangles(v.group)).toBeLessThan(150_000);
    v.dispose();
  });

  it('makes Treads bigger than the others', () => {
    const [big, small] = (['treads', 'siren'] as const).map((n) => {
      const v = build(n);
      const { y } = v.group.children[0].scale;
      v.dispose();
      return y;
    });
    expect(big).toBeGreaterThan(small * 1.1);
  });
});
