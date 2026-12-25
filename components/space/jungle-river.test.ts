import { describe, expect, it } from 'vitest';
import { LEVELS, TEMPLE } from '@/lib/art/jungle-land';
import { RIVER_HALF, STREAM_HALF } from '@/lib/art/jungle-temple';
import {
  BASIN,
  drop,
  level,
  mistCards,
  mistOver,
  type Reach,
  river,
  sheet,
  stream,
  templeRivers,
  waterSkin,
} from './jungle-river';

const START: Reach = { x: 0, y: 50, z: 0, half: 10, foam: 0 };
const unbroken = (r: Reach[]) => {
  for (let i = 1; i < r.length; i++) {
    const [a, b] = [r[i - 1], r[i]];
    expect(b.y, `up at ${i}`).toBeLessThanOrEqual(a.y);
    expect(b.z, `back at ${i}`).toBeGreaterThanOrEqual(a.z);
    expect(Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z), `gap at ${i}`).toBeLessThan(16);
  }
};

describe('the temple river', () => {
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

  it('knows how far each point is from its bank, for the foam there', () => {
    const run = sheet([START, ...level(START, 40, 0, 10, 1)]).attributes.aRun;
    const row = 15;
    expect(run.getZ(0)).toBeCloseTo(0);
    expect(run.getZ((row - 1) / 2)).toBeCloseTo(10);
    expect(run.getZ(row - 1)).toBeCloseTo(0);
  });

  it('throws up mist at the foot of a fall, more for a higher one, and lays it on the level', () => {
    const fall = (to: number) => mistOver([START, ...drop(START, 0, to, 6)]);
    const [low, high] = [fall(44)[0], fall(6)[0]];
    expect(low.y).toBe(44);
    expect(high.y).toBe(6);
    expect(high.high).toBeGreaterThan(low.high);
    expect(high.thick).toBeGreaterThan(low.thick);
    const still = mistOver([START, ...level(START, 200, 0, 10, 1)]);
    expect(still.length).toBeGreaterThan(4);
    for (const p of still) expect(Math.abs(p.x)).toBeLessThan(10);
  });

  it('puts mist at every fall of the river, over the water', () => {
    const puffs = mistOver(river());
    for (const l of LEVELS)
      expect(puffs.some((p) => p.y > l.y && p.y < l.y + 3 && Math.abs(p.x) < RIVER_HALF)).toBe(
        true,
      );
  });

  it('is three sheets in one solid skin and one drawing of mist you can see through', () => {
    const all = templeRivers();
    const water = all.filter((m) => m.userData.river);
    expect(water).toHaveLength(3);
    for (const m of water) expect(m.material).toBe(waterSkin());
    expect(waterSkin().transparent).toBe(false);
    const mist = all.filter((m) => m.userData.mist);
    expect(mist).toHaveLength(1);
    expect(mist[0].material).toMatchObject({ transparent: true, depthWrite: false });
    const one = { x: 0, y: 0, z: 0, wide: 9, high: 5, thick: 1 };
    expect(mistCards([one, one]).geometry.index?.count).toBe(12);
  });
});
