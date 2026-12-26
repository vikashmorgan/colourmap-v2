import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  ARM,
  bend,
  hungLimb,
  LEG,
  lanternTorso,
  reach,
  shoulderCap,
  suitLimb,
  suitMats,
  torso,
} from './lantern-suit';

const m = suitMats(null);
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const size = (o: THREE.Object3D) => new THREE.Box3().setFromObject(o).getSize(v(0, 0, 0));
const parts = (o: THREE.Object3D) => {
  const found: string[] = [];
  o.traverse((c) => {
    if (c.userData.part) found.push(c.userData.part);
    if (c.userData.tank) found.push('tank');
  });
  return found;
};

describe('Lantern’s suit', () => {
  it('has wider lower legs than thighs, and bigger forearms than upper arms', () => {
    for (const leg of [true, false]) {
      const [upper, , lower] = suitLimb(m, leg).parts;
      expect(size(lower).x).toBeGreaterThan(size(upper).x * 1.18);
    }
  });

  it('keeps the wrist narrow enough for two fists on one hilt', () => {
    const [, , , wrist] = suitLimb(m, false).parts;
    expect(size(wrist).x).toBeLessThan(0.122);
  });

  it('keeps the rim helmet and the two bottles, over one breastplate', () => {
    const chest = new THREE.Group();
    const hips = new THREE.Group();
    const head = lanternTorso(m, chest, hips);
    expect(parts(head)).toEqual(expect.arrayContaining(['shell', 'visor', 'rim', 'nape']));
    expect(parts(chest).filter((p) => p === 'tank')).toHaveLength(2);
    expect(parts(chest).filter((p) => p === 'breastplate')).toHaveLength(1);
    // The plate is on the front.
    const plate = chest.children.find((c) => c.userData.part === 'breastplate') as THREE.Object3D;
    expect(new THREE.Box3().setFromObject(plate).max.z).toBeGreaterThan(0.2);
    expect(size(shoulderCap(m)).x).toBeGreaterThan(0.25);
  });

  it('makes any torso in two halves that meet at the waist', () => {
    const chest = new THREE.Group();
    const hips = new THREE.Group();
    torso(m.suit, chest, hips, 0.12, 0.24);
    const [over, under] = [chest, hips].map((g) => new THREE.Box3().setFromObject(g));
    expect(under.max.y).toBeGreaterThan(over.min.y);
  });

  it('bends a limb so it reaches, both halves keeping their length', () => {
    const a = v(0, 1, 0);
    const c = v(0.3, 0.4, 0.2);
    const mid = bend(a, c, 0.45, 0.45, v(0, 0, 1));
    expect(mid.distanceTo(a)).toBeCloseTo(0.45, 2);
    expect(mid.distanceTo(c)).toBeCloseTo(0.45, 2);
  });

  it('hangs straight down, and reaches for a spot by its own joints', () => {
    for (const [leg, bones] of [
      [true, LEG],
      [false, ARM],
    ] as const) {
      const limb = hungLimb(m, leg);
      limb.group.position.set(0.2, 1, 0);
      const tip = () => {
        limb.group.updateMatrixWorld(true);
        return limb.tip.getWorldPosition(v(0, 0, 0));
      };
      expect(tip().distanceTo(v(0.2, 1 - bones[0] - bones[1], 0))).toBeLessThan(1e-6);
      const to = v(0.4, 0.7, 0.3);
      reach(limb, bones, to, v(0, 0, 1), v(0, 0, 1));
      expect(tip().distanceTo(to)).toBeLessThan(1e-6);
      // Out of reach, it stretches toward it and no further.
      reach(limb, bones, v(0.2, 1, 5), v(0, 0, 1), v(0, 1, 0));
      expect(tip().distanceTo(v(0.2, 1, bones[0] + bones[1]))).toBeLessThan(0.01);
    }
  });
});
