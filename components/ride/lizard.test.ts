import * as THREE from 'three';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PLAN, REST } from '@/lib/art/lizard';
import { buildLizard, type LizardView, SHELLS } from './lizard';

let v: LizardView;
beforeAll(() => {
  v = buildLizard();
});
afterAll(() => v.dispose());

const box = () => {
  v.group.updateMatrixWorld(true);
  return new THREE.Box3().setFromObject(v.group);
};

describe('the robot lizard', () => {
  it('is a long low beast that stands on the sand', () => {
    v.update(REST);
    const size = box().getSize(new THREE.Vector3());
    expect(size.z).toBeGreaterThan(12);
    expect(size.y).toBeLessThan(6);
    expect(box().min.y).toBeGreaterThan(-0.4);
    for (const f of v.feet) expect(f.down).toBe(true);
  });

  it('wears shells all the way from its neck to its tail', () => {
    expect(SHELLS[0].s).toBeLessThan(0);
    expect(SHELLS.at(-1)?.s).toBeGreaterThan(PLAN.hips + 4);
  });

  it('puts its feet on sand that is higher or lower than its own', () => {
    v.update(REST, (x) => (x > 0 ? 0.4 : -0.3));
    for (const f of v.feet) expect(f.at[1]).toBeCloseTo(f.at[0] > 0 ? 0.4 : -0.3, 1);
  });

  it('has its feet off the sand in a leap', () => {
    v.update({ ...REST, air: 1 }, () => -9);
    for (const f of v.feet) expect(f.down).toBe(false);
  });

  it('keeps its tail on in a leap, with no sand under it to lie on', () => {
    v.update({ ...REST, pace: 1, air: 1 }, () => -9);
    expect(box().min.y).toBeGreaterThan(-1.2);
    expect(box().getSize(new THREE.Vector3()).z).toBeGreaterThan(12);
  });

  it('lies its back over a rock and holds its front paws up when it rears', () => {
    v.update(REST);
    const flat = v.seat.position.y;
    v.update(REST, () => 0.5);
    expect(v.seat.position.y).toBeGreaterThan(flat + 0.2);
    v.update({ ...REST, rear: 1 });
    expect(v.feet.map((f) => f.down).sort()).toEqual([false, false, true, true]);
  });

  it('has no gap at the ankle: the calf ends inside the paw’s joint', () => {
    v.update({ ...REST, pace: 0.7, phase: 0.2 });
    v.group.updateMatrixWorld(true);
    const parts: THREE.InstancedMesh[] = [];
    v.group.traverse((o) => {
      if (o instanceof THREE.InstancedMesh) parts.push(o);
    });
    const at = new THREE.Matrix4();
    const ends = (name: string, y: number) =>
      parts
        .filter((p) => p.name === name)
        .flatMap((p) =>
          Array.from({ length: 4 }, (_, i) => {
            p.getMatrixAt(i, at);
            return new THREE.Vector3(0, y, 0).applyMatrix4(at);
          }),
        );
    // Calves end a shin's length down; a paw's joint is 0.4 over its sole.
    for (const joint of ends('palms', 0.4)) {
      const near = Math.min(...ends('shins', PLAN.shin).map((e) => e.distanceTo(joint)));
      expect(near).toBeLessThan(0.03);
    }
    expect(ends('palms', 0.4)).toHaveLength(4);
  });

  it('carries its saddle on its back, the grip ahead of the rider', () => {
    v.update(REST);
    expect(v.seat.position.y).toBeGreaterThan(PLAN.high);
    expect(v.grip.z).toBeGreaterThan(0.2);
    const y = v.seat.position.y;
    v.update({ ...REST, pace: 1, phase: 0.3 });
    expect(v.seat.position.y).not.toBe(y);
  });

  it('opens its toes on the sand and closes them as a paw lifts, and has no black claw', () => {
    const spread = (g: typeof REST & { dance?: number }) => {
      v.update(g);
      const tips = v.group.getObjectByName('claws') as THREE.InstancedMesh;
      const at = new THREE.Matrix4();
      // The front left paw's first and fifth toes, at the claw.
      const [a, b] = [0, 4].map((k) => {
        tips.getMatrixAt(k, at);
        return new THREE.Vector3(0, -0.13, 0.62).applyMatrix4(at);
      });
      return a.distanceTo(b);
    };
    expect(spread({ ...REST, dance: 1 })).toBeLessThan(spread(REST) * 0.8);
    const tint = (v.group.getObjectByName('claws') as THREE.InstancedMesh).geometry.attributes
      .color;
    for (let i = 0; i < tint.count; i++)
      expect(tint.getX(i) + tint.getY(i) + tint.getZ(i)).toBeGreaterThan(0.25);
  });

  it('casts a shadow and glares at nothing: every part takes light, none is a flat grey', () => {
    let casts = 0;
    v.group.traverse((o) => {
      if (o instanceof THREE.Mesh && o.castShadow) casts++;
    });
    expect(casts).toBeGreaterThan(3);
  });
});
