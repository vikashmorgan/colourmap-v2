import { describe, expect, it } from 'vitest';
import { canyonEdge, canyonHalf, canyonProfile, FURNACES, onCanyon } from './space-canyon-land';
import {
  CANYON_FIRES,
  CANYON_MOUTHS,
  CROSSINGS,
  crossingLines,
  FURNACE_AT,
  LINES,
  linePoints,
} from './space-canyon-pipes';

describe('the pipelines of the canyon', () => {
  it('cross the way high over it, and never level', () => {
    expect(CROSSINGS).toHaveLength(7);
    for (const c of CROSSINGS) {
      expect(Math.abs(c.right - c.left)).toBeGreaterThan(4);
      const over = crossingLines(c)
        .flat()
        .map(([x, y, z]) => ({ y, ...onCanyon(x, z) }))
        .filter((p) => Math.abs(p.off) < canyonHalf(p.s));
      expect(over.length).toBeGreaterThan(1);
      for (const p of over) expect(p.y - c.r - canyonProfile(p.s, p.off)).toBeGreaterThan(20);
    }
  });

  it('are whole, or broken off with a hole between the ends', () => {
    for (const c of CROSSINGS) {
      const lines = crossingLines(c);
      expect(lines).toHaveLength(c.broken ? 2 : 1);
      if (!c.broken) continue;
      const [a, b] = [lines[0][lines[0].length - 1], lines[1][0]];
      expect(Math.hypot(a[0] - b[0], a[2] - b[2])).toBeGreaterThan(20);
    }
    expect(CROSSINGS.filter((c) => c.broken)).toHaveLength(2);
  });

  it('run along the walls beside the way, up off the sand, their ends in it', () => {
    for (const l of LINES) {
      const pts = linePoints(l).map(([x, y, z]) => ({ y, ...onCanyon(x, z) }));
      for (const p of pts) expect(Math.abs(p.off)).toBeGreaterThan(canyonEdge(p.s) + 2);
      const over = pts.map((p) => p.y - canyonProfile(p.s, p.off));
      expect(over[0]).toBeLessThan(-l.r);
      expect(over[over.length - 1]).toBeLessThan(-l.r);
      expect(Math.max(...over)).toBeGreaterThan(l.r + 8);
    }
  });
});

describe('the fire of the canyon', () => {
  it('stands in pairs at the edge of the way, on the sand', () => {
    expect(CANYON_MOUTHS.length % 2).toBe(0);
    for (const m of CANYON_MOUTHS) {
      const { s, off } = onCanyon(m.x, m.z);
      expect(Math.sign(off)).toBe(m.side);
      expect(Math.abs(off)).toBeGreaterThan(canyonHalf(s) + 3);
      expect(m.y).toBeCloseTo(canyonProfile(s, off), 0);
    }
    expect(CANYON_FIRES.gates).toEqual([]);
  });

  it('has three furnaces in their bay, none the size of another', () => {
    for (const f of FURNACE_AT) {
      expect(f.s).toBeGreaterThan(FURNACES.from);
      expect(f.s).toBeLessThan(FURNACES.to);
    }
    expect(new Set(FURNACE_AT.map((f) => f.size)).size).toBe(3);
  });
});
