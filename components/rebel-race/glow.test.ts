import { expect, it } from 'vitest';
import { WHEEL } from '@/lib/art/camp-land';
import { colourAt, RIDERS, WAKE_GLSL, Wake } from './glow';

it('goes round the wheel and closes', () => {
  expect(colourAt(1.25).getHex()).toBe(colourAt(0.25).getHex());
  expect(colourAt(-0.1).getHex()).toBe(colourAt(0.9).getHex());
  const all = new Set(WHEEL.map((_, i) => colourAt(i / WHEEL.length).getHex()));
  expect(all.size).toBe(WHEEL.length);
});

it('sleeps until you come, and shares one set of numbers with everything that glows', () => {
  const wake = new Wake();
  expect(wake.uYou.value.x).toBeLessThan(-1000);
  expect(wake.uRide.value).toHaveLength(RIDERS);
  expect(wake.all.uRide).toBe(wake.uRide);
  expect(WAKE_GLSL).toContain(`uRide[${RIDERS}]`);
});
