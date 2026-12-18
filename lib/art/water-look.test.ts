import { describe, expect, it } from 'vitest';
import { gradeOf, isWaterLook, MIST, mistLevel, VINTAGE, WATER_LOOKS } from './water-look';

describe('the water city look (2026-12-17: "monochrome feel"; 2026-12-18: "vintage bw")', () => {
  it('offers Vintage first, then Mist, and keeps the built colours as Neon', () => {
    expect(WATER_LOOKS.map((l) => l.id)).toEqual(['vintage', 'mist', 'neon']);
    expect(isWaterLook('vintage')).toBe(true);
    expect(isWaterLook('mist')).toBe(true);
    expect(isWaterLook('neon')).toBe(true);
    expect(isWaterLook('rainbow')).toBe(false);
    expect(isWaterLook(undefined)).toBe(false);
  });

  it('grades all of Nova City and Chinatown Run, and no other world', () => {
    for (const look of ['vintage', 'mist'] as const) {
      expect(mistLevel(look, 'nova')).toBe(1);
      expect(mistLevel(look, 'chinatown')).toBe(1);
      expect(mistLevel(look, 'gold')).toBe(0);
      expect(mistLevel(look, 'neon')).toBe(0);
    }
  });

  it('leaves every world as built in Neon', () => {
    expect(gradeOf('neon')).toBeNull();
    expect(mistLevel('neon', 'nova')).toBe(0);
    expect(mistLevel('neon', 'chinatown')).toBe(0);
    expect(gradeOf('vintage')).toBe(VINTAGE);
    expect(gradeOf('mist')).toBe(MIST);
  });

  it('keeps only a little of the rain streaks and flying motes in both ("reduce noise")', () => {
    for (const g of [VINTAGE, MIST]) {
      expect(g.RAIN).toBeLessThan(0.5);
      expect(g.MOTES).toBeLessThan(0.5);
      expect(g.BLOOM).toBeLessThan(0.5);
    }
  });

  it('Mist grades from dark sepia to amber, keeping a breath of colour', () => {
    expect(MIST.SHADOW[0]).toBeGreaterThan(MIST.SHADOW[2]);
    expect(MIST.LIGHT[0]).toBeGreaterThan(MIST.LIGHT[2]);
    expect(MIST.KEEP).toBeGreaterThan(0);
    expect(MIST.KEEP).toBeLessThan(0.25);
  });

  it('Vintage is black and white with a grain: grey ends, no colour kept, thrusters only a hint', () => {
    const spread = (c: readonly number[]) => Math.max(...c) - Math.min(...c);
    expect(spread(VINTAGE.SHADOW)).toBeLessThan(0.01);
    expect(spread(VINTAGE.LIGHT)).toBeLessThan(0.1);
    expect(spread(VINTAGE.FOG_COL)).toBeLessThan(0.02);
    expect(VINTAGE.KEEP).toBe(0);
    expect(VINTAGE.HOT).toBeLessThan(0.5);
    expect(VINTAGE.GRAIN).toBeGreaterThan(0);
    expect(VINTAGE.FOG).toBeGreaterThan(MIST.FOG);
  });

  it('never goes to pure black or white', () => {
    for (const g of [VINTAGE, MIST]) {
      expect(Math.min(...g.SHADOW)).toBeGreaterThan(0);
      expect(Math.max(...g.LIGHT)).toBeLessThan(1);
    }
  });
});
