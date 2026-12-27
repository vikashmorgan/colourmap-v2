import { describe, expect, it } from 'vitest';
import {
  CHARACTER_NAMES,
  MAIN_CHARACTERS,
  nextCharacter,
  parseMainCharacter,
} from './main-character';

describe('who you are', () => {
  it('is the yellow robot unless you swapped', () => {
    for (const who of MAIN_CHARACTERS) expect(parseMainCharacter(who)).toBe(who);
    for (const raw of [null, undefined, '', 'nobody', 'shades', 3]) {
      expect(parseMainCharacter(raw)).toBe('yellow');
    }
  });

  it('goes round everyone and back, each with a name', () => {
    expect(nextCharacter('yellow')).toBe('detective');
    expect(nextCharacter('detective')).toBe('lantern');
    expect(nextCharacter('lantern')).toBe('yellow');
    for (const who of MAIN_CHARACTERS) expect(CHARACTER_NAMES[who]).toBeTruthy();
  });
});
