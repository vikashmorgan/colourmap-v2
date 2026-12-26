import { describe, expect, it } from 'vitest';
import { HERDS } from './dust-walkers';
import { insideSolid, marsCitySolids } from './mars-city';
import { EGG, eggBob, eggSolids, eggWide, MARS_EGGS } from './mars-eggs';
import { cityFeet } from './mars-light';
import { marsDishSpots, newBattle } from './space';
import { nearCourse, WAY_HALF } from './space-rally-land';

describe('the golden eggs over Mars', () => {
  it('float: never on the sand, never far above it', () => {
    for (const [, y, , half] of MARS_EGGS) {
      expect(y - half - eggBob(half)).toBeGreaterThan(5);
      expect(y).toBeLessThan(150);
    }
  });

  it('are egg shaped: closed at both ends, widest below the middle', () => {
    expect(eggWide(-1)).toBe(0);
    expect(eggWide(1)).toBe(0);
    expect(eggWide(-0.3)).toBeGreaterThan(eggWide(0.3));
    expect(eggWide(0)).toBeCloseTo(EGG.wide);
  });

  it('are solid, for ships to meet, and leave the dunes under them alone', () => {
    const eggs = marsCitySolids(0).filter((s) => s.tag === 'egg');
    expect(eggs).toHaveLength(MARS_EGGS.length);
    const [x, , z] = MARS_EGGS[0];
    expect(cityFeet().some(([fx, fz]) => fx === x && fz === z)).toBe(false);
  });

  it('hang clear of everything else on Mars, of each other and of the ways through', () => {
    const others = newBattle(1, { place: 'mars' }).city.filter((s) => s.tag !== 'egg');
    const balls = eggSolids(0);
    MARS_EGGS.forEach(([x, y, z, half], i) => {
      const high = -320 + y;
      expect(
        others.filter((s) => insideSolid(s, [x, high, z], half + 8)).map((s) => s.tag),
      ).toEqual([]);
      expect(balls.some((b, j) => j !== i && insideSolid(b, [x, y, z], half))).toBe(false);
      expect(nearCourse(x, z).off).toBeGreaterThan(WAY_HALF + 60);
      for (const s of marsDishSpots())
        expect(Math.hypot(s[0] - x, s[2] - z) > half + 25 || y - half > 60).toBe(true);
      // The elephants pass by them, not through them.
      for (const h of HERDS) {
        const [dx, dz] = [h.to[0] - h.from[0], h.to[1] - h.from[1]];
        const l = Math.hypot(dx, dz);
        const on = ((x - h.from[0]) * dx + (z - h.from[1]) * dz) / l;
        const off = Math.abs((x - h.from[0]) * dz - (z - h.from[1]) * dx) / l;
        expect(on < 0 || on > l || off > 200).toBe(true);
      }
    });
  });
});
