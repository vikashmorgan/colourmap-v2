import { describe, expect, it } from 'vitest';
import {
  fromHull,
  hullFrame,
  inTrench,
  TRENCH,
  TRENCH_GUNS,
  trenchGuns,
  ventOf,
  wallScrape,
} from './space-trench';

const m = { pos: [100, 20, 3000] as [number, number, number], yaw: Math.PI, half: 1000 };
const inside = () => fromHull(m, -0.4 * m.half, 0, 0.12 * m.half);

describe('the trench', () => {
  it('turns points into the hull frame and back', () => {
    const p = fromHull(m, 250, -30, 40);
    const f = hullFrame(m, p);
    expect(f.along).toBeCloseTo(250);
    expect(f.across).toBeCloseTo(-30);
    expect(f.up).toBeCloseTo(40);
  });

  it('knows inside the channel from above it, beside it or past its ends', () => {
    expect(inTrench(m, inside())).toBe(true);
    expect(inTrench(m, fromHull(m, -0.4 * m.half, 0, 0.3 * m.half))).toBe(false);
    expect(inTrench(m, fromHull(m, -0.4 * m.half, 0.05 * m.half, 0.12 * m.half))).toBe(false);
    expect(inTrench(m, fromHull(m, 0.3 * m.half, 0, 0.12 * m.half))).toBe(false);
    expect(inTrench(m, fromHull(m, -0.95 * m.half, 0, 0.12 * m.half))).toBe(false);
  });

  it('puts a ship back in when it slips into a wall, and leaves others alone', () => {
    const w = TRENCH.half * m.half;
    const out = wallScrape(m, fromHull(m, -0.4 * m.half, w + 4, 0.12 * m.half));
    expect(out).not.toBeNull();
    expect(inTrench(m, out as [number, number, number])).toBe(true);
    expect(wallScrape(m, inside())).toBeNull();
    expect(wallScrape(m, fromHull(m, -0.4 * m.half, w + 4, 0.3 * m.half))).toBeNull();
  });

  it('puts the vents at the stern end, inside the channel, and guns along both lips', () => {
    const v = hullFrame(m, ventOf(m));
    expect(v.along).toBeLessThan(TRENCH.z1 * m.half + 40);
    expect(inTrench(m, ventOf(m))).toBe(true);
    const guns = trenchGuns(m);
    expect(guns).toHaveLength(TRENCH_GUNS);
    const sides = new Set(guns.map((g) => Math.sign(hullFrame(m, g).across)));
    expect(sides.size).toBe(2);
    for (const g of guns) expect(hullFrame(m, g).up).toBeGreaterThan(TRENCH.top * m.half);
  });
});
