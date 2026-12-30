import { describe, expect, it } from 'vitest';
import { OWN_COAT } from './bikes';
import { chooseTune, isTune, leaveShop, newShop, SHOP, TUNED } from './rebel-shop';

describe('the mechanic', () => {
  it('has a next word for everything, and asks what you want before he builds', () => {
    const ids = SHOP.map((b) => b.id);
    for (const b of SHOP)
      for (const to of [b.to, ...(b.choices ?? []).map((c) => c.to)])
        if (to) expect(ids).toContain(to);
    const want = SHOP.find((b) => b.id === 'want');
    expect(want?.choices?.map((c) => c.id)).toEqual(['fast', 'steady']);
    expect(want?.choices?.every((c) => c.to === 'work')).toBe(true);
    expect(SHOP.at(-1)?.to).toBeUndefined();
  });
  it('builds what you ask for, and two different bikes', () => {
    const run = newShop();
    expect(chooseTune(run, 'found')).toEqual([]);
    expect(chooseTune(run, 'fast')).toEqual([{ type: 'tune', tune: 'fast' }]);
    expect(run.tune).toBe('fast');
    expect(TUNED.fast).not.toEqual(TUNED.steady);
    expect(TUNED.steady).not.toEqual(OWN_COAT);
  });
  it('lets you go once', () => {
    const run = newShop();
    expect(leaveShop(run)).toEqual([{ type: 'over' }]);
    expect(leaveShop(run)).toEqual([]);
  });
  it('knows its own words', () => {
    expect(isTune('fast')).toBe(true);
    expect(isTune('loud')).toBe(false);
  });
});
