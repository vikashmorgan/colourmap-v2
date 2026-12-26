import * as THREE from 'three';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { EYES, newSnail, type Snail } from '@/lib/art/snail';
import { bodyShape, buildSnail, type SnailView, snailTrail, TRAIL } from './snail';

const FLAT = { floor: () => 0, hold: (p: [number, number]) => p };
const snail = (o: Partial<Snail> = {}): Snail => ({ ...newSnail(FLAT, [0, 0], 0), ...o });
let v: SnailView;
beforeAll(() => {
  v = buildSnail();
});
afterAll(() => v.dispose());
const part = (name: string) => v.group.getObjectByName(name) as THREE.Object3D;
const placeOf = (o: THREE.Object3D) => {
  v.group.updateMatrixWorld(true);
  return o.getWorldPosition(new THREE.Vector3());
};
let clock = 0;
/** Long enough for its lean and its look to settle. */
const settle = (s: Snail, floor: (x: number, z: number) => number = () => 0, far = false) => {
  for (let i = 0; i < 60; i++) {
    clock += 0.1;
    v.update(s, clock, floor, far);
  }
};

describe('the snail’s body', () => {
  it('has a foot on the sand, a head up high in front and a tail behind', () => {
    const box = new THREE.Box3().setFromObject(part('flesh'));
    expect(box.min.y).toBeGreaterThan(-0.1);
    expect(box.max.y).toBeGreaterThan(4);
    expect(box.min.z).toBeLessThan(-3.8);
    expect(bodyShape(0, 2.9, 3.1)).toBeLessThan(0);
    expect(bodyShape(0, 2.9, -2)).toBeGreaterThan(0);
  });

  it('has a mouth cut into its face, turned down at both ends', () => {
    const groove = (x: number, y: number) => bodyShape(x, y, 3.7) - bodyShape(x, y + 0.2, 3.7);
    expect(groove(0, 2.63)).toBeGreaterThan(0);
    expect(bodyShape(0.4, 2.42, 3.6)).toBeGreaterThan(bodyShape(0.4, 2.42 - 0.17, 3.6));
  });
});

describe('the snail', () => {
  it('stands where it is and faces where it faces', () => {
    settle(snail({ pos: [5, -7], y: 2, yaw: 1 }), () => 2);
    expect(v.group.position.toArray()).toEqual([5, 2, -7]);
    expect(v.group.rotation.y).toBeCloseTo(1);
  });

  it('wears its sunglasses on its eyes, in front of them', () => {
    settle(snail());
    const eyes = placeOf(v.eyes);
    expect(eyes.y).toBeCloseTo(EYES[1], 0);
    expect(placeOf(part('sunglasses')).z).toBeGreaterThan(eyes.z + 0.3);
    expect(buildSnail(null, 'bare').group.getObjectByName('sunglasses')).toBeUndefined();
  });

  it('takes the glasses into the shell last, to close the door', () => {
    settle(snail({ mode: 'in', tuck: 1 }));
    expect(part('flesh').visible).toBe(false);
    const [at, shell] = [placeOf(v.eyes), placeOf(part('shell'))];
    expect(at.distanceTo(shell)).toBeLessThan(2);
    expect(at.y).toBeLessThan(shell.y);
  });

  it('spins its shell under a rider who stays upright', () => {
    const upright = (spin: number) => {
      settle(snail({ mode: 'roll', tuck: 1, spin, speed: 40, heat: 1 }));
      v.group.updateMatrixWorld(true);
      return new THREE.Vector3(0, 1, 0).transformDirection(v.seat.matrixWorld).y;
    };
    expect(upright(1)).toBeCloseTo(1);
    expect(upright(4)).toBeCloseTo(1);
    expect(part('shell').rotation.x).toBe(4);
    expect(part('comet').visible).toBe(true);
    settle(snail());
    expect(part('comet').visible).toBe(false);
  });

  it('lies along a slope, and keeps the saddle over the shell', () => {
    settle(snail(), (_, z) => z * 0.5);
    // Uphill ahead: its nose is up.
    expect(v.group.rotation.x).toBeCloseTo(-Math.atan(0.5), 1);
    expect(v.seat.getWorldPosition(new THREE.Vector3()).y).toBeGreaterThan(3.5);
    settle(snail({ air: true }), () => -50);
    expect(v.group.rotation.x).toBeCloseTo(0, 2);
  });

  it('looks back when it is told to', () => {
    settle(snail({ look: 2.2, speed: 10 }));
    expect(v.eyes.rotation.y).toBeGreaterThan(1.8);
    settle(snail());
  });

  it('is drawn coarsely from far off, and never asks for the sand there', () => {
    const count = () => (part('flesh') as THREE.Mesh).geometry.attributes.position.count;
    settle(snail());
    const near = count();
    settle(
      snail(),
      () => {
        throw new Error('asked');
      },
      true,
    );
    expect(count()).toBeLessThan(near / 2);
  });

  it('shares its shapes with the others, and they outlive one of them', () => {
    const other = buildSnail();
    const body = other.group.getObjectByName('flesh') as THREE.Mesh;
    settle(snail());
    expect(body.geometry).toBe((part('flesh') as THREE.Mesh).geometry);
    let freed = false;
    body.geometry.addEventListener('dispose', () => {
      freed = true;
    });
    other.dispose();
    expect(freed).toBe(false);
  });
});

describe('the trail it leaves', () => {
  const crawl = (
    trail: ReturnType<typeof snailTrail>,
    from: number,
    metres: number,
    t0: number,
  ) => {
    for (let i = 0; i <= metres; i++)
      trail.update(snail({ pos: [0, from + i] }), t0 + i / 14, () => 3);
    return t0 + metres / 14;
  };

  it('is laid on the sand behind it, and fades', () => {
    const trail = snailTrail();
    const t = crawl(trail, 0, 30, 0);
    expect(trail.mesh.visible).toBe(true);
    const pos = trail.mesh.geometry.attributes.position;
    expect(pos.getY(0)).toBeCloseTo(3.05);
    expect(pos.getZ(0)).toBeLessThan(30);
    expect(Math.abs(pos.getX(0) - pos.getX(1))).toBeCloseTo(TRAIL.half * 2);
    trail.update(snail({ pos: [0, 30] }), t + TRAIL.slime + 1, () => 3);
    trail.update(snail({ pos: [0, 30] }), t + TRAIL.slime + 2, () => 3);
    expect(trail.mesh.visible).toBe(false);
    trail.dispose();
  });

  it('is not drawn across a jump', () => {
    const trail = snailTrail();
    const t = crawl(trail, 0, 8, 0);
    trail.update(snail({ pos: [0, 12], air: true }), t + 0.1, () => 0);
    trail.update(snail({ pos: [0, 40] }), t + 0.3, () => 0);
    const age = trail.mesh.geometry.attributes.aAge;
    expect(age.getX(0)).toBe(1);
    expect(age.getX(2)).toBe(1);
    trail.dispose();
  });
});
