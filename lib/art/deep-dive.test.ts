import { describe, expect, it } from 'vitest';
import {
  bendAt,
  COIL,
  DIVE_SWAP,
  DIVE_TIME,
  driftAt,
  fallAt,
  LAP,
  ledgeAt,
  ledgeDepth,
  middleAt,
  openAt,
  SHAFT_DEEP,
  wallAt,
} from './deep-dive';

const TAU = Math.PI * 2;

describe('the deep dive', () => {
  it('only ever falls, fastest half way, more than a kilometre and a half', () => {
    const speed = (u: number) => (fallAt(u + 0.01) - fallAt(u)) / 0.01;
    for (let u = 0; u < DIVE_TIME; u += 0.05) expect(speed(u)).toBeGreaterThan(100);
    expect(speed(DIVE_TIME / 2)).toBeGreaterThan(speed(0) * 1.6);
    expect(speed(DIVE_TIME / 2)).toBeGreaterThan(speed(DIVE_TIME) * 1.6);
    expect(SHAFT_DEEP).toBeGreaterThan(1500);
  });

  it('starts above the mouth, swaps the world under the ground and ends at the open bottom', () => {
    expect(fallAt(0)).toBeLessThan(-100);
    expect(fallAt(DIVE_SWAP * 0.95)).toBeGreaterThan(20);
    expect(SHAFT_DEEP - fallAt(DIVE_TIME)).toBeLessThan(20);
  });

  it('goes round and repeats without a seam', () => {
    for (const a of [0, 1, 4])
      for (const d of [0, 130, 777]) {
        for (const f of [wallAt, ledgeAt]) {
          expect(f(a + TAU, d)).toBeCloseTo(f(a, d));
          expect(f(a, d + LAP)).toBeCloseTo(f(a, d));
        }
      }
    expect(LAP % COIL).toBe(0);
  });

  it('winds one ledge down the wall, a coil each turn', () => {
    expect(ledgeDepth(1, 5) - ledgeDepth(1, 4)).toBeCloseTo(COIL);
    expect(ledgeDepth(0, 5)).toBeCloseTo(ledgeDepth(TAU, 6));
    for (let a = 0; a < TAU; a += 0.3)
      for (let c = 0; c < LAP / COIL; c++) {
        const d = ledgeDepth(a, c);
        expect(d).toBeGreaterThanOrEqual(0);
        expect(d).toBeLessThanOrEqual(LAP);
      }
  });

  it('leaves your way down the middle clear', () => {
    for (let a = 0; a < TAU; a += 0.1)
      for (let d = 0; d < LAP; d += 7) expect(wallAt(a, d) - ledgeAt(a, d)).toBeGreaterThan(9);
  });

  it('is straight at its mouth and above its bottom, and bends between', () => {
    expect(middleAt(0, SHAFT_DEEP).map(Math.abs)).toEqual([0, 0]);
    expect(bendAt(SHAFT_DEEP, SHAFT_DEEP)).toBe(0);
    expect(bendAt(SHAFT_DEEP / 2, SHAFT_DEEP)).toBe(1);
    const far = Array.from({ length: 60 }, (_, i) => Math.hypot(...middleAt(300 + i * 15, 1800)));
    expect(Math.max(...far)).toBeGreaterThan(12);
  });

  it('opens the ground smoothly, whole before you are through it', () => {
    expect(openAt(0)).toBe(0);
    let last = 0;
    for (let u = 0; u < 1; u += 1 / 30) {
      expect(openAt(u)).toBeGreaterThanOrEqual(last);
      expect(openAt(u) - last).toBeLessThan(0.1);
      last = openAt(u);
    }
    let through = 0;
    while (fallAt(through) < 0) through += 0.01;
    expect(openAt(through)).toBe(1);
  });

  it('keeps the world moving at both ends, and leaves you exactly where you come out', () => {
    expect(driftAt(0)).toBe(0);
    expect(driftAt(DIVE_TIME)).toBeCloseTo(0);
    for (let u = 0; u < DIVE_SWAP - 0.1; u += 0.1)
      expect(driftAt(u + 0.1)).toBeGreaterThan(driftAt(u));
    for (let u = DIVE_TIME - 1; u < DIVE_TIME - 0.1; u += 0.1) {
      expect(driftAt(u)).toBeLessThan(0);
      expect(driftAt(u + 0.1)).toBeGreaterThan(driftAt(u));
    }
  });
});
