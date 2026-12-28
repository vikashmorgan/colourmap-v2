import { expect, it } from 'vitest';
import { BOWLS, LOW_STEPS, SEATS, WAY } from './miners-pit';
import { HOMES, haunts, pitFloor, pitHold, RING } from './small-dwellers';

it('gives each dweller its own stretch of the steps, clear of the fight, the seats and the ways', () => {
  for (const i of HOMES.keys())
    for (const [x, z] of haunts(i)) {
      const r = Math.hypot(x, z);
      expect(r).toBeGreaterThanOrEqual(RING.from - 1e-6);
      expect(r).toBeLessThan(SEATS.from);
      expect(Math.abs(x)).toBeGreaterThan(WAY);
      expect(pitFloor(x, z)).toBeGreaterThan(0);
    }
});

it('knows how high the steps are, and that the ways are cut through them', () => {
  expect(pitFloor(5, 5)).toBe(0);
  expect(pitFloor(17, 0)).toBe(LOW_STEPS[0].y);
  expect(pitFloor(20, 0)).toBe(LOW_STEPS[1].y);
  expect(pitFloor(1, -20)).toBe(0);
});

it('keeps out of the fires', () => {
  const [[x, z]] = BOWLS;
  for (const at of [
    [x, z],
    [x + 0.2, z - 0.1],
  ] as [number, number][]) {
    const [a, b] = pitHold(at);
    expect(Math.hypot(a - x, b - z)).toBeCloseTo(1.3);
  }
  expect(pitHold([0, 0])).toEqual([0, 0]);
});
