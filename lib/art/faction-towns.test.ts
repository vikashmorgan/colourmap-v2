import { describe, expect, it } from 'vitest';
import {
  BIKERS_DOOR,
  BOSS,
  fromTown,
  inTown,
  MARKET,
  onPier,
  PIER,
  PIERS,
  PIRATE_LAKE,
  PIRATE_SHORE,
  PIRATE_SPOTS,
  PIRATE_TOWN,
  PIT,
  POSTS,
  partOf,
  REBEL_DEEDS,
  REBEL_SPOTS,
  REBEL_TOWN,
  SHIP_HALL,
  STEW,
  TOWNS,
} from './faction-towns';
import { TELLER } from './fortune';
import { MARS_SUN } from './mars-light';
import { SULFUR, sulfurAt } from './mars-sulfur';
import { ARENA, BIKER_BAR, ringAt } from './rebel-plan';
import { TWINS_PART } from './twins';

describe('where the towns stand', () => {
  it('lays the Rebels’ street straight into the low sun', () => {
    const [x, z] = inTown(REBEL_TOWN, 100, 0);
    const [dx, dz] = [x - REBEL_TOWN.x, z - REBEL_TOWN.z];
    const flat = Math.hypot(MARS_SUN[0], MARS_SUN[2]);
    expect((dx * MARS_SUN[0] + dz * MARS_SUN[2]) / (100 * flat)).toBeCloseTo(1);
  });

  it('puts the Pirates’ shipyard on the shore of their lake, their gate on dry sand', () => {
    const f = SULFUR.find((s) => s.id === PIRATE_LAKE);
    if (!f) throw new Error('no lake');
    const shore = (x: number, z: number) => {
      const [a, b] = inTown(PIRATE_TOWN, x, z);
      return Math.hypot(a - f.x, b - f.z) > f.r ? 1 : sulfurAt(f, a - f.x, b - f.z).shore;
    };
    expect(shore(-104, 0)).toBeGreaterThan(0);
    // Every pier ends over water.
    for (const p of PIERS) expect(shore(PIRATE_SHORE - 6 + p.long, p.z)).toBeLessThan(0.02);
  });

  it('finds its way from the plan to Mars and back', () => {
    const [x, z] = fromTown(REBEL_TOWN, ...inTown(REBEL_TOWN, 140, -8));
    expect(x).toBeCloseTo(140);
    expect(z).toBeCloseTo(-8);
  });

  it('gives each town an address and a name', () => {
    expect(TOWNS.rebel).toMatchObject({ name: 'Rebel town', href: '/rebel-town' });
    expect(TOWNS.pirate).toMatchObject({ name: 'Pirate town', href: '/pirate-town' });
  });

  it('leaves room for a duel in the market', () => {
    expect(MARKET.floor).toBeGreaterThanOrEqual(13);
    expect(MARKET.clear).toBeGreaterThanOrEqual(22);
  });
});

describe('the parts of a town', () => {
  it('names where you stand among the Rebels', () => {
    const part = (x: number, z: number) => partOf('rebel', x, z);
    expect(part(-126, 0)).toBe('The gate');
    expect(part(-40, 2)).toBe('The street');
    expect(part(MARKET.x, MARKET.z)).toBe('The market');
    expect(part(SHIP_HALL.x, SHIP_HALL.z)).toBe('The ship');
    expect(part(-40, 40)).toBe('Behind the street');
    expect(part(...ringAt(30, 270))).toBe('The square');
    expect(part(...ringAt(95, ARENA))).toBe('The arena');
    expect(part(...ringAt(BIKER_BAR.rad, BIKER_BAR.deg))).toBe(BIKERS_DOOR);
    expect(part(TELLER.x, TELLER.z)).toBe('The fortune teller');
    expect(part(-60, 190)).toBe('The open sand');
    const { x, z } = REBEL_SPOTS.uncleJim;
    expect(part(x - 4, z - 3)).toBe(BOSS.name);
    expect(part(-118, 0)).toBe(TWINS_PART.name);
    expect(part(x - BOSS.near - 1, z)).toBe('The market');
  });

  it('names where you stand among the Pirates', () => {
    const part = (x: number, z: number) => partOf('pirate', x, z);
    expect(part(-126, 0)).toBe('The gate');
    expect(part(-80, 0)).toBe('The street');
    expect(part(PIT.x, PIT.z)).toBe('The pit');
    expect(part(-54, 16)).toBe('The tavern');
    expect(part(-80, 30)).toBe('Behind the towers');
    expect(part(30, 14)).toBe('The shipyard');
    expect(part(PIRATE_SHORE + 10, PIERS[0].z)).toBe('The piers');
  });

  it('knows a pier from the water beside it', () => {
    const [p] = PIERS;
    expect(onPier(PIRATE_SHORE + 20, p.z)).toBe(true);
    expect(onPier(PIRATE_SHORE + 20, p.z + PIER.wide)).toBe(false);
    expect(onPier(PIRATE_SHORE + p.long, p.z)).toBe(false);
  });

  it('gives the Rebels something to do, in the street, the market and the ship', () => {
    expect(REBEL_DEEDS.length).toBeGreaterThanOrEqual(10);
    expect(new Set(REBEL_DEEDS.map((d) => d.does)).size).toBe(5);
    expect(REBEL_DEEDS.some((d) => partOf('rebel', d.x, d.z) === 'The ship')).toBe(true);
    // The cook looks into the pot, an arm's length off.
    const cook = REBEL_DEEDS.find((d) => d.does === 'stir');
    if (!cook) throw new Error('no cook');
    expect(cook.x + Math.sin(cook.yaw) * 1.15).toBeCloseTo(STEW.x);
    expect(cook.z + Math.cos(cook.yaw) * 1.15).toBeCloseTo(STEW.z);
    // Nobody stands in anybody else.
    const all = [...REBEL_DEEDS, ...POSTS.rebel];
    for (const [i, a] of all.entries())
      for (const b of all.slice(i + 1))
        expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(1.3);
    // The market's floor is kept for a duel.
    for (const d of REBEL_DEEDS)
      expect(Math.hypot(d.x - MARKET.x, d.z - MARKET.z)).toBeGreaterThan(MARKET.floor);
  });

  it('keeps a spot in town for each pirate who has a name', () => {
    expect(partOf('pirate', PIRATE_SPOTS.dray.x, PIRATE_SPOTS.dray.z)).toBe('The street');
    expect(partOf('pirate', PIRATE_SPOTS.tamber.x, PIRATE_SPOTS.tamber.z)).toBe('The shipyard');
    expect(Math.abs(PIRATE_SPOTS.hask.x + 54)).toBeLessThan(8);
  });
});
