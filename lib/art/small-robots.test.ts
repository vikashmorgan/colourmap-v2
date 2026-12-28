import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearMine,
  DEFAULT_SMALL,
  helperNow,
  keepHelper,
  loadHelper,
  MINE_DWELLERS,
  SMALL_KEY,
  SMALL_PLACES,
  SMALL_ROBOTS,
  shuffledSmall,
  toSmall,
} from './small-robots';

beforeEach(() => window.localStorage.clear());
afterEach(() => vi.restoreAllMocks());

describe('the small robots there are', () => {
  it('are ten, all different, each of parts that exist', () => {
    expect(new Set(SMALL_ROBOTS.map((r) => r.id)).size).toBe(10);
    for (const r of SMALL_ROBOTS) expect(toSmall(r.build)).toEqual(r.build);
    expect(new Set(SMALL_ROBOTS.map((r) => r.build.walk)).size).toBe(9);
    expect(new Set(SMALL_ROBOTS.map((r) => r.build.pack)).size).toBeGreaterThan(6);
  });

  it('left some in the mine, two still in the big helmet, most on all fours', () => {
    expect(MINE_DWELLERS.every(Boolean)).toBe(true);
    expect(MINE_DWELLERS.filter((r) => r.build.hat === 'helmet')).toHaveLength(2);
    const crawl = MINE_DWELLERS.filter((r) => ['monkey', 'gollum', 'drag'].includes(r.build.walk));
    expect(crawl.length).toBeGreaterThan(MINE_DWELLERS.length / 2);
  });

  it('makes a whole robot of anything', () => {
    expect(toSmall(null)).toEqual(DEFAULT_SMALL);
    expect(toSmall({ head: 'radio', body: 'nope', main: '#123456', second: 'red' })).toEqual({
      ...DEFAULT_SMALL,
      head: 'radio',
      main: '#123456',
    });
    for (const at of [0, 0.5, 0.999]) {
      const b = shuffledSmall(() => at);
      expect(toSmall(b)).toEqual(b);
    }
    expect(SMALL_PLACES.map((p) => p.id)).not.toContain('drawing');
  });
});

describe('the one that comes with you', () => {
  it('stays on the bench until you clear a mine', () => {
    expect(helperNow()).toBeNull();
    keepHelper({ along: true });
    expect(helperNow()).toBeNull();
    keepHelper({ build: SMALL_ROBOTS[3].build });
    expect(clearMine()).toBe(true);
    expect(helperNow()).toEqual(SMALL_ROBOTS[3].build);
  });

  it('is left at home when you say so, also after you clear it again', () => {
    clearMine();
    keepHelper({ along: false });
    expect(clearMine()).toBe(false);
    expect(helperNow()).toBeNull();
  });

  it('copes with a browser that keeps nothing, or something else', () => {
    window.localStorage.setItem(SMALL_KEY, '{oops');
    expect(loadHelper()).toEqual({ build: DEFAULT_SMALL, cleared: false, along: false });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('full');
    });
    expect(keepHelper({ along: true })).toBe(false);
    expect(clearMine()).toBe(false);
  });
});
