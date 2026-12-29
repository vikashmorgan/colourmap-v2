import { describe, expect, it } from 'vitest';
import { DESK, PIT, sand } from '@/lib/art/communist-insides';
import { SATURN } from './saturn';

describe('the pit under the rocket', () => {
  it('has sand deep in the mouth, and none under Saturn', () => {
    expect(sand(3, 9)).toBeGreaterThan(0.5);
    expect(sand(0, 0)).toBeLessThan(0);
    expect(sand(SATURN.foot, 0)).toBeLessThan(0);
  });

  it('keeps the rings of Saturn under the engines and over the heads', () => {
    const drop = SATURN.r * 2.31 * Math.sin(Math.hypot(SATURN.tilt[0], SATURN.tilt[2]));
    expect(SATURN.y + drop).toBeLessThan(PIT.high - 3.15);
    expect(SATURN.y - drop).toBeGreaterThan(1.7);
  });

  it('stands the desks side by side, none in the mouth', () => {
    const a = [...DESK.a].sort((p, q) => p - q);
    for (let i = 1; i < a.length; i++)
      expect(2 * DESK.r * Math.sin((a[i] - a[i - 1]) / 2)).toBeGreaterThan(DESK.wide);
    expect(Math.abs(a[a.length - 1])).toBeGreaterThan(Math.asin(PIT.mouth / PIT.r));
  });
});
