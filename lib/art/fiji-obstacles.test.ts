import { describe, expect, it } from 'vitest';

import { fijiObstacleSkin, fijiRock, ROCK_COLOUR } from '@/lib/art/fiji-obstacles';
import { RINGS } from '@/lib/art/fiji-trip';
import { FIJI } from '@/lib/art/track';
import { validateTrackData } from '@/lib/art/track-data';
import fiji from '@/lib/art/tracks/fiji.json';

const all = FIJI.obstacles?.(0, 9000) ?? [];

describe('Fiji’s obstacles (docs/specs/drive-fiji.md, step 8)', () => {
  it('pass every fairness check: seen coming, clear of jumps, always a way through', () => {
    expect(validateTrackData(fiji, 9000)).toEqual([]);
  });

  it('stand in all three places: stone in the shallows, coral, lava rocks round the fire', () => {
    const kinds = new Set(all.map((o) => fijiRock(o.s)));
    expect(kinds).toEqual(new Set(['stone', 'coral', 'lava']));
    for (const o of all) if (fijiRock(o.s) === 'stone') expect(o.h).toBeGreaterThan(5);
    for (const o of all) if (fijiRock(o.s) === 'coral') expect(o.h).toBeLessThan(o.r * 2);
  });

  it('come round every lap', () => {
    const next = FIJI.obstacles?.(9000, 18000) ?? [];
    expect(next.length).toBe(all.length);
  });

  it('never block the way through a ring of the trip', () => {
    for (const at of RINGS.AT)
      for (const o of all)
        if (Math.abs(o.s - at) < 15) expect(Math.abs(o.u) - o.r).toBeGreaterThan(RINGS.THROUGH);
  });

  it('wear their place: sandstone, coral pink, dark basalt', () => {
    expect(fijiObstacleSkin({ s: 1800 })).toBe(ROCK_COLOUR.stone);
    expect(fijiObstacleSkin({ s: 3500 })).toBe(ROCK_COLOUR.coral);
    expect(fijiObstacleSkin({ s: 8300 })).toBe(ROCK_COLOUR.lava);
    expect(fijiObstacleSkin({ s: 9000 + 8300 })).toBe(ROCK_COLOUR.lava);
  });
});
