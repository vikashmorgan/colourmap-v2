import { describe, expect, it } from 'vitest';
import { beside, CART, cartAt, LONG, MOUTH_AT, PARKED, roomAt, wayAt } from './old-mine';
import {
  byTheMouth,
  EYES,
  eyesAt,
  eyesFor,
  FALLEN,
  holdMine,
  LAST,
  LOOK,
  lookRound,
  newWalker,
  OUT,
  REACH,
  stepWalker,
  WIDE,
  yardHalf,
} from './old-mine-walk';

const ON = { x: 0, y: 1, run: false };
const STILL = { x: 0, y: 0, run: false };
/** Walks for `secs`, always turning towards the way a little further on (dir 1 in, -1 out). */
const follow = (w: ReturnType<typeof newWalker>, secs: number, run = false, dir = 1) => {
  let s = 0;
  for (let t = 0; t < secs; t += 0.05) {
    const [x, , z] = w.z > 1 ? [0, 0, w.z - 2 * dir] : wayAt(Math.max(-3, s + 2.5 * dir));
    w.yaw = Math.atan2(-(x - w.x), -(z - w.z));
    s = stepWalker(w, { ...ON, run }, t, 0.05).s;
  }
  return s;
};

describe('walking into the old mine', () => {
  it('starts before the mouth and gets in by just walking on', () => {
    const w = newWalker();
    expect(w.z).toBeGreaterThan(5);
    for (let t = 0; t < 9; t += 0.05) stepWalker(w, ON, t, 0.05);
    expect(w.z).toBeLessThan(-2);
  });

  it('takes you past every cart to the fall of rock, and no further', () => {
    const w = newWalker();
    const s = follow(w, 90, true);
    expect(s).toBeGreaterThan(LAST - 1);
    expect(s).toBeLessThan(FALLEN);
    expect(FALLEN).toBeLessThan(LONG);
  });

  it('lets you out again, as far as the edge of the yard', () => {
    const w = newWalker();
    follow(w, 12);
    follow(w, 40, false, -1);
    expect(w.z).toBeCloseTo(OUT, 1);
  });

  it('stands still when you do, and runs faster than it walks', () => {
    const w = newWalker();
    const at = { ...w };
    stepWalker(w, STILL, 0, 0.05);
    expect(w).toEqual(at);
    const [a, b] = [newWalker(), newWalker()];
    for (let i = 0; i < 40; i++) {
      stepWalker(a, ON, 0, 0.05);
      stepWalker(b, { ...ON, run: true }, 0, 0.05);
    }
    expect(b.gone).toBeGreaterThan(a.gone * 1.4);
  });
});

describe('where you may stand', () => {
  it('never in a wall or in the heaps by the mouth', () => {
    for (let s = 1; s < LAST; s += 3)
      for (const side of [-9, 9]) {
        const p = holdMine(...flat(beside(s, side)), 0);
        const mid = wayAt(p.s);
        expect(Math.hypot(p.x - mid[0], p.z - mid[2])).toBeLessThan(roomAt(p.s).half - WIDE);
      }
    expect(yardHalf(0.5)).toBeLessThan(1.2);
    expect(holdMine(20, 5, 0).x).toBe(yardHalf(5));
  });

  it('never in a cart, also when it rolls up to you', () => {
    for (const c of PARKED) {
      const p = holdMine(...flat(beside(c.s, 2.7)), 0);
      const [x, , z] = beside(c.s, 2.7);
      expect(Math.hypot(p.x - x, p.z - z)).toBeGreaterThan(CART.wide / 2 + WIDE - 0.05);
    }
    const t = 20;
    const [x, , z] = wayAt(cartAt(t).s);
    const p = holdMine(x, z, t);
    expect(Math.hypot(p.x - x, p.z - z)).toBeGreaterThan(CART.wide / 2 + WIDE - 0.05);
  });
});
const flat = ([x, , z]: number[]): [number, number] => [x, z];

describe('your eyes', () => {
  it('look round, but never over the top', () => {
    const w = newWalker();
    lookRound(w, 0.1, 5);
    expect(w.pitch).toBe(LOOK.up);
    lookRound(w, 0, -9);
    expect(w.pitch).toBe(LOOK.down);
    expect(w.yaw).toBeGreaterThan(newWalker().yaw);
  });

  it('dip a little with each step, and rest when you stand', () => {
    expect(eyesAt(newWalker())).toBe(EYES);
    expect(eyesAt({ ...newWalker(), gone: 0.375, speed: 2 })).toBeLessThan(EYES);
  });

  it('open in the dark', () => {
    expect(eyesFor(-20).open).toBeGreaterThan(eyesFor(10).open * 1.5);
    expect(eyesFor(-20).day).toBeGreaterThan(eyesFor(10).day);
  });
});

it('knows when a ship is by the mouth', () => {
  const [x, y, z] = MOUTH_AT.p;
  expect(byTheMouth([x, y + 30, z - 50])).toBe(true);
  expect(byTheMouth([x, y, z - REACH - 1])).toBe(false);
});
