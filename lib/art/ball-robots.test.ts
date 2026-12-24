import { describe, expect, it } from 'vitest';

import { BALL_ROBOTS, ballPose, legAngles, limbPoint, stepRate } from './ball-robots';

describe('ball robots', () => {
  it('gives each robot its own id and one leg per angle', () => {
    expect(new Set(BALL_ROBOTS.map((s) => s.id)).size).toBe(BALL_ROBOTS.length);
    for (const n of [2, 3, 4] as const) expect(legAngles(n)).toHaveLength(n);
  });

  it('holds the hands above the ball', () => {
    for (const s of BALL_ROBOTS)
      for (const [, y] of ballPose(s, 1.3, 1).hands) expect(y).toBeGreaterThan(s.ball);
  });

  it('keeps every foot down when standing, and never all of them up when walking', () => {
    for (const s of BALL_ROBOTS) {
      for (const [, y] of ballPose(s, 2, 0).feet) expect(y).toBeCloseTo(0);
      for (let t = 0; t < 4; t += 0.05)
        expect(ballPose(s, t, 1).feet.some(([, y]) => y === 0)).toBe(true);
    }
  });

  it('steps slower the bigger the ball', () => {
    expect(stepRate(1.2)).toBeLessThan(stepRate(0.42));
  });

  it('runs a limb from its root to its end', () => {
    const [a, b, c, d] = [
      [0, 0, 0],
      [1, 0, 0],
      [1, 1, 0],
      [0, 2, 0],
    ] as [number, number, number][];
    expect(limbPoint(a, b, c, d, 0)).toEqual(a);
    expect(limbPoint(a, b, c, d, 1)).toEqual(d);
  });
});
