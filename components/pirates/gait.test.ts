import { describe, expect, it } from 'vitest';
import { STRIDE, step } from './gait';

describe('a step', () => {
  it('stays where it was put while it carries him, so the foot goes back as fast as he goes on', () => {
    const [a, b] = [step(0.2, 1), step(0.4, 1)];
    expect(a.down && b.down).toBe(true);
    expect(a.at.z - b.at.z).toBeCloseTo(0.2 * STRIDE, 5);
    expect(a.at.x).toBe(b.at.x);
  });

  it('lifts the foot forward again, and joins without a jump', () => {
    const up = step(0.8, -1);
    expect(up.down).toBe(false);
    expect(up.at.y).toBeGreaterThan(step(0.3, -1).at.y + 0.03);
    for (const p of [0, 0.62, 1])
      expect(step(p - 1e-5, 1).at.distanceTo(step(p + 1e-5, 1).at)).toBeLessThan(0.002);
  });

  it('keeps each foot on its own side', () => {
    expect(step(0.1, 1).at.x).toBeCloseTo(-step(0.1, -1).at.x);
  });
});
