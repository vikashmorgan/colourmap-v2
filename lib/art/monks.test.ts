import { describe, expect, it } from 'vitest';
import { REBEL_DEEDS, REBEL_SPOTS } from './faction-towns';
import { candlesOf, inPlace, MONK_RING, MONKS, PRAYER_PLACES } from './monks';
import { RING, ringOf } from './rebel-plan';

describe('where the monks sit', () => {
  it('has several of them, some praying and some resting, not all in one robe', () => {
    expect(MONKS.length).toBeGreaterThanOrEqual(4);
    expect(new Set(MONKS.map((m) => m.how))).toEqual(new Set(['pray', 'rest']));
    expect(new Set(MONKS.map((m) => m.robe)).size).toBeGreaterThan(1);
  });

  it('is within the walls, out of the way of everybody with a place of their own', () => {
    for (const { x, z } of MONKS) {
      expect(ringOf(x, z).r).toBeLessThan(RING.wall - 5);
      for (const o of [...REBEL_DEEDS, ...Object.values(REBEL_SPOTS)])
        expect(Math.hypot(o.x - x, o.z - z)).toBeGreaterThan(MONK_RING + 2);
    }
  });

  it('gives each a ring that touches no other', () => {
    MONKS.forEach((a, i) => {
      for (const b of MONKS.slice(i + 1))
        expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(MONK_RING * 2 + 0.4);
    });
  });

  it('measures a spot from the way the place faces', () => {
    const p = { ...PRAYER_PLACES[0], x: 10, z: 20, yaw: Math.PI / 2 };
    const [ahead, left] = [inPlace(p, [0, 3]), inPlace(p, [2, 0])];
    expect(ahead[0]).toBeCloseTo(13);
    expect(ahead[1]).toBeCloseTo(20);
    expect(left[0]).toBeCloseTo(10);
    expect(left[1]).toBeCloseTo(18);
  });
});

describe('their candles', () => {
  it.each(PRAYER_PLACES)('are as many as asked, always the same ones, at $x', (p) => {
    expect(candlesOf(p)).toHaveLength(p.candles);
    expect(candlesOf(p)).toEqual(candlesOf(p));
  });

  it.each(PRAYER_PLACES)('stand in nobody’s ring, in none of the others, at $x', (p) => {
    const all = candlesOf(p);
    all.forEach((c, i) => {
      for (const { at } of p.monks)
        expect(Math.hypot(c.at[0] - at[0], c.at[1] - at[1])).toBeGreaterThan(MONK_RING);
      for (const o of all.slice(i + 1))
        expect(Math.hypot(c.at[0] - o.at[0], c.at[1] - o.at[1])).toBeGreaterThan(c.r + o.r);
    });
  });

  it('leave the ground before the middle one free, where you stand', () => {
    for (const p of PRAYER_PLACES)
      for (const { at } of candlesOf(p)) expect(Math.abs(at[0]) < 1.5 && at[1] > 1.5).toBe(false);
  });
});
