import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { makeRocks } from '@/lib/art/space';
import { CRYSTAL_ZONES, type CrystalSpot, zoneCrystals } from '@/lib/art/space-crystals';
import { BLUE_CLUSTER, CRYSTAL_METEORS, clusterSpots } from '@/lib/art/space-meteors';
import {
  crystalField,
  crystalMeteors,
  marsCrystals,
  rockCrystals,
  spotMatrix,
  sprout,
} from './crystal-land';

const spot = (o: Partial<CrystalSpot> = {}): CrystalSpot => ({
  shape: 'spray',
  look: 'glow-gold',
  at: [10, 0, 0],
  size: 40,
  up: [0, 1, 0],
  spin: 0.4,
  ...o,
});
const eyeAt = (x: number, y: number, z: number) => {
  const c = new THREE.PerspectiveCamera();
  c.position.set(x, y, z);
  c.updateMatrixWorld(true);
  return c;
};
const shown = (g: THREE.Object3D) =>
  g.children.filter((c) => c.userData.crystals && c.visible) as THREE.InstancedMesh[];

describe('crystals in the land', () => {
  it('stands each one where it is told, its size and the right way up', () => {
    const m = spotMatrix(spot({ up: [1, 0, 0] }));
    const top = new THREE.Vector3(0, 1, 0).applyMatrix4(m);
    expect(top.x).toBeCloseTo(50);
    expect(top.y).toBeCloseTo(0);
  });

  it('draws one mesh for each shape and look, lighter when far', () => {
    const f = crystalField([spot(), spot({ at: [80, 0, 0] }), spot({ look: 'amber' })], {
      air: true,
    });
    f.update(1, eyeAt(0, 20, 100));
    const near = shown(f.group);
    expect(near.map((m) => m.count).sort()).toEqual([1, 2]);
    f.update(1, eyeAt(0, 20, 5000));
    const far = shown(f.group);
    expect(far).toHaveLength(2);
    expect(far[0].geometry.attributes.position.count).toBeLessThan(
      near[0].geometry.attributes.position.count / 2,
    );
    f.dispose();
  });

  it('spills light on the sand on Mars, and only halos in space', () => {
    const count = (air: boolean) =>
      crystalField([spot()], { air }).group.children.find((c) => c.userData.auras)?.userData.auras;
    expect(count(true)).toBe(2);
    expect(count(false)).toBe(1);
    const metal = crystalField([spot({ look: 'rust' })], { air: true });
    expect(metal.group.children.some((c) => c.userData.auras)).toBe(false);
  });

  it('refuses a colour that does not exist', () => {
    expect(() => crystalField([spot({ look: 'mauve' })])).toThrow('mauve');
  });

  it('puts every zone on Mars at the floor', () => {
    const w = marsCrystals(-320);
    expect(w.group.position.y).toBe(-320);
    expect(w.group.children.map((c) => c.userData.zone)).toEqual(CRYSTAL_ZONES);
    w.update(1, eyeAt(-3400, 0, 700));
    const field = w.group.children.find((c) => c.userData.zone === 'field') as THREE.Object3D;
    const n = shown(field).reduce((t, m) => t + m.count, 0);
    expect(n).toBe(zoneCrystals('field').length);
    w.dispose();
  });

  it('roots crystals in a rock, on the side asked for, pointing out', () => {
    const rock = new THREE.Mesh(new THREE.IcosahedronGeometry(50, 6));
    const spots = sprout(rock, new THREE.Vector3(), new THREE.Vector3(1, 0, 0), {
      size: 30,
      looks: ['amber'],
      seed: 3,
    });
    expect(spots).toHaveLength(9);
    for (const s of spots) {
      const at = new THREE.Vector3(...s.at);
      expect(at.length()).toBeGreaterThan(45);
      expect(at.length()).toBeLessThan(51);
      expect(at.x).toBeGreaterThan(0);
      expect(at.dot(new THREE.Vector3(...s.up))).toBeGreaterThan(0);
    }
  });

  it('carries crystals on the biggest drifting rocks, and they tumble with them', () => {
    const rocks = makeRocks(4, 30);
    const shape = new THREE.IcosahedronGeometry(60, 4);
    const gems = rockCrystals(rocks, () => shape, 60, new THREE.Vector3(1, 0, 0));
    const big = rocks.filter((r) => r.r >= 45).length;
    expect(gems.group.children).toHaveLength(big);
    const i = rocks.findIndex((r) => r.r >= 45);
    gems.follow(i, new THREE.Matrix4().makeTranslation(5, 6, 7));
    gems.group.updateMatrixWorld(true);
    expect(gems.group.children[0].matrixWorld.elements.slice(12, 15)).toEqual([5, 6, 7]);
    gems.follow(
      rocks.findIndex((r) => r.r < 45),
      new THREE.Matrix4(),
    );
    gems.update(1, eyeAt(0, 0, 0));
    gems.dispose();
  });

  it('draws each meteorite in its place and turns it slowly about its long axis', () => {
    const v = crystalMeteors(new THREE.Vector3(1, 0, 0));
    const at = (t: number) => {
      v.update(t, eyeAt(0, 0, 0), t);
      // The last child is the blue cluster.
      return v.group.children.slice(0, -1).map((c) => c.matrix.clone());
    };
    const before = at(0);
    const after = at(60);
    expect(before).toHaveLength(CRYSTAL_METEORS.length);
    CRYSTAL_METEORS.forEach((m, i) => {
      expect(new THREE.Vector3().setFromMatrixPosition(before[i]).toArray()).toEqual(m.at);
      const [x0, up0] = [0, 1].map((k) => new THREE.Vector3().setFromMatrixColumn(before[i], k));
      const [x1, up1] = [0, 1].map((k) => new THREE.Vector3().setFromMatrixColumn(after[i], k));
      expect(up1.distanceTo(up0)).toBeLessThan(1e-6);
      expect(x1.angleTo(x0)).toBeGreaterThan(0.3);
      expect(x1.angleTo(x0)).toBeLessThan(0.9);
    });
    v.dispose();
  });

  it('draws the blue cluster where the battle has it', () => {
    const v = crystalMeteors(new THREE.Vector3(1, 0, 0));
    const seen = (time: number) => {
      v.update(0, eyeAt(...BLUE_CLUSTER.at), time);
      const out: THREE.Vector3[] = [];
      for (const m of shown(v.group.children.at(-1) as THREE.Group))
        for (let i = 0; i < m.count; i++) {
          const x = new THREE.Matrix4();
          m.getMatrixAt(i, x);
          out.push(new THREE.Vector3().setFromMatrixPosition(x));
        }
      return out;
    };
    for (const time of [0, 40]) {
      const now = seen(time);
      expect(now).toHaveLength(BLUE_CLUSTER.bodies.length);
      for (const s of clusterSpots(time)) {
        const at = new THREE.Vector3(...s.at);
        expect(Math.min(...now.map((p) => p.distanceTo(at)))).toBeLessThan(0.01);
      }
    }
    v.dispose();
  });
});
