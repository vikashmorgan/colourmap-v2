import { describe, expect, it } from 'vitest';
import { insideSolid, marsCitySolids } from './mars-city';
import { SULFUR, SULFUR_LEVEL, sulfurAt } from './mars-sulfur';
import { MARS_GROUND, marsDishSpots } from './space';

describe('the sulfur lakes', () => {
  it('lie in five zones of their own, on open ground', () => {
    expect(new Set(SULFUR.map((f) => f.id)).size).toBe(5);
    // Bar the crater's own town, and the pump stations and pipes that draw from three of them.
    const solids = marsCitySolids(MARS_GROUND).filter(
      (s) => !s.tag.startsWith('crater') && s.tag !== 'intake' && s.tag !== 'pipeline',
    );
    SULFUR.forEach((f, i) => {
      for (const g of SULFUR.slice(i + 1))
        expect(Math.hypot(f.x - g.x, f.z - g.z)).toBeGreaterThan(f.r + g.r + 300);
      for (const d of marsDishSpots())
        expect(Math.hypot(f.x - d[0], f.z - d[2])).toBeGreaterThan(f.r);
      expect(solids.some((s) => insideSolid(s, [f.x, MARS_GROUND + 10, f.z], f.r * 0.7))).toBe(
        false,
      );
    });
  });

  it('have water inside and bare ground at the edge, the water level between its crusts', () => {
    for (const f of SULFUR) {
      let wet = 0;
      let n = 0;
      for (let x = -f.r; x <= f.r; x += f.r / 20)
        for (let z = -f.r; z <= f.r; z += f.r / 20) {
          const far = Math.hypot(x, z) / f.r;
          if (far > 1) continue;
          const p = sulfurAt(f, x, z);
          n++;
          if (p.shore < 0) wet++;
          if (p.shore < -0.2 && Math.abs(p.pool - 0.5) > 0.1)
            expect(p.y).toBeCloseTo(SULFUR_LEVEL, 0);
          if (far > 0.97) expect(p.shore).toBeGreaterThan(0);
        }
      expect(wet / n).toBeGreaterThan(0.12);
      expect(wet / n).toBeLessThan(0.7);
    }
  });
});
