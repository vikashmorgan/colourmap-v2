import { describe, expect, it } from 'vitest';
import { parseMainCharacter } from './main-character';

describe('who you are', () => {
  it('is Lantern unless you swapped to Shades', () => {
    expect(parseMainCharacter('shades')).toBe('shades');
    for (const raw of ['lantern', null, undefined, '', 'nobody', 3]) {
      expect(parseMainCharacter(raw)).toBe('lantern');
    }
  });
});
