import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { TREE_KINDS, TREES } from '@/lib/art/jungle';
import { bareShape, grove, junglePlants, leaves, treeShape, vines } from './jungle-plants';

const corners = (g: THREE.BufferGeometry) => g.index?.count ?? 0;

describe('the plants of the jungle', () => {
  it('draws each kind of tree lighter and lighter the further off it is', () => {
    for (const kind of TREE_KINDS) {
      const all = [
        treeShape(kind, true),
        treeShape(kind, false),
        treeShape(kind, false, true),
        bareShape(kind),
      ];
      for (let i = 1; i < 4; i++) expect(corners(all[i])).toBeLessThan(corners(all[i - 1]));
      for (const g of all) {
        expect(g.attributes.aOwn.count).toBe(g.attributes.position.count);
        expect(Array.from(g.attributes.position.array).every(Number.isFinite)).toBe(true);
      }
      // The far one stands where the crown stood.
      const [near, far] = [all[0], all[3]].map((g) => {
        g.computeBoundingBox();
        return g.boundingBox as THREE.Box3;
      });
      expect(far.max.y).toBeLessThan(near.max.y * 1.2);
      expect(far.max.y).toBeGreaterThan(near.max.y * 0.6);
    }
  });

  it('plants every tree once, plot by plot, and never whole on a phone', () => {
    const some = TREES.slice(0, 900);
    const [full, light] = [grove(some, false), grove(some, true)];
    for (const g of [full, light]) {
      expect(g.children.reduce((n, p) => n + p.userData.trees, 0)).toBe(some.length);
      for (const p of g.children as THREE.LOD[])
        for (const l of p.levels)
          expect(l.object.children.reduce((n, m) => n + (m as THREE.InstancedMesh).count, 0)).toBe(
            p.userData.trees,
          );
    }
    expect((full.children[0] as THREE.LOD).levels).toHaveLength(4);
    expect((light.children[0] as THREE.LOD).levels).toHaveLength(3);
  });

  it('hangs vines where it is told, all in one skin', () => {
    const v = vines([{ at: [1, 20, 3], long: 12 }]);
    expect(v.count).toBe(1);
    const m = new THREE.Matrix4();
    v.getMatrixAt(0, m);
    expect(new THREE.Vector3().setFromMatrixPosition(m).toArray()).toEqual([1, 20, 3]);
    expect(leaves()).toBe(leaves());
  });

  it('has a floor, needles of stone and a forest, lighter for a phone', () => {
    const count = (g: THREE.Object3D) => {
      let n = 0;
      for (const k of g.children) if (k instanceof THREE.Mesh) n += corners(k.geometry);
      return n;
    };
    const [full, light] = [junglePlants(false), junglePlants(true)];
    expect(count(light)).toBeLessThan(count(full) * 0.6);
  });
});
