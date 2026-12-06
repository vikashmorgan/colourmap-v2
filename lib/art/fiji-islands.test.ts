import { describe, expect, it } from 'vitest';
import {
  fijiIsland,
  fijiMaterials,
  isleHeight,
  SHADOW,
  shadowShift,
} from '@/components/drive/fiji-view';
import { deckGap, ISLES, islandIn, islandsBetween } from '@/lib/art/fiji-islands';
import { LAP } from '@/lib/art/fiji-volcano';
import { FIJI, FIJI_SEA, makeTrackWorld } from '@/lib/art/track';

const track = makeTrackWorld(FIJI).track;

describe('Fiji’s islands (docs/specs/drive-fiji.md, step 2)', () => {
  const lap = islandsBetween(track, 0, LAP);

  it('stand out on the sea, a good few a lap, on both sides', () => {
    expect(lap.length).toBeGreaterThanOrEqual(8);
    expect(lap.length).toBeLessThanOrEqual(Math.ceil(LAP / ISLES.EVERY));
    for (const isle of lap) {
      expect(isle.r).toBeGreaterThanOrEqual(ISLES.MIN_R);
      expect(isle.r).toBeLessThanOrEqual(ISLES.MAX_R);
      expect(isle.palms).toBeGreaterThanOrEqual(2);
      expect(isle.peak).toBeGreaterThan(1);
    }
  });

  it('never stand under the road or its rails, anywhere along it', () => {
    for (const isle of lap) {
      expect(deckGap(track, isle.x, isle.y, 0, 9500)).toBeGreaterThanOrEqual(
        isle.r + ISLES.CLEAR - 1e-6,
      );
    }
  });

  it('are the same whichever stretch you ask for, in order, each once', () => {
    const halves = [...islandsBetween(track, 0, 4321), ...islandsBetween(track, 4321, LAP)];
    expect(halves.map((i) => i.seed)).toEqual(lap.map((i) => i.seed));
    for (let i = 1; i < lap.length; i++) expect(lap[i].s).toBeGreaterThan(lap[i - 1].s);
    expect(islandIn(track, 3)).toBe(islandIn(track, 3));
    expect(islandIn(track, -1)).toBeNull();
  });

  it('rise from a wet beach to a green hill, and slope under the water past the sand', () => {
    expect(isleHeight(0, 9)).toBeCloseTo(9, 6);
    expect(isleHeight(1, 9)).toBeCloseTo(0.15, 6);
    expect(isleHeight(1.12, 9)).toBeLessThan(0);
    // No step anywhere across the island.
    for (let t = 0; t < 1.12; t += 0.01)
      expect(Math.abs(isleHeight(t + 0.01, 9) - isleHeight(t, 9))).toBeLessThan(0.35);
  });

  it('build as a group of their own, the lagoon drawn over the sea', () => {
    const g = fijiIsland(lap[0], FIJI_SEA, fijiMaterials());
    expect(g.children.length).toBe(2);
    expect(g.children[1].renderOrder).toBe(1);
  });
});

describe('shadows on Fiji’s sea', () => {
  it('fall away from the sun, longer the higher, never past the most', () => {
    const k = shadowShift(10, 0);
    expect(k.x).toBeCloseTo(-10 * SHADOW.PER_M, 9);
    expect(k.y).toBeCloseTo(0, 9);
    expect(Math.hypot(shadowShift(500, 1).x, shadowShift(500, 1).y)).toBeCloseTo(SHADOW.MAX, 9);
    expect(shadowShift(-3, 1)).toEqual({ x: -0, y: -0 });
  });
});

describe('Fiji’s glass road (2026-12-05: "glass … but still visible, so not complete transparent")', () => {
  it('lets the sea show through, but is never clear: tinted, lit by the sun, in seamed panels', async () => {
    const { FIJI_GLASS, fijiGlassMaterial } = await import('@/components/drive/fiji-view');
    const m = fijiGlassMaterial() as import('three').MeshPhongMaterial;
    expect(m.transparent).toBe(true);
    expect(m.opacity).toBe(FIJI_GLASS.OPACITY);
    expect(m.opacity).toBeGreaterThanOrEqual(0.55);
    expect(m.opacity).toBeLessThanOrEqual(0.85);
    expect(m.shininess).toBeGreaterThan(30);
    expect(Object.keys(FIJI_GLASS)).toEqual(['OPACITY']);
  });
});
