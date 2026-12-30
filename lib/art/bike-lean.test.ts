import { describe, expect, it } from 'vitest';
import { hangs, needs, OVER, stepLean, upright } from './bike-lean';

const run = (l = upright(), asked: number, seconds: number, now = asked) => {
  for (let t = 0; t < seconds; t += 1 / 60) stepLean(l, asked, now, 1 / 60);
  return l;
};

describe('leaning into a curve', () => {
  it('needs more lean the faster and tighter the curve, up to a limit, to either side', () => {
    expect(needs(40, 0)).toBe(0);
    expect(needs(40, 0.5)).toBeGreaterThan(needs(20, 0.5));
    expect(needs(40, -0.5)).toBe(-needs(40, 0.5));
    expect(needs(500, 3)).toBe(OVER);
  });

  it('takes the rider over first, and the bike after', () => {
    const l = run(upright(), 0.6, 0.12);
    expect(l.body).toBeGreaterThan(l.bike * 1.6);
    expect(hangs(l)).toBeGreaterThan(0.2);
  });

  it('moves the rider before the bike has begun to turn', () => {
    const l = run(upright(), 0.6, 0.1, 0);
    expect(l.bike).toBe(0);
    expect(hangs(l)).toBeGreaterThan(0.2);
  });

  it('holds both over through the curve, the rider a little farther', () => {
    const l = run(upright(), -0.6, 3);
    expect(l.bike).toBeCloseTo(-0.6, 2);
    expect(hangs(l)).toBeLessThan(-0.1);
    expect(hangs(l)).toBeGreaterThan(-0.3);
  });

  it('brings the rider up first at the end of it', () => {
    const l = run(run(upright(), 0.6, 3), 0, 0.15);
    expect(hangs(l)).toBeLessThan(0);
    const later = run(l, 0, 3);
    expect(Math.abs(hangs(later)) + Math.abs(later.bike)).toBeLessThan(0.01);
  });
});

it('goes over sooner on a quick bike', () => {
  const [slow, quick] = [upright(), upright()];
  stepLean(slow, 0.8, 0.8, 0.1);
  stepLean(quick, 0.8, 0.8, 0.1, 2);
  expect(quick.bike).toBeGreaterThan(slow.bike * 1.5);
});
