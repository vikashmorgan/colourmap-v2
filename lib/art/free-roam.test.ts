import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ROAM_RIDES, ROAM_SPOTS, roamHref, roamingOf } from './free-roam';

describe('free roam', () => {
  it('has a picture for every ride and every spot, and no two alike', () => {
    const all = [...ROAM_RIDES, ...ROAM_SPOTS];
    for (const { picture } of all) expect(existsSync(`public${picture}`)).toBe(true);
    expect(new Set(all.map((x) => x.picture)).size).toBe(all.length);
    expect(new Set(all.map((x) => x.id)).size).toBe(all.length);
  });

  it('opens what you chose from its address', () => {
    for (const { id: on } of ROAM_RIDES)
      for (const { id: from, begin } of ROAM_SPOTS) {
        const q = new URL(roamHref(on, from), 'http://x').searchParams;
        expect(roamingOf(q.get('on'), q.get('from'))).toEqual({ on, begin });
      }
  });

  it('opens the first of its kind for an address it does not know', () => {
    expect(roamingOf('horse', undefined)).toEqual({ on: 'bike', begin: ROAM_SPOTS[0].begin });
  });
});
