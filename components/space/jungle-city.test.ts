import { describe, expect, it } from 'vitest';
import { ROCKS, SPILLS } from '@/lib/art/jungle-city';
import { CITY } from '@/lib/art/jungle-land';
import { jungleCity } from './jungle-city';

describe('the city of flying rocks', () => {
  it('hangs in the air over its pool, with everything the plan has', () => {
    const c = jungleCity(true);
    c.update(4);
    const seen: Record<string, number> = {};
    c.group.traverse((o) => {
      for (const k of ['rocks', 'houses', 'pyrite', 'vines'])
        if (o.userData[k]) seen[k] = o.userData[k];
    });
    expect(seen.rocks).toBe(ROCKS.length);
    expect(seen.houses).toBeGreaterThan(2500);
    expect(seen.pyrite).toBeGreaterThan(0);
    expect(seen.vines).toBeGreaterThan(20);
    // Steam where each fall lands: in the pool, under its own rock.
    expect(c.vents).toHaveLength(SPILLS.length);
    for (const v of c.vents) expect(Math.hypot(v.at.x - CITY.x, v.at.z - CITY.z)).toBeLessThan(420);
    expect(c.spills.length).toBeGreaterThan(200);
  });
});
