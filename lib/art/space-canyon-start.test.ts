import { expect, it } from 'vitest';
import { canyonEdge, onCanyon, SHACK } from './space-canyon-land';
import { LOOKOUT, PARKED, REGULARS, SALOON, SHOPS, shopOff } from './space-canyon-start';

it('keeps the shops, the saloon and the bikes off the way', () => {
  for (const p of SHOPS) expect(Math.abs(shopOff(p))).toBeGreaterThan(canyonEdge(p.s) + 6);
  for (const b of PARKED) expect(Math.abs(shopOff(b))).toBeGreaterThan(canyonEdge(b.s) + 3);
  // Its porch and steps reach eleven metres out, the lookout's rock and wheels ten.
  expect(SALOON.out).toBeGreaterThan(11);
  expect(LOOKOUT.out).toBeGreaterThan(10);
});

it('gives every house its own room along the way', () => {
  const houses = [
    ...SHOPS.map((p) => ({ s: p.s, side: p.side, half: p.wide / 2 })),
    { s: SALOON.s, side: SALOON.side, half: SALOON.long / 2 },
  ].sort((a, b) => a.s - b.s);
  for (const side of [1, -1]) {
    const row = houses.filter((h) => h.side === side);
    for (let i = 1; i < row.length; i++)
      expect(row[i].s - row[i - 1].s).toBeGreaterThan(row[i].half + row[i - 1].half);
  }
  expect(SALOON.s + SALOON.long / 2).toBeLessThan(SHACK.s);
});

it('names each shop once', () => {
  expect(new Set(SHOPS.map((p) => p.sign)).size).toBe(SHOPS.length);
});

it('has retired racers on both floors of the saloon, unarmed, off the way', () => {
  const inside = REGULARS.filter((w) => Math.abs(onCanyon(w.at[0], w.at[2]).s - SALOON.s) < 16);
  const floors = new Set(inside.map((w) => Math.round(w.at[1])));
  expect(floors.size).toBeGreaterThanOrEqual(2);
  for (const w of REGULARS) {
    expect(w.armed).toBe(false);
    const { s, off } = onCanyon(w.at[0], w.at[2]);
    expect(Math.abs(off)).toBeGreaterThan(canyonEdge(s) + 1);
  }
});
