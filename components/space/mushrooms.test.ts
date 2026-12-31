import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { family, type Mushroom, mushrooms } from './mushrooms';

const box = (m: THREE.Mesh) => new THREE.Box3().setFromObject(m);
const one: Mushroom = { at: [2, 1, -3], high: 2, wide: 0.8, seed: 3 };

describe('mushrooms that look grown', () => {
  it('are one mesh, however many, with every number of it real', () => {
    const m = mushrooms([one, ...family([5, 0, 0], 3, 1, 2)], null, true);
    const { position, normal, color, aGrow } = m.geometry.attributes;
    for (const a of [position, normal, color, aGrow]) {
      expect(a.count).toBe(position.count);
      expect([...a.array].every(Number.isFinite)).toBe(true);
    }
  });

  it('come out of the ground where they are told, and are as high as they are told', () => {
    const { min, max } = box(mushrooms([one], null, true));
    expect(min.y).toBeGreaterThan(0.85);
    expect(min.y).toBeLessThan(1.02);
    expect(max.y).toBeGreaterThan(1 + one.high);
    expect(max.y).toBeLessThan(1 + one.high + one.wide * 1.3);
    expect(Math.abs((min.x + max.x) / 2 - 2)).toBeLessThan(0.6);
  });

  it('grow flatter with age', () => {
    const top = (age: number) => box(mushrooms([{ ...one, age, lean: 0 }], null, true)).max.y;
    expect(top(1)).toBeLessThan(top(0) - 0.2);
  });

  it('have no iron in them, and light only where it is asked for', () => {
    const light = (glow: number) => {
      const m = mushrooms([{ ...one, glow }], null, true);
      expect((m.material as THREE.MeshStandardMaterial).metalness).toBe(0);
      const a = m.geometry.attributes.aGrow;
      return Math.max(...Array.from({ length: a.count }, (_, i) => a.getW(i)));
    };
    expect(light(0)).toBe(0);
    expect(light(1)).toBeGreaterThan(0.8);
  });

  it('are drawn lighter for a phone', () => {
    const size = (fine: boolean) =>
      mushrooms(family([0, 0, 0], 3, 1, 1), null, fine).geometry.index?.count ?? 0;
    expect(size(false)).toBeLessThan(size(true) * 0.7);
  });

  it('come up in families, the young ones small and near the old one', () => {
    for (let nr = 0; nr < 6; nr++) {
      const [old, ...young] = family([1, 0, 1], 3, 1, nr);
      expect(young.length).toBeGreaterThan(1);
      for (const y of young) {
        expect(y.high).toBeLessThan(old.high * 0.5);
        expect(Math.hypot(y.at[0] - 1, y.at[2] - 1)).toBeLessThan(1);
      }
    }
  });
});
