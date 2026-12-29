import { describe, expect, it } from 'vitest';
import {
  bridgeSolids,
  EYE,
  eyeLid,
  eyeMiddle,
  LYRES,
  longOf,
  lyreArm,
  MARS_BRIDGES,
  MOON,
  MOON_HOMES,
  moonAt,
  onBridge,
} from './mars-bridges';
import { insideSolid, MARS_TOWERS, marsCitySolids } from './mars-city';
import type { Vec3 } from './space';

const by = (kind: string) => MARS_BRIDGES.find((b) => b.kind === kind) as (typeof MARS_BRIDGES)[0];

describe('the bridges of the Mars city', () => {
  const solids = marsCitySolids(0);
  const hit = (p: Vec3, pad = 4) => solids.some((s) => insideSolid(s, p, pad));

  it('gives each of the three a shape of its own', () => {
    expect(new Set(MARS_BRIDGES.map((b) => b.kind)).size).toBe(MARS_BRIDGES.length);
  });

  it('lets a ship through the middle of the eye, and holds its rim', () => {
    const b = by('eye');
    for (let side = -60; side <= 60; side += 5)
      for (const up of [-16, 0, 16])
        expect(hit(onBridge(b, eyeMiddle(b), up, side), 6)).toBe(false);
    expect(hit(onBridge(b, eyeMiddle(b), EYE.r + EYE.thick / 2, 0), 0)).toBe(true);
    expect(hit(onBridge(b, eyeMiddle(b) - EYE.r - EYE.thick - 12, 0, 0), 0)).toBe(true);
    expect(eyeLid(b, b.free[0])).toBeCloseTo(0);
    expect(eyeLid(b, eyeMiddle(b))).toBeGreaterThan(EYE.r + EYE.thick);
  });

  it('grows the lyres toward the tower, their arms wide of the deck and not in any building', () => {
    const b = by('lyre');
    LYRES.forEach((l, i) => {
      if (i) expect(l.h).toBeGreaterThan(LYRES[i - 1].h);
      expect(l.s % b.every).toBe(0);
      for (let u = 0; u <= 1; u += 0.1) expect(lyreArm(l, u)[0]).toBeGreaterThan(b.half);
    });
    const others = solids.filter((s) => !['bridge', 'span', 'pillar'].includes(s.tag));
    for (const s of bridgeSolids(b, 0))
      if (s.kind === 'ball') expect(others.some((o) => insideSolid(o, s.pos, s.r))).toBe(false);
  });

  it('hangs the crescent over its street of domes, with room to fly under its lanterns', () => {
    const b = by('crescent');
    const mid = (b.free[0] + b.free[1]) / 2;
    expect(moonAt(b, mid, MOON.over)).toBeCloseTo(MOON.over);
    for (const h of MOON_HOMES) {
      expect(h.r).toBeLessThan(b.half + 1);
      expect(moonAt(b, h.s, MOON.under)).toBeGreaterThan(h.r * 2);
    }
    expect(hit(onBridge(b, mid, -110, 0))).toBe(false);
  });

  it('leaves and meets the towers at their walls', () => {
    for (const b of MARS_BRIDGES) {
      const near = (p: Vec3, pad: number) =>
        MARS_TOWERS.some(
          (t) => Math.abs(p[0] - t.x) < t.hx + pad && Math.abs(p[2] - t.z) < t.hz + pad,
        );
      expect(near(onBridge(b, b.free[1]), 2), b.kind).toBe(true);
      expect(near(onBridge(b, longOf(b) / 2), 2), b.kind).toBe(false);
    }
  });
});
