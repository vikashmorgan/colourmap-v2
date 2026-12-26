import { describe, expect, it } from 'vitest';
import { nextWeapon, SABER, saberPose, sweepOf, WEAPONS, wayOf, weaponName } from './ride-saber';

describe('the weapons', () => {
  it('go round all of them and come back, each with a name', () => {
    let w = WEAPONS[0];
    const seen = WEAPONS.map(() => {
      w = nextWeapon(w);
      return w;
    });
    expect(new Set(seen).size).toBe(3);
    expect(w).toBe(WEAPONS[0]);
    expect(WEAPONS.map(weaponName)).toEqual(['Ray machine gun', 'Ray gun', 'Lightsaber']);
  });
});

describe('a cut', () => {
  it('starts slow, whips through the middle, and ends on the other side', () => {
    expect([sweepOf(0), sweepOf(0.5), sweepOf(1), sweepOf(2)]).toEqual([-1, 0, 1, 1]);
    expect(sweepOf(0.6) - sweepOf(0.4)).toBeGreaterThan(4 * (sweepOf(0.2) - sweepOf(0)));
  });

  it('ends where the next one starts, so held cuts are one movement', () => {
    const end = saberPose({ side: 1, t: SABER.time }, 1, 0.4);
    const next = saberPose({ side: -1, t: 0 }, 1, 0.4);
    expect(next.blade.yaw).toBeCloseTo(end.blade.yaw);
    expect(next.arm.tilt).toBeCloseTo(end.arm.tilt);
  });

  it('points at what it cuts as it meets it', () => {
    const { arm, blade } = saberPose({ side: 1, t: SABER.time * SABER.at }, 1, 0.4);
    expect(arm.yaw).toBeCloseTo(0);
    expect(blade.yaw).toBeCloseTo(0);
    expect(arm.tilt).toBeCloseTo(0.4);
  });

  it('rests low behind your right side, whatever the tilt', () => {
    const rest = saberPose(null, 0, 0.8);
    expect(rest).toEqual(saberPose(null, 0, 0.1));
    const [x, y, z] = wayOf(rest.blade);
    expect(x).toBeLessThan(0);
    expect(y).toBeLessThan(0);
    expect(z).toBeLessThan(0);
  });
});
