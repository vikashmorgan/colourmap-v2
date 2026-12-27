import { describe, expect, it } from 'vitest';
import { ATTITUDES, footing, gaze, onward, PACE } from './lizard-manner';

describe('how the lizard men step', () => {
  it('has a foot down more than half the time at a walk, and leaves the ground at a run', () => {
    const share = (run: number) => {
      let n = 0;
      for (let i = 0; i < 1000; i++) if (footing(i / 1000, run).down) n++;
      return n / 1000;
    };
    expect(share(0)).toBeGreaterThan(0.6);
    expect(share(1)).toBeLessThan(0.45);
  });

  it('goes back at the speed of the ground, at any speed', () => {
    for (const speed of [0.5, 2, PACE, PACE * 1.3]) {
      const run = Math.min(1, speed / PACE);
      const u = onward(speed, 0.01);
      expect((footing(0.1, run).z - footing(0.1 + u, run).z) / 0.01).toBeCloseTo(speed, 5);
    }
    expect(onward(0, 1)).toBe(0);
  });

  it('comes round without a jump, and never goes under the ground', () => {
    for (const run of [0, 0.5, 1])
      for (let i = 0; i <= 400; i++) {
        const [a, b] = [footing(i / 400, run), footing((i + 1) / 400, run)];
        expect(Math.abs(a.z - b.z)).toBeLessThan(0.02);
        expect(Math.abs(a.lift - b.lift)).toBeLessThan(0.02);
        expect(a.lift).toBeGreaterThanOrEqual(0);
      }
  });
});

describe('how they look about them', () => {
  it('turns the head at once and holds it there, no further than it goes', () => {
    const { look } = ATTITUDES.bare;
    for (let n = 1; n < 30; n++) {
      const settled = gaze(look, (n + 0.7) * look.every).turn;
      expect(gaze(look, (n + 0.9) * look.every).turn).toBeCloseTo(settled, 2);
      expect(Math.abs(settled)).toBeLessThanOrEqual(look.far);
      // Every other time he looks back at you.
      if (n % 2 === 0) expect(settled).toBeCloseTo(0, 2);
    }
  });
});
