import { describe, expect, it } from 'vitest';
import { HALL, WATER } from './space-canyon-land';
import { DRY, WATER_SHOT, waterShot } from './space-canyon-shot';

describe('the camera over the still water', () => {
  it('is wholly there in the middle of the hall and nowhere outside it', () => {
    expect(waterShot((HALL.from + HALL.to) / 2)).toBe(1);
    expect(waterShot(HALL.from - 60)).toBe(0);
    expect(waterShot(HALL.to + 20)).toBe(0);
    expect(waterShot(0)).toBe(0);
  });

  it('eases in and out: never a jump', () => {
    for (let s = HALL.from - 100; s < HALL.to + 100; s++)
      expect(Math.abs(waterShot(s + 1) - waterShot(s))).toBeLessThan(0.025);
  });

  it('falls back, lower and wider, and stays out of the water', () => {
    expect(WATER_SHOT.back).toBeGreaterThan(0);
    expect(WATER_SHOT.up).toBeLessThan(0);
    expect(WATER_SHOT.fov).toBeGreaterThan(0);
    expect(DRY).toBeGreaterThan(WATER + 1);
  });
});
