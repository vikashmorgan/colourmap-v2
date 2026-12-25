import { describe, expect, it } from 'vitest';
import { CAVE_DEEP, caveWide, DEEP_LAKE, LEDGES } from './jungle-land';
import { BOWLS, LIFTS, MINE_HOUSES, RAMS, STACKS, TRIP, wagonAt } from './jungle-mine';

describe('the town and works in the great mine', () => {
  it('keeps every house on a ledge, inside the rock', () => {
    expect(MINE_HOUSES.length).toBeGreaterThan(1000);
    for (const h of MINE_HOUSES) {
      const r = Math.hypot(h.x, h.z);
      const l = LEDGES.find((k) => h.y >= k.y - 0.01 && h.y < k.y + 60);
      expect(l).toBeDefined();
      if (l) {
        expect(r).toBeGreaterThan(l.edge);
        expect(r).toBeLessThan(l.wall + 40);
      }
    }
  });

  it('runs its lifts from the lip to the bank, clear of the walls', () => {
    expect(LIFTS).toHaveLength(6);
    for (const l of LIFTS) {
      expect(l.top[1]).toBeGreaterThan(0);
      expect(l.foot[1]).toBeGreaterThan(-CAVE_DEEP);
      for (let u = 0; u <= 1; u += 0.05) {
        const y = l.top[1] + (l.foot[1] - l.top[1]) * u;
        const r =
          Math.hypot(l.top[0], l.top[2]) +
          (Math.hypot(l.foot[0], l.foot[2]) - Math.hypot(l.top[0], l.top[2])) * u;
        expect(r).toBeLessThan(caveWide(y));
      }
    }
  });

  it('sends a wagon down, waits, and brings it back, without a jump', () => {
    let last = wagonAt(0, 0);
    let [low, high] = [1, 0];
    for (let t = 0; t < TRIP * 4; t += 0.1) {
      const u = wagonAt(t, 0);
      expect(Math.abs(u - last)).toBeLessThan(0.02);
      [low, high, last] = [Math.min(low, u), Math.max(high, u), u];
    }
    expect(low).toBe(0);
    expect(high).toBe(1);
    expect(wagonAt(0.5, 0)).toBeCloseTo(wagonAt(0.5 + TRIP * 2, 0), 5);
  });

  it('rings the lake with fires, on the bank and not in the red', () => {
    expect(BOWLS).toHaveLength(12);
    for (const b of BOWLS) expect(Math.hypot(b.x, b.z)).toBeGreaterThan(DEEP_LAKE);
    expect(STACKS).toHaveLength(6);
    expect(RAMS).toHaveLength(6);
  });
});
