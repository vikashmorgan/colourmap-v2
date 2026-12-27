import { describe, expect, it } from 'vitest';
import {
  ARENA,
  DOMES,
  drift,
  GATE,
  inward,
  MIDDLE,
  RING,
  ringAt,
  ringOf,
  WALLS,
} from './rebel-plan';

describe('the plan of the Rebel town', () => {
  it('counts places from its middle: 0 toward the bow, 180 at the gate', () => {
    expect(ringAt(10, 0)).toEqual([MIDDLE.x + 10, MIDDLE.z]);
    expect(ringAt(RING.wall, 180)[0]).toBeCloseTo(GATE.x);
    for (const deg of [12, 134, 226, 318]) {
      const back = ringOf(...ringAt(70, deg));
      expect(back.r).toBeCloseTo(70);
      expect(back.deg).toBeCloseTo(deg);
    }
  });

  it('turns every house to look at the middle', () => {
    for (const deg of [30, 114, 232]) {
      const [x, z] = ringAt(40, deg);
      const yaw = inward(deg);
      const [ax, az] = [x + Math.cos(yaw) * 40, z - Math.sin(yaw) * 40];
      expect(Math.hypot(ax - MIDDLE.x, az - MIDDLE.z)).toBeLessThan(1e-9);
    }
  });

  it('has its rings in order, one outside the next', () => {
    const { square, first, pipe, second, wall } = RING;
    expect([square, first, pipe, second, wall]).toEqual(
      [square, first, pipe, second, wall].toSorted((a, b) => a - b),
    );
  });

  it('closes the wall all round, but for the gate, the arena and the bow', () => {
    const covered = (deg: number) =>
      WALLS.some((line) =>
        line.slice(1).some((b, i) => {
          const [p, q] = [ringOf(...line[i]).deg, ringOf(...b).deg];
          return deg >= Math.min(p, q) - 0.01 && deg <= Math.max(p, q) + 0.01;
        }),
      );
    for (let deg = 25; deg < 337; deg += 3) {
      const open = Math.abs(deg - 180) < 7 || Math.abs(deg - ARENA) < 20;
      expect(covered(deg), `at ${deg}`).toBe(!open);
    }
  });

  it('keeps sand out of the square, the street, the arena and the market', () => {
    for (let r = 0; r < 50; r += 4)
      for (let deg = 0; deg < 360; deg += 10) expect(drift(...ringAt(r, deg))).toBe(0);
    for (let x = -140; x < -30; x += 5) expect(drift(x, 0)).toBe(0);
    for (let r = 60; r < 180; r += 5) expect(drift(...ringAt(r, ARENA))).toBe(0);
    for (let r = 60; r < 180; r += 5) expect(drift(...ringAt(r, 0))).toBe(0);
  });

  it('lifts both fallen domes a level over the town', () => {
    for (const d of DOMES) expect(drift(...d.at)).toBeCloseTo(d.hill);
    expect(DOMES[0].hill).toBeGreaterThan(6);
    expect(drift(400, 0)).toBe(0);
  });
});
