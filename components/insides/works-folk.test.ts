import { describe, expect, it } from 'vitest';
import { WORKS } from '@/lib/art/communist-insides';
import { shift } from './works-folk';

describe('the shift in the factory', () => {
  it('keeps everybody inside the hall, and nobody in the same spot', () => {
    const men = shift();
    expect(men.length).toBeGreaterThan(12);
    for (const m of men) {
      expect(Math.abs(m.at[0])).toBeLessThan(WORKS.half);
      expect(Math.abs(m.at[2])).toBeLessThan(WORKS.long);
    }
    expect(new Set(men.map((m) => m.at.join())).size).toBe(men.length);
  });
});
