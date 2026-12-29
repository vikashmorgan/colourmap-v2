import { describe, expect, it } from 'vitest';
import type { Land } from './lizard-ride';
import { MARS_TOWERS } from './mars-city';
import { marsSky, openSky } from './roam-sky';
import { MARS_GROUND } from './space';
import { besideCanyon, CANYON_LENGTH, canyonFloor, canyonRoof } from './space-canyon-land';

const land: Land = {
  floor: (x, z) => MARS_GROUND + (canyonFloor(x, z) ?? 0),
  hold: (p) => p,
  roof: (x, z) => MARS_GROUND + canyonRoof(x, z),
};
const sky = marsSky(land);

describe('the air over Mars', () => {
  const t = MARS_TOWERS[0];

  it('is free high up and between things, and holds you out of a tower and the ground', () => {
    expect(sky.hold([t.x, MARS_GROUND + 1500, t.z], 5)).toEqual([t.x, MARS_GROUND + 1500, t.z]);
    const [x, , z] = sky.hold([t.x + 20, MARS_GROUND + 200, t.z], 5);
    expect(Math.hypot(x - t.x, z - t.z)).toBeGreaterThan(30);
    expect(sky.hold([-640, MARS_GROUND - 40, 2590], 5)[1]).toBe(MARS_GROUND + 5);
  });

  it('knows how high things reach', () => {
    expect(sky.top(t.x, t.z, 5)).toBeGreaterThanOrEqual(MARS_GROUND + t.h - 5);
    expect(sky.top(-640, 2590, 5)).toBe(MARS_GROUND);
  });

  it('knows the canyon from the air over it, and its cave from the rock above', () => {
    let caves = 0;
    for (let s = 100; s < CANYON_LENGTH - 100; s += 100) {
      const [x, z] = besideCanyon(s, 0);
      const dirt = canyonFloor(x, z) as number;
      expect(sky.deep([x, MARS_GROUND + dirt + 10, z])).toBe(true);
      expect(sky.deep([x, MARS_GROUND + 300, z])).toBe(false);
      if (!Number.isFinite(canyonRoof(x, z))) continue;
      caves++;
      expect(sky.top(x, z, 5)).toBeGreaterThan(MARS_GROUND + canyonRoof(x, z) - 1);
    }
    expect(caves).toBeGreaterThan(0);
  });
});

it('without a map there is only the ground to mind', () => {
  const open = openSky({ ...land, floor: () => 3 });
  expect(open.hold([1, 0, 2], 5)).toEqual([1, 8, 2]);
  expect(open.top(1, 2, 5)).toBe(3);
  expect(open.deep([1, 0, 2])).toBe(false);
});
