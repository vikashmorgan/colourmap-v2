import { describe, expect, it } from 'vitest';
import { ZONES } from './sky-company';
import {
  bubble,
  CREAM,
  CREAM_UNDER,
  contrast,
  FAMILIES,
  HUES,
  hue,
  INK,
  MANY,
  NIGHT,
  WORDS,
} from './sky-language';

const TIMES = Array.from({ length: 24 }, (_, i) => i * 2.7);
/** A colour as it is when it shines less. */
const dim = (hex: string, lit: number) =>
  `#${[1, 3, 5]
    .map((i) =>
      Math.round(Number.parseInt(hex.slice(i, i + 2), 16) * lit)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;

describe('the colours', () => {
  it('run from warm to cool and round again, without a jump', () => {
    expect(hue(0)).toBe(HUES[0]);
    expect(hue(1)).toBe(HUES[0]);
    expect(hue(-0.25)).toBe(hue(0.75));
    for (let u = 0; u < 1; u += 0.01) expect(contrast(hue(u), hue(u + 0.01))).toBeLessThan(1.1);
  });
  it('can be read on, awake or asleep, and on the night', () => {
    expect(contrast(CREAM, NIGHT)).toBeGreaterThan(7);
    for (let u = 0; u < 1; u += 0.05) {
      expect(contrast(dim(hue(u), 0.9), INK), `awake ${u}`).toBeGreaterThan(4.5);
      expect(contrast(dim(hue(u), 0.48), CREAM), `asleep ${u}`).toBeGreaterThan(4.5);
    }
    expect(CREAM_UNDER).toBeGreaterThan(0.5);
    expect(CREAM_UNDER).toBeLessThan(0.9);
  });
  it('tell the four parts of a wall apart', () => {
    ZONES.forEach((a, i) => {
      for (const b of ZONES.slice(i + 1)) expect(Math.abs(a.u - b.u)).toBeGreaterThan(0.15);
    });
  });
});

describe('the eight families', () => {
  it('fit in their place, at any time', () => {
    for (const f of FAMILIES.keys())
      for (const t of TIMES)
        for (let i = 0; i < MANY; i++) {
          const b = bubble(f, i, t);
          expect(Math.abs(b.at[0]), FAMILIES[f].id).toBeLessThan(2.1);
          expect(Math.abs(b.at[1]), FAMILIES[f].id).toBeLessThan(2.1);
          expect(b.lit).toBeGreaterThanOrEqual(0);
          expect(b.lit).toBeLessThanOrEqual(1.16);
        }
  });
  it('are always moving, and never jump', () => {
    for (const f of FAMILIES.keys()) {
      let moved = 0;
      for (let t = 0; t < 30; t += 1 / 30)
        for (let i = 0; i < MANY; i += 5) {
          const [a, b] = [bubble(f, i, t), bubble(f, i, t + 1 / 30)];
          const step =
            Math.hypot(...a.at.map((v, k) => v - b.at[k])) + Math.abs(a.lit - b.lit) * 0.5;
          expect(step, FAMILIES[f].id).toBeLessThan(0.12);
          moved += step;
        }
      expect(moved, FAMILIES[f].id).toBeGreaterThan(0.5);
    }
  });
  it('say every word they have somewhere, and no other', () => {
    const said = new Set<number>();
    for (const f of FAMILIES.keys()) for (let i = 0; i < MANY; i++) said.add(bubble(f, i, 0).word);
    said.delete(-1);
    expect([...said].sort((a, b) => a - b)).toEqual([...WORDS.keys()]);
  });
});
