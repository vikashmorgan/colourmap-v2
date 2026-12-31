import { describe, expect, it } from 'vitest';
import {
  BLACK,
  BLACK_WAY,
  blackAt,
  FAILING,
  flicker,
  lampOf,
  VEINS,
  veinGlow,
} from './space-canyon-dark';
import { FRAMES } from './space-canyon-frames';
import { HALL, inCave, onCanyon } from './space-canyon-land';

describe('the dark passage', () => {
  it('is one stretch inside the mine, long enough to ride for some ten seconds', () => {
    expect(BLACK.to - BLACK.from).toBeGreaterThan(700);
    for (const s of [BLACK.from, BLACK.to]) expect(inCave(s)).toBeGreaterThan(0);
    expect(blackAt((BLACK.from + BLACK.to) / 2)).toBe(1);
    for (const s of [0, 600, HALL.from, HALL.to, BLACK.from - 1, BLACK.to + 1])
      expect(blackAt(s)).toBe(0);
  });

  it('is on the map where it is along the loop', () => {
    for (const p of BLACK_WAY) expect(onCanyon(...p.at).s).toBeCloseTo(p.s, 0);
  });
});

describe('the lamps', () => {
  const kinds = (from: number, to: number) =>
    FRAMES.flatMap((m, i) => (m.s > from && m.s < to ? [lampOf(i, 0), lampOf(i, 1)] : []));

  it('are broken on the last stretch, and nearly all dead in the dark', () => {
    expect(new Set(kinds(FAILING, BLACK.from))).toEqual(new Set(['broken']));
    const dark = kinds(BLACK.from + BLACK.edge, BLACK.to - BLACK.edge);
    expect(dark).not.toContain('lit');
    const trying = dark.filter((k) => k === 'broken').length;
    expect(trying).toBeGreaterThan(0);
    expect(trying).toBeLessThan(dark.length / 5);
  });

  it('mostly burn in the working mine', () => {
    const all = kinds(4060, HALL.from);
    expect(all.filter((k) => k === 'lit').length).toBeGreaterThan(all.length * 0.8);
    expect(all).toContain('broken');
  });

  it('flicker unevenly, and never flash three times in a second', () => {
    for (let seed = 0; seed < 60; seed++) {
      const flashes: number[] = [];
      let up = false;
      let [least, most] = [1, 0];
      for (let t = 0; t < 60; t += 0.02) {
        const k = flicker(t, seed);
        [least, most] = [Math.min(least, k), Math.max(most, k)];
        if (!up && k > 0.5) flashes.push(t);
        up = up ? k > 0.25 : k > 0.5;
      }
      expect(least).toBeGreaterThan(0);
      expect(least).toBeLessThan(0.1);
      expect(most).toBeLessThanOrEqual(1);
      expect(most).toBeGreaterThan(0.75);
      flashes.forEach((t, i) => {
        if (i > 1) expect(t - flashes[i - 2]).toBeGreaterThan(1);
      });
    }
  });
});

describe('the veins of ore', () => {
  it('lie close together in the dark and never in the yellow hall', () => {
    for (const v of VEINS) {
      expect(inCave(v.s)).toBeGreaterThan(0);
      expect(v.s + v.long < HALL.from || v.s > HALL.to).toBe(true);
    }
    const dark = VEINS.filter((v) => blackAt(v.s) > 0).length;
    expect(dark).toBeGreaterThan(VEINS.length / 2);
  });

  it('glow brightest just before you', () => {
    expect(veinGlow(22)).toBeCloseTo(1);
    expect(veinGlow(200)).toBeLessThan(0.15);
    expect(veinGlow(-80)).toBeLessThan(0.15);
    expect(veinGlow(200)).toBeGreaterThan(0);
  });
});
