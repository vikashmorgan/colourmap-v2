import { describe, expect, it } from 'vitest';
import { DROP_TINTS, dropTint, FALL, rainAmount, SPLASH, splashLift, streak } from './neon-rain';

describe('Chinatown rain (2026-11-30: "make rain more esthetic")', () => {
  it('is mostly silver, some neon and gold, shares summing to one', () => {
    const sum = DROP_TINTS.reduce((a, t) => a + t.share, 0);
    expect(sum).toBeCloseTo(1);
    expect(dropTint(0)).toEqual(DROP_TINTS[0].rgb);
    expect(dropTint(0.999)).toEqual(DROP_TINTS[3].rgb);
    expect(dropTint(1.5)).toEqual(DROP_TINTS[3].rgb);
  });

  it('streaks short when still, longer flat out, and never past the longest', () => {
    const still = streak(0, 0);
    const fast = streak(80, 0);
    const len = (v: number[]) => Math.hypot(v[0], v[1], v[2]);
    expect(still[2]).toBeGreaterThan(0);
    expect(len(fast)).toBeGreaterThan(len(still));
    expect(len(streak(1000, 0))).toBeLessThanOrEqual(FALL.LONGEST + 1e-9);
    // Driving forward, the tail trails ahead of the head (the drop rushes back past you).
    expect(fast[0]).toBeGreaterThan(0);
  });

  it('always rains a little, more in the Rain weather or the storm, never under a roof', () => {
    expect(rainAmount(0, 0, false)).toBeCloseTo(0.7);
    expect(rainAmount(1, 0, false)).toBe(1);
    expect(rainAmount(0, 0.5, false)).toBeCloseTo(0.85);
    expect(rainAmount(1, 1, true)).toBe(0);
  });

  it('flicks a splash up and back down within its life', () => {
    expect(splashLift(-0.1)).toBe(0);
    expect(splashLift(SPLASH.LIFE / 2)).toBeCloseTo(SPLASH.HIGH);
    expect(splashLift(SPLASH.LIFE + 0.01)).toBe(0);
  });
});
