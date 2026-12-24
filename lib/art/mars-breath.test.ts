import { describe, expect, it } from 'vitest';
import { BREATH_GLSL, BREATH_IN, BREATH_RATE, breath, DEEP_EVERY } from './mars-breath';

const ONE = 1 / BREATH_RATE;

describe('the breath of Mars', () => {
  it('is empty between breaths and fullest once in each', () => {
    for (let k = 0; k < 6; k++) {
      expect(breath(k * ONE + 1e-6)).toBeCloseTo(0, 4);
      const top = breath((k + BREATH_IN) * ONE);
      for (let i = 0; i < 20; i++)
        expect(breath((k + i / 20) * ONE)).toBeLessThanOrEqual(top + 1e-9);
    }
  });

  it('never jumps', () => {
    for (let t = 0; t < ONE * 9; t += 0.02)
      expect(Math.abs(breath(t + 0.02) - breath(t))).toBeLessThan(0.03);
  });

  it('is drawn in quicker than it is let out', () => {
    expect(BREATH_IN).toBeLessThan(0.5);
  });

  it('takes a deep one every few breaths, and none is flat', () => {
    const tops = Array.from({ length: DEEP_EVERY }, (_, k) => breath((k + BREATH_IN) * ONE));
    expect(tops[0]).toBeCloseTo(1, 5);
    for (const top of tops.slice(1)) {
      expect(top).toBeLessThan(0.95);
      expect(top).toBeGreaterThan(0.5);
    }
  });

  it('comes later further off, but is the same breath', () => {
    expect(breath(10, 3)).toBeCloseTo(breath(7), 9);
    expect(BREATH_GLSL).toContain('float marsBreath(float t, float lag)');
  });
});
