import { describe, expect, it } from 'vitest';
import { SHOPS } from '@/lib/art/space-canyon-start';
import { START_WORD } from './canyon-letters';
import { MINE_NAME } from './canyon-mine';
import { SALOON_LINE, SALOON_NAME } from './canyon-saloon';
import { CYRILLIC, grown, type Plate, wordWide } from './cyrillic';

const ring = (p: Plate) =>
  p.reduce((sum, [x, y], i) => {
    const [u, v] = p[(i + 1) % p.length];
    return sum + (x * v - u * y) / 2;
  }, 0);

describe('the Russian letters', () => {
  it('has a letter for everything on the signs at the start', () => {
    const says = [START_WORD, MINE_NAME, SALOON_NAME, SALOON_LINE, ...SHOPS.map((s) => s.sign)];
    for (const c of says.join('').replaceAll(' ', '')) expect(CYRILLIC[c], c).toBeDefined();
  });

  it('are heavy, as on a poster, and stay on their board', () => {
    for (const [c, plates] of Object.entries(CYRILLIC)) {
      const ink = plates.reduce((sum, p) => sum + Math.abs(ring(p)), 0);
      expect(ink, c).toBeGreaterThan(0.5);
      for (const [x, y] of plates.flat()) {
        expect(Math.abs(x - 0.55), c).toBeLessThan(0.65);
        expect(Math.abs(y - 0.8), c).toBeLessThan(1.15);
      }
    }
  });

  it('grow on all sides and shrink again, whichever way round they are drawn', () => {
    const square: Plate = [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ];
    expect(ring(grown(square, 0.1))).toBeCloseTo(1.44);
    expect(ring(grown([...square].reverse(), 0.1))).toBeCloseTo(-1.44);
    expect(ring(grown(square, -0.1))).toBeCloseTo(0.64);
  });

  it('knows how wide a word is', () => {
    expect(wordWide('О')).toBe(1);
    expect(wordWide('ЧАЙ')).toBeCloseTo(3.6);
  });
});
