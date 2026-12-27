import { describe, expect, it } from 'vitest';
import { brokeStride, type OnFoot, paceOf, SPRINT } from './on-foot';

const TOP = { walk: 4, run: 11 };
const DT = 1 / 60;
/** Goes on for so long, and gives the speed it then wants. */
const go = (who: OnFoot, secs: number, pad: { y: number; run?: boolean } = { y: 1 }) => {
  let want = 0;
  for (let t = 0; t < secs; t += DT) {
    want = paceOf(who, pad, TOP, DT);
    who.speed = want;
  }
  return want;
};

describe('on foot', () => {
  it('walks first, and after a few seconds works up to a sprint', () => {
    const you: OnFoot = { speed: 0 };
    expect(go(you, SPRINT.after - 0.1)).toBe(TOP.walk);
    const part = go(you, SPRINT.build / 2 + 0.1);
    expect(part).toBeGreaterThan(TOP.walk + 1);
    expect(part).toBeLessThan(TOP.run - 1);
    expect(go(you, SPRINT.build)).toBe(TOP.run);
    expect(go(you, 20)).toBe(TOP.run);
  });

  it('starts sooner with Run held, and never jumps in speed', () => {
    const you: OnFoot = { speed: 0 };
    let was = go(you, DT, { y: 1, run: true });
    for (let t = 0; t < 4; t += DT) {
      const now = go(you, DT, { y: 1, run: true });
      expect(now - was).toBeLessThan(0.15);
      if (t > SPRINT.held + SPRINT.build + 0.1) expect(now).toBe(TOP.run);
      was = now;
    }
  });

  it.each([
    ['letting go', (you: OnFoot) => go(you, DT, { y: 0 })],
    ['backing away', (you: OnFoot) => go(you, DT, { y: -1 })],
    ['a gentle push', (you: OnFoot) => go(you, DT, { y: 0.4 })],
    ['meeting a wall', brokeStride],
    ['being stood still by a story', (you: OnFoot) => Object.assign(you, { speed: 0 })],
  ])('starts again from a walk after %s', (_, stop) => {
    const you: OnFoot = { speed: 0 };
    expect(go(you, 6)).toBe(TOP.run);
    stop(you);
    expect(go(you, 1)).toBe(TOP.walk);
  });

  it('goes as slowly as you push, and leaves backwards to others', () => {
    expect(go({ speed: 0 }, 5, { y: 0.4 })).toBeCloseTo(TOP.walk * 0.4);
    expect(go({ speed: 0 }, 1, { y: -1 })).toBe(0);
  });
});
