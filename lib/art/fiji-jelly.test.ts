import { describe, expect, it } from 'vitest';

import {
  FILM,
  filmAmount,
  hitsJelly,
  JELLIES,
  JELLY,
  lapStartOf,
  SHOCK,
  shockAmount,
} from '@/lib/art/fiji-jelly';
import { RINGS } from '@/lib/art/fiji-trip';
import { LAP } from '@/lib/art/fiji-volcano';
import { FIJI, FIJI_SEA, heightAt, makeTrackWorld } from '@/lib/art/track';

const track = makeTrackWorld(FIJI).track;

describe('Fiji’s jellyfish (2026-12-06: "psychedelic effect only if you hit a jellyfish")', () => {
  it('float over the glass road, both kinds, none over a gap or in the deep', () => {
    expect(JELLIES.some((j) => j.kind === 'trip')).toBe(true);
    expect(JELLIES.some((j) => j.kind === 'shock')).toBe(true);
    for (const j of JELLIES) {
      for (const d of [-60, 0, 60]) expect(FIJI.gap?.(j.s + d)).toBeFalsy();
      expect(heightAt(track, j.s, 0)).toBeGreaterThan(FIJI_SEA);
      expect(Math.abs(j.u)).toBeLessThan(FIJI.half(j.s) - JELLY.R);
      for (const r of [...RINGS.AT, ...FILM.AT]) expect(Math.abs(j.s - r)).toBeGreaterThan(80);
    }
  });

  it('are hit by driving straight into them, lap after lap; not from beside or high above', () => {
    const j = JELLIES[0];
    expect(hitsJelly(j, 0, j.s + 1, j.u, 0.5)).toBe(true);
    expect(hitsJelly(j, LAP, LAP + j.s, j.u + 1, 1)).toBe(true);
    expect(hitsJelly(j, 0, j.s, j.u + 4, 0.5)).toBe(false);
    expect(hitsJelly(j, 0, j.s, j.u, 8)).toBe(false);
    expect(lapStartOf(LAP + 5)).toBe(LAP);
  });

  it('shocks sharply then lets go; the film look comes on and eases off', () => {
    expect(shockAmount(0)).toBe(1);
    expect(shockAmount(SHOCK.LAST / 2)).toBeLessThan(0.3);
    expect(shockAmount(SHOCK.LAST + 0.1)).toBe(0);
    expect(SHOCK.SLOW).toBeGreaterThan(0.2);
    expect(filmAmount(-1)).toBe(0);
    expect(filmAmount(FILM.IN + 1)).toBe(1);
    expect(filmAmount(FILM.LIFE)).toBe(0);
  });
});
