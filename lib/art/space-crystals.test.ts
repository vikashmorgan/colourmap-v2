import { describe, expect, it } from 'vitest';
import { CRYSTAL_LOOKS } from './crystals';
import { insideSolid, marsCitySolids } from './mars-city';
import type { Vec3 } from './space';
import {
  CRYSTAL_CLEAR,
  CRYSTAL_ZONES,
  CUBE_FIELD,
  colony,
  crystalMayStand,
  crystalSolids,
  FLOATING_CUBES,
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
        if (s.look !== 'ember')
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

  it('gives each area its own colour', () => {
    const most = (zone: (typeof CRYSTAL_ZONES)[number]) => {
      const big = zoneCrystals(zone).filter((s) => s.size > 20 && s.look !== 'ember');
      const n = new Map<string, number>();
      for (const s of big) n.set(s.look, (n.get(s.look) ?? 0) + s.size);
      return [...n].sort((a, b) => b[1] - a[1])[0][0];
    };
    expect(['glow-gold', 'sulfur']).toContain(most('lake'));
    expect(most('cliffs')).toBe('amber');
    expect(['glow-ember', 'amber']).toContain(most('mesas'));
    expect(most('ship')).toBe('sand');
    expect(most('oasis')).toBe('deep');
  });

  it('floats the dark cubes well over the sand, solid, with gateways open in the middle', () => {
    const solids = crystalSolids(FLOATING_CUBES, 0);
    expect(solids.length).toBeGreaterThan(40);
    for (const s of FLOATING_CUBES) {
      expect(s.at[1] - s.size).toBeGreaterThan(40);
      if (s.shape !== 'gateway') continue;
      // A ship fits through the opening.
      expect(solids.some((o) => insideSolid(o, s.at, 25))).toBe(false);
    }
    expect(
      FLOATING_CUBES.some((s) => Math.hypot(s.at[0] - CUBE_FIELD.x, s.at[2] - CUBE_FIELD.z) > 700),
    ).toBe(true);
  });

  it('stops ships at the big crystals only, and not too many of them', () => {
    const solids = marsCrystalSolids(-320);
    expect(solids.length).toBeGreaterThan(100);
    expect(solids.length).toBeLessThan(450);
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
