import { describe, expect, it } from 'vitest';
import { SLIDE, settle, withCones } from './foothold';
import type { Land, Vec2 } from './lizard-ride';

const flat: Land = { floor: () => 0, hold: (p) => p };
const DT = 1 / 60;
const mound = (x: number, z: number) => ({ pos: [x, z] as Vec2, r: 5, y: 0, high: 9 });

describe('foothold', () => {
  it('lets you go where nothing stands', () => {
    expect(settle(flat, [0, 0], [0.3, 0], 2, DT, 'climbs')).toEqual([0.3, 0]);
  });

  it('takes you round something solid', () => {
    const land = withCones(flat, [mound(0, 8)]);
    let at: Vec2 = [0.5, 0.5];
    for (let i = 0; i < 120; i++) at = settle(land, at, [at[0], at[1] + 0.3], 2, DT, 'climbs');
    expect(at[1]).toBeGreaterThan(10);
  });

  it('stays quite still between two things with no room for it', () => {
    const land = withCones(flat, [mound(-6, 8), mound(6, 8)]);
    let at: Vec2 = [0.2, 0];
    const trail: Vec2[] = [];
    for (let i = 0; i < 240; i++) {
      at = settle(land, at, [at[0], at[1] + 0.3], 2, DT, 'climbs');
      trail.push(at);
    }
    for (const p of trail.slice(120)) expect(p).toEqual(at);
    // And it can turn back out.
    expect(settle(land, at, [at[0], at[1] - 0.3], 2, DT, 'climbs')[1]).toBeLessThan(at[1]);
  });

  it('slides down to free ground when it is caught on top, without a jump or a turn back', () => {
    // A ridge along z, solid all over, between two mounds: free ground is low on the right.
    const ridge: Land = {
      floor: (x) => Math.max(0, 6 - Math.abs(x)),
      hold: (p) => (Math.abs(p[0]) < 6 ? [p[0] < 0.3 ? 6 : -6, p[1]] : p),
    };
    const land = withCones(ridge, [mound(-10, 0)]);
    let at: Vec2 = [0.2, 0];
    let high = ridge.floor(...at);
    for (let i = 0; i < 120; i++) {
      const next = settle(land, at, [at[0], at[1] + 0.1], 2, DT, 'climbs');
      expect(Math.hypot(next[0] - at[0], next[1] - at[1])).toBeLessThan(SLIDE * DT + 0.11);
      at = next;
      expect(ridge.floor(...at)).toBeLessThanOrEqual(high + 1e-6);
      high = ridge.floor(...at);
    }
    expect(high).toBe(0);
  });

  it('lets you over a mound from high up, and down its side as you fall', () => {
    const land = withCones(flat, [mound(0, 0)]);
    expect(land.hold([1, 0], 2, 12)).toEqual([1, 0]);
    const half = land.hold([1, 0], 2, 4.5)[0];
    expect(half).toBeCloseTo(3.5);
    expect(land.hold([1, 0], 2, 0)[0]).toBeCloseTo(7);
  });

  it('is never shoved up onto rock while it falls past', () => {
    const cliff: Land = {
      floor: (x) => (x > 0 ? 20 : 0),
      hold: (p) => (p[0] > -2 && p[0] <= 0 ? [0.5, p[1]] : p),
    };
    expect(settle(cliff, [-1, 0], [-1, 0.2], 2, DT, 10)).toEqual([-1, 0]);
  });
});
