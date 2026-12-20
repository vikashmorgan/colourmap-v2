import { describe, expect, it } from 'vitest';
import { siteHit, WRECK_SOLIDS } from './mars';
import {
  DISH,
  DISH_ARRAY_DEFS,
  DISH_ARRAYS,
  dishReach,
  dishSolids,
  dishSpots,
  HULK,
  HULK_DEFS,
  hulkSolids,
  LANDED_HULKS,
  moonOffset,
  REBEL_MOON,
} from './rebel-world';

describe('the first of the Rebel world on Mars', () => {
  it('lays each dish field in rows, a gap apart, within its reach', () => {
    const a = DISH_ARRAY_DEFS[0];
    const spots = dishSpots(a);
    expect(spots).toHaveLength(a.rows * a.cols);
    expect(Math.hypot(spots[1].x - spots[0].x, spots[1].y - spots[0].y)).toBeCloseTo(DISH.gap);
    for (const s of spots)
      expect(Math.hypot(s.x - a.x, s.y - a.y)).toBeLessThanOrEqual(dishReach(a));
    expect(dishSolids(a)).toHaveLength(spots.length);
  });

  it('runs a landed hulk solid down its whole length', () => {
    const h = HULK_DEFS[0];
    const s = hulkSolids(h);
    const ends = [s[0], s[s.length - 1]];
    expect(Math.hypot(ends[1].x - ends[0].x, ends[1].y - ends[0].y)).toBeGreaterThan(HULK.L * 0.9);
    for (const x of s) expect(x.top).toBe(HULK.top - h.sink);
  });

  it('keeps the fields and hulks that stand clear on Mars, and makes them solid', () => {
    expect(DISH_ARRAYS.length).toBeGreaterThan(0);
    expect(LANDED_HULKS.length).toBe(HULK_DEFS.length);
    const foot = dishSpots(DISH_ARRAYS[0])[0];
    expect(siteHit(foot.x, foot.y, 1.2, 0)).not.toBeNull();
    for (const h of LANDED_HULKS) expect(siteHit(h.x, h.y, 1.2, 0)).not.toBeNull();
    expect(WRECK_SOLIDS.length).toBeGreaterThan(0);
  });

  it('hangs the orange moon low and far, inside the view', () => {
    const [x, y, z] = moonOffset();
    const d = Math.hypot(x, z);
    expect(d).toBeCloseTo(REBEL_MOON.dist);
    expect(d + REBEL_MOON.r).toBeLessThan(9000);
    expect(y).toBeLessThan(d / 4);
  });
});
