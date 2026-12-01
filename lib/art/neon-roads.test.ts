import { describe, expect, it } from 'vitest';
import {
  BIG_JUMP,
  DECKS,
  deckFloor,
  KICK,
  NEON_ROAD_PERIOD,
  NEON_UNDER,
  neonRoads,
} from './neon-roads';
import { frameAt, makeTrackWorld, NEON_TRACK, onSideRoad } from './track';
import { G } from './vehicle';

const tr = makeTrackWorld(NEON_TRACK).track;
const at = (s: number) => {
  const f = frameAt(tr, s);
  return neonRoads(s, f.half, f.e, f.e - Math.tan(f.bank) * f.half);
};

describe('the under-city (2026-11-30: "a tunnel below the main track like an alternate path. long")', () => {
  it('leaves the left lane, goes under the city, roofed and long, and comes back', () => {
    const s0 = NEON_ROAD_PERIOD + NEON_UNDER.from;
    const under = (x: number) => at(s0 + x).find((r) => r.id === 'under');
    expect(under(5)?.joined).toBe(true);
    expect(under(NEON_UNDER.length - 5)?.joined).toBe(true);
    let roofed = 0;
    let deepest = 0;
    for (let x = 0; x <= NEON_UNDER.length; x += 10) {
      const r = under(x);
      expect(r).toBeDefined();
      if (!r) continue;
      if (r.roof !== null) roofed += 10;
      deepest = Math.min(deepest, r.z - frameAt(tr, s0 + x).e);
      expect(r.c + r.w).toBeLessThan(80);
    }
    expect(roofed).toBeGreaterThan(600);
    expect(deepest).toBeLessThan(-10);
  });
});

describe('the high line (2026-11-30: "reach for a second higher track … keep on playing on it")', () => {
  it('narrows and climbs deck by deck, switching sides over the road, then comes down', () => {
    for (let i = 1; i < DECKS.length; i++) {
      const a = DECKS[i - 1];
      const b = DECKS[i];
      expect(b.w).toBeLessThanOrEqual(a.w);
      expect(b.z0).toBeGreaterThan(a.z0);
      const gap = b.from - a.to;
      expect(gap).toBeGreaterThan(45);
      expect(gap).toBeLessThan(70);
      // Never higher than the kicker's lip it is jumped from.
      expect(b.z0).toBeLessThanOrEqual(a.z1 + KICK.H);
    }
    for (let i = 1; i < 4; i++) expect(Math.sign(DECKS[i].c)).toBe(-Math.sign(DECKS[i - 1].c));
    const last = DECKS[DECKS.length - 1];
    expect(deckFloor(last, last.to)).toBeLessThan(6);
  });

  it('can be jumped deck to deck by a car at speed, steering across', () => {
    const v = 80;
    for (let i = 1; i < DECKS.length; i++) {
      const a = DECKS[i - 1];
      const b = DECKS[i];
      const lip = deckFloor(a, a.to);
      const slope = (deckFloor(a, a.to) - deckFloor(a, a.to - 1)) / 1;
      const t = (b.from + 5 - a.to) / v;
      const z = lip + v * slope * t - 0.5 * G * t * t;
      expect(z).toBeGreaterThan(b.z0 - 0.5);
      // Across in time: the sideways move needed at a shallow angle.
      expect(Math.abs(b.c - a.c) / (b.from - a.to)).toBeLessThan(0.3);
    }
  });

  it('holds a body up on a deck over the road, never one on the road under it, and has no walls', () => {
    const d = DECKS[1];
    const s = NEON_ROAD_PERIOD + BIG_JUMP.AT + (d.from + d.to) / 2;
    const r = at(s).find((o) => o.id === 'sky');
    expect(r?.open).toBe(true);
    if (!r) return;
    const f = frameAt(tr, s);
    expect(Math.abs(r.c)).toBeLessThan(f.half);
    expect(onSideRoad(tr, s, r.c, r.z + 0.5)?.id).toBe('sky');
    expect(onSideRoad(tr, s, r.c, f.e + 0.5)).toBeNull();
    expect(onSideRoad(tr, s, r.c + r.w + 1, r.z + 0.5)).toBeNull();
  });
});
