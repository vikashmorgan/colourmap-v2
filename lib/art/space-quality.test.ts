import { describe, expect, it } from 'vitest';
import {
  budgetFrame,
  FAST_FPS,
  isPhone,
  newBudget,
  RATIO_STEPS,
  SLOW_FPS,
  startStep,
} from './space-quality';

/** Feeds `seconds` of frames at `fps`; returns every ratio change. */
function run(b: ReturnType<typeof newBudget>, fps: number, seconds: number) {
  const out: number[] = [];
  for (let i = 0; i < Math.round(fps * seconds); i++) {
    const r = budgetFrame(b, 1 / fps);
    if (r !== null) out.push(r);
  }
  return out;
}

describe('phone speed', () => {
  it('starts phones at sharpness 1 and others up to 1.5', () => {
    expect(isPhone(true)).toBe(true);
    expect(RATIO_STEPS[startStep(3, true)]).toBe(1);
    expect(RATIO_STEPS[startStep(2, false)]).toBe(1.5);
    expect(RATIO_STEPS[startStep(1, false)]).toBe(1);
    expect(RATIO_STEPS[startStep(0, false)]).toBe(1);
    expect(RATIO_STEPS[startStep(0.5, false)]).toBe(0.7);
  });

  it('keeps sharpness while frames come fast enough', () => {
    const b = newBudget(2);
    expect(run(b, 60, 10)).toEqual([]);
    expect(run(b, SLOW_FPS + 2, 10)).toEqual([]);
  });

  it('steps down after two slow seconds, again if still slow, and not past the last step', () => {
    const b = newBudget(2);
    expect(run(b, 30, 2.2)).toEqual([0.85]);
    expect(run(b, 30, 2.2)).toEqual([0.7]);
    expect(run(b, 20, 10)).toEqual([]);
  });

  it('climbs back up after five fast seconds, never above where it started', () => {
    const b = newBudget(1);
    run(b, 30, 4.3);
    expect(b.step).toBe(3);
    expect(run(b, FAST_FPS + 3, 11.5)).toEqual([1, 1.25]);
    expect(run(b, 60, 20)).toEqual([]);
  });

  it('climbs back only once: what it cannot hold it does not try again', () => {
    const b = newBudget(1);
    expect(run(b, 30, 2.2)).toEqual([1]);
    expect(run(b, 60, 6)).toEqual([1.25]);
    // Slow again as soon as it is sharp again: from here on it stays, however fast frames come.
    expect(run(b, 30, 2.2)).toEqual([1]);
    expect(run(b, 60, 60)).toEqual([]);
    expect(run(b, 30, 2.2)).toEqual([0.85]);
  });

  it('ignores a long pause (a hidden tab)', () => {
    const b = newBudget(2);
    expect(budgetFrame(b, 2)).toBeNull();
    expect(budgetFrame(b, 0)).toBeNull();
    expect(b.frames).toBe(0);
  });
});
