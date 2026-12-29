import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { type Site, shop } from '@/components/robots/kit';
import {
  ANKLE,
  BONES,
  boiler,
  fist,
  foot,
  HANDLE,
  limb,
  STOKER,
  WRENCH,
  wrench,
} from './stoker-parts';

const made = (build: (s: Site) => void) => {
  const g = new THREE.Group();
  build({ p: shop(null, false), g, t: STOKER });
  g.updateMatrixWorld(true);
  return { g, box: new THREE.Box3().setFromObject(g, true) };
};

describe('the parts of Stoker', () => {
  it('has a boiler whose needle, wheel, cap and fire are left free to move', () => {
    let parts!: ReturnType<typeof boiler>;
    const { g } = made((s) => {
      parts = boiler(s);
    });
    for (const o of [parts.needle, parts.wheel, parts.cap, parts.fire, parts.beam]) {
      let top: THREE.Object3D = o;
      while (top.parent) top = top.parent;
      expect(top).toBe(g);
      expect(o.userData.moving).toBe(true);
    }
  });

  it('has limbs as long as his bones', () => {
    const { box } = made((s) => limb(s, BONES.shank, 0.03, 'spring'));
    expect(box.max.z).toBeGreaterThan(BONES.shank - 0.01);
    expect(box.max.z).toBeLessThan(BONES.shank + 0.05);
  });

  it('has a foot flat on the ground, longer before than behind', () => {
    const { box } = made(foot);
    expect(Math.abs(box.min.y)).toBeLessThan(0.02);
    expect(box.max.y).toBeGreaterThan(ANKLE - 0.02);
    expect(box.max.z).toBeGreaterThan(-box.min.z);
  });

  it('closes a fist round the handle, and has a wrench to fill it', () => {
    const { box } = made((s) => fist(s, HANDLE, 1));
    expect(box.min.y).toBeLessThan(-HANDLE);
    const tool = made(wrench).box;
    expect(tool.max.z).toBeGreaterThan(WRENCH);
    expect(tool.min.z).toBeLessThan(0.02);
  });
});
