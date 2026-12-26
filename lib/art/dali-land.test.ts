import { describe, expect, it } from 'vitest';
import { MIDDLE, RIDDLES } from './dali-eggs';
import {
  CANDLES,
  DALI_LAND,
  daliLandSolids,
  flameOf,
  glassWide,
  HOURGLASS,
  handsAt,
  LAGOON,
  NECK,
  onCandle,
  RUNS,
  sandAt,
  shore,
  TREES,
  wadeAt,
  waxWide,
} from './dali-land';
import { DUNES, holdIn, START } from './lizard-land';
import { DUNE_CACTI } from './mars-cacti';
import { FORMATIONS, reachOf } from './mars-formations';
import { ringSolids } from './mars-ring';

const TAU = Math.PI * 2;
/** Everything that stands: its middle and how wide it is. */
const STANDS = daliLandSolids(0).flatMap((s) => (s.kind === 'column' ? [s] : []));

describe("Dalí's land", () => {
  it('lies in the dunes you ride in, all in one region', () => {
    for (const s of STANDS) {
      expect(Math.hypot(s.x - DUNES.x, s.z - DUNES.z) + s.r).toBeLessThan(DUNES.r - 20);
      expect(Math.hypot(s.x - DALI_LAND.at[0], s.z - DALI_LAND.at[1])).toBeLessThan(DALI_LAND.r);
    }
  });

  it('stands clear of the rocks, the ring, the cactuses and the places that matter', () => {
    const all = [...STANDS, { x: LAGOON.x, z: LAGOON.z, r: LAGOON.r * 1.3 }];
    for (const s of all) {
      // Its sand may reach there, the rock itself does not (the yardangs lie long and thin).
      for (const f of FORMATIONS)
        expect(Math.hypot(s.x - f.x, s.z - f.z)).toBeGreaterThan(s.r + reachOf(f) * 0.6);
      for (const b of ringSolids(0))
        if (b.kind === 'ball' && b.pos[1] < 160)
          expect(Math.hypot(s.x - b.pos[0], s.z - b.pos[2])).toBeGreaterThan(s.r + b.r + 8);
      for (const c of DUNE_CACTI)
        expect(Math.hypot(s.x - c.x, s.z - c.z)).toBeGreaterThan(s.r + 12);
      expect(Math.hypot(s.x - START.at[0], s.z - START.at[1])).toBeGreaterThan(200);
      expect(Math.hypot(s.x - MIDDLE[0], s.z - MIDDLE[1])).toBeGreaterThan(200);
      for (const r of Object.values(RIDDLES))
        expect(Math.hypot(s.x - r.at[0], s.z - r.at[1])).toBeGreaterThan(s.r + 45);
    }
  });

  it('has nothing standing in the lagoon, and the hourglass far from it', () => {
    for (const s of STANDS)
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * TAU;
        expect(wadeAt(s.x + Math.sin(a) * s.r, s.z + Math.cos(a) * s.r)).toBeLessThan(0);
      }
    const d = Math.hypot(HOURGLASS.x - LAGOON.x, HOURGLASS.z - LAGOON.z);
    expect(d).toBeGreaterThan(200);
  });

  it('can be ridden round and through, but not through a tower', () => {
    const c = CANDLES[0];
    const [x, z] = holdIn(STANDS, [c.x + 1, c.z], 2);
    expect(Math.hypot(x - c.x, z - c.z)).toBeGreaterThan(c.r);
    expect(holdIn(STANDS, [LAGOON.x, LAGOON.z], 2)).toEqual([LAGOON.x, LAGOON.z]);
  });
});

describe('the clock lagoon', () => {
  it('is a round watch gone soft', () => {
    const out = Array.from({ length: 360 }, (_, i) => shore((i / 360) * TAU));
    expect(Math.min(...out)).toBeGreaterThan(0.85);
    expect(Math.max(...out)).toBeLessThan(1.4);
    expect(shore(0)).toBeCloseTo(shore(TAU));
  });

  it('knows how far in you are', () => {
    expect(wadeAt(LAGOON.x, LAGOON.z)).toBe(1);
    expect(wadeAt(LAGOON.x + LAGOON.r * 0.5, LAGOON.z)).toBeGreaterThan(0.3);
    const edge = LAGOON.r * shore(Math.PI / 2);
    expect(wadeAt(LAGOON.x + edge, LAGOON.z)).toBeCloseTo(0);
    expect(wadeAt(LAGOON.x + 500, LAGOON.z)).toBe(-1);
  });

  it('shows the true time where you are', () => {
    const noon = Date.UTC(2026, 11, 26, 15, 30, 15);
    const h = handsAt(noon);
    expect(h.hour).toBeCloseTo((3 + 30.25 / 60) / 12);
    expect(h.minute).toBeCloseTo(30.25 / 60);
    expect(h.second).toBeCloseTo(0.25);
    // An hour ahead of the world's clock, and before 1970 too.
    expect(handsAt(noon, -60).hour).toBeCloseTo((4 + 30.25 / 60) / 12);
    expect(handsAt(-1000).second).toBeCloseTo(59 / 60);
  });
});

describe('the hourglass', () => {
  it('is narrow at its neck and closed at no point', () => {
    for (let y = 0; y <= 1; y += 0.02) expect(glassWide(y)).toBeGreaterThanOrEqual(glassWide(NECK));
    expect(glassWide(0.1)).toBeGreaterThan(0.2);
    expect(glassWide(0.9)).toBeGreaterThan(0.2);
  });

  it('runs out as the hour is full, while the heap below grows', () => {
    expect(sandAt(0).above).toBeGreaterThan(0.85);
    expect(sandAt(1).above).toBeCloseTo(NECK);
    let was = sandAt(0);
    for (let u = 0.1; u <= 1; u += 0.1) {
      const s = sandAt(u);
      expect(s.above).toBeLessThan(was.above);
      expect(s.heap).toBeGreaterThan(was.heap);
      expect(s.heap).toBeLessThan(NECK);
      was = s;
    }
  });
});

describe('the candles', () => {
  it('are towers: from the size of a house to over a hundred metres', () => {
    const high = CANDLES.map((c) => c.high);
    expect(Math.max(...high)).toBeGreaterThan(100);
    expect(Math.min(...high)).toBeGreaterThan(8);
    expect(new Set(CANDLES.map((c) => c.wax)).size).toBe(4);
  });

  it('get wider toward the ground, and stand in a pool of wax', () => {
    for (const form of [0, 1, 2]) {
      const mean = (y: number) =>
        Array.from({ length: 24 }, (_, i) => waxWide(form, y, (i / 24) * TAU)).reduce(
          (a, b) => a + b,
          0,
        ) / 24;
      expect(mean(0.9)).toBeLessThan(mean(0.4));
      expect(mean(0.4)).toBeLessThan(mean(0.1));
      expect(mean(0.001)).toBeGreaterThan(mean(0.1) * 1.4);
    }
  });

  it('have wax running down them, thicker where it runs than beside it', () => {
    for (const form of [0, 1, 2])
      for (const run of RUNS[form]) {
        expect(run.to).toBeLessThan(run.from);
        expect(run.to).toBeGreaterThan(0);
      }
    // The end of a thick run stands out from the candle just under it.
    const run = RUNS[1][2];
    expect(waxWide(1, run.to + 0.01, run.a)).toBeGreaterThan(waxWide(1, run.to - 0.02, run.a));
  });

  it('burn at their very top, wherever they have bent to', () => {
    for (const c of CANDLES) {
      const f = flameOf(c);
      expect(f.at[1]).toBeCloseTo(c.high * 0.988);
      expect(Math.hypot(f.at[0] - c.x, f.at[2] - c.z)).toBeLessThan(c.r * 1.25);
      expect(f.tall).toBeGreaterThan(3);
    }
    // A point's own angle turns with its candle.
    const c = { ...CANDLES[0], turn: Math.PI / 2 };
    const [x, , z] = onCandle(c, 0, 0, 1);
    expect(x - c.x).toBeCloseTo(c.r);
    expect(z - c.z).toBeCloseTo(0);
  });

  it('is joined by three dead trees with watches', () => {
    expect(TREES).toHaveLength(3);
    for (const t of TREES) expect(t.watch).toBeGreaterThan(2);
  });
});
