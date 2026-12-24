import { describe, expect, it } from 'vitest';
import { MARS_WIND } from './mars-light';
import { crests, duneProfile, floorDip, SAND_SIZE, sandHeight, sandTile } from './mars-sand';

describe('the dunes', () => {
  it('climb slowly into their crest and drop steeply behind it', () => {
    expect(duneProfile(0)).toBe(0);
    const top = Array.from({ length: 101 }, (_, i) => duneProfile(i / 100));
    const crest = top.indexOf(Math.max(...top));
    expect(crest).toBeGreaterThan(70);
    expect(duneProfile(1)).toBeCloseTo(0);
  });

  it('repeat without a seam', () => {
    for (const v of [0.1, 0.45, 0.83]) {
      expect(sandHeight(0, v)).toBeCloseTo(sandHeight(1, v), 5);
      expect(sandHeight(v, 0)).toBeCloseTo(sandHeight(v, 1), 5);
    }
  });

  it('are painted level on the whole, with slopes that fit in the picture', () => {
    const t = sandTile();
    expect(t.length).toBe(SAND_SIZE ** 2 * 4);
    let sum = 0;
    let clipped = 0;
    for (let i = 0; i < t.length; i += 4) {
      sum += t[i];
      if (t[i] === 0 || t[i] === 255) clipped++;
    }
    expect(sum / SAND_SIZE ** 2).toBeCloseTo(127.5, -1);
    expect(clipped / SAND_SIZE ** 2).toBeLessThan(0.02);
  });

  it('only dip below the floor you fly over', () => {
    for (let x = -4000; x < 4000; x += 370) expect(floorDip(x, x * 0.7)).toBeLessThanOrEqual(0);
  });

  it('shed sand from crests in the open only, always the same ones', () => {
    const open = (x: number) => x > 0;
    const a = crests(40, 3000, MARS_WIND, open);
    expect(a).toHaveLength(40);
    expect(a.every(([x]) => x > 0)).toBe(true);
    expect(crests(40, 3000, MARS_WIND, open)).toEqual(a);
  });
});
