import { describe, expect, it } from 'vitest';
import { shop } from '@/components/robots/kit';
import { BRIDGE, electricGuitar, fret, NUT, steelGuitar } from './guitars';

describe('the guitars', () => {
  it('has its frets where a real neck has them: the twelfth halves the string', () => {
    expect(fret(0)).toBeCloseTo(NUT);
    expect(fret(12)).toBeCloseTo((NUT + BRIDGE) / 2);
    for (let i = 1; i < 19; i++) expect(fret(i)).toBeLessThan(fret(i - 1));
  });

  it('strings both with six strings, side by side from the bridge to the nut', () => {
    for (const make of [steelGuitar, electricGuitar]) {
      const { strings } = make(shop(null, false));
      expect(strings).toHaveLength(6);
      for (let i = 1; i < 6; i++)
        expect(strings[i].position.y).toBeGreaterThan(strings[i - 1].position.y);
      expect(strings[0].position.x).toBeCloseTo((NUT + BRIDGE) / 2);
    }
  });
});
