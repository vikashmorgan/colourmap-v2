import { describe, expect, it } from 'vitest';
import { MAIN_CHARACTERS, parseMainCharacter } from './main-character';

describe('who you are', () => {
  it('keeps a choice it knows, and is Lantern otherwise', () => {
    for (const c of MAIN_CHARACTERS) expect(parseMainCharacter(c.id)).toBe(c.id);
    for (const raw of [null, undefined, '', 'nobody', 3]) {
      expect(parseMainCharacter(raw)).toBe('lantern');
    }
  });
});
