import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { HELD } from '@/lib/art/lamp-poses';
import { buildRebel } from './rebels';

const lowest = (g: THREE.Object3D) => {
  g.updateMatrixWorld(true);
  return new THREE.Box3().setFromObject(g, true).min.y;
};

describe('a pose laid on a body', () => {
  it('has him on his knees on the floor, and back on his feet without one', () => {
    const v = buildRebel('robot-plain', null, undefined, false);
    v.update(0, 0);
    const stood = new THREE.Box3().setFromObject(v.group, true).max.y;
    v.pose(HELD);
    expect(Math.abs(lowest(v.group))).toBeLessThan(0.15);
    const kneels = new THREE.Box3().setFromObject(v.group, true).max.y;
    expect(kneels).toBeLessThan(stood - 0.3);
    v.pose(null);
    v.update(0.1, 0);
    expect(new THREE.Box3().setFromObject(v.group, true).max.y).toBeCloseTo(stood, 1);
    v.dispose();
  });
});
