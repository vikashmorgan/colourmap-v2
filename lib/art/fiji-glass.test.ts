import { describe, expect, it } from 'vitest';

import {
  GLASS_LINES,
  GLASS_STYLES,
  glassChunkStyle,
  glassColour,
  glassStyleAt,
} from '@/lib/art/fiji-glass';
import { LAND_CHUNK, landChunk } from '@/lib/art/fiji-land';
import { lavaChunk } from '@/lib/art/fiji-lava';
import { LAP } from '@/lib/art/fiji-volcano';

describe('Fiji’s glass road in three designs ("one more futuristic with light trails")', () => {
  it('puts each design on its own stretches, every lap, only where the road is glass', () => {
    expect(glassStyleAt(100)).toBe('lagoon');
    expect(glassStyleAt(2500)).toBe('neon');
    expect(glassStyleAt(4500)).toBe('pearl');
    expect(glassStyleAt(LAP + 2500)).toBe('neon');
    expect(new Set(GLASS_STYLES.map((z) => z.style))).toEqual(new Set(['neon', 'pearl']));
    for (const z of GLASS_STYLES) {
      expect(z.from % LAND_CHUNK).toBe(0);
      expect(z.to % LAND_CHUNK).toBe(0);
      for (let s = z.from; s < z.to; s += LAND_CHUNK) {
        expect(landChunk(s) || lavaChunk(s)).toBe(false);
        expect(glassChunkStyle(s)).toBe(z.style);
      }
    }
  });

  it('gives only the futuristic one light trails, and each its own lines', () => {
    expect(GLASS_LINES.neon.trails).toBe(true);
    expect(GLASS_LINES.lagoon.trails || GLASS_LINES.pearl.trails).toBe(false);
    expect(GLASS_LINES.neon.edge).not.toEqual(GLASS_LINES.lagoon.edge);
  });

  it('colours them apart: neon dark and blue, pearl pale, lagoon aqua; aprons warm', () => {
    const [nr, ng, nb] = glassColour('neon', 10, 0, 9, 0.5, 0.5);
    expect(nb).toBeGreaterThan(nr + 0.2);
    expect(nr + ng + nb).toBeLessThan(1);
    const p = glassColour('pearl', 10, 0, 9, 0.5, 0.5);
    expect(Math.min(...p)).toBeGreaterThan(0.7);
    const l = glassColour('lagoon', 10, 0, 9, 0.5, 0.5);
    expect(l[1]).toBeGreaterThan(l[0]);
    for (const st of ['lagoon', 'pearl'] as const) {
      const a = glassColour(st, 10, 11, 9, 0.5, 0.5);
      expect(a[0]).toBeGreaterThan(a[2]);
    }
  });
});
