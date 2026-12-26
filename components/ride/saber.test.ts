import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { type Cut, SABER } from '@/lib/art/ride-saber';
import { RideSaber, saberAim } from './saber';

const at = { at: new THREE.Vector3(5, 1, 5), yaw: 0, saddle: true };

/** A saber in a hand that is itself turned some odd way. */
function held() {
  const saber = new RideSaber();
  const hand = new THREE.Group();
  hand.position.set(5, 2.4, 5.4);
  hand.rotation.set(0.7, -1.1, 0.4);
  hand.add(saber.hilt);
  return saber;
}

describe('the lightsaber you ride with', () => {
  it('points its light where it is told, however the hand is turned', () => {
    const saber = held();
    const way = new THREE.Vector3(1, 2, -2).normalize();
    saber.point(way);
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(
      saber.hilt.getWorldQuaternion(new THREE.Quaternion()),
    );
    expect(up.distanceTo(way)).toBeLessThan(1e-5);
  });

  it('shows only while it is your weapon', () => {
    const saber = held();
    saber.update(0.1, true, null, at);
    expect(saber.hilt.visible).toBe(true);
    saber.update(0.1, false, null, at);
    expect(saber.hilt.visible).toBe(false);
  });

  it('throws an arc of light out of each cut, which is gone soon after', () => {
    const saber = held();
    const frame = saber.group.children[0];
    const still = frame.children.length;
    const step = (cut: Cut | null, dt = 1 / 60) => {
      const { way } = saberAim(cut, 1, 0, 0.4, 0);
      saber.point(way);
      saber.update(dt, true, cut, at);
    };
    for (let i = 0; i < 20; i++) step(null);
    for (let t = 0; t < SABER.time; t += 1 / 60) step({ side: 1, t });
    expect(frame.children.length).toBe(still);
    step({ side: -1, t: 0 });
    expect(frame.children.length).toBe(still + 1);
    step(null, 0.5);
    step(null, 0.5);
    expect(frame.children.length).toBe(still);
    saber.dispose();
  });

  it('leaves two halves of what it cuts down, and the crab itself as it was', () => {
    const saber = held();
    const home = new THREE.Group();
    const crab = new THREE.Mesh(new THREE.BoxGeometry(2, 1, 2), new THREE.MeshStandardMaterial());
    crab.position.set(5, 0.5, 10);
    home.add(crab);
    home.updateMatrixWorld(true);
    saber.slice(crab, new THREE.Vector3(5, 0.5, 10), 0, 1, 0);
    expect(saber.falling).toBe(1);
    expect(crab.parent).toBe(home);
    expect(crab.position.distanceTo(new THREE.Vector3(5, 0.5, 10))).toBeLessThan(1e-5);
    for (let i = 0; i < 300 && saber.falling; i++) saber.update(1 / 30, true, null, at);
    expect(saber.falling).toBe(0);
  });
});

describe('where it aims', () => {
  it('turns arm and blade to what it cuts, once it is up', () => {
    const cut: Cut = { side: 1, t: SABER.time * SABER.at };
    const { yaw, way } = saberAim(cut, 1, 0.8, 0.2, 0.5);
    expect(yaw).toBeCloseTo(0.8);
    expect(Math.atan2(way.x, way.z)).toBeCloseTo(1.3);
    expect(saberAim(null, 0, 0.8, 0.2, 0).yaw).toBe(saberAim(null, 0, -0.8, 0.2, 0).yaw);
  });
});
