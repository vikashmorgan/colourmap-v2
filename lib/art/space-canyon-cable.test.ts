import { describe, expect, it } from 'vitest';
import {
  CABIN,
  CABLE,
  CABLE_LONG,
  CABLE_ROUND,
  CABLE_RUN,
  cabinAt,
  cableClock,
  houseAt,
  ropeAt,
  SEEN_AT,
} from './space-canyon-cable';
import { CAVE, canyonHalf, canyonProfile, onCanyon } from './space-canyon-land';

describe('the cable car', () => {
  it('hangs past the exit of the mine, its houses on the walls', () => {
    expect(CABLE.s).toBeGreaterThan(CAVE.to + 150);
    expect(CABLE.s).toBeLessThan(CAVE.to + 350);
    expect(houseAt(1).off).toBeGreaterThan(canyonHalf(CABLE.s) + 20);
    expect(houseAt(-1).off).toBeLessThan(-canyonHalf(CABLE.s) - 20);
  });

  it('runs from left to right and one end is higher', () => {
    const [a, b] = [ropeAt(0), ropeAt(1)];
    expect(onCanyon(a[0], a[2]).off).toBeGreaterThan(50);
    expect(onCanyon(b[0], b[2]).off).toBeLessThan(-50);
    expect(a[1] - b[1]).toBeCloseTo(CABLE.high.left - CABLE.high.right);
    expect(Math.hypot(a[0] - b[0], a[2] - b[2])).toBeCloseTo(CABLE_LONG);
  });

  it('never comes lower than 40 m over the way', () => {
    for (let u = 0; u <= 1; u += 0.05)
      expect(
        ropeAt(u)[1] - CABIN.drop - CABIN.high - 2 - canyonProfile(CABLE.s, 0),
      ).toBeGreaterThan(40);
  });

  it('goes over and back without a jump, and waits in each house', () => {
    let most = 0;
    for (let t = 0; t < CABLE_ROUND; t += 0.1)
      most = Math.max(most, Math.abs(cabinAt(t + 0.1) - cabinAt(t)) * CABLE_LONG * 10);
    expect(most).toBeGreaterThan(CABLE_RUN.pace);
    expect(most).toBeLessThan(CABLE_RUN.pace * 1.5);
    const half = CABLE_ROUND / 2;
    expect(cabinAt(half - 0.1)).toBeCloseTo(cabinAt(half - CABLE_RUN.wait + 0.1));
    expect(cabinAt(CABLE_ROUND - 0.1)).toBeCloseTo(cabinAt(0));
    expect(cabinAt(half)).toBeGreaterThan(cabinAt(0));
  });

  it('is on its way from the left as the mine throws you out', () => {
    const near = CABLE_RUN.near;
    expect(cableClock(500, 0.02, near - 1, near + 1)).toBe(SEEN_AT);
    expect(cabinAt(SEEN_AT)).toBeCloseTo(CABLE_RUN.seen, 1);
    expect(cabinAt(SEEN_AT + 6)).toBeGreaterThan(cabinAt(SEEN_AT));
    // Anywhere else, and with nobody racing, its clock just runs.
    expect(cableClock(5, 0.5, near + 10, near + 11)).toBe(5.5);
    expect(cableClock(5, 0.5, null, near + 1)).toBe(5.5);
    expect(cableClock(5, 0.5, 200, CAVE.to + 900)).toBe(5.5);
  });
});
