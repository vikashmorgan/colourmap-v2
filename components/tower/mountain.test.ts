import { describe, expect, it } from 'vitest';
import { PEAK } from '@/lib/art/radio-tower';
import { mountain } from './mountain';

describe('the radio mountain, drawn', () => {
  it('stands at its place, as high as its plan, with nothing broken in it', () => {
    const m = mountain({ round: 90, rings: 40 });
    expect(m.position.x).toBe(PEAK.x);
    const { position, aBake } = m.geometry.attributes;
    let high = 0;
    for (let i = 0; i < position.count; i++) {
      high = Math.max(high, position.getY(i));
      expect(Number.isFinite(position.getX(i) + position.getY(i) + position.getZ(i))).toBe(true);
      expect(aBake.getY(i)).toBeGreaterThanOrEqual(0);
      expect(aBake.getY(i)).toBeLessThanOrEqual(1);
    }
    expect(high).toBeGreaterThan(PEAK.high - 1);
    expect(high).toBeLessThan(PEAK.high + 12);
  });
});
