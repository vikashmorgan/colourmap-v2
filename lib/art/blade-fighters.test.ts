// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BUILD_KEY, DEFAULT_BUILD, type RobotBuild, STARTS, toBuild } from '@/lib/art/robot-build';
import { FIGHTER_KEY, keepFighter, lastFighter, loadFighter } from './blade-fighters';

const other: RobotBuild = toBuild({ ...DEFAULT_BUILD, ...STARTS[1].build });
const build = (b: RobotBuild) => localStorage.setItem(BUILD_KEY, JSON.stringify(b));

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

describe('who you fight as', () => {
  it('is your own robot until you choose another, and then the one you chose', () => {
    expect(loadFighter()).toEqual(DEFAULT_BUILD);
    build(other);
    expect(loadFighter()).toEqual(other);
    expect(keepFighter(DEFAULT_BUILD)).toBe(true);
    expect(loadFighter()).toEqual(DEFAULT_BUILD);
  });

  it('never touches the robot you built', () => {
    build(other);
    const before = localStorage.getItem(BUILD_KEY);
    keepFighter(DEFAULT_BUILD);
    expect(localStorage.getItem(BUILD_KEY)).toBe(before);
  });

  it('goes on following your own robot when that is the one you chose', () => {
    keepFighter(other);
    expect(lastFighter()).toEqual(other);
    // The same robot, its parts written down in another order.
    keepFighter(Object.fromEntries(Object.entries(DEFAULT_BUILD).reverse()) as RobotBuild);
    expect(lastFighter()).toBeUndefined();
    build(other);
    expect(loadFighter()).toEqual(other);
  });

  it.each(['nobody', '[]', '3', 'null'])('is yourself when %s was kept', (kept) => {
    localStorage.setItem(FIGHTER_KEY, kept);
    expect(loadFighter()).toEqual(DEFAULT_BUILD);
  });

  it('goes on without a place to keep it', () => {
    vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
      throw new Error('closed');
    });
    expect(loadFighter()).toEqual(DEFAULT_BUILD);
    expect(keepFighter(other)).toBe(false);
  });
});
