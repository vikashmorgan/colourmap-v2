import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  asItCame,
  doesNow,
  feelOf,
  keepTune,
  LEVERS,
  loadTune,
  MOST,
  moved,
  setTo,
} from './bike-tune';

describe('the levers', () => {
  it('change nothing in the middle', () => {
    for (const v of Object.values(feelOf(asItCame()))) expect(v).toBe(1);
  });

  it('give one thing and take another, whichever way they go', () => {
    const [speed, turns] = [-MOST, MOST].map((at) => feelOf(setTo(asItCame(), 'line', at)));
    expect(speed.pace).toBeGreaterThan(1);
    expect(speed.turn).toBeLessThan(1);
    expect(speed.quick).toBeLessThan(1);
    expect(turns.pace).toBeLessThan(1);
    expect(turns.turn).toBeGreaterThan(1);
    expect(turns.quick).toBeGreaterThan(1);
    const [strong, long] = [-1, 1].map((at) => feelOf(setTo(asItCame(), 'flame', at)));
    expect(strong.flame).toBeGreaterThan(1);
    expect(strong.burns).toBeLessThan(1);
    expect(long.flame).toBeLessThan(1);
    expect(long.burns).toBeGreaterThan(1);
    const [light, heavy] = [-1, 1].map((at) => feelOf(setTo(asItCame(), 'weight', at)));
    expect(light.start).toBeGreaterThan(1);
    expect(light.hop).toBeGreaterThan(1);
    expect(light.weight).toBeLessThan(1);
    expect(heavy.start).toBeLessThan(1);
    expect(heavy.weight).toBeGreaterThan(1);
    expect(heavy.rock).toBeLessThan(1);
  });

  it('stop at their ends, and leave the others where they are', () => {
    let t = asItCame();
    for (let i = 0; i < 5; i++) t = moved(t, 'line', 1);
    expect(t).toEqual({ line: MOST, flame: 0, weight: 0 });
    expect(moved(t, 'line', -1).line).toBe(MOST - 1);
    expect(setTo(t, 'flame', -9).flame).toBe(-MOST);
  });

  it('say what they do where they stand', () => {
    const [line] = LEVERS;
    expect(doesNow(line, 0)).toBe('as it came');
    expect(doesNow(line, -1)).toBe(line.ends[0].does);
    expect(doesNow(line, 2)).toBe(line.ends[1].does);
  });
});

describe('what your team did for the next race', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    window.localStorage.clear();
  });

  it('is kept for each racer', () => {
    expect(loadTune('you')).toEqual(asItCame());
    keepTune('you', { line: 1, flame: 0, weight: -2 });
    keepTune('nine', { line: -1, flame: 0, weight: 0 });
    expect(loadTune('you')).toEqual({ line: 1, flame: 0, weight: -2 });
    expect(loadTune('nine').line).toBe(-1);
  });

  it('takes nothing that is no place of a lever', () => {
    const put = (v: unknown) => window.localStorage.setItem('ride.tune', JSON.stringify(v));
    put({ you: { line: 9, flame: 'x', weight: null } });
    expect(loadTune('you')).toEqual({ line: MOST, flame: 0, weight: 0 });
    put(null);
    expect(loadTune('you')).toEqual(asItCame());
    window.localStorage.setItem('ride.tune', '{');
    expect(loadTune('you')).toEqual(asItCame());
  });

  it('is as it came where nothing can be kept', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('shut');
    });
    expect(() => keepTune('you', { line: 1, flame: 0, weight: 0 })).not.toThrow();
    expect(loadTune('you')).toEqual(asItCame());
  });
});
