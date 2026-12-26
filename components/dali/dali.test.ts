import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { STRIDE } from '@/lib/art/dali-stroll';
import { buildDali } from './dali';
import { SWORD } from './sword';

const box = (o: THREE.Object3D) => {
  o.updateMatrixWorld(true);
  return new THREE.Box3().setFromObject(o, true);
};

describe('Dalí', () => {
  const dali = buildDali(null, false);

  it('stands on the ground, as tall as a man', () => {
    dali.update(1, { phase: 0, walk: 0 });
    const b = box(dali.group);
    expect(Math.abs(b.min.y)).toBeLessThan(0.04);
    expect(b.max.y).toBeGreaterThan(1.75);
    expect(b.max.y).toBeLessThan(2.2);
  });

  it('strides without sinking into the ground, at any moment of a step', () => {
    for (let i = 0; i < 12; i++) {
      dali.update(i * 0.1, { phase: i / 12, walk: 1 });
      const b = box(dali.group);
      expect(b.min.y).toBeGreaterThan(-0.06);
      expect(b.max.z - b.min.z).toBeGreaterThan(STRIDE * 0.6);
    }
    expect(dali.hand.x).toBeGreaterThan(0.2);
  });

  it('points his sword where he is told, and keeps hold of it', () => {
    const tip = [0.1, 1.9, 1.5] as const;
    const from = new THREE.Vector3(-0.2, 1.5, 0.45);
    const way = new THREE.Vector3(...tip).sub(from).normalize();
    const end = from.clone().addScaledVector(way, SWORD);
    dali.update(0, { phase: 0, walk: 0, sword: { hand: from.toArray(), tip: end.toArray() } });
    expect(box(dali.group).max.z).toBeGreaterThan(end.z - 0.03);
  });

  it('goes up into a saddle: feet out to the sides, sword in hand, coat over the back', () => {
    dali.update(0, { phase: 0, walk: 0 });
    const stood = box(dali.group);
    dali.update(0, {
      phase: 0,
      walk: 1,
      up: 1,
      sword: { hand: [-0.3, 1.3, 0.3], tip: [-0.3, 1.8, 1.3] },
    });
    // Only what shows: his resting hands are put away.
    const rides = new THREE.Box3();
    dali.group.updateMatrixWorld(true);
    dali.group.traverse((o) => {
      if (o instanceof THREE.Mesh && o.visible) rides.union(box(o));
    });
    expect(rides.min.y).toBeGreaterThan(stood.min.y + 0.2);
    expect(rides.max.x - rides.min.x).toBeGreaterThan(1.2);
    expect(Math.abs(rides.max.y - stood.max.y)).toBeLessThan(0.1);
  });

  it('sits: his coat and cane put away, his feet where they are put', () => {
    const shown = () => {
      let n = 0;
      dali.group.traverse((o) => {
        if (o instanceof THREE.Mesh && o.visible) n++;
      });
      return n;
    };
    dali.update(0, { phase: 0, walk: 0 });
    const standing = shown();
    dali.update(0, {
      phase: 0,
      walk: 0,
      sit: {
        hip: [0, 1, 0],
        feet: [
          [-0.2, 0.45, 0.6],
          [0.2, 0.45, 0.6],
        ],
        hands: [
          [
            [-0.3, 1.3, 0.4],
            [0, 0, 0],
          ],
          [
            [0.3, 1.3, 0.4],
            [0, 0, 0],
          ],
        ],
      },
    });
    expect(shown()).toBeLessThan(standing);
    dali.update(0, { phase: 0, walk: 0 });
    expect(shown()).toBe(standing);
    dali.dispose();
  });
});
