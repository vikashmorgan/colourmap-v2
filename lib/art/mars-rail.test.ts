import { describe, expect, it } from 'vitest';
import { deepMineSolids } from './deep-mine-town';
import { insideSolid, type MarsSolid, marsCitySolids } from './mars-city';
import { BANKS, MAGMA_RIVERS } from './mars-magma';
import {
  besideRail,
  CAR,
  DECK,
  HALL,
  RAIL_LONG,
  RAIL_PIERS,
  RAIL_ROUND,
  RAIL_STOPS,
  RAIL_TRAINS,
  RUN,
  railAt,
  railSolids,
  railWay,
  TRAIN_HALF,
  trainAt,
  trainSolidsNear,
} from './mars-rail';
import { marsDishSolids } from './space';
import { rallySolids } from './space-rally-land';
import { worksSolids } from './space-rally-works';

const others: MarsSolid[] = [
  ...marsCitySolids(0).filter((s) => !s.tag.startsWith('rail')),
  ...rallySolids(0),
  ...worksSolids(0),
  ...deepMineSolids(0),
];

describe('the high railway', () => {
  it('is one smooth closed loop, high up all the way, with no steep grade or tight bend', () => {
    const [a, b] = [railAt(0), railAt(RAIL_LONG)];
    expect(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])).toBeLessThan(1);
    for (let s = 0; s < RAIL_LONG; s += 25) {
      const [p, w, on] = [railAt(s), railWay(s), railWay(s + 60)];
      expect(p[1]).toBeGreaterThan(130);
      expect(Math.abs(w[1])).toBeLessThan(0.1);
      expect(w[0] * on[0] + w[2] * on[2]).toBeGreaterThan(Math.cos(60 / 270));
    }
  });

  it('runs clear of everything else on Mars, trains and all', () => {
    for (let s = 0; s < RAIL_LONG; s += 20)
      for (const up of [-8, CAR.high]) {
        const p = railAt(s);
        const hit = others.filter((o) => insideSolid(o, [p[0], p[1] + up, p[2]], DECK.half + 14));
        expect(hit.map((o) => o.tag)).toEqual([]);
      }
  });

  it('stands its piers and towers on open sand, off the rivers and the dishes', () => {
    const dishes = marsDishSolids();
    for (const p of RAIL_PIERS) {
      const r = p.stop ? HALL.tower + 8 : 20;
      for (let y = 6; y < p.high - 8; y += 14)
        expect(others.filter((o) => insideSolid(o, [p.x, y, p.z], r)).map((o) => o.tag)).toEqual(
          [],
        );
      for (const d of dishes)
        expect(Math.hypot(d.pos[0] - p.x, d.pos[2] - p.z)).toBeGreaterThan(50);
      for (const v of MAGMA_RIVERS)
        for (let i = 1; i < v.pts.length; i++)
          for (let u = 0; u <= 1; u += 0.05) {
            const [a, b] = [v.pts[i - 1], v.pts[i]];
            const at = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
            expect(Math.hypot(at[0] - p.x, at[1] - p.z)).toBeGreaterThan(v.w * BANKS + r * 0.8);
          }
    }
  });

  it('holds every span up: no two piers too far apart, and one tower for each stop', () => {
    RAIL_PIERS.forEach((p, i) => {
      const on = RAIL_PIERS[(i + 1) % RAIL_PIERS.length];
      const gap = (on.s - p.s + RAIL_LONG) % RAIL_LONG;
      expect(gap).toBeGreaterThan(75);
      expect(gap).toBeLessThan(185);
    });
    expect(RAIL_PIERS.filter((p) => p.stop)).toHaveLength(RAIL_STOPS.length);
    expect(new Set(RAIL_STOPS.map((s) => s.id)).size).toBe(7);
  });

  it('runs each train smoothly round, standing a while at every stop', () => {
    for (const train of [RAIL_TRAINS[0], RAIL_TRAINS[RAIL_TRAINS.length - 1]]) {
      const waits = new Map<string, number>();
      for (let t = 0; t < RAIL_ROUND; t += 0.5) {
        const d = train.way * (trainAt(train, t + 0.5) - trainAt(train, t));
        const gone = ((d % RAIL_LONG) + RAIL_LONG) % RAIL_LONG;
        expect(gone).toBeLessThanOrEqual(RUN.fast * 0.5 + 0.01);
        if (gone > 0.01) continue;
        const stop = RAIL_STOPS.find((q) => Math.abs(q.s - trainAt(train, t)) < 1);
        expect(stop).toBeDefined();
        waits.set(stop?.id ?? '', (waits.get(stop?.id ?? '') ?? 0) + 0.5);
      }
      expect(waits.size).toBe(RAIL_STOPS.length);
      for (const w of waits.values()) expect(Math.abs(w - RUN.wait)).toBeLessThanOrEqual(1);
    }
  });

  it('never runs one train into the next', () => {
    const up = RAIL_TRAINS.filter((q) => q.way > 0);
    for (let t = 0; t < RAIL_ROUND; t += 1) {
      const at = up.map((q) => trainAt(q, t)).sort((a, b) => a - b);
      at.forEach((s, i) => {
        const gap = ((at[(i + 1) % at.length] - s + RAIL_LONG) % RAIL_LONG) - 2 * TRAIN_HALF;
        expect(gap).toBeGreaterThan(300);
      });
    }
  });

  it('is solid in its deck, piers and trains, and open under the arches and through the halls', () => {
    const own = railSolids(0);
    const hits = (p: [number, number, number], pad = 0) => own.some((o) => insideSolid(o, p, pad));
    const stop = RAIL_STOPS[0].s;
    expect(hits(besideRail(stop, 0, -3))).toBe(true);
    for (let d = -HALL.half; d <= HALL.half; d += 15)
      expect(hits(besideRail(stop + d, 0, 18), 5)).toBe(false);
    const [a, b] = [RAIL_PIERS[1], RAIL_PIERS[2]];
    expect(hits([a.x, a.high / 2, a.z])).toBe(true);
    expect(hits(besideRail((a.s + b.s) / 2, 0, -70), 12)).toBe(false);
    const train = RAIL_TRAINS[0];
    const on = besideRail(trainAt(train, 40), DECK.track, CAR.high / 2);
    expect(trainSolidsNear(40, on, 0).some((o) => insideSolid(o, on, 8))).toBe(true);
    expect(trainSolidsNear(40, [0, 0, 0], 0)).toEqual([]);
  });
});
