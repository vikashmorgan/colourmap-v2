import { describe, expect, it } from 'vitest';
import {
  across,
  BACK_UP,
  type Bike,
  FLOAT,
  feel,
  fireBoost,
  landingLine,
  leap,
  newBike,
  STILL,
  STOPS,
  stepBike,
  takeEvents,
  turnOver,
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

  it('is soon in the turn, the quick bikes sooner than the heavy ones', () => {
    const into = (id: 'nomad' | 'chopper') => {
      const b = newBike(FLAT, [0, 0], 0, bikeOf(id).feel);
      run(b, FLAT, 4, { y: 1 });
      run(b, FLAT, 0.1, { y: 1, x: 1 }, 1 / 60);
      const soon = b.turn;
      run(b, FLAT, 2, { y: 1, x: 1 });
      return soon / b.turn;
    };
    expect(into('nomad')).toBeGreaterThan(0.65);
    expect(into('chopper')).toBeLessThan(into('nomad'));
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
    expect(takeEvents(b).map((e) => e.type)).toEqual(['leap', 'touch', 'landing']);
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

describe('turning over in the air', () => {
  const landing = (b: Bike) => takeEvents(b).find((e) => e.type === 'landing');

  it('does so only up there, one turn at a time: back, or to the side you steer to', () => {
    const b = newBike(FLAT, [0, 0], 0);
    expect(turnOver(b, 0)).toBe(false);
    leap(b);
    expect(turnOver(b, 0)).toBe(true);
    expect(b.trick?.id).toBe('flip');
    expect(turnOver(b, 0)).toBe(false);
    run(b, FLAT, 0.75);
    expect(b.did).toEqual(['flip']);
    expect(turnOver(b, -1)).toBe(true);
    expect(b.trick).toMatchObject({ id: 'roll', way: 1 });
  });

  it('gives the boost back and a push for a turn brought home', () => {
    const b = newBike(FLAT, [0, 0], 0);
    run(b, FLAT, 4, { y: 1 });
    b.rest = 3;
    leap(b);
    turnOver(b, 0);
    run(b, FLAT, 1.5, { y: 1 });
    const down = landing(b);
    expect(down).toMatchObject({ clean: true, did: ['flip'] });
    expect(b.rest).toBe(0);
    expect(b.speed).toBeGreaterThan(RACER.cruise);
    if (down?.type === 'landing')
      expect(landingLine(down)).toMatch(/^Backflip, 1\.\d s in the air/);
  });

  it('costs speed to come down in the middle of one', () => {
    const b = newBike(FLAT, [0, 0], 0);
    run(b, FLAT, 4, { y: 1 });
    leap(b);
    run(b, FLAT, 0.9, { y: 1 });
    turnOver(b, 1);
    run(b, FLAT, 0.6, { y: 1 });
    const down = landing(b);
    expect(down).toMatchObject({ clean: false, did: [] });
    expect(b.speed).toBeLessThan(RACER.cruise * 0.9);
    if (down?.type === 'landing') expect(landingLine(down)).toBe('Hard landing');
  });

  it('names what you did', () => {
    const line = (did: ('flip' | 'roll')[]) =>
      landingLine({ type: 'landing', clean: true, secs: 2, did });
    expect(line([])).toBe('Clean landing, 2.0 s in the air. Boost is back');
    expect(line(['roll'])).toMatch(/^Barrel roll/);
    expect(line(['roll', 'flip'])).toMatch(/^2 turns in one flight/);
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

  /** The most it hangs over gentle hills like the desert's, at full pace. */
  const hangs = (boosting: boolean) => {
    const hill = land((_x, z) => 6 * Math.sin(z / 26));
    const b = newBike(hill, [0, 0], 0);
    let most = 0;
    for (let i = 0; i < 600; i++) {
      if (boosting) b.boost = 1;
      stepBike(b, hill, { x: 0, y: 1 }, 1 / 60);
      most = Math.max(most, b.y - feel(hill, b.pos, b.yaw) - FLOAT);
    }
    return most;
  };
  it('goes down with the ground as it goes up with it, and flies off the crests on the boost', () => {
    expect(hangs(false)).toBeLessThan(1.5);
    expect(hangs(true)).toBeGreaterThan(3);
  });

  it('is slower uphill and faster downhill than on the flat', () => {
    const pace = (rise: number) => {
      const slope = land((_x, z) => z * rise);
      const b = newBike(slope, [0, 0], 0);
      run(b, slope, 6, { y: 1 });
      return b.speed;
    };
    expect(pace(0.3)).toBeLessThan(RACER.cruise * 0.9);
    expect(pace(-0.3)).toBeGreaterThan(RACER.cruise * 1.15);
  });

  it('stands still against a face too steep for it, and does not flutter', () => {
    const face = land((_x, z) => Math.max(0, (z - 40) * 1.4));
    const b = newBike(face, [0, 0], 0);
    run(b, face, 5, { y: 1 });
    let flew = 0;
    for (let i = 0; i < 90; i++) {
      stepBike(b, face, { x: 0, y: 1 }, 1 / 30);
      if (b.air) flew++;
    }
    expect(flew).toBe(0);
  });

  it('is not thrown into the sky by a wall of rock', () => {
    const step = land((_x, z) => (z > 60 ? 40 : 0));
    const b = newBike(step, [0, 0], 0);
    let high = 0;
    for (let i = 0; i < 240; i++) {
      b.boost = 1;
      stepBike(b, step, { x: 0, y: 1 }, 1 / 60);
      high = Math.max(high, b.y);
    }
    expect(high).toBeLessThan(60);
  });

  it('knows how a hillside leans, + where the left is higher', () => {
    expect(
      across(
        land((x) => x),
        [0, 0],
        0,
      ),
    ).toBeCloseTo(Math.PI / 4);
    expect(
      across(
        land((x) => x),
        [0, 0],
        Math.PI,
      ),
    ).toBeCloseTo(-Math.PI / 4);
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
