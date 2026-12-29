import { describe, expect, it } from 'vitest';
import { feel } from './feel';

const over = (level: number, key: 'lift' | 'sway' | 'turn' | 'dip' | 'tap') => {
  const all = Array.from({ length: 800 }, (_, i) => feel(i * 0.05, level)[key]);
  return { low: Math.min(...all), high: Math.max(...all) };
};

describe('how a musician feels it', () => {
  it('stays inside what a body can do, also when it is too loud', () => {
    for (const level of [0, 0.5, 1, 3]) {
      for (const key of ['lift', 'sway', 'turn'] as const) {
        expect(over(level, key).low).toBeGreaterThanOrEqual(-1);
        expect(over(level, key).high).toBeLessThanOrEqual(1);
      }
      for (const key of ['dip', 'tap'] as const) {
        expect(over(level, key).low).toBeGreaterThanOrEqual(0);
        expect(over(level, key).high).toBeLessThanOrEqual(1);
      }
    }
  });

  it('moves more the louder it is', () => {
    const range = (level: number) => {
      const { low, high } = over(level, 'lift');
      return high - low;
    };
    expect(range(1)).toBeGreaterThan(range(0) * 2);
  });

  it('keeps time with the foot, once a beat', () => {
    expect(feel(0, 1).tap).toBeCloseTo(1);
    expect(feel(0.5, 1).tap).toBeCloseTo(0);
    expect(feel(0.6, 1, 0.6).tap).toBeCloseTo(1);
  });

  it('leaves the horn in his mouth and the hand on the strings', () => {
    expect(feel(3, 1)).toMatchObject({ rest: 0, swing: 0 });
  });
});
