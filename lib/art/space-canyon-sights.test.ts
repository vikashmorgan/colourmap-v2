import { describe, expect, it } from 'vitest';
import { canyonEdge, canyonHalf, inCave, onCanyon, SPLITS } from './space-canyon-land';
import { LINES } from './space-canyon-pipes';
import {
  CAMPERS,
  CANYON_PLAY,
  DOUBLE_DOME,
  GLASS,
  galeAt,
  glassBehind,
  glassGone,
  HEADFRAME,
  PARTIES,
  ROCKET,
  SCAFFOLDS,
  STROLL,
  WRECK_CAMP,
  walkerAt,
} from './space-canyon-sights';

describe('the sights along the canyon', () => {
  it('has scaffolds on three pillars, high enough to ride under', () => {
    expect(SCAFFOLDS).toHaveLength(3);
    for (const p of SCAFFOLDS) {
      expect(p.low).toBeGreaterThan(24);
      expect(p.high).toBeGreaterThan(p.low + 30);
    }
  });

  it('stands off the way', () => {
    for (const p of [DOUBLE_DOME, HEADFRAME]) expect(p.out).toBeGreaterThan(15);
    expect(ROCKET.out).toBeGreaterThan(ROCKET.r * 2);
    for (const w of CAMPERS) {
      const { s, off } = onCanyon(w.at[0], w.at[2]);
      expect(w.armed).toBe(false);
      expect(Math.abs(s - WRECK_CAMP.s)).toBeLessThan(WRECK_CAMP.long);
      expect(Math.abs(off)).toBeGreaterThan(canyonHalf(s));
    }
  });

  it('has a hole in its glass where you fly, and none at your back', () => {
    expect(glassGone(0, 0.2)).toBe(true);
    expect(glassGone(0.4, 0.3)).toBe(true);
    expect(glassGone(1.2, 0.2)).toBe(false);
    expect(glassGone(0, 1.2)).toBe(false);
    // However its edge runs, two bikes side by side go through.
    expect(glassGone(20 / GLASS.r, 0.3, -1)).toBe(true);
    expect(glassBehind(Math.PI)).toBe(true);
    expect(glassBehind(0)).toBe(false);
  });
});

describe('the travellers', () => {
  it('walk on at a walker’s pace, there and back, beside the way', () => {
    for (const p of PARTIES)
      for (let i = 0; i < p.many; i++)
        for (let t = 0; t < 120; t += 7) {
          const a = walkerAt(p, i, t);
          const b = walkerAt(p, i, t + 0.1);
          expect(a.s).toBeGreaterThanOrEqual(p.from);
          expect(a.s).toBeLessThanOrEqual(p.to);
          expect(Math.sign(a.off)).toBe(p.side);
          expect(Math.abs(a.off)).toBeGreaterThan(24);
          expect(Math.abs(a.off)).toBeLessThan(canyonEdge(a.s));
          expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThan(0.1 * STROLL.pace * 1.6);
        }
  });

  it('look the way they walk', () => {
    const p = PARTIES[0];
    const [a, b] = [walkerAt(p, 0, 1), walkerAt(p, 0, 1.5)];
    const going = Math.atan2(b.x - a.x, b.z - a.z);
    expect(Math.cos(going - a.yaw)).toBeGreaterThan(0.8);
  });
});

it('raises the storm over the start of the last lap, and never before', () => {
  expect(galeAt(0, 6000)).toBe(0);
  expect(galeAt(5999, 6000)).toBe(0);
  expect(galeAt(6400, 6000)).toBeGreaterThan(0.2);
  expect(galeAt(6400, 6000)).toBeLessThan(0.6);
  expect(galeAt(7000, 6000)).toBe(1);
  // Of three laps, the third.
  expect(galeAt(11000, 6000, 3)).toBe(0);
  expect(galeAt(13000, 6000, 3)).toBe(1);
});

describe('where the little robots play', () => {
  it('is on the floor of the canyon, clear of what else is there', () => {
    for (const { s, at, flee } of CANYON_PLAY) {
      const here = onCanyon(...at);
      expect(Math.abs(here.off)).toBeCloseTo(20, 0);
      expect(Math.sign(here.off)).toBe(flee.side);
      expect(inCave(s)).toBeLessThan(0);
      for (const p of PARTIES)
        expect(p.side === flee.side && s > p.from - 15 && s < p.to + 15).toBe(false);
      for (const l of LINES)
        expect(l.side === flee.side && s > l.from - 15 && s < l.to + 15).toBe(false);
      for (const p of SPLITS) expect(s > p.from - 20 && s < p.to + 20).toBe(false);
    }
  });
});
