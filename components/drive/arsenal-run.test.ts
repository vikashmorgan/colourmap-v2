import { describe, expect, it } from 'vitest';

import { RIVAL_LASER } from '@/lib/art/arsenal';
import { COAST, makeTrack, pointAt } from '@/lib/art/track';
import { newVehicle } from '@/lib/art/vehicle';
import { ArsenalRun, type Racer } from './arsenal-run';

const track = makeTrack(COAST);
const racer = (s: number, u: number): Racer => {
  const p = pointAt(track, s, u);
  return { s, u, v: newVehicle('ship', p.x, p.y, 0) };
};

describe('ArsenalRun: rival lasers', () => {
  // A draw of 0 makes a lined-up rival behind always fire.
  const fire = (a: ArsenalRun, t: number) =>
    a.step(
      0.1,
      t,
      track,
      racer(500, 0),
      [racer(450, 0)],
      () => false,
      () => 0,
    );

  it('slow you when they hit', () => {
    const a = new ArsenalRun();
    expect(fire(a, 1).slow).toBe(RIVAL_LASER.SLOW);
    expect(a.zapped).toBe(1);
  });

  it('glance off while a ship power guards you (the storm ring from rank 3), with no bubble', () => {
    const a = new ArsenalRun();
    a.guardUntil = 5;
    expect(fire(a, 1).slow).toBe(0);
    expect(a.zapped).toBe(0);
    expect(a.shielded(1)).toBe(false);
    expect(fire(a, 6).slow).toBe(RIVAL_LASER.SLOW);
    a.reset();
    expect(a.guardUntil).toBe(-99);
  });
});
