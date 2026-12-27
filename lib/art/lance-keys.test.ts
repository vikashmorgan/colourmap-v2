import { describe, expect, it } from 'vitest';
import { MOVES } from './blade-moves';
import { LANCE_KEYS, LANCE_MOVES, LANCE_READY, type LanceMoveId } from './lance-keys';

const IDS = Object.keys(LANCE_MOVES) as LanceMoveId[];

describe('what a lance does', () => {
  it('reaches farther than a blade, and only misses close by', () => {
    for (const id of ['jab', 'stoop', 'scythe'] as const) {
      expect(LANCE_MOVES[id].reach).toBeGreaterThan(MOVES.cut1.reach + 1);
      expect(LANCE_MOVES[id].inside).toBeLessThan(MOVES.cut1.reach);
    }
    expect(LANCE_MOVES.butt.inside).toBeUndefined();
    expect(LANCE_MOVES.butt.reach).toBeGreaterThan(LANCE_MOVES.jab.inside ?? 9);
  });

  it('thrusts in a narrow line and sweeps wide', () => {
    expect(LANCE_MOVES.jab.arc).toBeLessThan(0.4);
    expect(LANCE_MOVES.scythe.arc).toBeGreaterThan(1);
  });

  it.each(IDS)('%s starts and ends ready, lands on time and in time', (id) => {
    const keys = LANCE_KEYS[id];
    const m = LANCE_MOVES[id];
    expect(keys[0].hilt).toEqual(LANCE_READY.hilt);
    expect(keys.at(-1)?.hilt).toEqual(LANCE_READY.hilt);
    expect(keys.some((k) => k.at === 0)).toBe(true);
    for (let i = 1; i < keys.length; i++) expect(keys[i].at).toBeGreaterThan(keys[i - 1].at);
    expect(-keys[0].at).toBeLessThanOrEqual(m.hit + 1e-9);
    expect(m.hit).toBeLessThan(m.chain);
    expect(m.chain).toBeLessThanOrEqual(m.time);
  });

  it('points where it should as it lands', () => {
    const at = (id: LanceMoveId) => LANCE_KEYS[id].find((k) => k.at === 0)?.blade ?? [0, 0, 0];
    expect(at('jab')[2]).toBeGreaterThan(0.95);
    expect(at('stoop')[1]).toBeLessThan(0);
    expect(at('scythe')[1]).toBeLessThan(-0.2);
    // The other end comes first: the point is behind it.
    expect(at('butt')[2]).toBeLessThan(0);
  });
});
