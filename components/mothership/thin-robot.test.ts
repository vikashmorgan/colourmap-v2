import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { bones } from './cowboy';
import { LEG } from './lantern-suit';
import { type RobotChoice, rebelRobot } from './rebel-robot';
import { buildRebel } from './rebels';

const parts = (o: THREE.Object3D) => {
  const all: string[] = [];
  o.traverse((m) => {
    if (m.userData.part) all.push(m.userData.part);
  });
  return all;
};
const make = (choice: RobotChoice) =>
  rebelRobot('plain', null, { crate: true, bare: true, ...choice }, false);
const width = (o: THREE.Object3D) => {
  const b = new THREE.Box3().setFromObject(o, true);
  return b.max.x - b.min.x;
};

describe('a thin robot', () => {
  it('has metal legs in place of trousers, thinner than cloth', () => {
    const [thin, cloth] = [make({ legs: 'thin' }), make({})];
    expect(parts(thin.root)).not.toContain('trousers weave');
    expect(parts(cloth.root)).toContain('trousers weave');
    expect(width(thin.legs[0].low)).toBeGreaterThan(0.05);
    expect(width(thin.hips)).toBeGreaterThan(0.2);
  });

  it('is wider at the top and outer side of its thighs than lower down, the same on both', () => {
    const r = make({ legs: 'thin' });
    const reach = r.legs.map((leg, i) => {
      const side = i ? -1 : 1;
      const far = { top: 0, low: 0, inner: 0 };
      for (const o of leg.group.children) {
        if (!(o instanceof THREE.Mesh)) continue;
        const at = o.geometry.attributes.position;
        for (let k = 0; k < at.count; k++) {
          const [x, y] = [at.getX(k) * side, at.getY(k)];
          if (y > -0.14) far.top = Math.max(far.top, x);
          if (y < -0.3) far.low = Math.max(far.low, x);
          far.inner = Math.min(far.inner, x);
        }
      }
      return far;
    });
    for (const { top, low, inner } of reach) {
      expect(top).toBeGreaterThan(low * 1.5);
      expect(-inner).toBeLessThan(low * 1.5);
    }
    expect(reach[0].top).toBeCloseTo(reach[1].top, 2);
  });

  it('wears its trousers taken in', () => {
    const leg = (slim: boolean) => {
      let wide = 0;
      make({ slim }).root.traverse((o) => {
        if (o.userData.part !== 'trousers weave') return;
        const at = (o as THREE.Mesh).geometry.attributes.position;
        const xs = Array.from({ length: at.count }, (_, i) => i)
          .filter((i) => Math.abs(at.getY(i) + 0.35) < 0.03 && at.getX(i) > 0)
          .map((i) => at.getX(i));
        wide = Math.max(...xs) - Math.min(...xs);
      });
      return wide;
    };
    expect(leg(true)).toBeGreaterThan(0.1);
    expect(leg(true)).toBeLessThan(leg(false) * 0.75);
  });

  it.each([
    'paint',
    'leather',
  ] as const)('has an oval %s pad with its middle on the knee', (pads) => {
    for (const choice of [
      { legs: 'thin' },
      { slim: true },
      { slim: true, cut: 'boots' },
    ] as const) {
      const r = make({ ...choice, pads });
      r.root.updateMatrixWorld(true);
      const pad: THREE.Object3D[] = [];
      r.legs[0].low.traverse((o) => {
        if (String(o.userData.part).startsWith('knee pad')) pad.push(o);
      });
      expect(pad).toHaveLength(1);
      const box = new THREE.Box3().setFromObject(pad[0], true);
      const knee = r.legs[0].low.getWorldPosition(new THREE.Vector3());
      expect(Math.abs((box.min.y + box.max.y) / 2 - knee.y)).toBeLessThan(0.02);
      expect(box.max.y - box.min.y).toBeGreaterThan((box.max.x - box.min.x) * 1.3);
      expect(box.max.z).toBeGreaterThan(knee.z + 0.05);
      // The square patch of the boots is gone.
      expect(parts(r.legs[0].group).filter((n) => n === 'knee pad')).toHaveLength(0);
    }
  });

  it('keeps the ends of its cables in the arm when the arm moves', () => {
    const r = make({ cables: 'arm' });
    const last = () => {
      r.root.updateMatrixWorld(true);
      const g = r.chest.getObjectByName('cables') as THREE.Group;
      const plugs = g.children.filter((o) => !(o instanceof THREE.Mesh));
      return r.arms[0].group.worldToLocal(plugs[1].getWorldPosition(new THREE.Vector3()));
    };
    const before = last();
    r.arms[0].group.rotation.set(-0.9, 0, 0.4);
    r.sway(1, 0);
    expect(last().distanceTo(before)).toBeLessThan(0.001);
  });

  it('has one hose, or a cable down each side of the neck', () => {
    const count = (cables: 'hose' | 'neck') =>
      (make({ cables }).chest.getObjectByName('cables') as THREE.Group).children.filter(
        (o) => o instanceof THREE.Mesh,
      ).length;
    expect(count('hose')).toBe(1);
    expect(count('neck')).toBe(2);
  });

  it('has a shin longer than its thigh, so the knee is above the middle of the leg', () => {
    const [thin, cloth] = [make({ legs: 'thin' }), make({})];
    expect(cloth.legs[0].low.position.y).toBe(-LEG[0]);
    expect(cloth.hips.position.y).toBe(bones().hips.position.y);
    expect(-thin.legs[0].tip.position.y).toBeGreaterThan(-thin.legs[0].low.position.y * 1.2);
    // Its soles are on the floor when it stands straight.
    expect(new THREE.Box3().setFromObject(thin.root, true).min.y).toBeCloseTo(0, 1);
  });

  it('walks on its own long legs, one foot always on the floor', () => {
    const r = buildRebel('robot-plain', null, { crate: true, bare: true, legs: 'thin' }, false);
    const low = (t: number) => {
      r.update(t, 1);
      return new THREE.Box3().setFromObject(r.group, true).min.y;
    };
    for (let t = 0; t < 1.2; t += 0.15) expect(Math.abs(low(t)), `${t}`).toBeLessThan(0.06);
  });

  it('has round lids on its shoulder plates unless they are left off', () => {
    const size = (discs?: boolean) => {
      const r = make({ crate: false, body: 'shield', discs });
      return width(r.root);
    };
    expect(size(false)).toBeLessThan(size() - 0.01);
  });
});
