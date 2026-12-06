import { describe, expect, it } from 'vitest';
import { fishColour, SEA_CLEAR } from '@/components/drive/fiji-sea-view';
import {
  clearOfDeck,
  DEEP,
  DOMES,
  fishAt,
  inDeep,
  roadDepth,
  SCHOOLS,
  SEA_FLOOR,
  STRAY,
  TUBE,
  tubeOn,
} from '@/lib/art/fiji-sea';
import { LAP } from '@/lib/art/fiji-volcano';
import { FIJI, FIJI_SEA, makeTrackWorld } from '@/lib/art/track';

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
    // The road never touches the sea floor.
    expect(FIJI_SEA - deepest - TUBE.H).toBeGreaterThan(SEA_FLOOR);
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
});
