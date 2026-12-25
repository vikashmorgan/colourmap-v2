import { describe, expect, it } from 'vitest';
import { CELL, fillClefts, NONE, readRocks, topAt } from './lizard-rocks';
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

  it('can be climbed to the top where the stone is smooth: a clear way up the wave', () => {
    let top: [number, number, number] = [0, 0, NONE];
    for (let x = -250; x < 250; x += 5)
      for (let z = -250; z < 250; z += 5) {
        const h = rocks.height(wave.x + x, wave.z + z);
        if (h > top[2]) top = [wave.x + x, wave.z + z, h];
      }
    expect(top[2]).toBeGreaterThan(40);
    // From some side, straight up, with no wall within the lizard's reach.
    const clear = Array.from({ length: 24 }, (_, i) => (i / 24) * Math.PI * 2).filter((a) => {
      for (let d = 0; d < 260; d += 3) {
        const [x, z] = [top[0] + Math.sin(a) * d, top[1] + Math.cos(a) * d];
        if (rocks.walls.some((w) => Math.hypot(w.x - x, w.z - z) < w.r + 2)) return false;
      }
      return true;
    });
    expect(clear.length).toBeGreaterThan(0);
  });

  it('gives each wall the height of its rock, so you may drop off it from above', () => {
    for (const w of rocks.walls) expect(w.top).toBe(rocks.height(w.x, w.z));
  });

  it('leaves the way under an arch open', () => {
    expect(topAt(arch, 8, 0)).toBeLessThan(12);
    expect(topAt(arch, -96, 0)).toBeGreaterThan(15);
  });

  it('fills a cleft too narrow to walk in with sand, and leaves slopes and crests alone', () => {
    const n = 21;
    const sheet = (f: (x: number) => number) =>
      Float32Array.from({ length: n * n }, (_, k) => 50 + f(((k % n) - 10) * CELL));
    const mid = 10 * n + 10;
    const cleft = sheet((x) => Math.abs(x) * 2);
    expect(fillClefts(cleft, n)[mid]).toBeGreaterThan(cleft[mid] + 3);
    for (const same of [sheet((x) => x * 1.5), sheet((x) => -Math.abs(x) * 2)])
      expect(fillClefts(same, n)[mid]).toBeCloseTo(same[mid], 3);
    expect(fillClefts(new Float32Array(n * n).fill(NONE), n)[mid]).toBe(NONE);
  });

  it('lets the lizard cross the gully behind the wave’s crest', () => {
    for (let d = 0; d < 60; d += 2) {
      const [x, z] = [27 + Math.sin(0.55) * d, 2563 + Math.cos(0.55) * d];
      expect(rocks.walls.every((w) => Math.hypot(w.x - x, w.z - z) > w.r)).toBe(true);
    }
  });
});
