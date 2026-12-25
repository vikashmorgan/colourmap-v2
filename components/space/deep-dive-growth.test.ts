import type { BufferGeometry } from 'three';
import { describe, expect, it } from 'vitest';
import {
  across,
  broadLeaf,
  cap,
  crystal,
  dice,
  fern,
  grass,
  hanging,
  ink,
  rock,
} from './deep-dive-growth';

const box = (g: BufferGeometry) => {
  g.computeBoundingBox();
  if (!g.boundingBox) throw new Error('empty shape');
  return g.boundingBox;
};
const glow = (g: BufferGeometry) => {
  let most = 0;
  for (let i = 0; i < g.attributes.aLife.count; i++)
    most = Math.max(most, g.attributes.aLife.getX(i));
  return most;
};

describe('what grows in the shaft', () => {
  it('has colour, light and sway baked into every point, and no broken ones', () => {
    for (const make of [fern, broadLeaf, grass, rock, crystal, cap, hanging, across]) {
      const g = make();
      const n = g.attributes.position.count;
      expect(n).toBeGreaterThan(20);
      expect(g.attributes.aTint.count).toBe(n);
      expect(g.attributes.aLife.count).toBe(n);
      expect(g.attributes.normal.count).toBe(n);
      expect(Array.from(g.attributes.position.array).every(Number.isFinite)).toBe(true);
    }
  });

  it('grows up toward you from the ledge, and hangs down from its lip', () => {
    for (const make of [fern, broadLeaf, grass, crystal, cap]) {
      const b = box(make());
      expect(b.max.y).toBeGreaterThan(1.5);
      expect(b.max.y).toBeGreaterThan(-b.min.y);
    }
    expect(box(hanging()).min.y).toBeLessThan(-14);
  });

  it('reaches from wall to wall with the great roots', () => {
    const b = box(across());
    expect(b.max.x - b.min.x).toBeGreaterThan(80);
  });

  it('lights crystals and caps from inside, not leaves or rock', () => {
    for (const make of [crystal, cap]) expect(glow(make())).toBeGreaterThan(0.5);
    for (const make of [fern, rock]) expect(glow(make())).toBe(0);
  });

  it('rolls the same numbers every time, and keeps colours as written', () => {
    expect(dice(5)()).toBe(dice(5)());
    expect(ink('#ff0080').b).toBeCloseTo(128 / 255);
  });
});
