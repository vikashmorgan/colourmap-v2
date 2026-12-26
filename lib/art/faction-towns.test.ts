import { describe, expect, it } from 'vitest';
import {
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
  partOf,
  REBEL_TOWN,
  TOWNS,
} from './faction-towns';
import { MARS_SUN } from './mars-light';
import { SULFUR, sulfurAt } from './mars-sulfur';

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
    expect(part(-118, 0)).toBe('The gate');
    expect(part(-40, 2)).toBe('The street');
    expect(part(MARKET.x, MARKET.z)).toBe('The market');
    expect(part(96, -60)).toBe('The crashed ship');
    expect(part(-40, 40)).toBe('Behind the street');
    expect(part(0, 190)).toBe('The open sand');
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

  it('keeps a spot in town for each pirate who has a name', () => {
    expect(partOf('pirate', PIRATE_SPOTS.dray.x, PIRATE_SPOTS.dray.z)).toBe('The street');
    expect(partOf('pirate', PIRATE_SPOTS.tamber.x, PIRATE_SPOTS.tamber.z)).toBe('The shipyard');
    expect(Math.abs(PIRATE_SPOTS.hask.x + 54)).toBeLessThan(8);
  });
});
