import { describe, expect, it } from 'vitest';
import {
  apronAt,
  edges,
  HARVEST,
  levelOf,
  MINE,
  mineAt,
  mineRows,
  poolAt,
  roadAt,
  SANDFALL,
  sandAt,
} from './deep-mine';
import { ARENA } from './space';

const TAU = Math.PI * 2;

describe('the deep mine', () => {
  it('lies inside the edge of the fight', () => {
    expect(Math.hypot(MINE.x, MINE.z) + MINE.r).toBeLessThan(ARENA);
  });

  it('goes from the rim to the floor', () => {
    const rows = mineRows();
    const [top, foot] = [mineAt(2, rows[0]), mineAt(2, rows[rows.length - 1])];
    expect(top.p[1]).toBeCloseTo(0, 5);
    expect(foot.p[1]).toBeCloseTo(-MINE.deep, 5);
    expect(Math.hypot(foot.p[0], foot.p[2])).toBeLessThan(Math.hypot(top.p[0], top.p[2]) / 2);
  });

  it('winds on where it began: a whole turn round is one row further down', () => {
    for (const q of [0.5, 1.2, 2.7, 4.1]) {
      const a = mineAt(1e-9, q).p;
      const b = mineAt(TAU - 1e-9, q + 1).p;
      for (let i = 0; i < 3; i++) expect(a[i]).toBeCloseTo(b[i], 1);
    }
  });

  it('has a road that is lower with every turn', () => {
    for (let k = 1; k < 4; k++) expect(roadAt(2.2, k)[1]).toBeLessThan(roadAt(2.2, k - 1)[1] - 40);
  });

  it('turns from sand to ore on the way in, and stays sand where the sand runs over', () => {
    const mean = (r: number) => {
      let s = 0;
      for (let i = 0; i < 60; i++) s += apronAt(2 + (i / 60) * 4, r).ore;
      return s / 60;
    };
    expect(mean(MINE.out)).toBeLessThan(0.05);
    expect(mean(MINE.r + 160)).toBeGreaterThan(mean(MINE.r + 260));
    expect(mean(MINE.r + 10)).toBeGreaterThan(0.8);
    expect(sandAt(SANDFALL, 0.5)).toBe(1);
    expect(sandAt(SANDFALL + Math.PI, 0.5)).toBe(0);
  });
});

describe('the harvest terraces', () => {
  it('step outward and down, never crossing', () => {
    for (let i = 0; i < 90; i++) {
      const e = edges((i / 90) * TAU);
      for (let k = 1; k < e.length; k++) expect(e[k]).toBeGreaterThan(e[k - 1] + 5);
    }
    for (let k = 1; k <= HARVEST.levels; k++) expect(levelOf(k)).toBeLessThan(levelOf(k - 1));
    expect(levelOf(HARVEST.levels)).toBeGreaterThan(0);
  });

  it('splits a step into pools with walls between them', () => {
    const ids = new Set<number>();
    let least = 99;
    for (let i = 0; i < 2000; i++) {
      const { id, wall } = poolAt((i / 2000) * TAU, 12, 300);
      ids.add(id);
      least = Math.min(least, wall);
    }
    expect(ids.size).toBeGreaterThan(5);
    expect(least).toBeLessThan(1);
  });
});
