import { describe, expect, it } from 'vitest';
import { fishColour, SEA_CLEAR } from '@/components/drive/fiji-sea-view';
import {
  clearOfDeck,
  DEEP,
  DOMES,
  darkAt,
  fishAt,
  floorAt,
  GLOW_CLEAR,
  glowsFor,
  inDeep,
  roadDepth,
  SCHOOLS,
  SEA_FLOOR,
  STRAY,
  TRENCH,
  TUBE,
  trenchDrop,
  tubeOn,
} from '@/lib/art/fiji-sea';
import { LAP } from '@/lib/art/fiji-volcano';
import { FIJI, FIJI_SEA, heightAt, makeTrackWorld } from '@/lib/art/track';

const track = makeTrackWorld(FIJI).track;

describe('Fiji under the sea (docs/specs/drive-fiji.md, step 3)', () => {
  it('sinks the road deep under the water once a lap, in its deep stretch, and only there', () => {
    let deepest = 0;
    let tubed = 0;
    for (let s = 0; s < LAP; s += 5) {
      if (FIJI.gap?.(s)) continue;
      const d = roadDepth(track, s);
      if (d > 0) expect(inDeep(s)).not.toBeNull();
      if (tubeOn(d)) tubed += 5;
      deepest = Math.max(deepest, d);
    }
    expect(deepest).toBeGreaterThan(14);
    expect(tubed).toBeGreaterThan(300);
    // The road never touches the sea floor, trench and all.
    for (let s = DEEP.FROM; s < DEEP.TO; s += 10)
      expect(heightAt(track, s, 0) - 2).toBeGreaterThan(floorAt(s));
    expect(floorAt(3000)).toBe(SEA_FLOOR);
  });

  it('knows the deep stretch lap after lap, with room to spare', () => {
    expect(inDeep(DEEP.FROM)).toBe(0);
    expect(inDeep(DEEP.TO + DEEP.LAP)).toBe(DEEP.TO - DEEP.FROM);
    expect(inDeep(DEEP.FROM - 100)).toBeNull();
    expect(inDeep(DEEP.FROM - 100, 200)).toBe(-100);
    expect(inDeep(3000)).toBeNull();
  });

  it('starts the tube only where its roof is all but under the water', () => {
    expect(tubeOn(TUBE.H)).toBe(true);
    expect(tubeOn(TUBE.H - TUBE.OUT - 0.1)).toBe(false);
    expect(tubeOn(-5)).toBe(false);
  });

  it('keeps the domes of Atlantis well back from the road, on both sides', () => {
    for (const d of DOMES) {
      expect(inDeep(d.s)).not.toBeNull();
      expect(clearOfDeck(track, 0, d.s, d.u)).toBeGreaterThan(d.r + SEA_CLEAR.DOME);
    }
    expect(DOMES.some((d) => d.u > 0)).toBe(true);
    expect(DOMES.some((d) => d.u < 0)).toBe(true);
  });

  it('keeps every school, as it weaves, clear of the tube, under the surface, over the floor', () => {
    for (const k of SCHOOLS) {
      expect(inDeep(k.s)).not.toBeNull();
      expect(clearOfDeck(track, 0, k.s, k.u)).toBeGreaterThan(
        k.r + STRAY.OUT + SEA_CLEAR.SCHOOL - STRAY.OUT,
      );
      expect(k.depth - STRAY.UP).toBeGreaterThan(1);
      expect(FIJI_SEA - k.depth - STRAY.UP).toBeGreaterThan(SEA_FLOOR);
      for (let i = 0; i < k.n; i++)
        for (const t of [0, 3.7, 11.2]) {
          const f = fishAt(k, i, t);
          expect(Math.hypot(f.dx, f.dy)).toBeLessThanOrEqual(k.r + STRAY.OUT + 1e-9);
          expect(Math.abs(f.dz)).toBeLessThanOrEqual(STRAY.UP + 1e-9);
        }
    }
    expect(SCHOOLS.filter((k) => k.shark).length).toBeGreaterThanOrEqual(2);
  });

  it('swims each fish along its circle, facing about the way it goes (it weaves)', () => {
    const k = SCHOOLS[0];
    const a = fishAt(k, 3, 1);
    const b = fishAt(k, 3, 1.01);
    const move = Math.atan2(b.dy - a.dy, b.dx - a.dx);
    const diff = Math.atan2(Math.sin(move - a.h), Math.cos(move - a.h));
    expect(Math.abs(diff)).toBeLessThan(0.7);
  });

  it('paints the fish in tropical colours, smoothly from hue to hue', () => {
    for (let h = 0; h < 1; h += 0.05) {
      const c = fishColour(h);
      for (const v of c) expect(v).toBeGreaterThanOrEqual(0);
      expect(Math.max(...c)).toBeGreaterThan(0.3);
    }
    expect(fishColour(1)).toEqual(fishColour(0));
  });

  it('plunges into the dark deep mid-tunnel ("all the way to deeper parts of the ocean")', () => {
    const mid = roadDepth(track, TRENCH.AT);
    expect(mid).toBeGreaterThan(60);
    expect(trenchDrop(TRENCH.AT)).toBeCloseTo(TRENCH.DROP, 5);
    expect(trenchDrop(TRENCH.AT + TRENCH.HALF + 1)).toBe(0);
    expect(darkAt(5)).toBe(0);
    expect(darkAt(mid)).toBeGreaterThan(0.9);
    // The plunge stays drivable: no grade steeper than 14 %.
    for (let s = TRENCH.AT - TRENCH.HALF; s < TRENCH.AT + TRENCH.HALF; s += 5) {
      const g = Math.abs(heightAt(track, s + 5, 0) - heightAt(track, s, 0)) / 5;
      expect(g).toBeLessThan(0.14);
    }
  });

  it('lights the dark with creatures of light, clear of the tube and over the floor', () => {
    const half = FIJI.half(TRENCH.AT);
    const glows = glowsFor((s) => heightAt(track, s, 0), half);
    expect(glows.length).toBeGreaterThan(40);
    expect(new Set(glows.map((g) => g.kind))).toEqual(new Set(['jelly', 'string', 'spark']));
    for (const g of glows) {
      const road = heightAt(track, g.s, 0);
      const z = FIJI_SEA - g.depth;
      expect(z).toBeLessThan(FIJI_SEA);
      expect(z).toBeGreaterThan(floorAt(g.s));
      const aside = Math.abs(g.u) >= half + GLOW_CLEAR.SIDE - 1e-6;
      expect(aside || z - g.size > road + TUBE.H).toBe(true);
    }
  });
});
