import { expect, it } from 'vitest';
import {
  CANYON_BRIDGES,
  canyonEdge,
  canyonHold,
  faceAt,
  onCanyon,
  TOWN,
  wallFoot,
} from './space-canyon-land';
import { decksOf, HOMES, homeOff, TOWNSFOLK } from './space-canyon-town';

const ground = HOMES.filter((h) => h.kind !== 'cliff');

it('has homes of every kind, each in one of its yards', () => {
  expect(new Set(HOMES.map((h) => h.kind)).size).toBe(4);
  for (const h of HOMES)
    expect(TOWN.some((t) => t.side === h.side && h.s >= t.from && h.s <= t.to)).toBe(true);
});

it('stands off the way and before the rock', () => {
  for (const h of ground) {
    const off = Math.abs(homeOff(h));
    expect(off - h.r * 1.12).toBeGreaterThan(canyonEdge(h.s) + 3);
    expect(off).toBeLessThan(wallFoot(h.s, h.side)[0] + 12);
  }
  for (const h of HOMES.filter((q) => q.kind === 'cliff'))
    expect(faceAt(h.s, h.side, h.out) - h.r * 1.6).toBeGreaterThan(canyonEdge(h.s));
});

it('leaves the bridges their walls', () => {
  for (const b of CANYON_BRIDGES)
    for (const t of TOWN) expect(b.s < t.from - 30 || b.s > t.to + 30).toBe(true);
});

it('steps its terraces in as they go up', () => {
  const d = decksOf(20);
  for (let i = 1; i < d.length; i++) {
    expect(d[i].r).toBeLessThan(d[i - 1].r);
    expect(d[i].y).toBeGreaterThan(d[i - 1].y + 4);
  }
});

it('has people on the terraces, unarmed, out of the way of the race', () => {
  expect(TOWNSFOLK.length).toBeGreaterThan(20);
  for (const w of TOWNSFOLK) {
    expect(w.armed).toBe(false);
    const { s, off } = onCanyon(w.at[0], w.at[2]);
    expect(Math.abs(off)).toBeGreaterThan(canyonEdge(s) - 1);
    expect(canyonHold(w.at[0], w.at[2], 0)).not.toBeNull();
  }
});
