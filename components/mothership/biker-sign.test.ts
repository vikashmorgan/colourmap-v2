import { describe, expect, it } from 'vitest';
import { DUST_RIDERS } from './biker-sign';

const box = (cuts: typeof DUST_RIDERS) => {
  const all = cuts.flatMap((c) => c.shape);
  const [xs, ys] = [all.map(([x]) => x), all.map(([, y]) => y)];
  return {
    left: Math.min(...xs),
    right: Math.max(...xs),
    low: Math.min(...ys),
    high: Math.max(...ys),
  };
};

describe('the sign of the Dust Riders', () => {
  const [dust, saturn, riders] = [
    DUST_RIDERS.slice(0, 4),
    DUST_RIDERS.slice(4, 7),
    DUST_RIDERS.slice(7),
  ];

  it('is DUST over a Saturn over RIDERS, all as wide as each other', () => {
    expect(riders).toHaveLength(6);
    const [a, b, c] = [dust, saturn, riders].map(box);
    expect(a.low).toBeGreaterThan(b.high);
    expect(b.low).toBeGreaterThan(c.high);
    for (const { left, right } of [a, b, c]) {
      expect(right).toBeCloseTo(-left, 3);
      expect(right).toBeCloseTo(0.165, 2);
    }
  });

  it('has one circle, one ring of its own cloth, and a gap where they meet', () => {
    expect(DUST_RIDERS.filter((c) => c.cloth === 'ring')).toHaveLength(1);
    const [over, under, ring] = saturn;
    expect(ring.cloth).toBe('ring');
    const near = Math.min(
      ...ring.shape.flatMap(([x, y]) =>
        [...over.shape, ...under.shape].map(([u, v]) => Math.hypot(x - u, y - v)),
      ),
    );
    expect(near).toBeGreaterThan(0.004);
    for (const [x, y] of [...over.shape, ...under.shape])
      expect(Math.hypot(x, y)).toBeLessThan(0.0701);
  });

  it('never closes an outline on a doubled point, which would tear the cloth', () => {
    for (const { shape, holes = [] } of DUST_RIDERS)
      for (const path of [shape, ...holes])
        path.forEach(([x, y], i) => {
          const [u, v] = path[(i + 1) % path.length];
          expect(Math.hypot(x - u, y - v)).toBeGreaterThan(1e-5);
        });
  });
});
