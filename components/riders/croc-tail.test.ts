import { describe, expect, it } from 'vitest';
import { CrocTail, type Pull } from './croc-tail';

const still: Pull = { out: 0, tip: 0.2, rise: 0, haste: 0 };
const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
const run = (tail: CrocTail, pull: Pull, seconds: number, seen?: () => void) => {
  for (let i = 0; i < seconds * 60; i++) {
    tail.step(1 / 60, pull);
    seen?.();
  }
};

describe('the tail of the lizard who races', () => {
  it('goes out to the side in a bend, too far first, and its end last', () => {
    const tail = new CrocTail();
    tail.settle(still);
    let most = 0;
    tail.step(1 / 20, { ...still, out: 1 });
    expect(tail.side[0]).toBeGreaterThan(tail.side[10]);
    run(tail, { ...still, out: 1 }, 1, () => {
      most = Math.max(most, sum(tail.side));
    });
    run(tail, { ...still, out: 1 }, 4);
    expect(sum(tail.side)).toBeGreaterThan(0.7);
    expect(most).toBeGreaterThan(sum(tail.side) * 1.05);
    run(tail, { ...still, out: -1 }, 5);
    expect(sum(tail.side)).toBeLessThan(-0.7);
  });

  it('hangs down behind the seat with its end up, and is straighter on the flame', () => {
    const [slow, fast] = [new CrocTail(), new CrocTail()];
    slow.settle(still);
    fast.settle({ ...still, haste: 1 });
    expect(slow.up[4]).toBeLessThan(0);
    expect(slow.up[10]).toBeGreaterThan(0.2);
    expect(fast.up[10]).toBeLessThan(slow.up[10]);
  });

  it('lags behind when the bike goes up, and stays whole after a long stop', () => {
    const tail = new CrocTail();
    tail.settle(still);
    const before = sum(tail.up);
    run(tail, { ...still, rise: 5 }, 0.5);
    expect(sum(tail.up)).toBeLessThan(before);
    tail.step(30, { ...still, out: 1, rise: 900 });
    for (const a of [...tail.side, ...tail.up]) expect(Math.abs(a)).toBeLessThanOrEqual(1.2);
  });
});
