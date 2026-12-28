import { describe, expect, it } from 'vitest';
import { HARVEST, MINE } from './deep-mine';
import { OASIS } from './mars-oasis';
import { Bars, barsOf, marsBars, ownFloor, ROAM, underRace } from './roam-land';
import { besideCanyon } from './space-canyon-land';
import { courseAt } from './space-rally-land';

describe('the ground of Mars', () => {
  it('is its own at the oasis and in the mine, and plain sand between', () => {
    expect(ownFloor(OASIS.x, OASIS.z)).not.toBeNull();
    expect(ownFloor(MINE.x, MINE.z)).toBeLessThan(-300);
    expect(ownFloor(-640, 2590)).toBeNull();
  });
});

describe('the ground of the two races', () => {
  it('is the hills of the rally and the floor of the canyon', () => {
    const hill = courseAt(3000);
    for (const [x, z] of [besideCanyon(600, 0), [hill.x, hill.z]]) {
      expect(ownFloor(x, z)).toBeGreaterThan(3);
      expect(underRace(x, z)).toBe(true);
    }
    expect(underRace(-640, 2590)).toBe(false);
  });

  it('lets you ride on in the canyon where it runs past the edge of the land', () => {
    const [x, z] = besideCanyon(1500, 0);
    expect(Math.hypot(x - ROAM.x, z - ROAM.z)).toBeGreaterThan(ROAM.r);
    expect(new Bars([]).hold([x, z], 2)).toEqual([x, z]);
  });
});

describe('what stands in the way', () => {
  it('leaves out what floats overhead and what is cut in true shape elsewhere', () => {
    const bars = barsOf([
      { kind: 'ball', pos: [0, 60, 0], r: 10 },
      { kind: 'ball', pos: [0, 2, 0], r: 10 },
      { kind: 'column', x: 9, z: 9, r: 2, y0: 0, y1: 20 },
      { kind: 'column', x: 9, z: 9, r: 2, y0: 30, y1: 50 },
      { kind: 'box', min: [1, 0, 2], max: [3, 8, 4] },
      { kind: 'box', min: [1, 40, 2], max: [3, 48, 4] },
    ] as Parameters<typeof barsOf>[0]);
    expect(bars).toEqual([
      { x: 0, z: 0, r: 10, top: 12 },
      { x: 9, z: 9, r: 2, top: 20 },
      { x0: 1, x1: 3, z0: 2, z1: 4, top: 8 },
    ]);
  });

  it('holds you out of a post and a block, unless you are over them', () => {
    const bars = new Bars([
      { x: 0, z: 0, r: 4, top: 10 },
      { x0: 100, x1: 120, z0: 0, z1: 20, top: 6 },
    ]);
    expect(bars.hold([1, 0], 1)).toEqual([5, 0]);
    expect(bars.hold([1, 0], 1, 12)).toEqual([1, 0]);
    expect(bars.hold([101, 10], 2)).toEqual([98, 10]);
    expect(bars.hold([119, 10], 2)).toEqual([122, 10]);
    expect(bars.hold([110, 1], 2)).toEqual([110, -2]);
    expect(bars.hold([110, 19], 2)).toEqual([110, 22]);
    expect(bars.hold([50, 50], 2)).toEqual([50, 50]);
  });

  it('keeps you out of the mine and its terraces, and inside the land', () => {
    const bars = new Bars(marsBars());
    for (const m of [MINE, HARVEST]) {
      const [x, z] = bars.hold([m.x + m.out - 5, m.z], 2);
      expect(Math.hypot(x - m.x, z - m.z)).toBeGreaterThanOrEqual(m.out);
    }
    const [x] = bars.hold([ROAM.x + ROAM.r + 90, ROAM.z], 2);
    expect(x).toBeCloseTo(ROAM.x + ROAM.r);
  });
});
