import { describe, expect, it } from 'vitest';
import {
  GREEN_LONG,
  greenAt,
  hourAt,
  MARS_DAY,
  MARS_DAY_LONG,
  MOON_UP,
  nightAt,
  SUN_UP,
} from './mars-night';

const NIGHTFALL = MARS_DAY.day + MARS_DAY.sunset;
const MIDNIGHT = NIGHTFALL + MARS_DAY.night / 2;

describe('the Mars day', () => {
  it('goes from day through sunset to night and back, and starts over', () => {
    expect(nightAt(0)).toBe(0);
    expect(nightAt(MARS_DAY.day - 1)).toBe(0);
    expect(nightAt(MARS_DAY.day + MARS_DAY.sunset / 2)).toBeCloseTo(0.5);
    expect(nightAt(MIDNIGHT)).toBe(1);
    expect(nightAt(MARS_DAY_LONG - MARS_DAY.dawn / 2)).toBeCloseTo(0.5);
    expect(nightAt(MARS_DAY_LONG * 90_000 + 5)).toBe(0);
    expect(nightAt(MIDNIGHT - MARS_DAY_LONG)).toBe(1);
  });

  it('never jumps', () => {
    for (let t = 0; t < MARS_DAY_LONG; t++) {
      expect(Math.abs(nightAt(t + 1) - nightAt(t))).toBeLessThan(0.01);
      expect(Math.abs(greenAt(t + 1) - greenAt(t))).toBeLessThan(0.2);
    }
  });

  it('sets the sun before the moon comes up in its place', () => {
    expect(hourAt(0)).toMatchObject({ night: 0, dusk: 0, up: SUN_UP, moon: false });
    expect(hourAt(1)).toMatchObject({ night: 1, dusk: 0, moon: true });
    expect(hourAt(1).up).toBeCloseTo(MOON_UP);
    // They change places under the ground.
    expect(hourAt(0.62).up).toBeLessThan(0);
    expect(hourAt(0.63).up).toBeLessThan(0);
    expect(hourAt(0.4).dusk).toBeGreaterThan(0.95);
  });

  it('lights up green once, at the heart of the night, for about a minute', () => {
    expect(greenAt(MIDNIGHT)).toBe(1);
    let lit = 0;
    for (let t = 0; t < MARS_DAY_LONG; t++) {
      if (greenAt(t) <= 0) continue;
      lit++;
      expect(nightAt(t)).toBe(1);
    }
    expect(lit).toBeGreaterThan(GREEN_LONG - 3);
    expect(lit).toBeLessThanOrEqual(GREEN_LONG);
  });
});
