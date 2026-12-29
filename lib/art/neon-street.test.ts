import { describe, expect, it } from 'vitest';
import { MARS_TOWERS } from './mars-city';
import {
  COURT,
  ENDS,
  FRONTS,
  HALF_WAY,
  HUNG,
  NEON_STREET,
  SHINES,
  TOWER_FOOT,
} from './neon-street';

describe('the neon street', () => {
  it('lies along the foot of the Setback tower', () => {
    const t = MARS_TOWERS[1];
    expect(NEON_STREET.x + TOWER_FOOT).toBe(t.x - t.hx);
    expect(NEON_STREET.z).toBe(t.z);
  });

  it('is closed by houses on both sides, but for the court', () => {
    for (const side of [-1, 1]) {
      const row = FRONTS.filter((f) => f.side === side).sort((a, b) => a.z0 - b.z0);
      expect(row[0].z0).toBe(ENDS[0]);
      expect(row[row.length - 1].z1).toBeGreaterThanOrEqual(ENDS[1] - 6);
      row.slice(1).forEach((f, i) => {
        const gap = f.z0 - row[i].z1;
        expect(gap).toBe(side > 0 && f.z0 === COURT.z1 ? COURT.z1 - COURT.z0 : 0);
      });
    }
  });

  it('hangs its signs over the people, between the fronts or in the court', () => {
    for (const { at } of HUNG) {
      expect(at[1]).toBeGreaterThan(8);
      if (Math.abs(at[0]) > HALF_WAY) expect(Math.abs(at[2])).toBeLessThan(COURT.z1);
    }
  });

  it('gives every sign a light of its own, ahead of all the others', () => {
    expect(SHINES.slice(0, HUNG.length).map((s) => s.of)).toEqual(HUNG.map((_, i) => i));
    expect(SHINES.slice(HUNG.length).every((s) => s.of === undefined)).toBe(true);
  });
});
