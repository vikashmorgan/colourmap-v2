import { describe, expect, it } from 'vitest';
import { ShadeMap } from './shade-map';

const strip = { from: 0, to: 100, half: 10, middle: () => 0 };
/** The sun low over +x: a shadow is twice as long as the thing is high. */
const SUN = [2 / Math.sqrt(5), 1 / Math.sqrt(5), 0] as const;
const make = (floor = (_x: number, _z: number) => 0) => new ShadeMap(strip, 400, 80, floor);
const dark = (m: ShadeMap, x: number, z: number) => {
  const [u, v] = m.at(x, z);
  return m.data[Math.floor(v * m.high) * m.wide + Math.floor(u * m.wide)];
};
/** A wall across the road at x 60, 6 m high and 4 m wide. */
const WALL = [60, 0, -2, 60, 0, 2, 60, 6, 2, 60, 6, -2];
const SIDES = [0, 1, 2, 0, 2, 3];

describe('shadows worked out once', () => {
  it('lays a wall’s shadow away from the sun, as long as the sun is low', () => {
    const m = make();
    m.cast(WALL, SIDES, SUN);
    expect(dark(m, 55, 0)).toBe(255);
    expect(dark(m, 49, 0)).toBe(255);
    expect(dark(m, 47, 0)).toBe(0);
    expect(dark(m, 62, 0)).toBe(0);
    expect(dark(m, 55, 3)).toBe(0);
  });

  it('follows the ground: on a rise the shadow is cut short', () => {
    const m = make((x) => Math.max(0, (60 - x) / 2));
    expect(m.fall(60, 6, 0, SUN)[0]).toBeCloseTo(54, 0);
    expect(m.ground(50, 3)).toBeCloseTo(5);
  });

  it('takes shapes without an index, and leaves out what falls beside the road', () => {
    const m = make();
    m.cast([60, 0, -2, 60, 0, 2, 60, 6, 0], null, SUN);
    m.cast([60, 0, 40, 60, 0, 44, 60, 6, 42], null, SUN);
    expect(dark(m, 58, 0)).toBe(255);
    expect(m.data.filter((v) => v > 0).length).toBeLessThan(500);
  });

  it('softens the edges and keeps the middle dark', () => {
    const m = make();
    m.cast(WALL, SIDES, SUN);
    m.soften();
    expect(dark(m, 55, 0)).toBe(255);
    expect([...new Set(m.data)].length).toBeGreaterThan(2);
  });
});
