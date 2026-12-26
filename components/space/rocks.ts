/**
 * The asteroid field's drifting rocks, in the copper stations' own stone (docs/specs/
 * drive-space.md, "Round 23").
 */

import * as THREE from 'three';
import type { Rock } from '@/lib/art/space';
import { type Cut, type RockLook, rockShape, rockSkin } from './copper';
import { rockCrystals } from './crystal-land';
import { SUN_DIR } from './props';

/** A drifting rock's own size as drawn, so its stone has the same grain as the stations' rock. */
const ROCK_SIZE = 60;
/** Rocks this big or more are drawn finely. */
const BIG_ROCK = 24;

/**
 * Four rock shapes about radius 1, in the stations' own stone (asked 2026-12-24: "you made some new
 * rocks … really cool, and some of the old ones are still there"). Broken faces, bowls and ridges;
 * the last one is split open on ore.
 */
export function rockShapes(detail = 5): THREE.BufferGeometry[] {
  const looks: Omit<RockLook, 'r'>[] = [
    { seed: 7, shape: [1.12, 0.86, 1] },
    { seed: 23, shape: [0.92, 0.8, 1.2], cuts: [cutAt(0.6, 0.7, -0.3, 0.78)] },
    { seed: 58, shape: [1, 1.08, 0.84], cuts: [cutAt(-0.5, -0.2, 0.8, 0.74)] },
    { seed: 91, shape: [1.14, 0.9, 0.94], cuts: [{ ...cutAt(0.2, 0.3, 0.92, 0.62), ore: true }] },
  ];
  return looks.map((look) => {
    const { geo, ore } = rockShape({ ...look, r: ROCK_SIZE }, detail);
    // They tumble, so no shadow is worked out for them: open light, and the ore's own glow.
    const bake = new Float32Array(ore.length * 4);
    ore.forEach((o, i) => {
      bake.set([1, 1, 0, o], i * 4);
    });
    geo.setAttribute('aBake', new THREE.BufferAttribute(bake, 4));
    return geo;
  });
}

function cutAt(x: number, y: number, z: number, h: number): Cut {
  return { n: new THREE.Vector3(x, y, z).normalize(), h: h * ROCK_SIZE };
}

export interface RockField {
  group: THREE.Group;
  update(t: number, camera?: THREE.Camera): void;
  dispose(): void;
}

let known: THREE.BufferGeometry[] | null = null;
/** The four shapes, plain and fine: worked out once, as every trip back to space needs them again. */
function shapesOnce(): THREE.BufferGeometry[] {
  known ??= [...rockShapes(), ...rockShapes(16)];
  return known;
}

/** The asteroid field: one instanced mesh per shape, twice over (the big rocks are finer). */
export function rockField(rocks: Rock[]): RockField {
  const group = new THREE.Group();
  const mat = rockSkin();
  // Only space has rocks: nowhere else are their shapes worth working out.
  const shapes = rocks.length ? shapesOnce() : [];
  const kind = (r: Rock) => r.shape + (r.r >= BIG_ROCK ? 4 : 0);
  const meshes = shapes.map((geo, k) => {
    const count = rocks.filter((r) => kind(r) === k).length;
    const m = new THREE.InstancedMesh(geo, mat, Math.max(1, count));
    m.count = count;
    m.frustumCulled = false;
    group.add(m);
    return m;
  });
  const gems = rockCrystals(rocks, (r) => shapes[kind(r)], ROCK_SIZE, SUN_DIR);
  group.add(gems.group);
  const o = new THREE.Object3D();
  const place = (t: number) => {
    const idx = shapes.map(() => 0);
    rocks.forEach((r, i) => {
      const k = kind(r);
      o.position.set(...r.pos);
      o.rotation.set(r.spin[0] * t + r.shape, r.spin[1] * t + r.r, 0);
      o.scale.setScalar(r.r / ROCK_SIZE);
      o.updateMatrix();
      meshes[k].setMatrixAt(idx[k]++, o.matrix);
      gems.follow(i, o.matrix);
    });
    for (const m of meshes) m.instanceMatrix.needsUpdate = true;
  };
  place(0);
  let last = 0;
  return {
    group,
    update(t, camera) {
      if (camera) gems.update(t, camera);
      // The tumble is slow: twice a second is enough.
      if (t - last < 0.5) return;
      last = t;
      place(t);
    },
    dispose() {
      for (const g of shapes) g.dispose();
      for (const m of meshes) m.dispose();
      mat.dispose();
      gems.dispose();
    },
  };
}
