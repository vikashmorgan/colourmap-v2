import { describe, expect, it } from 'vitest';
import { ARRIVAL_SHOT, arrivalWide } from './mars-arrival';
import { insideSolid, MARS_ARCH, MARS_TOWERS } from './mars-city';
import { arriveAtGate, GATE_MARS, MARS_GROUND, newBattle, playerOf } from './space';

describe('arriving over Mars', () => {
  it('opens the view wide, holds it, and closes up again without a jump', () => {
    expect(arrivalWide(-1)).toBe(0);
    expect(arrivalWide(0)).toBe(0);
    expect(arrivalWide(ARRIVAL_SHOT / 2)).toBe(1);
    expect(arrivalWide(ARRIVAL_SHOT)).toBe(0);
    for (let t = 0; t < ARRIVAL_SHOT; t += 1 / 30)
      expect(Math.abs(arrivalWide(t + 1 / 30) - arrivalWide(t))).toBeLessThan(0.03);
  });

  it('starts you far back, pointed at the triumphal arch, with the city beyond it', () => {
    const b = newBattle(11, { place: 'mars' });
    arriveAtGate(b, 'space');
    const you = playerOf(b);
    const [dx, dz] = [MARS_ARCH.x - you.pos[0], MARS_ARCH.z - you.pos[2]];
    expect(Math.hypot(dx, dz)).toBeGreaterThan(2000);
    expect(Math.atan2(dx, dz)).toBeCloseTo(you.yaw, 1);
    for (const t of MARS_TOWERS) expect(t.x).toBeGreaterThan(MARS_ARCH.x);
  });

  it('leaves the first ten seconds of the way clear of everything that stands there', () => {
    const { city } = newBattle(11, { place: 'mars' });
    const [x, y, z] = GATE_MARS.pos;
    expect(y).toBeGreaterThan(MARS_GROUND + 200);
    for (let s = -160; s < 900; s += 10)
      expect(
        city.some((o) =>
          insideSolid(o, [x + Math.sin(GATE_MARS.yaw) * s, y, z + Math.cos(GATE_MARS.yaw) * s], 12),
        ),
      ).toBe(false);
  });
});
