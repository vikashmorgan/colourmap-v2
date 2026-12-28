import { describe, expect, it } from 'vitest';
import {
  BACK_UP,
  type Bike,
  FLOAT,
  feel,
  fireBoost,
  leap,
  newBike,
  STILL,
  STOPS,
  stepBike,
  takeEvents,
  ways,
} from './bike-ride';
import { bikeOf } from './bikes';
import type { Land } from './lizard-ride';

const land = (floor: (x: number, z: number) => number, hold: Land['hold'] = (p) => p) =>
  ({ floor, hold }) as Land;
const FLAT = land(() => 0);
const run = (b: Bike, on: Land, secs: number, pad = {}, dt = 1 / 30) => {
  for (let t = 0; t < secs; t += dt) stepBike(b, on, { ...STILL, ...pad }, dt);
};
const { feel: RACER } = bikeOf('racer');

describe('riding', () => {
  it('floats, picks up to its cruise, coasts, brakes and backs up', () => {
    const b = newBike(FLAT, [0, 0], 0);
    run(b, FLAT, 1);
    expect(b.y).toBeCloseTo(FLOAT, 1);
    run(b, FLAT, 4, { y: 1 });
    expect(b.speed).toBeCloseTo(RACER.cruise, 0);
    expect(b.pos[1]).toBeGreaterThan(80);
    run(b, FLAT, 1);
    const coasting = b.speed;
    expect(coasting).toBeLessThan(RACER.cruise);
    run(b, FLAT, 0.5, { y: -1 });
    expect(b.speed).toBeLessThan(coasting - 15);
    run(b, FLAT, 4, { y: -1 });
    expect(b.speed).toBeCloseTo(-BACK_UP, 0);
  });

  it('turns right with the stick, its nose first and its way after', () => {
    const b = newBike(FLAT, [0, 0], 0);
    run(b, FLAT, 2, { y: 1 });
    run(b, FLAT, 0.5, { y: 1, x: 1 });
    expect(b.yaw).toBeLessThan(-0.2);
    expect(b.heading).toBeGreaterThan(b.yaw);
    expect(b.pos[0]).toBeLessThan(0);
  });

  it('boosts once, then waits; pulling back stops it', () => {
    const b = newBike(FLAT, [0, 0], 0);
    expect(fireBoost(b)).toBe(true);
    expect(fireBoost(b)).toBe(false);
    run(b, FLAT, 2.5);
    expect(b.speed).toBeCloseTo(RACER.boost.speed, 0);
    run(b, FLAT, 0.1, { y: -1 });
    expect(b.boost).toBe(0);
    expect(fireBoost(b)).toBe(false);
    run(b, FLAT, RACER.boost.rest + 0.1);
    expect(fireBoost(b)).toBe(true);
    expect(takeEvents(b).filter((e) => e.type === 'boost')).toHaveLength(2);
    expect(takeEvents(b)).toHaveLength(0);
  });

  it('leaps from its cushion only, and comes down softly on it', () => {
    const b = newBike(FLAT, [0, 0], 0);
    expect(leap(b)).toBe(true);
    expect(leap(b)).toBe(false);
    run(b, FLAT, 0.5);
    expect(b.y).toBeGreaterThan(3);
    run(b, FLAT, 2);
    expect(b.air).toBe(false);
    expect(b.y).toBeCloseTo(FLOAT, 1);
    expect(takeEvents(b).map((e) => e.type)).toEqual(['leap', 'touch']);
  });

  it('goes the way of the bike you chose', () => {
    const top = (id: 'racer' | 'nomad') => {
      const b = newBike(FLAT, [0, 0], 0, bikeOf(id).feel);
      leap(b);
      let high = 0;
      for (let i = 0; i < 60; i++) {
        stepBike(b, FLAT, STILL, 1 / 30);
        high = Math.max(high, b.y);
      }
      return high;
    };
    expect(top('nomad')).toBeGreaterThan(top('racer') * 1.5);
  });
});

describe('the land', () => {
  it('follows a slope, never in the sand', () => {
    const hill = land((_x, z) => Math.sin(z / 30) * 6);
    const b = newBike(hill, [0, 0], 0);
    for (let i = 0; i < 300; i++) {
      stepBike(b, hill, { x: 0, y: 1 }, 1 / 30);
      expect(b.y).toBeGreaterThan(feel(hill, b.pos, b.yaw));
    }
  });

  it('flies off an edge', () => {
    const edge = land((_x, z) => (z < 60 ? 10 : 0));
    const b = newBike(edge, [0, 0], 0);
    run(b, edge, 2.6, { y: 1 });
    expect(b.air).toBe(true);
  });

  it('does not climb a steep rock, and loses speed against a wall', () => {
    const cliff = land((_x, z) => Math.max(0, (z - 30) * 3));
    const b = newBike(cliff, [0, 0], 0);
    run(b, cliff, 4, { y: 1 });
    expect(b.pos[1]).toBeLessThan(36);
    const wall = land(
      () => 0,
      ([x, z]) => [x, Math.min(z, 40)],
    );
    const w = newBike(wall, [0, 0], 0);
    run(w, wall, 4, { y: 1 });
    expect(w.pos[1]).toBeLessThanOrEqual(40);
    expect(takeEvents(w).some((e) => e.type === 'bump')).toBe(true);
  });
});

it('knows the way to the towns, the nearest first, + to the left', () => {
  const [town] = STOPS;
  const [first] = ways({ pos: [town.at[0] - 100, town.at[1]], yaw: 0 });
  expect(first.stop.id).toBe(town.id);
  expect(first.far).toBeCloseTo(100);
  expect(first.turn).toBeCloseTo(Math.PI / 2);
});
