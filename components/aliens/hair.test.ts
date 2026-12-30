import type * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { egg } from '@/components/dali/solids';
import { Clay, F } from './flesh';
import { antennas, ears, fins, pineapple, quiff, roots, veil } from './hair';

const skull = egg([0, 0.034, -0.014], [0.09, 0.09, 0.09]);
const grown = (grow: (c: Clay) => void) => {
  const c = new Clay(0.3);
  grow(c);
  const g = c.done();
  g.computeBoundingBox();
  return { g, box: g.boundingBox as THREE.Box3 };
};
const rings = (g: THREE.BufferGeometry) => {
  const { aLook, position } = g.attributes;
  let n = 0;
  for (let i = 0; i < position.count; i++) if (aLook.getX(i) === F.gold) n++;
  return n;
};
const COLS: [string, string, string] = ['#17357e', '#7a5cc8', '#a99be6'];

describe('what grows on their heads', () => {
  it('combs the quiff back and stands the pineapple up', () => {
    const back = grown((c) => quiff(c, skull, COLS)).box;
    const up = grown((c) => pineapple(c, skull, COLS)).box;
    expect(back.min.z).toBeLessThan(-0.2);
    expect(up.max.y).toBeGreaterThan(back.max.y);
    expect(up.max.y).toBeGreaterThan(0.3);
  });

  it('lets roots and veils fall behind the face, never over it', () => {
    for (const { box } of [
      grown((c) => roots(c, skull, ['#7a2620', '#e8a04a'])),
      grown((c) => veil(c, skull, COLS)),
    ]) {
      expect(box.min.y).toBeLessThan(-0.05);
      expect(box.max.z).toBeLessThan(0.075);
    }
  });

  it('grows the same hair every time', () => {
    const [a, b] = [1, 2].map(() => grown((c) => roots(c, skull, ['#7a2620', '#e8a04a'])).box);
    expect(a.equals(b)).toBe(true);
  });

  it('hangs as many gold rings as it is told, in fins and ears', () => {
    const one = rings(grown((c) => fins(c, COLS, 1)).g);
    expect(one).toBeGreaterThan(0);
    expect(rings(grown((c) => fins(c, COLS)).g)).toBe(0);
    expect(rings(grown((c) => ears(c, 'dog', COLS, 1)).g)).toBe(one);
    expect(rings(grown((c) => ears(c, 'goblin', COLS, 2)).g)).toBe(one * 2);
  });

  it('has ears on both sides, alike', () => {
    const { box } = grown((c) => ears(c, 'goblin', COLS));
    expect(box.min.x).toBeCloseTo(-box.max.x, 5);
    expect(box.max.x).toBeGreaterThan(0.2);
  });

  it('ends an antenna in a ball or a lamp', () => {
    const kinds = (lamp: boolean) => {
      const { g } = grown((c) =>
        antennas(c, skull, [{ az: 0.5, el: 1, high: 0.12, out: 0.05 }], ['#4aa0d4', '#2a5fae'], {
          colour: '#ffc266',
          lamp,
        }),
      );
      return g.attributes.aLook.getX(g.attributes.aLook.count - 1);
    };
    expect(kinds(true)).toBe(F.lamp);
    expect(kinds(false)).toBe(F.wet);
  });
});
