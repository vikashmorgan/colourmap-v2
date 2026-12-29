import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { PEOPLE, personShape, poised } from './people';

const tall = (g: THREE.BufferGeometry) => {
  g.computeBoundingBox();
  const b = g.boundingBox as THREE.Box3;
  return [b.min.y, b.max.y];
};

describe('the people at the party', () => {
  it('are ten grown men and women, each dressed in their own way', () => {
    expect(PEOPLE).toHaveLength(10);
    expect(PEOPLE.some((p) => p.man) && PEOPLE.some((p) => !p.man)).toBe(true);
    const worn = PEOPLE.map((p) => [p.top, p.topColour, p.below, p.belowColour, p.hair].join());
    expect(new Set(worn).size).toBe(10);
  });

  it('stand on the floor at a grown height, light enough for a phone', () => {
    for (const look of PEOPLE) {
      const g = personShape(look, 'drink', false);
      const [low, high] = tall(g);
      expect(low).toBeGreaterThan(-0.03);
      expect(low).toBeLessThan(0.03);
      expect(high).toBeGreaterThan(1.7);
      expect(high).toBeLessThan(2.05);
      expect((g.index?.count ?? 0) / 3).toBeLessThan(32_000);
      const bone = g.getAttribute('skinIndex');
      const used = new Set(Array.from({ length: bone.count }, (_, i) => bone.getX(i)));
      expect(used.size).toBe(5);
    }
  }, 60_000);

  it('put both hands up to cheer, one to dance', () => {
    const [cheer, dance, drink] = (['cheer', 'dance', 'drink'] as const).map((d) => {
      const p = personShape(PEOPLE[9], d, false).getAttribute('position');
      let [left, right] = [0, 0];
      for (let i = 0; i < p.count; i++) {
        if (p.getX(i) > 0.2) left = Math.max(left, p.getY(i));
        if (p.getX(i) < -0.2) right = Math.max(right, p.getY(i));
      }
      return [left > 1.7, right > 1.7];
    });
    expect([cheer, dance, drink]).toEqual([
      [true, true],
      [true, false],
      [false, false],
    ]);
  });

  it('spread their feet to stretch, and stand on one of them', () => {
    const wide = (['bend', 'tree', 'drink'] as const).map((d) => {
      const p = personShape(PEOPLE.filter((x) => !x.man)[0], d, false).getAttribute('position');
      // What is on the floor, from side to side.
      let low = Number.POSITIVE_INFINITY;
      for (let i = 0; i < p.count; i++) low = Math.min(low, p.getY(i));
      const x = Array.from({ length: p.count }, (_, i) => i)
        .filter((i) => p.getY(i) < low + 0.05)
        .map((i) => p.getX(i));
      return Math.max(...x) - Math.min(...x);
    });
    const [bend, tree, drink] = wide;
    expect(bend).toBeGreaterThan(drink + 0.3);
    expect(tree).toBeLessThan(drink);
  }, 60_000);

  it('puts the weight on one hip, with feet and shoulders where they were', () => {
    const at = new THREE.BufferAttribute(new Float32Array([0, 0.05, 0, 0, 0.93, 0, 0, 1.6, 0]), 3);
    poised(new THREE.BufferGeometry().setAttribute('position', at));
    expect(at.getX(0)).toBeCloseTo(0, 3);
    expect(at.getX(1)).toBeLessThan(-0.02);
    expect(at.getX(2)).toBeCloseTo(0, 2);
  });
});
