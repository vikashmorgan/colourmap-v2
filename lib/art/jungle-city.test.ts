import { describe, expect, it } from 'vitest';
import {
  BRIDGES,
  citySolids,
  HOUSES,
  onBridge,
  ROCKS,
  rockSide,
  rockY,
  SPILLS,
  shapeFor,
  square,
} from './jungle-city';
import { CITY, jungleLand } from './jungle-land';
import { insideSolid } from './mars-city';

describe('the city of flying rocks', () => {
  it('is a great rock with six and then twelve round it, none touching the ground or another', () => {
    expect([0, 1, 2].map((k) => ROCKS.filter((p) => p.ring === k).length)).toEqual([1, 6, 12]);
    for (const p of ROCKS) {
      expect(p.top - p.deep).toBeGreaterThan(jungleLand(p.x, p.z) + 10);
      for (const q of ROCKS)
        if (q !== p) expect(Math.hypot(p.x - q.x, p.z - q.z)).toBeGreaterThan((p.r + q.r) * 0.9);
    }
  });

  it('mirrors left and right, and climbs away from the lake', () => {
    for (const p of ROCKS)
      expect(
        ROCKS.some(
          (q) => Math.abs(q.x - p.x) < 1 && Math.abs(q.z + p.z) < 1 && Math.abs(q.top - p.top) < 1,
        ),
      ).toBe(true);
    const six = ROCKS.filter((p) => p.ring === 1).sort((a, b) => b.x - a.x);
    expect(six[5].top).toBeGreaterThan(six[0].top + 200);
  });

  it('narrows every rock to a root below', () => {
    for (const p of ROCKS) {
      expect(rockSide(p, 0.05, 1)).toBeLessThan(rockSide(p, 0.9, 1) * 0.6);
      expect(rockY(p, 1)).toBe(p.top);
      expect(rockY(p, 0)).toBe(p.top - p.deep);
    }
  });

  it('builds on many levels, and leaves the middle of each top open', () => {
    expect(HOUSES.length).toBeGreaterThan(2500);
    const big = ROCKS[0];
    const on = HOUSES.filter((h) => Math.hypot(h.x - big.x, h.z - big.z) < big.r * 1.1);
    expect(Math.min(...on.map((h) => h.y))).toBeLessThan(big.top - 60);
    expect(Math.max(...on.map((h) => h.y))).toBeGreaterThan(big.top + 20);
    for (const h of on)
      if (h.y >= big.top - 1)
        expect(Math.hypot(h.x - big.x, h.z - big.z)).toBeGreaterThan(square(big) * 0.9);
  });

  it('picks mostly cubes, and gold domes only rarely', () => {
    for (const straight of [true, false]) {
      const kinds = Array.from({ length: 1000 }, (_, i) => shapeFor(i / 1000, straight));
      expect(kinds.filter((k) => k < 3).length).toBeGreaterThan(600);
      const gold = kinds.filter((k) => k === 5).length;
      expect(gold).toBeGreaterThan(0);
      expect(gold).toBeLessThan(40);
    }
  });
});

describe('its bridges and falls', () => {
  it('starts and ends every bridge on the top of a rock, well inside its edge', () => {
    expect(BRIDGES).toHaveLength(36);
    for (const b of BRIDGES)
      for (const end of [b.from, b.to]) {
        const p = ROCKS.find((q) => Math.hypot(q.x - end[0], q.z - end[2]) < q.r * 1.3);
        expect(p).toBeDefined();
        if (!p) continue;
        const way = Math.atan2(end[2] - p.z, end[0] - p.x);
        expect(Math.hypot(end[0] - p.x, end[2] - p.z)).toBeLessThan(rockSide(p, 0.96, way));
        expect(Math.abs(end[1] - p.top)).toBeLessThan(1);
      }
  });

  it('reaches every rock from the great one, and arches on the way', () => {
    const at = (v: readonly number[]) =>
      ROCKS.reduce(
        (best, p, i) =>
          Math.hypot(p.x - v[0], p.z - v[2]) <
          Math.hypot(ROCKS[best].x - v[0], ROCKS[best].z - v[2])
            ? i
            : best,
        0,
      );
    const seen = new Set([0]);
    for (let k = 0; k < 4; k++)
      for (const b of BRIDGES) {
        const [i, j] = [at(b.from), at(b.to)];
        if (seen.has(i) || seen.has(j)) seen.add(i).add(j);
      }
    expect(seen.size).toBe(ROCKS.length);
    const b = BRIDGES[0];
    expect(onBridge(b, 0)).toEqual(b.from);
    expect(onBridge(b, 0.5)[1]).toBeCloseTo((b.from[1] + b.to[1]) / 2 + b.rise);
  });

  it('spills the red from the edges, toward the pool under the city', () => {
    expect(SPILLS).toHaveLength(10);
    for (const s of SPILLS)
      expect(Math.hypot(s.at[0] - CITY.x, s.at[2] - CITY.z)).toBeLessThan(400);
  });

  it('is solid where the rocks hang, with air between them', () => {
    const solids = citySolids(0);
    const p = ROCKS[0];
    expect(solids.some((s) => insideSolid(s, [p.x, p.top - 60, p.z]))).toBe(true);
    expect(solids.some((s) => insideSolid(s, [p.x, 30, p.z]))).toBe(false);
  });
});
