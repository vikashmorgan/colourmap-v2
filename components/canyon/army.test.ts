import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { attention, marching } from '@/lib/art/space-race-drill';
import { ARMY_CAST, buildSoldier, jointsOf, pose, soldierBones } from './army';

const at = (o: THREE.Object3D) => o.getWorldPosition(new THREE.Vector3());

describe('the robot soldiers', () => {
  it('wear the army’s clothes and boots, with both halves of the coat', () => {
    for (const choice of Object.values(ARMY_CAST)) {
      expect(choice.army).toBeDefined();
      expect(choice.cut).toBe('army');
    }
    const b = buildSoldier('officer', null, false);
    expect(b.tails).toHaveLength(2);
    expect(jointsOf(b)).toHaveLength(jointsOf(soldierBones()).length);
  });

  it('have their bones where the bodies have them', () => {
    const [body, bare] = [buildSoldier('first', null, false), soldierBones()];
    pose(body, marching('parade', 0.4));
    pose(bare, marching('parade', 0.4));
    jointsOf(body).forEach((j, i) => {
      expect(at(j).distanceTo(at(jointsOf(bare)[i]))).toBeLessThan(0.001);
    });
  });

  it('stand on the ground, and put a hand to the cap', () => {
    const b = soldierBones();
    pose(b, attention());
    const low = at(b.legs[0].tip).y;
    pose(b, attention(1));
    const [hand, head] = [at(b.arms[1].tip), at(b.head)];
    expect(hand.y).toBeGreaterThan(head.y - 0.05);
    expect(hand.distanceTo(head)).toBeLessThan(0.45);
    // The palm looks down (along the hand's x), the thumb is at the back (its z).
    const way = (x: number, z: number) =>
      new THREE.Vector3(x, 0, z).applyQuaternion(
        b.arms[1].tip.getWorldQuaternion(new THREE.Quaternion()),
      );
    expect(way(1, 0).y).toBeLessThan(-0.5);
    expect(way(0, 1).z).toBeLessThan(-0.3);
    // The other stays down.
    expect(at(b.arms[0].tip).y).toBeLessThan(at(b.chest).y);
    pose(b, marching('parade', 0));
    expect(at(b.legs[0].tip).y).toBeCloseTo(low, 2);
    expect(at(b.legs[1].tip).y).toBeCloseTo(low, 2);
  });
});
