import { describe, expect, it } from 'vitest';

import {
  PIT_ASIDE,
  PIT_LEAVE,
  pitPose,
  ROBOT_BUILDS,
  ROBOT_CLOTHS,
  ROBOT_CRESTS,
  ROBOT_EYES,
  ROBOT_FINISHES,
  ROBOT_HEADS,
  ROBOT_LOCOMOTIONS,
  ROBOTS,
  robotById,
  robotProportions,
  walkPose,
} from './robots';

describe('ROBOTS', () => {
  it('has unique ids and only known parts', () => {
    expect(new Set(ROBOTS.map((r) => r.id)).size).toBe(ROBOTS.length);
    for (const r of ROBOTS) {
      expect(ROBOT_HEADS).toContain(r.head);
      expect(ROBOT_FINISHES).toContain(r.finish);
      expect(ROBOT_EYES).toContain(r.eyes);
      expect(ROBOT_CLOTHS).toContain(r.cloth);
      expect(ROBOT_BUILDS).toContain(r.build);
      expect(r.clothColour).toMatch(/^#[0-9a-f]{6}$/i);
      expect(ROBOT_CRESTS).toContain(r.crest);
      expect(ROBOT_LOCOMOTIONS).toContain(r.locomotion);
      expect([2, 4]).toContain(r.arms);
    }
  });

  it('covers every finish and every kind of eye', () => {
    expect(new Set(ROBOTS.map((r) => r.finish))).toEqual(new Set(ROBOT_FINISHES));
    expect(new Set(ROBOTS.map((r) => r.eyes))).toEqual(new Set(ROBOT_EYES));
  });

  it('has walkers, one-wheelers, hovering drones and four-armed robots', () => {
    expect(new Set(ROBOTS.map((r) => r.locomotion))).toEqual(new Set(ROBOT_LOCOMOTIONS));
    expect(ROBOTS.some((r) => r.arms === 4)).toBe(true);
  });
});

describe('robotById', () => {
  it('finds a robot by id and falls back to the first', () => {
    expect(robotById('wick').name).toBe('Wick');
    expect(robotById('nobody')).toBe(ROBOTS[0]);
  });
});

describe('robotProportions', () => {
  it('makes small robots shorter and stocky ones broader than slim ones', () => {
    const slim = robotProportions('slim');
    expect(robotProportions('small').height).toBeLessThan(slim.height);
    expect(robotProportions('stocky').shoulder).toBeGreaterThan(slim.shoulder);
  });
});

describe('walkPose', () => {
  it('stands still at pace 0', () => {
    const p = walkPose(1.2, 0);
    expect(p.hipL).toBeCloseTo(0);
    expect(p.kneeL).toBe(0);
    expect(p.bob).toBe(0);
  });

  it('swings opposite legs and arms against each other', () => {
    const p = walkPose(Math.PI / 2, 1);
    expect(p.hipL).toBeGreaterThan(0);
    expect(p.hipR).toBeCloseTo(-p.hipL);
    expect(Math.sign(p.shoulderL)).toBe(-Math.sign(p.hipL));
  });

  it('only bends knees forward and clamps the pace', () => {
    for (let p = 0; p < Math.PI * 2; p += 0.3) {
      const w = walkPose(p, 3);
      expect(w.kneeL).toBeGreaterThanOrEqual(0);
      expect(w.kneeR).toBeGreaterThanOrEqual(0);
      expect(w.kneeL).toBeLessThanOrEqual(0.7);
    }
  });
});

describe('pitPose', () => {
  it('rolls round the ship on an oval while waiting', () => {
    for (let t = 0; t < 12; t += 0.7) {
      const p = pitPose(t, null, 3, 4);
      expect((p.x / 3) ** 2 + (p.z / 4) ** 2).toBeCloseTo(1);
      expect(p.walk).toBe(1);
      expect(p.wave).toBe(0);
    }
  });

  it('faces the way it rolls', () => {
    const a = pitPose(1, null, 3, 4);
    const b = pitPose(1.01, null, 3, 4);
    const dir = Math.atan2(b.x - a.x, b.z - a.z);
    expect(Math.abs(Math.atan2(Math.sin(dir - a.yaw), Math.cos(dir - a.yaw)))).toBeLessThan(0.05);
  });

  it('rolls aside when the lights start, then stops, faces the ship and waves', () => {
    const mid = pitPose(5.5, 5, 3, 4);
    expect(mid.walk).toBeGreaterThan(0);
    const done = pitPose(5 + PIT_LEAVE + 1, 5, 3, 4);
    expect(done.x).toBeCloseTo(3 + PIT_ASIDE);
    expect(done.z).toBeCloseTo(0);
    expect(done.walk).toBe(0);
    expect(done.wave).toBe(1);
    expect(done.yaw).toBeCloseTo(-Math.PI / 2);
  });
});
