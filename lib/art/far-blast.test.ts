import { describe, expect, it } from 'vitest';
import { ARENA_IDS } from './duel-arenas';
import { ARENA_BLASTS, ARENA_TIMES, BLAST, blastAt, blastDue } from './far-blast';

const at = (age: number) => {
  const b = blastAt(age);
  if (!b) throw new Error(`nothing at ${age}`);
  return b;
};

describe('the far explosion', () => {
  it('is there only while it lasts', () => {
    expect(blastAt(-0.1)).toBeNull();
    expect(blastAt(BLAST.over)).toBeNull();
    expect(at(0).flash).toBe(0);
  });

  it('flashes once, softly: up, then down for good', () => {
    const f = Array.from({ length: 120 }, (_, i) => at(i / 20).flash);
    const top = f.indexOf(Math.max(...f));
    expect(f[top]).toBeGreaterThan(0.9);
    f.forEach((v, i) => {
      if (i > 0 && i <= top) expect(v).toBeGreaterThanOrEqual(f[i - 1]);
      if (i > top) expect(v).toBeLessThan(f[i - 1]);
    });
  });

  it('climbs and spreads all the time while its fire dies down', () => {
    for (let t = 1; t < BLAST.over - 1; t++) {
      const [a, b] = [at(t), at(t + 1)];
      for (const k of ['up', 'head', 'skirt', 'roll'] as const) expect(b[k]).toBeGreaterThan(a[k]);
      expect(b.heat).toBeLessThan(a.heat);
      expect(b.solid).toBeLessThanOrEqual(a.solid);
    }
    expect(at(20).head).toBeGreaterThan(at(20).stem * 4);
    // A great cloud already by the last shot of the standoff.
    expect(at(5.5).up).toBeGreaterThan(0.5);
    expect(at(BLAST.over - 0.1).solid).toBeLessThan(0.01);
  });

  it('goes off in an arena once you look its way, or in the end without', () => {
    const { first, most } = ARENA_TIMES;
    expect(blastDue(first - 0.1, null, { seen: true })).toBe(false);
    expect(blastDue(first, null, { seen: true })).toBe(true);
    expect(blastDue(first, null, { locked: true })).toBe(true);
    expect(blastDue(first)).toBe(false);
    expect(blastDue(most, null)).toBe(true);
  });

  it('comes again only once the last one is gone, and sooner behind locked blades', () => {
    const { next, most } = ARENA_TIMES;
    expect(blastDue(99, BLAST.over - 1, { seen: true, locked: true })).toBe(false);
    expect(blastDue(99, BLAST.over, { locked: true })).toBe(true);
    expect(blastDue(99, BLAST.over, { seen: true })).toBe(false);
    expect(blastDue(99, next, { seen: true })).toBe(true);
    expect(blastDue(99, next)).toBe(false);
    expect(blastDue(99, next + most)).toBe(true);
  });

  it('stands far off from every arena under the sky, and not in the closed ones', () => {
    for (const id of ARENA_IDS) {
      const spot = ARENA_BLASTS[id];
      if (id === 'throne' || id === 'mine' || id === 'halo' || id === 'fire')
        expect(spot).toBeNull();
      else expect(spot?.far).toBeGreaterThan(300);
    }
  });
});
