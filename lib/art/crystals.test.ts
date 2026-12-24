import { describe, expect, it } from 'vitest';
import {
  CRYSTAL_LOOKS,
  CRYSTAL_SHAPES,
  crystalShards,
  faceCorners,
  MAX_FACES,
  MAX_SHARDS,
  place,
  type Shard,
} from './crystals';

const cube: Shard = [
  [1, 0, 0, 1],
  [-1, 0, 0, 1],
  [0, 1, 0, 1],
  [0, -1, 0, 1],
  [0, 0, 1, 1],
  [0, 0, -1, 1],
];

describe('crystals', () => {
  it('finds the four corners of every face of a cube, and none on a face cut away', () => {
    const corners = faceCorners([...cube, [1, 0, 0, 5]]);
    expect(corners.slice(0, 6).map((c) => c.length)).toEqual([4, 4, 4, 4, 4, 4]);
    expect(corners[6]).toEqual([]);
  });

  it('carries a shard without changing its size', () => {
    const moved = faceCorners(place(cube, [3, 2, 1], [1, 1, 0], 0.7)).flat();
    for (const p of moved)
      expect(Math.hypot(p[0] - 3, p[1] - 2, p[2] - 1)).toBeCloseTo(Math.sqrt(3), 5);
  });

  it.each(CRYSTAL_SHAPES)('%s is made of closed shards of about the same reach', (shape) => {
    const shards = crystalShards(shape);
    expect(shards.length).toBeLessThanOrEqual(MAX_SHARDS);
    let far = 0;
    for (const shard of shards) {
      expect(shard.length).toBeLessThanOrEqual(MAX_FACES);
      const rings = faceCorners(shard).filter((r) => r.length);
      expect(rings.length).toBeGreaterThanOrEqual(6);
      // Closed: every corner is shared by at least three faces.
      const seen = rings.flat();
      for (const p of seen)
        expect(
          seen.filter((q) => Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) < 1e-3).length,
        ).toBeGreaterThanOrEqual(3);
      far = Math.max(far, ...seen.map((p) => Math.hypot(...p)));
    }
    expect(far).toBeGreaterThan(0.8);
    expect(far).toBeLessThan(1.35);
  });

  it('grows the same crystal every time', () => {
    expect(crystalShards('cluster')).toEqual(crystalShards('cluster'));
  });

  it('has looks in all four families, and only the glowing ones give light', () => {
    expect(new Set(CRYSTAL_LOOKS.map((l) => l.family)).size).toBe(4);
    expect(new Set(CRYSTAL_LOOKS.map((l) => l.id)).size).toBe(CRYSTAL_LOOKS.length);
    for (const l of CRYSTAL_LOOKS) expect(l.power > 0).toBe(l.family === 'glow');
  });
});
