import { describe, expect, it } from 'vitest';

import { FULL_TANK, stepTank, TANK, type Tank } from '@/lib/art/boost-tank';

const run = (tank: Tank, want: 0 | 1 | 2, seconds: number) => {
  let t = tank;
  let last: 0 | 1 | 2 = 0;
  for (let i = 0; i < seconds * 60; i++) {
    const r = stepTank(t, want, 1 / 60);
    t = r.tank;
    last = r.boost;
  }
  return { tank: t, boost: last };
};

describe('the boost bar (2026-12-06: "add the boost bar that replenishes slowly")', () => {
  it('drains while you boost, Shift twice as fast', () => {
    expect(run(FULL_TANK, 1, TANK.LAST / 2).tank.level).toBeCloseTo(0.5, 1);
    expect(run(FULL_TANK, 2, TANK.LAST / 4).tank.level).toBeCloseTo(0.5, 1);
  });

  it('runs dry: no boost until it has refilled a little', () => {
    const dry = run(FULL_TANK, 1, TANK.LAST + 0.5);
    expect(dry.tank.dry).toBe(true);
    expect(dry.boost).toBe(0);
    expect(run(dry.tank, 1, 0.5).boost).toBe(0);
    const back = run(dry.tank, 0, TANK.WAIT + TANK.RESTART * TANK.REFILL + 0.2);
    expect(back.tank.dry).toBe(false);
    expect(stepTank(back.tank, 1, 1 / 60).boost).toBe(1);
  });

  it('refills slowly after a pause, from empty in REFILL s', () => {
    const dry: Tank = { level: 0, idle: 0, dry: true };
    expect(run(dry, 0, TANK.WAIT * 0.5).tank.level).toBe(0);
    expect(run(dry, 0, TANK.WAIT + TANK.REFILL / 2).tank.level).toBeCloseTo(0.5, 1);
    expect(run(dry, 0, TANK.WAIT + TANK.REFILL + 1).tank.level).toBe(1);
  });
});
