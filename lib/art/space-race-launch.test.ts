import { describe, expect, it } from 'vitest';
import { TRACKS } from './race-track';
import { GROUNDS } from './space-race-fans';
import {
  BANG,
  BLAZE,
  bangAt,
  columnsAt,
  columnsOn,
  lampsAt,
  ROAR,
  revAt,
} from './space-race-launch';

const grid = (count: number) => ({ phase: 'grid' as const, count, time: 0 });
const race = (time: number) => ({ phase: 'race' as const, count: 0, time });

describe('the go of a race on Mars', () => {
  it('stands its fires on both sides, clear of every lane and of the first row of fans', () => {
    for (const id of ['canyon', 'rally'] as const) {
      const all = columnsAt(id);
      expect(all.filter((c) => c.left > 0)).toHaveLength(all.length / 2);
      const widest = Math.max(...TRACKS[id].lanes.map(Math.abs));
      for (const c of all) {
        expect(Math.abs(c.left)).toBeGreaterThan(widest + 12);
        expect(Math.abs(c.left)).toBeGreaterThan(GROUNDS[id].open + 9);
      }
    }
  });

  it('lights one small pair on each number, and all of them in a run at the go', () => {
    const seen = [3, 2, 1].flatMap((n) => columnsOn(n));
    expect(new Set(seen.map((c) => c.column)).size).toBe(6);
    const go = columnsOn(0);
    expect(new Set(go.map((c) => c.column)).size).toBe(columnsAt('canyon').length);
    expect(go[0].after).toBe(0);
    expect(go[go.length - 1].after).toBeGreaterThan(0.5);
    expect(go[go.length - 1].after).toBeLessThan(1.5);
    for (const c of seen) expect(c.strong).toBeLessThan(go[0].strong / 2);
  });

  it('revs the engines on each number, hardest at the go, and then lets them settle', () => {
    expect(revAt(grid(2.98))).toBeGreaterThan(revAt(grid(2.2)) + 0.1);
    expect(revAt(grid(1.98))).toBeGreaterThan(revAt(grid(2.98)));
    expect(revAt(grid(0.01))).toBeGreaterThan(0.95);
    expect(revAt(race(0))).toBe(1);
    expect(revAt(race(2.5))).toBeLessThan(0.5);
    expect(revAt(race(ROAR + 0.1))).toBe(0);
    // While the drone films they only tick over.
    expect(revAt(grid(3), true)).toBeLessThan(0.15);
  });

  it('explodes once, at the go', () => {
    expect(bangAt(grid(1))).toBe(-1);
    expect(bangAt(race(0.4))).toBe(0.4);
    expect(bangAt(race(BANG + 1))).toBe(-1);
  });
});

describe('the three lights over the start', () => {
  const grid = (count: number) => lampsAt({ phase: 'grid', count, time: 0 });
  it('come on one after the other, one with each number, and none while the drone films', () => {
    const lit = (count: number) => grid(count).since.filter((s) => s >= 0).length;
    expect([3, 2.9, 1.9, 0.9].map(lit)).toEqual([0, 1, 2, 3]);
    expect(grid(1.5).since[1]).toBeCloseTo(0.5);
    expect(grid(0.5).go).toBe(-1);
  });
  it('blaze on together after the go, then go out, and stay dark on later laps', () => {
    const race = (time: number) => lampsAt({ phase: 'race', count: 0, time });
    expect(race(0.2)).toEqual({ since: [3.2, 2.2, 1.2], go: 0.2 });
    expect(race(BLAZE + 0.1)).toEqual({ since: [-1, -1, -1], go: -1 });
    expect(lampsAt(null).since).toEqual([-1, -1, -1]);
  });
});
