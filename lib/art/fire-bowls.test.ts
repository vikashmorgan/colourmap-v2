import { describe, expect, it } from 'vitest';
import { FIRE, flame, stepFlame } from './fire-bowls';

const run = (f: ReturnType<typeof flame>, s: number, dt = 1 / 60) => {
  for (let t = 0; t < s; t += dt) stepFlame(f, [], [], dt);
};

describe('fire that feels the fight', () => {
  it('leans the way a fighter runs past it, and flares', () => {
    const f = flame([0, 0]);
    for (let i = 0; i < 12; i++) stepFlame(f, [{ at: [0, 1.5], vel: [8, 0] }], [], 1 / 60);
    expect(f.lean[0]).toBeGreaterThan(0.3);
    expect(Math.abs(f.lean[1])).toBeLessThan(1e-6);
    expect(f.flare).toBeGreaterThan(0.4);
  });

  it('stands still for somebody far off, or near and standing', () => {
    const f = flame([0, 0]);
    stepFlame(f, [{ at: [FIRE.wind + 1, 0], vel: [9, 0] }], [], 0.1);
    stepFlame(f, [{ at: [1, 0], vel: [0, 0] }], [], 0.1);
    expect(f).toEqual(flame([0, 0]));
  });

  it('is blown away from a blow, more the nearer it falls', () => {
    const [a, b] = [flame([2, 0]), flame([7, 0])];
    for (const f of [a, b]) {
      stepFlame(f, [], [{ at: [0, 0], power: 1 }], 1 / 60);
      run(f, 0.1);
    }
    expect(a.lean[0]).toBeGreaterThan(b.lean[0]);
    expect(b.lean[0]).toBeGreaterThan(0);
    expect(a.flare).toBeGreaterThan(b.flare);
  });

  it('never leans too far, comes to rest, and does the same in long frames', () => {
    for (const dt of [1 / 60, 0.05]) {
      const f = flame([0, 0]);
      for (let i = 0; i < 40; i++) {
        stepFlame(f, [{ at: [0, 0], vel: [20, 20] }], [], dt);
        expect(Math.hypot(...f.lean)).toBeLessThanOrEqual(FIRE.most + 1e-9);
      }
      run(f, 6, dt);
      expect(Math.hypot(...f.lean)).toBeLessThan(0.01);
      expect(f.flare).toBeLessThan(0.01);
    }
  });
});
