import { describe, expect, it } from 'vitest';
import { MAIN_CAPES, nextCape, parseMainCape, wearsCapes } from './main-cape';

describe('the cape of the yellow robot', () => {
  it('goes round all of them and back to none', () => {
    let cape = parseMainCape(null);
    expect(cape).toBe('none');
    const seen = MAIN_CAPES.map(() => {
      cape = nextCape(cape);
      return cape;
    });
    expect(new Set(seen).size).toBe(MAIN_CAPES.length);
    expect(cape).toBe('none');
  });

  it('keeps a known choice and drops anything else', () => {
    expect(parseMainCape('torncape')).toBe('torncape');
    expect(parseMainCape('curtain')).toBe('none');
  });

  it('is only his', () => {
    expect(wearsCapes('yellow')).toBe(true);
    expect(wearsCapes('detective')).toBe(false);
  });
});
