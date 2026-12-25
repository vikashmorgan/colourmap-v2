import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { bringTo, buildHand, buildHilt, GRIP, MOUTH, POMMEL, turnHand, wristOf } from './hands';

const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const m = new THREE.MeshBasicMaterial();
const mats = { plate: m, dark: m, glow: m };

describe('hands that hold a light blade', () => {
  it('has a hilt long enough for both fists, with the light right above them', () => {
    const box = new THREE.Box3().setFromObject(buildHilt(mats, false));
    expect(box.max.y).toBeCloseTo(MOUTH, 1);
    expect(box.min.y).toBeCloseTo(-POMMEL, 2);
    const fist = new THREE.Box3().setFromObject(buildHand(mats, 1, 1).fist);
    expect(fist.max.y).toBeLessThan(MOUTH);
    // Two fists fit on it, one under the other.
    expect(fist.max.y - fist.min.y).toBeLessThan(GRIP * 1.1);
    expect(-GRIP + fist.min.y).toBeGreaterThan(-POMMEL);
  });

  it('is a fist until it opens', () => {
    const hand = buildHand(mats, -1, 1);
    expect(hand.fist.visible).toBe(true);
    expect(hand.open.visible).toBe(false);
  });

  it('turns so the hilt runs through it and the arm comes in at its back', () => {
    const at = v(0.1, 1, 0.4);
    const dir = v(0.3, 1, 0.2).normalize();
    const hand = new THREE.Object3D();
    const wrist = wristOf(at, dir, v(-0.2, 1.4, 0));
    turnHand(hand, at, dir, wrist);
    expect(hand.position.distanceTo(at)).toBe(0);
    expect(v(0, 1, 0).applyQuaternion(hand.quaternion).distanceTo(dir)).toBeLessThan(1e-6);
    expect(v(0, 0, 1).applyQuaternion(hand.quaternion).dot(wrist.sub(at))).toBeLessThan(0);
  });

  it('copes with an arm that comes straight down the hilt', () => {
    const wrist = wristOf(v(), v(0, 1, 0), v());
    expect(wrist.length()).toBeGreaterThan(0.01);
    const hand = new THREE.Object3D();
    turnHand(hand, v(), v(0, 1, 0), v(0, -0.06, 0));
    expect(hand.quaternion.length()).toBeCloseTo(1);
  });

  it('brings a hilt held too far out back to where both arms reach', () => {
    const [upper, lower] = [v(-0.25, 1.4, 0), v(0.25, 1.4, 0)];
    const dir = v(0, 1, 0);
    const at = bringTo(v(-0.6, 1.5, 0.5), dir, upper, lower, 0.65, 1);
    const low = at.clone().addScaledVector(dir, -GRIP);
    expect(wristOf(at, dir, upper).distanceTo(upper)).toBeLessThan(0.66);
    expect(wristOf(low, dir, lower).distanceTo(lower)).toBeLessThan(0.68);
    // One already in reach stays where it is.
    const near = v(0, 1.2, 0.4);
    expect(bringTo(near.clone(), dir, upper, lower, 0.65, 1).distanceTo(near)).toBe(0);
  });
});
