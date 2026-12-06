import { describe, expect, it } from 'vitest';

import {
  LAND_CHUNK,
  LAP_IN_CHUNKS,
  landChunk,
  landColour,
  SURFACES,
  surfaceAt,
} from '@/lib/art/fiji-land';
import { inDeep } from '@/lib/art/fiji-sea';
import { ISLAND, LAP } from '@/lib/art/fiji-volcano';
import { FIJI, FIJI_SEA, heightAt, makeTrack } from '@/lib/art/track';

describe('Fiji’s land road (2026-12-06: "an earthly road for when you are on the island")', () => {
  it('lays sand, earth, jungle earth and sand again, end to end on the island', () => {
    expect(SURFACES.map((z) => z.kind)).toEqual(['sand', 'earth', 'jungle', 'sand']);
    for (let i = 1; i < SURFACES.length; i++) expect(SURFACES[i].from).toBe(SURFACES[i - 1].to);
    expect(SURFACES[0].from).toBeGreaterThanOrEqual(ISLAND.FROM);
    expect(SURFACES[SURFACES.length - 1].to).toBeLessThanOrEqual(ISLAND.TO);
    // A long stretch to race on land: well over 2 km.
    expect(SURFACES[SURFACES.length - 1].to - SURFACES[0].from).toBeGreaterThan(2000);
  });

  it('starts and ends each stretch on a chunk’s edge, every lap', () => {
    expect(Number.isInteger(LAP_IN_CHUNKS)).toBe(true);
    for (const z of SURFACES) {
      expect(z.from % LAND_CHUNK).toBe(0);
      expect(z.to % LAND_CHUNK).toBe(0);
    }
    for (const lap of [0, 1, 3])
      for (let s0 = lap * LAP; s0 < (lap + 1) * LAP; s0 += LAND_CHUNK)
        expect(landChunk(s0)).toBe(surfaceAt(s0) !== null);
  });

  it('keeps the glass everywhere else: over the sea, under it, in the volcano', () => {
    expect(surfaceAt(1000)).toBeNull();
    expect(surfaceAt(7000)).toBeNull();
    expect(surfaceAt(12000)).toBeNull();
    expect(landColour(1000, 0, 0.5)).toBeNull();
  });

  it('runs above the water and out of the tunnel all along', () => {
    const t = makeTrack(FIJI);
    for (const z of SURFACES)
      for (let s = z.from; s < z.to; s += 20) {
        expect(heightAt(t, s, 0)).toBeGreaterThan(FIJI_SEA);
        expect(inDeep(s) === null || s > 8600).toBe(true);
      }
  });

  it('wears ruts where the wheels run, and blends one surface into the next', () => {
    const mid = landColour(9200, 0, 0.5)!;
    const rut = landColour(9200, 3.4, 0.5)!;
    expect(rut[0]).toBeLessThan(mid[0]);
    const sand = landColour(8760, 0, 0.5)!;
    const earth = landColour(9200, 0, 0.5)!;
    expect(sand[0]).toBeGreaterThan(earth[0] * 1.5);
    const edge = landColour(8879, 0, 0.5)!;
    expect(edge[0]).toBeLessThan(sand[0]);
    expect(edge[0]).toBeGreaterThan(earth[0]);
  });
});
