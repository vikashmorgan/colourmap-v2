import { describe, expect, it } from 'vitest';
import { COMMUNE, communeOff, onCommune } from './space-canyon-commune';
import { CANYON_BRIDGES, canyonEdge, canyonProfile, TOWN, wallFoot } from './space-canyon-land';
import { HOMES } from './space-canyon-town';

describe("the communists' ground", () => {
  it('has one headquarters, one launch stand and factories round them', () => {
    const of = (kind: string) => COMMUNE.filter((c) => c.kind === kind).length;
    expect([of('hq'), of('launch')]).toEqual([1, 1]);
    expect(of('factory')).toBeGreaterThan(3);
  });

  it('stands in the yards or up on the rims, never on the way', () => {
    for (const c of COMMUNE) {
      const off = Math.abs(communeOff(c));
      expect(Math.sign(communeOff(c))).toBe(c.side);
      if (c.rim) {
        expect(off).toBeGreaterThan(wallFoot(c.s, c.side)[1]);
        expect(canyonProfile(c.s, communeOff(c))).toBeGreaterThan(80);
      } else {
        expect(off).toBeGreaterThan(canyonEdge(c.s) + 25);
        expect(TOWN.some((t) => t.side === c.side && c.s > t.from && c.s < t.to)).toBe(true);
      }
    }
  });

  it('keeps clear of the homes and the bridges', () => {
    for (const c of COMMUNE.filter((q) => !q.rim)) {
      for (const h of HOMES.filter((q) => q.side === c.side))
        expect(Math.abs(h.s - c.s)).toBeGreaterThan(h.r + 25);
      for (const b of CANYON_BRIDGES) expect(Math.abs(b.s - c.s)).toBeGreaterThan(100);
    }
  });

  it('sweeps the sand before the headquarters and the stand, on their side only', () => {
    const hq = COMMUNE.find((c) => c.kind === 'hq');
    if (!hq) throw new Error('no headquarters');
    expect(onCommune(hq.s, hq.side)).toBe(true);
    expect(onCommune(hq.s, hq.side === 1 ? -1 : 1)).toBe(false);
    expect(onCommune(hq.s - 300, hq.side)).toBe(false);
  });
});
