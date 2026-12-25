import { describe, expect, it } from 'vitest';
import { LEVELS, TEMPLE } from '@/lib/art/jungle-land';
import { RIVER_HALF, STREAM_HALF } from '@/lib/art/jungle-temple';
import {
  BASIN,
  drop,
  goldRivers,
  goldSkin,
  level,
  type Reach,
  river,
  sheet,
  stream,
} from './jungle-gold';

const START: Reach = { x: 0, y: 50, z: 0, half: 10, foam: 0 };
const unbroken = (r: Reach[]) => {
  for (let i = 1; i < r.length; i++) {
    const [a, b] = [r[i - 1], r[i]];
    expect(b.y, `up at ${i}`).toBeLessThanOrEqual(a.y);
    expect(b.z, `back at ${i}`).toBeGreaterThanOrEqual(a.z);
    expect(Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z), `gap at ${i}`).toBeLessThan(16);
  }
};

describe('the liquid gold', () => {
  it('runs in one unbroken sheet from under the clock into the lake, never uphill', () => {
    const r = river();
    unbroken(r);
    expect(r[0].y).toBeGreaterThan(TEMPLE.y + 50);
    expect(r[r.length - 1].y).toBeLessThan(0);
    expect(r[r.length - 1].z).toBeGreaterThan(BASIN.end);
  });

  it('fills its bed on every level and stands above the floor', () => {
    const r = river();
    for (const l of LEVELS) {
      const lip = r.filter((p) => p.wall === undefined && Math.abs(p.z - l.front) < 5);
      expect(lip.length).toBeGreaterThan(0);
      for (const p of lip) {
        expect(p.half).toBeCloseTo(RIVER_HALF);
        expect(p.y).toBeGreaterThan(l.y);
        expect(p.y).toBeLessThan(l.y + 3);
      }
    }
  });

  it('lets a stream down each side, one the mirror of the other', () => {
    const [left, right] = [stream(-1), stream(1)];
    unbroken(right);
    expect(left.map((p) => -p.x)).toEqual(right.map((p) => p.x));
    expect(right[right.length - 1].half).toBeCloseTo(STREAM_HALF);
  });

  it('falls like water: slow at the lip, its sides held to the wall, white where it lands', () => {
    const d = drop(START, 0, 10, 8);
    expect(d[0].y).toBe(50);
    expect(d[d.length - 1]).toMatchObject({ y: 10, z: 8, foam: 1 });
    expect(d[0].y - d[1].y).toBeLessThan(d[d.length - 2].y - d[d.length - 1].y);
    const g = sheet(d).attributes.position;
    const row = g.count / d.length;
    expect(g.getZ(g.count - 1)).toBeLessThan(1);
    expect(g.getZ(g.count - 1 - (row - 1) / 2)).toBeCloseTo(8);
    const on = level(d[d.length - 1], 60, 5, 20, 12);
    expect(on[on.length - 1]).toMatchObject({ x: 5, z: 60, half: 20 });
    expect(on[on.length - 1].foam).toBeLessThan(0.01);
  });

  it('draws its pattern out as it speeds up, by the time it takes', () => {
    const time = (r: Reach[]) => {
      const run = sheet(r).attributes.aRun;
      return run.getY(run.count - 1);
    };
    const flat = [START, ...level(START, 40, 0, 10, 1)];
    const fall = [START, ...drop(START, 0, 10, 1)];
    expect(time(flat)).toBeCloseTo(40 / 9, 1);
    expect(time(fall)).toBeLessThan(time(flat) * 0.8);
  });

  it('is three drawings in one solid skin', () => {
    const all = goldRivers();
    expect(all).toHaveLength(3);
    for (const m of all) expect(m.material).toBe(goldSkin());
    expect(goldSkin().transparent).toBe(false);
  });
});
