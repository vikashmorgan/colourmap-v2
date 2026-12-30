import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { rebelRobot } from '@/components/mothership/rebel-robot';
import { DRUM, stance } from '@/lib/art/stance';
import { Actor } from './actor';
import { MECHANIC } from './overall';

const env = new THREE.Texture();
const him = (loose = false) =>
  new Actor(rebelRobot('plain', env, MECHANIC, false), { at: [1, 2], yaw: 0 }, stance(), loose);
const fist = (a: Actor) => {
  a.group.updateMatrixWorld(true);
  return a.fist.getWorldPosition(new THREE.Vector3());
};
const pieces = (a: Actor) => {
  let n = 0;
  a.group.traverse((o) => {
    if (o instanceof THREE.Mesh) n++;
  });
  return n;
};

describe('somebody of the gang who acts', () => {
  it('stands where he is put, and puts his hand where he is told', () => {
    const a = him();
    expect(a.group.position.toArray()).toEqual([1, 0, 2]);
    a.lay(
      stance({
        hands: [
          [0.3, 1, 0.2],
          [-0.2, 1.5, 0.45],
        ],
      }),
    );
    const at = fist(a);
    expect(at.x).toBeCloseTo(0.8, 1);
    expect(at.y).toBeCloseTo(1.5, 1);
    expect(at.z).toBeCloseTo(2.45, 1);
    expect(a.face().y).toBeGreaterThan(1.4);
  });
  it('goes there quickly, but not at once', () => {
    const a = him();
    a.toward(stance({ lean: 1 }), 0.05);
    expect(a.now.lean).toBeGreaterThan(0.1);
    expect(a.now.lean).toBeLessThan(0.9);
  });
  it('is few pieces when he only stands, and keeps his legs as they are', () => {
    const [stands, walks] = [him(), him(true)];
    expect(pieces(stands)).toBeLessThan(pieces(walks));
    const low = stance({ seat: 0.4 });
    stands.lay(low);
    walks.lay(low);
    expect(stands.now.seat).toBeGreaterThan(0.8);
    expect(walks.now.seat).toBe(0.4);
  });
  it('lays his arm over with the wrestling', () => {
    const a = him(true);
    a.group.position.set(0, 0, 0);
    const at = [-1, 0, 1].map((n) => {
      a.wrestle(n, 1);
      return fist(a);
    });
    expect(at[1].y).toBeGreaterThan(DRUM.high + 0.2);
    expect(at[0].y).toBeLessThan(at[1].y - 0.1);
    expect(at[2].y).toBeLessThan(at[1].y - 0.1);
    expect(at[2].x).not.toBeCloseTo(at[0].x, 1);
  });
});
