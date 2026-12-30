import { describe, expect, it } from 'vitest';
import { BLIPS, LONG, signals } from './station-signals';

const RATE = 8000;
const s = signals(RATE);
const loud = (from: number, to: number) => {
  const part = s.subarray(from * RATE, to * RATE);
  return Math.sqrt(part.reduce((a, v) => a + v * v, 0) / part.length);
};

describe('what the station hears', () => {
  it('stays quiet, and is the same every time', () => {
    expect(s).toHaveLength(LONG * RATE);
    expect(s.reduce((a, v) => Math.max(a, Math.abs(v)), 0)).toBeLessThan(0.45);
    expect(signals(RATE)).toEqual(s);
  });

  it('is never quite silent, and stands out where the radar meets something', () => {
    for (let t = 0; t < LONG; t++) expect(loud(t, t + 1)).toBeGreaterThan(0.01);
    for (const t of BLIPS) expect(loud(t, t + 0.12)).toBeGreaterThan(1.8 * loud(t - 0.3, t - 0.02));
  });

  it('goes round without a click', () => {
    let step = 0;
    for (let i = 1; i < s.length; i++) step = Math.max(step, Math.abs(s[i] - s[i - 1]));
    expect(Math.abs(s[0] - s[s.length - 1])).toBeLessThanOrEqual(step);
  });
});
