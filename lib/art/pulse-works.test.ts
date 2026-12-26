import { describe, expect, it } from 'vitest';
import { insideSolid, MARS_ARCH, marsCitySolids } from './mars-city';
import { MAGMA_FIELDS } from './mars-magma';
import { SULFUR } from './mars-sulfur';
import {
  bundle,
  CHIMNEYS,
  INTAKES,
  PIPELINES,
  PORTAL,
  REACTOR,
  RIFTS,
  riftFeet,
  STACK_ROWS,
  TANKS,
  trestles,
  worksSolid,
} from './pulse-works';
import { MARS_GROUND, marsDishSpots } from './space';

const OWN = ['pier', 'reactor', 'tank', 'chimney', 'intake', 'pipeline'];

describe('the pulse factory plan', () => {
  const solids = marsCitySolids(MARS_GROUND);
  const others = solids.filter((s) => !OWN.includes(s.tag));

  it('stands each pump station in a sulfur lake or the great magma field, with a pipeline from it', () => {
    for (const i of INTAKES) {
      const lake = [...SULFUR, ...MAGMA_FIELDS].find(
        (f) => Math.hypot(f.x - i.x, f.z - i.z) + i.r < f.r,
      );
      expect(lake?.id).toBe(i.id);
      const from = PIPELINES.find((p) => p.id === i.id)?.pts[0] ?? [0, 0, 0];
      expect(Math.hypot(from[0] - i.x, from[2] - i.z)).toBeLessThan(i.r * 1.6);
    }
  });

  it('runs the pipelines clear of every building but the hall they feed, and of the dishes', () => {
    for (const p of PIPELINES)
      for (let i = 1; i < p.pts.length; i++)
        for (let u = 0; u <= 1; u += 0.05) {
          const at = [0, 1, 2].map((k) => p.pts[i - 1][k] + (p.pts[i][k] - p.pts[i - 1][k]) * u);
          const hit = others.filter((s) =>
            insideSolid(s, [at[0], MARS_GROUND + at[1], at[2]], bundle(p)),
          );
          for (const s of hit) expect(['vault', 'pumps']).toContain(s.tag);
          for (const d of marsDishSpots())
            expect(Math.hypot(d[0] - at[0], d[2] - at[2])).toBeGreaterThan(40);
        }
  });

  it('steps the pipelines up into gates with room to fly under', () => {
    for (const id of ['house', 'domes', 'mesas', 'plain']) {
      const p = PIPELINES.find((q) => q.id === id) as (typeof PIPELINES)[number];
      let gates = 0;
      for (let i = 1; i < p.pts.length; i++) {
        const [a, b] = [p.pts[i - 1], p.pts[i]];
        if (a[1] !== PORTAL.high || b[1] !== PORTAL.high) continue;
        gates++;
        expect(Math.hypot(b[0] - a[0], b[2] - a[2])).toBeCloseTo(PORTAL.wide);
        const under: [number, number, number] = [
          (a[0] + b[0]) / 2,
          MARS_GROUND + PORTAL.high / 2,
          (a[2] + b[2]) / 2,
        ];
        expect(solids.some((s) => insideSolid(s, under, 12))).toBe(false);
      }
      expect(gates).toBeGreaterThan(0);
    }
  });

  it('holds the low runs up on trestles, and none under a gate', () => {
    for (const p of PIPELINES) {
      const legs = trestles(p);
      expect(legs.length).toBeGreaterThan(0);
      for (const t of legs) {
        expect(t.at[1]).toBeLessThan(PORTAL.high);
        expect(Math.hypot(...t.along)).toBeCloseTo(1);
      }
    }
  });

  it('runs the cracks to the works over open ground, levelled for them', () => {
    for (const r of RIFTS) {
      const end = r.pts[r.pts.length - 1];
      expect(Math.hypot(end[0] - REACTOR.x, end[1] - REACTOR.z)).toBeLessThan(220);
      for (let i = 1; i < r.pts.length; i++)
        for (let u = 0; u <= 1; u += 0.1) {
          const [a, b] = [r.pts[i - 1], r.pts[i]];
          const at: [number, number, number] = [
            a[0] + (b[0] - a[0]) * u,
            MARS_GROUND + 8,
            a[1] + (b[1] - a[1]) * u,
          ];
          expect(solids.some((s) => insideSolid(s, at, 4))).toBe(false);
          expect(riftFeet().some((f) => Math.hypot(f[0] - at[0], f[1] - at[2]) < 45)).toBe(true);
        }
    }
  });

  it('leaves the way under the reactor open, and makes the rest solid', () => {
    const own = worksSolid(0, MARS_ARCH);
    for (let x = MARS_ARCH.x - 100; x <= MARS_ARCH.x + 100; x += 10)
      expect(own.some((s) => insideSolid(s, [x, 60, 0], 10))).toBe(false);
    expect(own.some((s) => insideSolid(s, [REACTOR.x, REACTOR.y, REACTOR.z]))).toBe(true);
    for (const t of [...TANKS, ...CHIMNEYS, ...STACK_ROWS.flat()])
      expect(own.some((s) => insideSolid(s, [t.x, t.h / 2, t.z]))).toBe(true);
  });

  it('stands the small stacks clear of every building, pipe and each other', () => {
    const small = STACK_ROWS.flat();
    for (const v of small)
      for (let y = 2; y < v.h; y += 6) {
        const hit = solids.filter(
          (s) =>
            !(s.kind === 'column' && s.x === v.x && s.z === v.z) &&
            insideSolid(s, [v.x, MARS_GROUND + y, v.z], v.r),
        );
        expect(hit.map((s) => s.tag)).toEqual([]);
      }
  });
});
