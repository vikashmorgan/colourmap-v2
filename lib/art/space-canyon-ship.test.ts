import { describe, expect, it } from 'vitest';
import { deckTop } from './race-decks';
import { CANYON_TRACK } from './race-track';
import { besideCanyon, canyonEdge, canyonProfile, onCanyon } from './space-canyon-land';
import {
  HULL,
  HULLS,
  hullAt,
  hullMiddle,
  inHull,
  isClosed,
  ROWS,
  shipHold,
  shipLine,
  windowsOf,
} from './space-canyon-ship';

const [stern, bow] = HULLS;
const mid = (h: typeof stern) => h.from + h.long / 2;
/** A place `left` of a hull's middle and `up` over its deck. */
const inside = (h: typeof stern, left: number, up = 0) =>
  hullAt(h, h.long / 2, left, up - HULL.lift);

describe('the broken ship you ride through', () => {
  it('lies in two pieces, one after the other, with a gap to fly over', () => {
    expect(HULLS.map((h) => h.id)).toEqual(['ship stern', 'ship bow']);
    const gap = bow.from - (stern.from + stern.long);
    expect(gap).toBeGreaterThan(60);
    expect(gap).toBeLessThan(160);
  });

  it('has its middle over its deck, and goes on straight past its end', () => {
    for (const h of HULLS) {
      const { at } = hullMiddle(h, h.long / 2);
      expect(at[1] - deckTop(CANYON_TRACK, h.deck, mid(h))[1]).toBeCloseTo(HULL.lift);
      const [a, b] = [hullMiddle(h, h.long - 7).at, hullMiddle(h, h.long).at];
      expect(Math.hypot(a[0] - b[0], a[2] - b[2])).toBeCloseTo(7, 0);
    }
  });

  it('has windows on both sides and along its back, all within it', () => {
    expect(ROWS.some((r) => Math.cos(r.round) > 0.9)).toBe(true);
    expect(ROWS.some((r) => Math.cos(r.round) < -0.9)).toBe(true);
    for (const h of HULLS)
      for (const r of ROWS) {
        const at = windowsOf(h, r);
        expect(at.length).toBeGreaterThan(2);
        expect(at[at.length - 1] + r.r).toBeLessThan(h.long);
      }
  });

  it('knows who is in it', () => {
    const [x, y, z] = inside(stern, 0, 3);
    const { s, off } = onCanyon(x, z);
    expect(inHull(s, off, y)).toBe(true);
    expect(inHull(s, off, y + 60)).toBe(false);
    expect(inHull(s, off + 40, y)).toBe(false);
    expect(inHull(500, 0, 5)).toBe(false);
  });

  it('turns you softly at the top of its wall, and lets you be below it', () => {
    const low = inside(stern, 6, 3);
    expect(shipHold(low[0], low[2], 3, low[1])).toBeNull();
    const high = inside(stern, HULL.free + 2, 8);
    const hold = shipHold(high[0], high[2], 3, high[1]);
    expect(hold?.soft).toBe(true);
    const back = onCanyon(hold?.x ?? 0, hold?.z ?? 0).off;
    expect(back).toBeLessThan(onCanyon(high[0], high[2]).off);
  });

  it('lets you further up the outside of its bend, past portholes that are closed there', () => {
    for (const h of HULLS) {
      const wall = h.deck.wall ?? 1;
      const at = inside(h, wall * (HULL.high - 1), 14);
      expect(shipHold(at[0], at[2], 3, at[1])).toBeNull();
      const shut = ROWS.map((r) => windowsOf(h, r).filter((w) => isClosed(h, r, w)).length);
      expect(shut.filter((n) => n > 0)).toHaveLength(1);
      expect(Math.max(...shut)).toBeLessThan(windowsOf(h, ROWS[2]).length / 2);
      expect(shut[2]).toBeGreaterThan(2);
    }
  });

  it('is solid from the sand, and keeps nobody who is clear of it', () => {
    const s = mid(stern);
    const off = onCanyon(
      ...([
        hullMiddle(stern, stern.long / 2).at[0],
        hullMiddle(stern, stern.long / 2).at[2],
      ] as const),
    ).off;
    const [x, z] = besideCanyon(s, off + HULL.r);
    const hold = shipHold(x, z, 4, canyonProfile(s, off + HULL.r) + 2);
    expect(hold).not.toBeNull();
    expect(hold?.soft).toBeUndefined();
    const [fx, fz] = besideCanyon(s, off + HULL.r + 12);
    expect(shipHold(fx, fz, 4, 2)).toBeNull();
    expect(shipHold(...besideCanyon(500, 0), 4, 2)).toBeNull();
  });

  it('leads the others round it on the open side, within the way', () => {
    const s = mid(stern);
    const line = shipLine(s, -30);
    const middle = hullMiddle(stern, stern.long / 2).at;
    expect(line - onCanyon(middle[0], middle[2]).off).toBeGreaterThan(HULL.r + 10);
    expect(line).toBeLessThan(canyonEdge(s));
    expect(shipLine(500, -30)).toBe(-30);
  });
});
