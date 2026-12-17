import * as THREE from 'three';
import { describe, expect, it } from 'vitest';

import { ROBOTS } from '@/lib/art/robots';

import { buildRobot, fbm } from './robots';

describe('buildRobot', () => {
  it.each(ROBOTS.map((r) => [r.id, r] as const))('builds %s standing on the ground', (_, spec) => {
    const r = buildRobot(spec);
    r.update(0, 0);
    r.group.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(r.group);
    expect(box.min.y).toBeGreaterThan(-0.1);
    expect(box.max.y).toBeGreaterThan(0.8);
    expect(r.group.name).toBe(`robot-${spec.id}`);
    r.dispose();
  });

  it('moves the legs when walking and not when standing', () => {
    const r = buildRobot(ROBOTS[0]);
    r.update(0.3, 0);
    expect(r.joints.hipL.rotation.x).toBeCloseTo(0);
    r.update(0.3, 1);
    expect(r.joints.hipL.rotation.x).not.toBeCloseTo(0);
    expect(r.joints.hipR.rotation.x).toBeCloseTo(-r.joints.hipL.rotation.x);
    r.dispose();
  });

  it('gives cloth only to robots that wear it', () => {
    const count = (id: string) => {
      const spec = ROBOTS.find((s) => s.id === id);
      if (!spec) throw new Error(id);
      const r = buildRobot({ ...spec, cloth: 'none' });
      const bare = r.group.children.length;
      let meshes = 0;
      r.group.traverse((o) => {
        if ((o as THREE.Mesh).isMesh) meshes++;
      });
      r.dispose();
      const dressed = buildRobot(spec);
      let dressedMeshes = 0;
      dressed.group.traverse((o) => {
        if ((o as THREE.Mesh).isMesh) dressedMeshes++;
      });
      dressed.dispose();
      return { bare, meshes, dressedMeshes };
    };
    const c = count('hollow');
    expect(c.dressedMeshes).toBeGreaterThan(c.meshes);
  });
});

describe('locomotion and arms', () => {
  const meshes = (g: THREE.Object3D) => {
    let n = 0;
    g.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) n++;
    });
    return n;
  };
  const base = ROBOTS[0];

  it('turns the wheel when rolling and only then', () => {
    const r = buildRobot({ ...base, locomotion: 'wheel' });
    expect(r.wheel).not.toBeNull();
    r.update(1, 0);
    expect(r.wheel?.rotation.x).toBe(0);
    r.update(1, 1);
    expect(r.wheel?.rotation.x).not.toBe(0);
    r.dispose();
  });

  it('floats a hovering robot above the ground', () => {
    const r = buildRobot({ ...base, locomotion: 'hover' });
    expect(r.wheel).toBeNull();
    r.update(0, 0);
    r.group.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(r.group);
    expect(box.min.y).toBeGreaterThan(0);
    r.dispose();
  });

  it('adds a second pair of arms', () => {
    const two = buildRobot({ ...base, cloth: 'none', arms: 2 });
    const four = buildRobot({ ...base, cloth: 'none', arms: 4 });
    expect(meshes(four.group)).toBeGreaterThan(meshes(two.group));
    two.dispose();
    four.dispose();
  });

  it.each([
    'horns',
    'antenna',
    'twinAntennas',
    'coil',
    'dish',
    'fin',
    'tripleFin',
    'comb',
  ] as const)('puts a %s on the head', (crest) => {
    const bare = buildRobot({ ...base, crest: 'none' });
    const topped = buildRobot({ ...base, crest });
    expect(meshes(topped.joints.head)).toBeGreaterThan(meshes(bare.joints.head));
    bare.dispose();
    topped.dispose();
  });
});

describe('fbm', () => {
  it('stays within 0..1 and wraps at the edges', () => {
    const n = fbm(32, 4, 3, 1);
    expect(n.length).toBe(32 * 32);
    for (const v of n) {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(1);
    }
    // The left and right columns meet smoothly.
    expect(Math.abs(n[0] - n[31])).toBeLessThan(0.3);
  });
});
