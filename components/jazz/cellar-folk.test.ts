import { describe, expect, it } from 'vitest';
import { BAR, ROOM, SEAT, STAGE, TABLES } from '@/lib/art/jazz-cellar';
import { cellarFolk, cellarGuests } from './cellar-folk';

describe('the guests of the cellar', () => {
  it('sit on the chairs, stand at the bar, and one is behind it', () => {
    const all = cellarGuests();
    const seats = TABLES.flatMap((t) => t.seats.map(() => t));
    seats.forEach((t, i) => {
      expect(Math.hypot(all[i].at[0] - t.x, all[i].at[2] - t.z)).toBeCloseTo(SEAT);
    });
    expect(all.filter((g) => g.at[0] > BAR.x)).toHaveLength(1);
    for (const g of all) {
      expect(Math.abs(g.at[0])).toBeLessThan(ROOM.half);
      expect(g.at[2]).toBeGreaterThan(STAGE.z + STAGE.r);
    }
  });

  it('are fewer on a phone, with the barman still there', () => {
    const few = cellarFolk(null, false, 'few');
    expect(few.seats.length).toBeGreaterThan(3);
    expect(few.seats.length).toBeLessThan(8);
    expect(few.seats.some((s) => s.position.x > BAR.x)).toBe(true);
  });
});
