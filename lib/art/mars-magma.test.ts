import { describe, expect, it } from 'vitest';
import { type MarsSolid, marsCitySolids } from './mars-city';
import { cityFeet, levelAt } from './mars-light';
import {
  bankAt,
  MAGMA_FEEDERS,
  MAGMA_FIELDS,
  MAGMA_LEVEL,
  MAGMA_POURS,
  MAGMA_RIVERS,
  MAGMA_WELLS,
  magmaAt,
  magmaFeet,
  magmaSolids,
} from './mars-magma';
import { SULFUR } from './mars-sulfur';
import { marsDishSpots } from './space';
import { rallyFloor } from './space-rally-land';

/** How far a point on the floor is from what stands there. */
const gap = (s: MarsSolid, x: number, z: number) =>
  s.kind === 'box'
    ? Math.hypot(Math.max(s.min[0] - x, 0, x - s.max[0]), Math.max(s.min[2] - z, 0, z - s.max[2]))
    : s.kind === 'column'
      ? Math.hypot(s.x - x, s.z - z) - s.r
      : Math.hypot(s.pos[0] - x, s.pos[2] - z) - s.r;

const foot = (s: MarsSolid) =>
  s.kind === 'box' ? s.min[1] : s.kind === 'column' ? s.y0 : s.pos[1] - s.r;

/** What stands on the floor, bar what belongs to the magma and the pipes on their trestles. */
const standing = marsCitySolids(0).filter(
  (s) => foot(s) < 14 && !['pipeline', 'intake', 'magma-well'].includes(s.tag),
);

const along = (pts: [number, number][]) =>
  pts.slice(1).flatMap((b, i) =>
    Array.from({ length: 21 }, (_, j): [number, number] => {
      const u = j / 20;
      return [pts[i][0] + (b[0] - pts[i][0]) * u, pts[i][1] + (b[1] - pts[i][1]) * u];
    }),
  );

describe('the magma over Mars', () => {
  it('lies in three fields on open ground, the great one before the factory', () => {
    expect(MAGMA_FIELDS.map((f) => f.id)).toEqual(['plain', 'gates', 'domes']);
    for (const f of MAGMA_FIELDS) {
      for (const s of standing) expect(gap(s, f.x, f.z), `${f.id} ${s.tag}`).toBeGreaterThan(f.r);
      for (const [x, , z] of marsDishSpots())
        expect(Math.hypot(x - f.x, z - f.z)).toBeGreaterThan(f.r);
      for (const l of SULFUR) expect(Math.hypot(l.x - f.x, l.z - f.z)).toBeGreaterThan(f.r + l.r);
      expect(rallyFloor(f.x, f.z)).toBe(0);
    }
  });

  it('is part molten, part burnt rock, and comes down to the sand at its edge', () => {
    for (const f of MAGMA_FIELDS) {
      let [hot, n] = [0, 0];
      for (let x = -f.r; x <= f.r; x += f.r / 24)
        for (let z = -f.r; z <= f.r; z += f.r / 24) {
          const far = Math.hypot(x, z) / f.r;
          if (far > 1) continue;
          const p = magmaAt(f, x, z);
          n++;
          if (p.shore < 0) {
            hot++;
            expect(p.y).toBeLessThanOrEqual(MAGMA_LEVEL);
          }
          if (far > 0.98) {
            expect(p.shore).toBeGreaterThan(0);
            expect(p.y).toBeLessThan(1);
          }
        }
      expect(hot / n).toBeGreaterThan(0.25);
      expect(hot / n).toBeLessThan(0.6);
    }
    expect(bankAt(6, 0.5)).toBeGreaterThan(MAGMA_LEVEL + 3);
    expect(bankAt(60, 0.5)).toBeCloseTo(MAGMA_LEVEL, 1);
  });

  it('runs in rivers clear of every building, dish and race track', () => {
    for (const r of [...MAGMA_RIVERS, ...MAGMA_FEEDERS])
      for (const [x, z] of along(r.pts)) {
        // Asked only where it fails: hundreds of thousands of passing asks ran slow CI out of time.
        const hit = standing.find((s) => !(gap(s, x, z) > r.w));
        if (hit) expect.fail(`${r.id} runs into ${hit.tag} at ${x},${z}`);
        for (const [dx, , dz] of marsDishSpots())
          expect(Math.hypot(dx - x, dz - z)).toBeGreaterThan(r.w + 10);
        expect(Math.abs(rallyFloor(x, z))).toBeLessThan(0.5);
      }
  });

  it('reaches the cliff city, the crater, the mesas, the towers, the domes and the factory', () => {
    expect(new Set(MAGMA_RIVERS.map((r) => r.id)).size).toBe(MAGMA_RIVERS.length);
    for (const id of ['cliff', 'crater', 'mesa', 'towers', 'domes', 'gate', 'pumps'])
      expect(MAGMA_RIVERS.some((r) => r.id === id)).toBe(true);
  });

  it('pours from high in the rock, outward and down, into a river', () => {
    const rivers = [...MAGMA_RIVERS, ...MAGMA_FEEDERS];
    for (const p of MAGMA_POURS) {
      expect(p.lip[1]).toBeGreaterThan(30);
      const out = Math.hypot(p.pool[0] - p.lip[0], p.pool[1] - p.lip[2]);
      expect(out).toBeGreaterThan(p.w);
      const near = Math.min(
        ...rivers.flatMap((r) =>
          along(r.pts).map(([x, z]) => Math.hypot(x - p.pool[0], z - p.pool[1]) - r.w),
        ),
      );
      expect(near, p.id).toBeLessThan(p.r);
    }
  });

  it('levels the desert under all of it, and only the wells stand in your way', () => {
    const feet = cityFeet();
    for (const [x, z] of magmaFeet()) expect(levelAt(x, z, feet)).toBe(1);
    const solids = magmaSolids(-320);
    expect(solids).toHaveLength(MAGMA_WELLS.length);
    for (const s of solids) if (s.kind === 'column') expect(s.y0).toBe(-320);
  });
});
