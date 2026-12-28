import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { bones } from '@/components/mothership/cowboy';
import { stuffs } from '@/components/mothership/tailor';
import { RIG_LEGS, rigHips } from './rig-legs';
import { RIG_TONES } from './rigs';

const box = (o: THREE.Object3D) => new THREE.Box3().setFromObject(o, true);

describe.each(['heavy', 'thin'] as const)('%s legs', (kind) => {
  it('reach from the hip to a flat sole, each on its own side', () => {
    const b = bones();
    const mats = stuffs(null);
    ([1, -1] as const).forEach((s, i) => {
      RIG_LEGS[kind](b.legs[i], s, mats, RIG_TONES.breaker);
    });
    b.root.updateMatrixWorld(true);
    const [left, right] = b.legs.map((l) => box(l.group));
    expect(left.min.y).toBeCloseTo(right.min.y, 2);
    expect(left.max.y - left.min.y).toBeGreaterThan(0.75);
    expect(left.max.x).toBeCloseTo(-right.min.x, 2);
  });
});

it('hips are as wide as asked, with metal in front or leather over trousers', () => {
  const made = (wide: number, dressed: boolean) => {
    const g = new THREE.Group();
    rigHips(g, stuffs(null), RIG_TONES.diver, wide, dressed);
    return g;
  };
  const wide = (g: THREE.Group) => box(g).max.x;
  expect(wide(made(0.18, false))).toBeGreaterThan(wide(made(0.12, false)));
  const soft = (g: THREE.Group) => g.children.some((o) => /soft/.test(`${o.userData.part}`));
  expect(soft(made(0.15, true))).toBe(true);
  expect(soft(made(0.15, false))).toBe(false);
});
