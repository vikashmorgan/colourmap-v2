import { describe, expect, it } from 'vitest';
import {
  atDoor,
  backFrom,
  dunes,
  HALL,
  nearRadio,
  PIT,
  PLANS,
  ROOM_IDS,
  STEPS,
  sand,
  WORKS,
  WORKS_DOOR,
} from './communist-insides';

describe.each(ROOM_IDS)('the plan of the %s', (id) => {
  const plan = PLANS[id];

  it('lets you in on open ground, away from the door, inside its map', () => {
    const { x, z } = plan.comesIn;
    expect(plan.closed(x, z)).toBe(false);
    expect(atDoor(plan, x, z)).toBe(false);
    expect(Math.hypot(plan.door.x, plan.door.z)).toBeLessThan(plan.reach);
  });

  it('takes its pictures from inside', () => {
    for (const { at, to, time } of plan.shots) {
      expect(time).toBeGreaterThan(5);
      for (const [x, y, z] of [at, to]) {
        expect(plan.closed(x, z)).toBe(false);
        expect(y).toBeGreaterThan(plan.ground(x, z) + 0.5);
        expect(y).toBeLessThan(plan.roof);
      }
    }
  });
});

it('leads from each room to the next, and round again', () => {
  const way = [PLANS.hall.door.to, PLANS.works.door.to, PLANS.pit.door.to];
  expect(way).toEqual(['works', 'pit', 'hall']);
});

describe('the radio', () => {
  it('is in the factory, and fades as you walk away', () => {
    const { works, hall } = PLANS;
    const { x, z } = works.radio ?? { x: NaN, z: NaN };
    expect(works.closed(x, z)).toBe(false);
    expect(nearRadio(works, x + 1, z)).toBe(1);
    const way = [2, 6, 12, 30].map((d) => nearRadio(works, x, z - d));
    expect(way).toEqual([...way].sort((a, b) => b - a));
    expect(way[3]).toBe(0);
    expect(nearRadio(hall, 0, 20)).toBe(1);
  });
});

describe('the ground', () => {
  it('goes up four steps to the general, and is flat before them', () => {
    const { ground } = PLANS.hall;
    expect(ground(0, 5)).toBe(0);
    expect(ground(0, HALL.dais.z)).toBeCloseTo(HALL.dais.y);
    const all = STEPS.map((s) => ground(0, HALL.screen + s.deep - 0.1));
    expect(all).toEqual(STEPS.map((s) => s.top));
    expect(ground(6, HALL.dais.z)).toBe(0);
  });

  it('is never under the floor in the launch station, and rises outside its mouth', () => {
    expect(PLANS.pit.ground(0, 0)).toBe(0);
    expect(dunes(2, 5)).toBe(sand(2, 5));
    expect(dunes(5, 12)).toBeGreaterThan(0.5);
  });
});

describe('where nobody can stand', () => {
  it('is behind the walls, and behind the great star', () => {
    const { hall, works, pit } = PLANS;
    expect(hall.closed(0, HALL.screen)).toBe(true);
    expect(hall.closed(HALL.r, 0)).toBe(true);
    expect(hall.closed(HALL.way, 20)).toBe(true);
    expect(hall.closed(0, 20)).toBe(false);
    expect(works.closed(WORKS.half, 0)).toBe(true);
    expect(works.closed(WORKS_DOOR.x, WORKS.long)).toBe(true);
    expect(pit.closed(PIT.r, 0)).toBe(true);
    expect(pit.closed(0, 10)).toBe(false);
    expect(pit.closed(0, 12)).toBe(true);
  });
});

describe('the camera', () => {
  it('stops before a wall, and before what stands in its way', () => {
    expect(backFrom(PLANS.works, 0, 0, 0, 1, 4)).toBe(4);
    expect(backFrom(PLANS.works, 0, 14, 0, 1, 4)).toBeLessThan(2.2);
    expect(backFrom(PLANS.works, 0, 0, 0, 1, 4, (_, z) => z < 2)).toBeLessThan(2);
  });
});
