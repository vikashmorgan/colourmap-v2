import { describe, expect, it } from 'vitest';
import { insideSolid, marsCitySolids } from './mars-city';
import { SHORE_REACH, SHORE_STEPS, SULFUR, SULFUR_LEVEL, sulfurAt } from './mars-sulfur';
import { INTAKES } from './pulse-works';
import { MARS_GROUND, marsDishSpots, type Vec3 } from './space';
import { rallyFloor } from './space-rally-land';

describe('the sulfur lakes', () => {
  it('lie in five zones of their own, on open ground', () => {
    expect(new Set(SULFUR.map((f) => f.id)).size).toBe(5);
    SULFUR.forEach((f, i) => {
      for (const g of SULFUR.slice(i + 1))
        expect(Math.hypot(f.x - g.x, f.z - g.z)).toBeGreaterThan(f.r + g.r + 300);
      for (const d of marsDishSpots())
        expect(Math.hypot(f.x - d[0], f.z - d[2])).toBeGreaterThan(f.r);
    });
  });

  it('are great lakes, their water bending round every building but the pumps and the railway piers', () => {
    // Bar the tower on its rock in the crater's lake, the pump stations and their pipes, and the
    // high railway, whose piers stand in the water.
    const own = ['intake', 'pipeline', 'crater-rock', 'crater-spire'];
    const solids = marsCitySolids(MARS_GROUND).filter(
      (s) => !own.includes(s.tag) && !s.tag.startsWith('rail'),
    );
    for (const f of SULFUR) {
      const near = solids.filter((s) => insideSolid(s, [f.x, MARS_GROUND + 4, f.z], f.r));
      let wet = 0;
      for (let x = -f.r; x <= f.r; x += 10)
        for (let z = -f.r; z <= f.r; z += 10) {
          if (Math.hypot(x, z) > f.r || sulfurAt(f, x, z).shore > 0) continue;
          wet += 100;
          const p: Vec3 = [f.x + x, MARS_GROUND + 4, f.z + z];
          expect(near.find((s) => insideSolid(s, p, 6))?.tag, f.id).toBeUndefined();
          expect(rallyFloor(p[0], p[2])).toBe(0);
        }
      expect(wet).toBeGreaterThan(78_000);
    }
  });

  it('keep the pump stations standing in water', () => {
    for (const i of INTAKES) {
      const f = SULFUR.find((l) => l.id === i.id);
      if (f) expect(sulfurAt(f, i.x - f.x, i.z - f.z).shore).toBeLessThan(0);
    }
  });

  it('pale the sand in three steps, whiter and thicker with each one nearer the water', () => {
    expect(SHORE_STEPS).toHaveLength(3);
    SHORE_STEPS.slice(1).forEach((outer, i) => {
      const inner = SHORE_STEPS[i];
      expect(outer.to).toBeGreaterThan(inner.to + 30);
      expect(outer.cover).toBeLessThan(inner.cover);
      // Yellow is what is left as the blue goes out of white.
      outer.colour.forEach((c, k) => {
        expect(c).toBeLessThan(inner.colour[k]);
      });
      expect(outer.colour[2] / outer.colour[0]).toBeLessThan(inner.colour[2] / inner.colour[0]);
    });
    expect(SHORE_STEPS[2].to).toBeLessThan(SHORE_REACH);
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
