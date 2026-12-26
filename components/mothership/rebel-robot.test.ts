import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { HEAD_KINDS } from './rebel-heads';
import { LOOKS, rebelPlate } from './rebel-robot';
import { buildRebel, ROBOT_KINDS } from './rebels';
import { stuffs } from './tailor';

describe('the bare robots', () => {
  it('wear an open jacket over a plated chest, with no scarf, shirt or hat', () => {
    for (const kind of ROBOT_KINDS) {
      const r = buildRebel(kind);
      r.update(0, 0);
      r.group.updateMatrixWorld(true);
      const parts = new Map<string, THREE.Object3D>();
      r.group.traverse((o) => {
        if (o.userData.part) parts.set(o.userData.part, o);
      });
      expect([...parts.keys()]).toEqual(
        expect.arrayContaining(['chest metal', 'head metal', 'coat soft']),
      );
      expect(parts.has('coat weave')).toBe(false);
      expect(parts.has('hat soft')).toBe(false);
      // Metal is what you meet all down the middle of the chest.
      const chest = new THREE.Box3().setFromObject(parts.get('chest metal') as THREE.Object3D);
      for (const t of [0.25, 0.45, 0.65]) {
        const y = chest.min.y + (chest.max.y - chest.min.y) * t;
        const ray = new THREE.Raycaster(new THREE.Vector3(0.03, y, 4), new THREE.Vector3(0, 0, -1));
        expect(ray.intersectObject(r.group, true)[0].object.userData.part, `${kind} ${t}`).toBe(
          'chest metal',
        );
      }
      r.dispose();
    }
  });

  it('keep their boots on the floor as they walk', () => {
    const r = buildRebel('robot-swept');
    for (let t = 0; t < 1; t += 0.2) {
      r.update(t, 1);
      r.group.updateMatrixWorld(true);
      expect(Math.abs(new THREE.Box3().setFromObject(r.group, true).min.y)).toBeLessThan(0.1);
    }
    r.dispose();
  });

  it('fit any head: every chest leaves its neck at the same place', () => {
    const mats = stuffs(null);
    const tops = HEAD_KINDS.map((k) => new THREE.Box3().setFromObject(rebelPlate(k, mats)).max.y);
    for (const y of tops) expect(y).toBeCloseTo(tops[0], 3);
    expect(new Set(HEAD_KINDS.map((k) => LOOKS[k].plate)).size).toBe(2);
  });
});
