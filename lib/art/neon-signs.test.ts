import { describe, expect, it } from 'vitest';
import { boundsOf, GAS, litAt, oval, SIGNS } from './neon-signs';

describe('neon signs', () => {
  it('draws every sign in the four gases, with lines you can bend glass along', () => {
    for (const sign of Object.values(SIGNS))
      for (const s of sign.strokes) {
        expect(GAS[s.gas]).toMatch(/^#/);
        expect(s.pts.length).toBeGreaterThan(1);
        expect(s.pts.flat().every(Number.isFinite)).toBe(true);
      }
  });

  it('keeps the outline lit and lets the notes take turns', () => {
    const sax = SIGNS.saxophone;
    const notes = sax.strokes.filter((s) => s.beat !== undefined);
    const lit = (t: number) => notes.filter((s) => litAt(sax, s, t)).length;
    expect(lit(0)).toBe(0);
    expect(lit(0.62 * 3.5)).toBe(notes.length);
    for (const s of sax.strokes.filter((q) => q.beat === undefined))
      expect(litAt(sax, s, 0)).toBe(true);
  });

  it('shows the crocodile with one lower jaw at a time', () => {
    const croc = SIGNS.crocodile;
    for (const t of [0.1, 1, 2, 3.3])
      expect(croc.strokes.filter((s) => s.beat !== undefined && litAt(croc, s, t))).toHaveLength(1);
  });

  it('measures a sign and closes an oval', () => {
    const [x0, y0, x1, y1] = boundsOf({ strokes: [{ gas: 'rose', pts: oval(1, 2, 3) }] });
    expect(x1).toBeCloseTo(4);
    expect(x0).toBeCloseTo(-2);
    expect(y1).toBeCloseTo(5);
    expect(y0).toBeCloseTo(-1);
  });
});
