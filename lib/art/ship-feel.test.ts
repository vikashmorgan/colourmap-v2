import { describe, expect, it } from 'vitest';
import { FULL_LEAN, leanTo, swingTo } from './ship-feel';
import { AIR_LEAN, MARS_HANDLING, SHIP_LEAN } from './vehicle';

const hold = (f: (v: number) => number, s = 3) => {
  let v = 0;
  for (let t = 0; t < s; t += 1 / 60) v = f(v);
  return v;
};

describe('the ship feel, shared with the Drive game', () => {
  it('leans as far as the hover ship does on the Drive’s Mars, further in a jump', () => {
    expect(FULL_LEAN).toBeCloseTo(SHIP_LEAN * MARS_HANDLING.lean);
    expect(hold((v) => leanTo(v, 1, false, 1 / 60))).toBeCloseTo(FULL_LEAN, 2);
    expect(hold((v) => leanTo(v, -1, true, 1 / 60))).toBeCloseTo(-FULL_LEAN * AIR_LEAN, 2);
  });

  it('never leans past its most, and tips with the ground only when on it', () => {
    expect(hold((v) => leanTo(v, 5, false, 1 / 60))).toBeCloseTo(FULL_LEAN, 2);
    expect(hold((v) => leanTo(v, 0, false, 1 / 60, 0.2))).toBeCloseTo(0.2, 2);
    expect(hold((v) => leanTo(v, 0, true, 1 / 60, 0.2))).toBeCloseTo(0, 2);
  });

  it('swings into a turn instead of snapping, slower in the air', () => {
    const ground = swingTo(0, 1, false, 1 / 60);
    expect(ground).toBeGreaterThan(0);
    expect(ground).toBeLessThan(0.5);
    expect(swingTo(0, 1, true, 1 / 60)).toBeLessThan(ground);
    expect(hold((v) => swingTo(v, 1, false, 1 / 60))).toBeCloseTo(1, 3);
  });
});
