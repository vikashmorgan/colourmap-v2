import { describe, expect, it } from 'vitest';
import {
  DEFAULT_MODS,
  MODS,
  modName,
  nextModOf,
  validMods,
  WRECK_LINES,
  WRECK_SPIN,
  WRECK_TIME,
  wreckLine,
} from './space-arms';

describe('gun schools and their choices', () => {
  it('gives each school three choices, the first its default', () => {
    for (const w of ['lasers', 'missiles', 'stasis'] as const) {
      expect(MODS[w]).toHaveLength(3);
      expect(MODS[w][0].id).toBe(DEFAULT_MODS[w]);
    }
    expect(modName('chain')).toBe('Chain');
    expect(modName('nope' as never)).toBe('nope');
  });

  it('steps through a school’s choices and wraps round', () => {
    expect(nextModOf('missiles', 'seeker')).toBe('cluster');
    expect(nextModOf('missiles', 'heavy')).toBe('seeker');
  });

  it('checks stored choices belong to their school', () => {
    expect(validMods(DEFAULT_MODS)).toBe(true);
    expect(validMods({ lasers: 'freeze', missiles: 'seeker', stasis: 'freeze' })).toBe(false);
    expect(validMods(null)).toBe(false);
    expect(validMods('x')).toBe(false);
  });
});

describe('wrecks', () => {
  it('spins two and a half turns over its fall', () => {
    expect((WRECK_SPIN * WRECK_TIME) / (2 * Math.PI)).toBeCloseTo(2.5);
  });

  it('says a different wreck line each time, in turn', () => {
    expect(wreckLine(0)).toBe(WRECK_LINES[0]);
    expect(wreckLine(1)).toBe(WRECK_LINES[1]);
    expect(wreckLine(WRECK_LINES.length)).toBe(WRECK_LINES[0]);
    expect(wreckLine(-1)).toBe(WRECK_LINES.at(-1));
    expect(new Set(WRECK_LINES).size).toBe(WRECK_LINES.length);
  });
});
