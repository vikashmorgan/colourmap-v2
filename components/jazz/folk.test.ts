import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { bodyOf } from '@/components/robot-builder/body';
import { DEFAULT_BUILD } from '@/lib/art/robot-build';
import { CAST, Company, posed } from './folk';

describe('who sits in the bars', () => {
  it('puts hands where they are told, seated or standing', () => {
    for (const seat of [0.46, null]) {
      const b = bodyOf(DEFAULT_BUILD, null, false);
      posed(b, {
        seat,
        hands: [
          [0.2, 1.05, 0.35],
          [-0.2, 1.05, 0.35],
        ],
      });
      b.root.updateMatrixWorld(true);
      const hand = b.arms[0].tip.getWorldPosition(new THREE.Vector3());
      expect(hand.distanceTo(new THREE.Vector3(0.2, 1.05, 0.35))).toBeLessThan(0.2);
      expect(b.hips.position.y).toBeGreaterThan(seat ?? 0.6);
    }
  });

  it('draws each of them in few pieces, and their heads go with the beat', () => {
    const c = new Company(
      [
        { build: CAST.petrol, at: [1, 0, 2], yaw: 1, pose: { seat: 0.46 }, glass: [[0, 1, 0.3]] },
        { build: CAST.lady, at: [-1, 0, 2], yaw: 0, pose: { seat: null }, big: 1.1 },
      ],
      null,
      false,
    );
    expect(c.seats.map((s) => s.position.x)).toEqual([1, -1]);
    expect(c.seats[1].scale.x).toBe(1.1);
    let n = 0;
    c.group.traverse((o) => {
      if (o instanceof THREE.Mesh) n++;
    });
    expect(n).toBeLessThan(40);
    const turns = () => {
      const all: number[] = [];
      c.group.traverse((o) => all.push(o.rotation.x));
      return all.join();
    };
    c.update(0);
    const a = turns();
    c.update(0.4, 0.6);
    expect(turns()).not.toBe(a);
  });
});
