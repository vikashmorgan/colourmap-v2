import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { bones } from './cowboy';
import { RIDER_BLACK, riderSuit } from './rider-suit';
import { stuffs } from './tailor';

const dye = { base: '#ad6f1c', worn: '#c19050', deep: '#3a2408' };
const b = bones();
riderSuit(b, stuffs(null), dye);
b.root.updateMatrixWorld(true);
const boxOf = (o: THREE.Object3D) => new THREE.Box3().setFromObject(o, true);

describe("the rider's suit", () => {
  it('covers him from the neck to the soles, standing on the ground', () => {
    const box = boxOf(b.root);
    expect(Math.abs(box.min.y)).toBeLessThan(0.02);
    expect(box.max.y).toBeGreaterThan(1.55);
    for (const v of [...box.min.toArray(), ...box.max.toArray()])
      expect(Number.isFinite(v)).toBe(true);
  });

  it('is the same on both sides', () => {
    const box = boxOf(b.root);
    expect(box.max.x).toBeCloseTo(-box.min.x, 1);
  });

  it('hangs on every bone that bends, so it bends with him', () => {
    for (const limb of [...b.arms, ...b.legs])
      expect(limb.low.children.some((o) => o instanceof THREE.Mesh)).toBe(true);
    const foot = boxOf(b.legs[0].tip).getCenter(new THREE.Vector3());
    b.legs[0].group.rotation.x = -1.2;
    b.root.updateMatrixWorld(true);
    const lifted = boxOf(b.legs[0].tip).getCenter(new THREE.Vector3());
    b.legs[0].group.rotation.x = 0;
    expect(lifted.y).toBeGreaterThan(foot.y + 0.3);
  });

  it('has a black that is never pure black', () => {
    for (const c of Object.values(RIDER_BLACK))
      expect(new THREE.Color(c).getHSL({ h: 0, s: 0, l: 0 }).l).toBeGreaterThan(0.001);
  });
});
