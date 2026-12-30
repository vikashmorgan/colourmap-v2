import { describe, expect, it } from 'vitest';
import {
  aheadOf,
  HELP,
  lookAlong,
  lookBy,
  lookToward,
  newSight,
  TILT,
  under,
  wayOn,
} from './sight';
import type { Vec3 } from './space-crabs';

describe('your look', () => {
  it('turns by hand, up and down too, no further than a neck goes', () => {
    const s = newSight(0);
    lookBy(s, 0.4, 0.2);
    expect([s.yaw, s.pitch]).toEqual([0.4, 0.2]);
    lookBy(s, 0, 9);
    expect(s.pitch).toBe(TILT.up);
    lookBy(s, 0, -9);
    expect(s.pitch).toBe(TILT.down);
    expect(s.idle).toBe(0);
  });

  it('follows where you walk, but not right after you turned it yourself', () => {
    const s = newSight(0);
    lookBy(s, 0, 0.3);
    lookAlong(s, 1, false, 0.1);
    expect(s.yaw).toBe(0);
    for (let i = 0; i < 15; i++) lookAlong(s, 1, false, 0.1);
    expect(s.yaw).toBeLessThan(-1);
    // With nobody to aim at it comes level again.
    for (let i = 0; i < 20; i++) lookAlong(s, 0, false, 0.1);
    expect(s.pitch).toBeLessThan(0.05);
  });

  it('is drawn to somebody no faster than so much', () => {
    const s = newSight(0);
    lookToward(s, 1, 0.5, HELP.pull, 0.1);
    expect(s.yaw).toBeCloseTo(HELP.pull * 0.1);
    lookToward(s, s.yaw + 0.01, s.pitch, HELP.pull, 0.1);
    expect(s.yaw).toBeCloseTo(HELP.pull * 0.1 + 0.01);
  });

  it('sends the stick any way from where you look', () => {
    const s = newSight(1);
    expect(wayOn(s, { x: 0, y: 1 })).toEqual({ yaw: 1, push: 1 });
    expect(wayOn(s, { x: 1, y: 0 }).yaw).toBeCloseTo(1 - Math.PI / 2);
    expect(wayOn(s, { x: 0, y: 0.4 }).push).toBeCloseTo(0.4);
    const [x, y, z] = aheadOf({ yaw: 0, pitch: 0.5 });
    expect([x, y, z].map((v) => +v.toFixed(3))).toEqual([0, 0.479, 0.878]);
  });
});

describe('who is under the cross', () => {
  const [eye, dir]: Vec3[] = [
    [0, 0, 0],
    [0, 0, 1],
  ];
  it('is the one it lies on, before one it lies beside', () => {
    const marks = [
      { at: [1.3, 0, 10] as Vec3, r: 1 },
      { at: [0.2, 0, 20] as Vec3, r: 1 },
    ];
    const hit = under(eye, dir, marks, 1);
    expect(hit?.i).toBe(1);
    // The shot goes where you point, not to his middle.
    expect(hit?.at[0]).toBeCloseTo(0);
  });

  it('is nobody far beside it, behind you, or nearer than yourself', () => {
    expect(under(eye, dir, [{ at: [4, 0, 10], r: 1 }], 1)).toBeNull();
    expect(under(eye, dir, [{ at: [0, 0, -10], r: 1 }], 1)).toBeNull();
    expect(under(eye, dir, [{ at: [0, 0, 3], r: 1 }], 5)).toBeNull();
  });
});
