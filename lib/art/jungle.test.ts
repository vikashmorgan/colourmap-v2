import { describe, expect, it } from 'vitest';
import {
  BLADDERS,
  FIGURE_AT,
  FIGURES,
  figureAt,
  HIVES,
  jungleSolids,
  LINE_OUT,
  lineGap,
  openGround,
  PEAKS,
  QUARTERS,
  TREE_KINDS,
  TREES,
  TUBES,
  WAYS,
} from './jungle';
import { BLADES, DOOR, jungleLand, MINE, shoreAt, TEMPLE } from './jungle-land';
import { insideSolid } from './mars-city';

const mirrored = (all: { x: number; z: number }[], within = 1) =>
  all.every((p) => all.some((q) => Math.hypot(q.x + p.x, q.z - p.z) < within));

describe('the plan of the jungle from the sky', () => {
  it('is the same left and right: the towers of stone and the hive towers', () => {
    expect(mirrored(PEAKS)).toBe(true);
    expect(mirrored(HIVES)).toBe(true);
    expect(HIVES).toHaveLength(QUARTERS.reduce((n, q) => n + q.n, 0));
  });

  it('stands two pairs of tall towers behind the great temple, clear of it', () => {
    const behind = PEAKS.slice(0, 4);
    expect(mirrored(behind)).toBe(true);
    for (const p of behind) {
      expect(p.z).toBeLessThan(TEMPLE.z);
      expect(p.h).toBeGreaterThan(450);
      expect(Math.abs(p.x) - p.r).toBeGreaterThan(150);
    }
  });

  it('engraves six figures between the ways, a sixth of a turn apart', () => {
    expect(FIGURES.map((f) => f.name)).toEqual([
      'hummingbird',
      'sun',
      'spider',
      'serpent',
      'ship',
      'condor',
    ]);
    const at = FIGURES.map((_, i) => figureAt(i));
    for (const [x, z] of at) expect(Math.hypot(x, z)).toBeCloseTo(FIGURE_AT);
    for (let i = 0; i < 6; i++) {
      const [a, b] = [at[i], at[(i + 1) % 6]];
      expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeCloseTo(FIGURE_AT);
    }
  });

  it('cuts the lines into the ground: in one on a way, clear of them off it', () => {
    for (const w of WAYS.slice(0, 3)) {
      const [x, z] = w.pts[Math.floor(w.pts.length / 3)];
      expect(lineGap(x, z)).toBeLessThan(0);
    }
    expect(lineGap(9000, 0)).toBe(LINE_OUT);
  });

  it('keeps the trees off the lines, the lake and the places', () => {
    expect(TREES.length).toBeGreaterThan(6000);
    expect(TREE_KINDS.every((k) => TREES.some((t) => t.kind === k))).toBe(true);
    for (const t of TREES) {
      expect(shoreAt(t.x, t.z)).toBeGreaterThan(0);
      expect(lineGap(t.x, t.z)).toBeGreaterThan(0);
      expect(Math.hypot(t.x - MINE.x, t.z - MINE.z)).toBeGreaterThan(MINE.r);
    }
    expect(openGround(TEMPLE.x, TEMPLE.z, 0)).toBe(false);
  });

  it('carries the red through tubes that never dip under the ground', () => {
    expect(TUBES.length).toBeGreaterThan(3);
    for (const t of TUBES) for (const p of t.pts) expect(p[1]).toBeGreaterThan(0);
  });
});

describe('what a ship can hit in the jungle', () => {
  const solids = jungleSolids(0);
  const hit = (x: number, y: number, z: number) => solids.some((s) => insideSolid(s, [x, y, z], 4));

  it('is solid where stone, towers and gas plants stand', () => {
    const [p, h] = [PEAKS[0], HIVES[0]];
    expect(hit(p.x, jungleLand(p.x, p.z) + p.h * 0.5, p.z)).toBe(true);
    expect(hit(h.x, jungleLand(h.x, h.z) + h.h * 0.6, h.z)).toBe(true);
    for (const e of [-1, 1]) expect(hit(e * BLADES.x, BLADES.y + 100, BLADES.z)).toBe(true);
    expect(BLADDERS.length).toBeGreaterThan(20);
  });

  it('leaves the way from the door over the lake open', () => {
    for (let z = DOOR.z; z > -330; z -= 10) expect(hit(0, 98, z), `z ${z}`).toBe(false);
  });
});
