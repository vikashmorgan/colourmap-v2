import { describe, expect, it } from 'vitest';
import type { Vec3 } from './space';
import {
  hiddenBy,
  SUNSET_DARK,
  SUNSET_EVERY,
  SUNSET_GO,
  sunsetAt,
  sunToward,
} from './space-sunset';

const HOME: Vec3 = [1, 0, 0];
const PLANET: Vec3 = [0, 0, 1];
const START = SUNSET_EVERY - 2 * SUNSET_GO - SUNSET_DARK;

describe('the sun setting behind the planet', () => {
  it('leaves you in full light when you arrive, sets, waits and comes back', () => {
    expect(sunsetAt(0)).toBe(0);
    expect(sunsetAt(START)).toBe(0);
    expect(sunsetAt(START + SUNSET_GO / 2)).toBeCloseTo(0.5);
    expect(sunsetAt(START + SUNSET_GO + SUNSET_DARK / 2)).toBe(1);
    expect(sunsetAt(START + SUNSET_GO * 1.5 + SUNSET_DARK)).toBeCloseTo(0.5);
    expect(sunsetAt(SUNSET_EVERY)).toBe(0);
  });

  it('goes round the sky, never through it', () => {
    expect(sunToward(HOME, PLANET, 0)).toEqual(HOME);
    const half = sunToward(HOME, PLANET, 0.5);
    expect(Math.hypot(...half)).toBeCloseTo(1);
    expect(half[0]).toBeCloseTo(half[2]);
    expect(sunToward(HOME, PLANET, 1)[2]).toBeCloseTo(1);
    expect(sunToward(HOME, HOME, 0.4)).toEqual(HOME);
  });

  it('is hidden only once it is behind the planet', () => {
    expect(hiddenBy(HOME, PLANET, 0.18)).toBe(0);
    expect(hiddenBy(PLANET, PLANET, 0.18)).toBe(1);
  });
});
