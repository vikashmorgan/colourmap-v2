import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { bandAt, TUNE } from './cellar-band';

describe('the band of the cellar', () => {
  it('has its tune, a whole number of bars long', () => {
    expect(existsSync(`public${TUNE.file}`)).toBe(true);
    const bars = TUNE.loop / (TUNE.beat * 4);
    expect(bars).toBeCloseTo(36, 6);
  });

  it('blows while the saxophone sounds, and rests while the others play', () => {
    expect(bandAt(0.8).solace.level).toBeGreaterThan(0.5);
    // Second time round: first the steel guitar, then the electric.
    expect(bandAt(30).solace.level).toBe(0);
    expect(bandAt(30).delta.level).toBeGreaterThan(bandAt(30).afro.level);
    expect(bandAt(47.9).afro.level).toBeGreaterThan(bandAt(47.9).delta.level);
  });

  it('moves the fingers with the note', () => {
    expect(bandAt(0.1).solace.keys).toHaveLength(6);
    expect(bandAt(0.1).solace.keys).not.toEqual(bandAt(0.8).solace.keys);
    expect(bandAt(28.9).delta.fret).not.toBe(bandAt(30.8).delta.fret);
  });

  it('goes round without a jump, also from before its beginning', () => {
    const { t: _a, ...a } = bandAt(5).solace;
    const { t: _b, ...b } = bandAt(5 + TUNE.loop).solace;
    expect(b.level).toBeCloseTo(a.level, 5);
    expect(b.keys).toEqual(a.keys);
    expect(() => bandAt(-3)).not.toThrow();
    for (let t = 0; t < TUNE.loop; t += 0.31)
      for (const h of Object.values(bandAt(t))) {
        expect(h.level).toBeGreaterThanOrEqual(0);
        expect(h.level).toBeLessThanOrEqual(1);
      }
  });
});
