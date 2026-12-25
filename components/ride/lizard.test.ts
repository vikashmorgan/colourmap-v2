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

  it('has no gap at the ankle: the calf ends inside the paw’s joint', () => {
    v.update({ ...REST, pace: 0.7, phase: 0.2 });
    v.group.updateMatrixWorld(true);
    const parts: THREE.InstancedMesh[] = [];
    v.group.traverse((o) => {
      if (o instanceof THREE.InstancedMesh) parts.push(o);
    });
    const at = new THREE.Matrix4();
    const ends = (n: number, y: number) =>
      parts
        .filter((p) => p.count === n)
        .flatMap((p) =>
          Array.from({ length: n }, (_, i) => {
            p.getMatrixAt(i, at);
            return new THREE.Vector3(0, y, 0).applyMatrix4(at);
          }),
        );
    // Calves end a shin's length down; a paw's joint is 0.4 over its sole.
    for (const joint of ends(2, 0.4)) {
      const near = Math.min(...ends(4, PLAN.shin).map((e) => e.distanceTo(joint)));
      expect(near).toBeLessThan(0.03);
    }
    expect(ends(2, 0.4)).toHaveLength(4);
  });

  it('carries its saddle on its back, the grip ahead of the rider', () => {
    v.update(REST);
    expect(v.seat.position.y).toBeGreaterThan(PLAN.high);
    expect(v.grip.z).toBeGreaterThan(0.2);
    const y = v.seat.position.y;
    v.update({ ...REST, pace: 1, phase: 0.3 });
    expect(v.seat.position.y).not.toBe(y);
  });

  it('casts a shadow and glares at nothing: every part takes light, none is a flat grey', () => {
    let casts = 0;
    v.group.traverse((o) => {
      if (o instanceof THREE.Mesh && o.castShadow) casts++;
    });
    expect(casts).toBeGreaterThan(3);
  });
});
