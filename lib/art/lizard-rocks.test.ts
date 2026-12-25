import { describe, expect, it } from 'vitest';
import { NONE, readRocks, topAt } from './lizard-rocks';
import { FORMATIONS } from './mars-formations';

const wave = FORMATIONS.find((f) => f.kind === 'wave' && f.z > 2000) as (typeof FORMATIONS)[0];
const arch = FORMATIONS.find((f) => f.kind === 'arch') as (typeof FORMATIONS)[0];
const comb = FORMATIONS.find((f) => f.kind === 'honeycomb') as (typeof FORMATIONS)[0];

describe('the rocks as ground and walls', () => {
  const rocks = readRocks((f) => f === comb || f === wave);

  it('has no say away from the rocks', () => {
    expect(rocks.height(comb.x + 900, comb.z)).toBe(NONE);
    expect(topAt(comb, 9999, 0)).toBe(NONE);
  });

  it('gives the banked sand its height, rising toward the rock', () => {
    const at = (d: number) => rocks.height(comb.x + d, comb.z);
    const edge = [130, 120, 110, 100].map(at).filter((h) => h > NONE);
    expect(edge.length).toBeGreaterThan(1);
    expect(edge.at(-1)).toBeGreaterThan(edge[0]);
  });

  it('stands walls along the rock’s foot, and none on the open sand', () => {
    expect(rocks.walls.length).toBeGreaterThan(20);
    for (const w of rocks.walls) {
      const near = Math.min(...[comb, wave].map((f) => Math.hypot(w.x - f.x, w.z - f.z) / f.scale));
      expect(near).toBeLessThan(270);
    }
  });

  it('leaves the way under an arch open', () => {
    expect(topAt(arch, 8, 0)).toBeLessThan(12);
    expect(topAt(arch, -96, 0)).toBeGreaterThan(15);
  });
});
