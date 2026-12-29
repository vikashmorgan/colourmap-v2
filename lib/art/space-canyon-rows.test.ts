import { expect, it } from 'vitest';
import { canyonProfile, inCave, onCanyon } from './space-canyon-land';
import { LIGHT, LIGHT_ROWS, ROW_LIGHTS } from './space-canyon-rows';

it('stands in pairs, evenly, one straight line down each side of a few stretches', () => {
  expect(ROW_LIGHTS.length % 2).toBe(0);
  const all = LIGHT_ROWS.reduce((n, r) => n + r.to - r.from, 0);
  expect(all).toBeLessThan(1000);
  for (let i = 0; i < ROW_LIGHTS.length; i += 2) {
    const [a, b] = [ROW_LIGHTS[i], ROW_LIGHTS[i + 1]];
    expect(a.s).toBe(b.s);
    expect(a.side).toBe(-b.side);
    const next = ROW_LIGHTS[i + 2];
    if (next && next.s - a.s < 50) expect(next.s - a.s).toBe(LIGHT.every);
  }
});

it('stands on the sand beside the way, under the open sky', () => {
  for (const l of ROW_LIGHTS) {
    const { s, off } = onCanyon(l.at[0], l.at[2]);
    expect(Math.abs(off)).toBeGreaterThan(27);
    expect(Math.abs(off)).toBeLessThan(LIGHT.most + 1);
    expect(l.at[1]).toBeCloseTo(canyonProfile(s, off), 0);
    expect(inCave(s)).toBeLessThanOrEqual(0);
  }
});
