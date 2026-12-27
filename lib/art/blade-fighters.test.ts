// @vitest-environment jsdom
import { existsSync, statSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FIGHTER_KEY, FIGHTERS, fighterOf, keepFighter, loadFighter } from './blade-fighters';

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

describe('who you can fight as', () => {
  it('has a small picture of each, your own robot first', () => {
    expect(FIGHTERS[0].id).toBe('mine');
    expect(new Set(FIGHTERS.map((f) => f.id)).size).toBe(FIGHTERS.length);
    for (const { id } of FIGHTERS) {
      const file = `public/blade/fighters/${id}.webp`;
      expect(existsSync(file), id).toBe(true);
      expect(statSync(file).size, id).toBeLessThan(80_000);
    }
  });

  it('keeps the one you chose; your own until then, and for a name nobody has', () => {
    expect(loadFighter()).toBe('mine');
    expect(keepFighter('scout')).toBe(true);
    expect(loadFighter()).toBe('scout');
    localStorage.setItem(FIGHTER_KEY, 'nobody');
    expect(loadFighter()).toBe('mine');
    expect(fighterOf(null)).toBe('mine');
  });

  it('goes on without a place to keep it', () => {
    vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
      throw new Error('closed');
    });
    expect(loadFighter()).toBe('mine');
    expect(keepFighter('iron')).toBe(false);
  });
});
