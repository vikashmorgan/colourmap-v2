import { describe, expect, it } from 'vitest';
import {
  CLOCK_BREATH,
  CLOCK_RINGS,
  clockPose,
  meeting,
  nextMeeting,
  ringFace,
  ringTurn,
  worldTime,
} from './super-clock';

/** Any full hour. */
const NOON = 3600 * 490000;
/** How far a ring's gate is from the top, in radians. */
const off = (t: number, i: number) => Math.acos(Math.min(1, ringFace(clockPose(t)[i]).gate[1]));

describe('the super clock', () => {
  it('gives each ring twice the time of the one inside it, from nine breaths to an hour', () => {
    expect(CLOCK_RINGS[0].period).toBe(9 * CLOCK_BREATH);
    expect(CLOCK_RINGS[6].period).toBe(3600);
    for (let i = 1; i < 7; i++) expect(CLOCK_RINGS[i].period).toBe(2 * CLOCK_RINGS[i - 1].period);
  });

  it('lays all seven rings in one circle on the hour, their gates in one line', () => {
    for (const q of clockPose(NOON)) {
      const { n, gate } = ringFace(q);
      expect(n[2]).toBeCloseTo(1, 6);
      expect(gate[1]).toBeCloseTo(1, 6);
    }
  });

  it('opens each ring exactly half way through its own time, so no other moment is whole', () => {
    for (let m = 1; m < 60; m++) {
      const t = NOON + m * 60;
      expect(Math.max(...CLOCK_RINGS.map((_, i) => off(t, i)))).toBeGreaterThan(0.01);
    }
  });

  it('brings five rings home at the quarter and six at the half, inside the slower ones', () => {
    const home = (t: number) =>
      CLOCK_RINGS.filter((r) => Math.cos(ringTurn(r, t)) > 0.999999).length;
    expect(home(NOON + 900)).toBe(5);
    expect(home(NOON + 1800)).toBe(6);
    expect(home(NOON + 2700)).toBe(5);
    expect(home(NOON + 3600)).toBe(7);
  });

  it('lets a ring linger at home and never turn back', () => {
    const r = CLOCK_RINGS[0];
    let last = 0;
    for (let s = 0.5; s < r.period; s += 0.5) {
      const a = ringTurn(r, s);
      expect(a).toBeGreaterThan(last);
      last = a;
    }
    expect(ringTurn(r, 3)).toBeLessThan(((3 / r.period) * Math.PI * 2) / 2);
  });

  it('keeps every ring clear of the next, however they turn', () => {
    for (let i = 1; i < 7; i++) {
      const [a, b] = [CLOCK_RINGS[i - 1], CLOCK_RINGS[i]];
      expect(b.r - b.thick / 2 - (a.r + a.thick / 2)).toBeGreaterThan(0.04);
    }
  });

  it('never points an axle at a gate', () => {
    for (const r of CLOCK_RINGS) expect(Math.abs(Math.cos(r.axle))).toBeGreaterThan(0.5);
  });

  it('knows how strong a meeting is and when the next one comes', () => {
    expect(meeting(NOON)).toBe(1);
    expect(meeting(NOON + 1800)).toBe(0.5);
    expect(meeting(NOON + 900)).toBe(0.3);
    expect(meeting(NOON - 3)).toBeGreaterThan(meeting(NOON - 6));
    expect(meeting(NOON + 60)).toBe(0);
    expect(nextMeeting(NOON + 60)).toEqual({ rings: 5, wait: 840 });
    expect(nextMeeting(NOON + 1000)).toEqual({ rings: 6, wait: 800 });
    expect(nextMeeting(NOON + 3000)).toEqual({ rings: 7, wait: 600 });
    expect(nextMeeting(NOON)).toEqual({ rings: 7, wait: 0 });
  });

  it('reads the same time for everybody', () => {
    expect(Math.abs(worldTime() - Date.now() / 1000)).toBeLessThan(1);
  });
});
