import { describe, expect, it } from 'vitest';
import { CRYSTAL_LOOKS } from './crystals';
import { insideSolid, marsCitySolids } from './mars-city';
import type { Vec3 } from './space';
import {
  CRYSTAL_CLEAR,
  CRYSTAL_ZONES,
  colony,
  crystalMayStand,
  crystalSolids,
  FALLEN,
  marsCrystalSolids,
  zoneCrystals,
} from './space-crystals';

const ids = new Set(CRYSTAL_LOOKS.map((l) => l.id));

describe('the crystals over Mars', () => {
  it('grows a colony the same every time, its biggest in the middle and the rest leaning away', () => {
    const c = {
      x: 100,
      z: 200,
      size: 50,
      spread: 80,
      seed: 5,
      shape: 'spray' as const,
      look: 'amber',
      round: ['amber', 'rust'],
    };
    const spots = colony(c);
    expect(spots).toEqual(colony(c));
    expect(spots[0]).toMatchObject({ size: 50, look: 'amber' });
    for (const s of spots.slice(1)) {
      expect(s.size).toBeLessThan(50);
      expect(Math.hypot(s.at[0] - 100, s.at[2] - 200)).toBeLessThanOrEqual(80);
      expect(s.up[0] * (s.at[0] - 100) + s.up[2] * (s.at[2] - 200)).toBeGreaterThan(0);
    }
  });

  it('keeps flight lanes, lakes and other grounds clear', () => {
    const [lake] = CRYSTAL_CLEAR.rounds;
    expect(crystalMayStand(lake[0], lake[1], 1)).toBe(false);
    expect(crystalMayStand(-1550, -900, 1)).toBe(false);
    expect(crystalMayStand(-1000, 1435, 1)).toBe(false);
    expect(crystalMayStand(-3400, 700, 60)).toBe(true);
    for (const zone of CRYSTAL_ZONES)
      for (const s of zoneCrystals(zone))
        expect(crystalMayStand(s.at[0], s.at[2], s.size * 0.4), `${zone} ${s.at}`).toBe(true);
  });

  it.each(CRYSTAL_ZONES)('%s has crystals in known colours, none inside a building', (zone) => {
    const spots = zoneCrystals(zone);
    expect(spots.length).toBeGreaterThan(8);
    const city = marsCitySolids(0).filter((s) => s.tag !== 'crystal');
    for (const s of spots) {
      expect(ids.has(s.look)).toBe(true);
      const p: Vec3 = [s.at[0], Math.max(2, s.at[1]), s.at[2]];
      expect(city.some((o) => insideSolid(o, p, s.size * 0.25))).toBe(false);
    }
  });

  it('grows only copper on Mars, and one fallen meteorite of another colour', () => {
    const all = CRYSTAL_ZONES.flatMap(zoneCrystals);
    expect(all.filter((s) => s.look !== 'copper-stone')).toEqual([FALLEN]);
    // As tall as a tower, its foot under the sand, and nothing grown through it.
    expect(FALLEN.size).toBeGreaterThan(200);
    expect(FALLEN.at[1]).toBeLessThan(FALLEN.size);
    for (const s of all)
      if (s !== FALLEN)
        expect(Math.hypot(s.at[0] - FALLEN.at[0], s.at[2] - FALLEN.at[2])).toBeGreaterThan(110);
  });

  it('stops ships at the big crystals only, and not too many of them', () => {
    const solids = marsCrystalSolids(-320);
    expect(solids.length).toBeGreaterThan(20);
    expect(solids.length).toBeLessThan(200);
    expect(solids.every((s) => s.kind === 'ball' && s.r >= 9)).toBe(true);
    const [small] = colony({
      x: 0,
      z: 0,
      size: 10,
      spread: 10,
      seed: 3,
      shape: 'spray',
      look: 'amber',
      round: ['amber'],
    });
    expect(crystalSolids([small], 0)).toEqual([]);
  });
});
