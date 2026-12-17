import { describe, expect, it } from 'vitest';
import { isWaterLook, MIST, mistLevel, WATER_LOOKS } from './water-look';

describe('the water city look (2026-12-17: "monochrome feel")', () => {
  it('offers Mist first and keeps the built colours as Neon', () => {
    expect(WATER_LOOKS.map((l) => l.id)).toEqual(['mist', 'neon']);
    expect(isWaterLook('mist')).toBe(true);
    expect(isWaterLook('neon')).toBe(true);
    expect(isWaterLook('rainbow')).toBe(false);
    expect(isWaterLook(undefined)).toBe(false);
  });

  it('mists all of Nova City and Chinatown Run, and no other world', () => {
    expect(mistLevel('mist', 'nova')).toBe(1);
    expect(mistLevel('mist', 'chinatown')).toBe(1);
    expect(mistLevel('mist', 'gold')).toBe(0);
    expect(mistLevel('mist', 'neon')).toBe(0);
  });

  it('leaves every world as built in Neon', () => {
    expect(mistLevel('neon', 'nova')).toBe(0);
    expect(mistLevel('neon', 'chinatown')).toBe(0);
  });

  it('keeps only a little of the rain streaks and flying motes ("reduce noise")', () => {
    expect(MIST.RAIN).toBeLessThan(0.5);
    expect(MIST.MOTES).toBeLessThan(0.5);
  });

  it('grades from dark sepia to cream, never pure black or white, keeping a breath of colour', () => {
    expect(Math.min(...MIST.SHADOW)).toBeGreaterThan(0);
    expect(Math.max(...MIST.LIGHT)).toBeLessThan(1);
    expect(MIST.SHADOW[0]).toBeGreaterThan(MIST.SHADOW[2]);
    expect(MIST.LIGHT[0]).toBeGreaterThan(MIST.LIGHT[2]);
    expect(MIST.KEEP).toBeGreaterThan(0);
    expect(MIST.KEEP).toBeLessThan(0.25);
  });
});
