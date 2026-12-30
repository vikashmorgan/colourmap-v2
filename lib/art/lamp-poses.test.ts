import { describe, expect, it } from 'vitest';
import { hipsOver } from './body-pose';
import { HELD, HELPS, KICK, kickPose, lookYaw, PULSE, pulsePose } from './lamp-poses';

const high = (p: typeof HELD) => hipsOver(p, [0.55, 0.55], { joint: 0.1, sole: 0.08, knee: 0.07 });

describe('what your body does on the toll road', () => {
  it('is down by the postman, and lower than standing while they hold you', () => {
    expect(high(HELPS)).toBeLessThan(high(kickPose(KICK.up)));
    expect(high(HELD)).toBeLessThan(0.9);
    // Your arms are pulled out to both sides.
    expect(HELD.arms[0][1]).toBeGreaterThan(0.5);
    expect(HELD.arms[1][1]).toBeLessThan(-0.5);
  });

  it('digs one hand into the sand, then throws it up at him, the other still held', () => {
    expect(pulsePose(0)).toEqual(HELD);
    const [digs, throws] = [pulsePose(PULSE.dig), pulsePose(PULSE.throw)];
    expect(digs.arms[1][0]).toBeGreaterThan(-0.3);
    expect(throws.arms[1][0]).toBeLessThan(-1.4);
    expect(throws.arms[0][1]).toBeGreaterThan(0.5);
    expect(PULSE.blind).toBeGreaterThan(PULSE.throw);
  });

  it('turns once in the air, and his leg is long and level where the heel lands', () => {
    const hit = kickPose(KICK.hit);
    expect(hit.up).toBeGreaterThan(0.4);
    expect(hit.hips[0] + hit.legs[1][0]).toBeLessThan(-1.4);
    expect(Math.abs(hit.legs[1][2])).toBeLessThan(0.1);
    const end = kickPose(99);
    expect(end.up).toBe(0);
    expect(end.hips[1]).toBeCloseTo(Math.PI * 2, 1);
  });

  it('looks left, then right, then ahead again', () => {
    expect(lookYaw(0)).toBe(0);
    expect(lookYaw(4.5)).toBeGreaterThan(0.6);
    expect(lookYaw(7.8)).toBeLessThan(-0.6);
    expect(lookYaw(12)).toBeCloseTo(0);
  });
});
