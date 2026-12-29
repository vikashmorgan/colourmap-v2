import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { ball } from '@/components/dali/solids';
import { Smith, V } from '@/components/tower/smith';
import { facing, foot, hand, moved, p3, round, within } from './paws';

const boxOf = (build: (m: Smith) => void) => {
  const m = new Smith(0.4);
  build(m);
  const g = m.finish();
  g.computeBoundingBox();
  return g.boundingBox as THREE.Box3;
};

describe('bare paws', () => {
  it('sets a solid in a space of its own', () => {
    const f = moved(ball([0, 0, 0], 1), new THREE.Matrix4().makeTranslation(5, 0, 0));
    expect(f(5, 0, 0)).toBeCloseTo(-1);
    expect(f(5, 2, 0)).toBeCloseTo(1);
  });

  it('turns a space the way it is told', () => {
    const m = facing(V(1, 2, 3), V(2, 0, 0), V(0, 1, 0));
    expect(p3(V(0, 0, 1).applyMatrix4(m))).toEqual([2, 2, 3].map((v) => expect.closeTo(v)));
    expect(p3(V(0, 1, 0).applyMatrix4(m))).toEqual([1, 3, 3].map((v) => expect.closeTo(v)));
  });

  it('makes a thing in that space', () => {
    const b = boxOf((s) => {
      within(s, facing(V(0, 5, 0), V(1, 0, 0), V(0, 1, 0)), () =>
        s.ball(0.1, { colour: '#4c6220', paint: 0 }, V(0, 0, 2)),
      );
    });
    expect(b.getCenter(V()).x).toBeCloseTo(2, 1);
    expect(b.getCenter(V()).y).toBeCloseTo(5, 1);
  });

  it('puts a box round points', () => {
    expect(round([V(0, 0, 0), V(1, 2, 3)], 1)).toEqual([
      [-1, -1, -1],
      [2, 3, 4],
    ]);
  });

  it('stands flat on the floor, and curls its toes when told', () => {
    const flat = boxOf((m) => foot(m, 1, 0.026));
    expect(flat.min.y).toBeGreaterThan(-0.13);
    expect(flat.max.z).toBeGreaterThan(0.3);
    expect(boxOf((m) => foot(m, 1, 0.026, 1)).min.y).toBeLessThan(flat.min.y - 0.02);
  });

  it('has two kinds of hand, the open one longer than the one that holds', () => {
    const [ring, hold] = (['ring', 'hold'] as const).map((k) => boxOf((m) => hand(m, 1, k, 0.026)));
    expect(ring.max.y).toBeGreaterThan(hold.max.y);
  });
});
