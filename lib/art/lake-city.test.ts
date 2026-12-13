import { describe, expect, it } from 'vitest';
import { LOWER, LOWER_FROM, LOWER_TO } from './chinatown-paths';
import {
  LAKE_CITY,
  LIFE,
  lakeAnchor,
  lakeNear,
  lakePipes,
  lakeTowers,
  lakeWorks,
  lifeAt,
  WORKS,
} from './lake-city';
import { UNDER_LENGTH, underStart } from './undertown';

describe('the lake city past Undertown (2026-11-24: "THAT\'S WHERE U BUILD THE BIG CITY")', () => {
  it('faces each Undertown, inside the stretch where the underpass is down', () => {
    for (const k of [0, 1, 4]) {
      const a = lakeAnchor(k);
      const run = underStart(k);
      expect(a).toBeGreaterThan(run);
      expect(a).toBeLessThan(run + UNDER_LENGTH);
      expect(a - run).toBeGreaterThan(LOWER.DIVE[1]);
      expect(a - run).toBeLessThan(LOWER.CLIMB[0]);
      expect(lakeNear(a)).toBe(k);
      expect(lakeNear(run + LOWER_FROM)).toBe(k);
      expect(lakeNear(run + LOWER_TO)).toBe(k);
    }
    expect(lakeNear(-5000)).toBeNull();
  });

  it('stands a skyline on the far shore: tallest in the middle, the same every time', () => {
    const t = lakeTowers(2);
    expect(t).toEqual(lakeTowers(2));
    expect(t).not.toEqual(lakeTowers(3));
    expect(t.length).toBe(LAKE_CITY.TOWERS);
    for (const p of t) {
      expect(p.b - p.d).toBeGreaterThan(LAKE_CITY.FAR);
      expect(p.b + p.d).toBeLessThan(LAKE_CITY.FAR + LAKE_CITY.SHORE + 20);
      expect(Math.abs(p.a)).toBeLessThan(LAKE_CITY.LENGTH / 2);
      expect(p.h).toBeGreaterThanOrEqual(LAKE_CITY.LOW * 0.4);
      expect(p.h).toBeLessThanOrEqual(LAKE_CITY.HIGH);
    }
    const mid = t.filter((p) => Math.abs(p.a) < 200);
    const ends = t.filter((p) => Math.abs(p.a) > 500);
    const top = (xs: typeof t) => Math.max(...xs.map((p) => p.h));
    expect(top(mid)).toBeGreaterThan(top(ends) * 1.5);
    expect(t.some((p) => p.crown)).toBe(true);
    // Below the street's datum by the void's depth: the lake lies at the underpass's level.
    expect(LAKE_CITY.LEVEL).toBeLessThan(-LOWER.DEPTH);
  });
});

describe('the city across the water comes back to life (2026-12-13)', () => {
  it('reads ruin, waking, alive along the shore, with ragged borders', () => {
    expect(lifeAt(0)).toBe('ruin');
    expect(lifeAt(0.5)).toBe('waking');
    expect(lifeAt(1)).toBe('alive');
    // Near a border the jitter decides: a tower can wake early or stay dark late.
    const edge = LIFE.WAKE;
    expect(lifeAt(edge - 0.02, 0.99)).toBe('waking');
    expect(lifeAt(edge + 0.02, 0)).toBe('ruin');
    // Far from a border it never flips.
    for (const j of [0, 0.5, 0.999]) {
      expect(lifeAt(0.1, j)).toBe('ruin');
      expect(lifeAt(0.9, j)).toBe('alive');
    }
  });

  it('lays every city out from ruin at its first end to life at its last', () => {
    for (const k of [0, 1, 2, 3, 7]) {
      const t = lakeTowers(k);
      const first = t.filter((p) => p.a < -LAKE_CITY.LENGTH * 0.25);
      const last = t.filter((p) => p.a > LAKE_CITY.LENGTH * 0.25);
      expect(first.every((p) => p.life === 'ruin')).toBe(true);
      expect(last.every((p) => p.life === 'alive')).toBe(true);
      expect(t.some((p) => p.life === 'waking')).toBe(true);
    }
  });

  it('breaks only ruins, and crowns and lights the beams only where the city lives', () => {
    const all = [0, 1, 2, 3, 4, 5, 6, 7].flatMap((k) => lakeTowers(k));
    for (const p of all) {
      if (p.life !== 'ruin') expect(p.broken).toBe(0);
      else expect(p.crown).toBe(false);
      if (p.broken > 0) {
        expect(p.broken).toBeGreaterThanOrEqual(LIFE.GONE[0]);
        expect(p.broken).toBeLessThanOrEqual(LIFE.GONE[1]);
      }
      if (p.beam) {
        expect(p.life).toBe('alive');
        expect(p.h).toBeGreaterThan(LIFE.BEAM_FROM);
      }
    }
    const ruins = all.filter((p) => p.life === 'ruin');
    // Most ruins are broken off, not all.
    const share = ruins.filter((p) => p.broken > 0).length / ruins.length;
    expect(share).toBeGreaterThan(0.4);
    expect(share).toBeLessThan(0.9);
    // A few searchlights across the cities, never a forest of them.
    const beams = all.filter((p) => p.beam).length;
    expect(beams).toBeGreaterThan(0);
    expect(beams).toBeLessThan(all.length * 0.1);
    // Fewer lights the further from life.
    expect(LIFE.LIT.ruin).toBeLessThan(LIFE.LIT.waking);
    expect(LIFE.LIT.waking).toBeLessThan(LIFE.LIT.alive);
  });
});

describe('the works on the water (2026-12-13: "pipes … still factories over the water")', () => {
  it('stands a row of factories in the lake, in front of the towers, the same every time', () => {
    for (const k of [0, 1, 2, 5]) {
      const w = lakeWorks(k);
      expect(w).toEqual(lakeWorks(k));
      expect(w.length).toBe(WORKS.COUNT);
      for (const f of w) {
        // In the water, short of the far shore and its towers.
        expect(f.b - f.d).toBeGreaterThanOrEqual(WORKS.NEAR - 0.001);
        expect(f.b + f.d).toBeLessThanOrEqual(WORKS.FAR + 0.001);
        expect(f.b + f.d).toBeLessThan(LAKE_CITY.FAR);
        expect(f.stacks.length).toBeGreaterThanOrEqual(WORKS.STACKS[0]);
        expect(f.stacks.length).toBeLessThanOrEqual(WORKS.STACKS[1]);
        for (const s of f.stacks) {
          expect(Math.abs(s.a - f.a)).toBeLessThanOrEqual(f.w);
          expect(s.h).toBeGreaterThan(f.h);
        }
      }
      // Along the shore in order, none overlapping the next.
      for (let i = 0; i + 1 < w.length; i++) {
        expect(w[i].a + w[i].w).toBeLessThan(w[i + 1].a - w[i + 1].w);
      }
    }
  });

  it('is dead toward the ruins and still working toward the living city', () => {
    const all = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => lakeWorks(k));
    for (const w of all) {
      expect(w[0].working).toBe(false);
      expect(w[w.length - 1].working).toBe(true);
    }
  });

  it('burns flares and arcs plasma only where it works, and keeps its wheels where it is dead', () => {
    for (const k of [0, 1, 2, 3, 4, 5, 6, 7]) {
      const w = lakeWorks(k);
      const of = (kind: string) => w.filter((f) => f.kind === kind);
      // One electric works, the one nearest the living city.
      expect(of('electric').length).toBe(1);
      const live = w.filter((f) => f.working);
      expect(of('electric')[0]).toBe(live[live.length - 1]);
      for (const f of of('flare')) expect(f.working).toBe(true);
      for (const f of of('wheel')) expect(f.working).toBe(false);
      expect(of('wheel').length).toBeGreaterThan(0);
    }
    expect([0, 1, 2, 3].some((k) => lakeWorks(k).some((f) => f.kind === 'flare'))).toBe(true);
  });

  it('joins each factory to the next with pipes under both roofs', () => {
    const w = lakeWorks(3);
    const pipes = lakePipes(3);
    expect(pipes.length).toBeGreaterThanOrEqual(w.length - 1);
    expect(pipes.length).toBeLessThanOrEqual(2 * (w.length - 1));
    for (const [p, q] of pipes) {
      expect(q[0]).toBeGreaterThan(p[0]);
      expect(p[2]).toBe(q[2]);
      expect(p[2]).toBeGreaterThan(0);
    }
  });
});
