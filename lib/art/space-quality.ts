/**
 * Phone speed (docs/specs/drive-space.md, "Round 14: phone speed"). The improvement plan of
 * 2026-12-21: everything drew at full detail all the time, with no lighter mode for Android.
 *
 * Pure: how sharp to draw (the pixel ratio) on this device, and a frame budget that watches how
 * fast frames come and steps the sharpness down when the game stutters, and back up when there is
 * room. Fewer pixels is the change a phone feels most.
 */

/** The sharpness steps, sharpest first. */
export const RATIO_STEPS = [1.5, 1.25, 1, 0.85, 0.7] as const;

/** Below this many frames a second for two seconds in a row, draw less sharp. */
export const SLOW_FPS = 45;
/** Above this for five seconds in a row, draw sharper again (never above where it started). */
export const FAST_FPS = 57;

/** A phone or tablet: a finger for a pointer. */
export function isPhone(coarse: boolean): boolean {
  return coarse;
}

/** Where sharpness starts: phones at 1 (their screens are dense anyway), others up to 1.5. */
export function startStep(devicePixelRatio: number, phone: boolean): number {
  if (phone) return RATIO_STEPS.indexOf(1);
  const want = Math.min(devicePixelRatio || 1, 1.5);
  const i = RATIO_STEPS.findIndex((r) => r <= want);
  return i < 0 ? RATIO_STEPS.length - 1 : i;
}

export interface FrameBudget {
  /** The step drawn now (into RATIO_STEPS). */
  step: number;
  /** The sharpest step it may climb back to. */
  top: number;
  /** Time and frames counted in this second. */
  time: number;
  frames: number;
  /** Whether it has already climbed back once: the next drop is then for good. */
  climbed: boolean;
  /** Seconds in a row that were slow, or fast. */
  slow: number;
  fast: number;
}

export function newBudget(step: number): FrameBudget {
  return { step, top: step, time: 0, frames: 0, climbed: false, slow: 0, fast: 0 };
}

/**
 * Counts one frame of `dt` seconds. Returns the new pixel ratio when the sharpness should change,
 * else null.
 */
export function budgetFrame(b: FrameBudget, dt: number): number | null {
  // A long pause (a hidden tab, a menu) says nothing about speed.
  if (dt <= 0 || dt > 0.5) return null;
  b.time += dt;
  b.frames++;
  if (b.time < 1) return null;
  const fps = b.frames / b.time;
  b.time = 0;
  b.frames = 0;
  b.slow = fps < SLOW_FPS ? b.slow + 1 : 0;
  b.fast = fps > FAST_FPS ? b.fast + 1 : 0;
  if (b.slow >= 2 && b.step < RATIO_STEPS.length - 1) {
    b.step++;
    b.slow = 0;
    // It climbed back and could not hold it: it stays here, rather than going up and down for ever.
    if (b.climbed) b.top = b.step;
    return RATIO_STEPS[b.step];
  }
  if (b.fast >= 5 && b.step > b.top) {
    b.step--;
    b.fast = 0;
    b.climbed = true;
    return RATIO_STEPS[b.step];
  }
  return null;
}
