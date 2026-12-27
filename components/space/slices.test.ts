import { describe, expect, it } from 'vitest';
import { inTurns, later, Slices } from './slices';

/** A build with parts inside parts, telling the order they ran in. */
const build = (said: string[]) => () => {
  said.push('start');
  later(() => {
    said.push('a');
    later(() => said.push('a1'));
    later(() => said.push('a2'));
  });
  later(() => said.push('b'));
  return said;
};
const ORDER = ['start', 'a', 'a1', 'a2', 'b'];

describe('a build in slices', () => {
  it('runs at once when nobody slices it', () => {
    expect(build([])()).toEqual(ORDER);
  });

  it('does one part a turn, in the order it would have run in anyway', () => {
    const said: string[] = [];
    const s = new Slices(build(said));
    expect(said).toEqual([]);
    for (let n = 1; n <= ORDER.length; n++) {
      expect(s.done).toBe(false);
      s.next();
      expect(said).toEqual(ORDER.slice(0, n));
    }
    expect(s.done).toBe(true);
    s.next();
    expect(s.finish()).toBe(said);
    expect(said).toEqual(ORDER);
  });

  it('finishes whatever is left when it is wanted now', () => {
    const said: string[] = [];
    const s = new Slices(build(said));
    s.next();
    s.next();
    expect(s.finish()).toEqual(ORDER);
  });

  it('leaves other builds alone, also after a part has failed', () => {
    const s = new Slices(() => {
      throw new Error('no');
    });
    expect(() => s.next()).toThrow('no');
    const said: string[] = [];
    later(() => said.push('now'));
    expect(said).toEqual(['now']);
  });
});

describe('a build while something else is on the screen', () => {
  it('gives the page a turn between two long parts, and hands over the whole thing', async () => {
    const said: string[] = [];
    const long = (name: string) => {
      const until = performance.now() + 50;
      while (performance.now() < until);
      said.push(name);
    };
    const making = inTurns(() => {
      later(() => long('hills'));
      later(() => long('stones'));
      return said;
    });
    const page = setInterval(() => said.push('page'), 0);
    expect(await making).toBe(said);
    clearInterval(page);
    expect(said.filter((s) => s !== 'page')).toEqual(['hills', 'stones']);
    expect(said.slice(said.indexOf('hills'), said.indexOf('stones'))).toContain('page');
  });

  it('stops when nobody waits for it any more', async () => {
    const said: string[] = [];
    expect(await inTurns(build(said), () => true)).toBeNull();
    expect(said).toEqual([]);
  });
});
