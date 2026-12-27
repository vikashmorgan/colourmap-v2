import { describe, expect, it } from 'vitest';
import { ANKLE, footAt, LEGS, legAt, paceAt, TAILS, TOP_SPEED, tailAt } from './detective-walk';

const TALL = 1.3;

describe('the detective’s pace', () => {
  it('takes short heavy steps when slow and runs in long ones when fast', () => {
    const slow = paceAt(1);
    const fast = paceAt(TOP_SPEED / TALL);
    expect(slow.run).toBe(0);
    expect(fast.run).toBe(1);
    expect(fast.stride).toBeGreaterThan(slow.stride * 1.8);
    // Walking there is always a foot down; running there is not.
    expect(slow.stance).toBeGreaterThan(0.5);
    expect(fast.stance).toBeLessThan(0.5);
  });

  it('never needs more than two cycles a second', () => {
    for (let v = 0.2; v <= TOP_SPEED / TALL; v += 0.2) {
      expect(v / paceAt(v).stride).toBeLessThan(2);
    }
  });
});

describe('his feet', () => {
  it('stay on the ground, and still on it, while they carry him', () => {
    const pace = paceAt(1);
    // Flat on the floor, in the middle of the step: the ankle goes back as fast as he goes on.
    const [a, b] = [footAt(0.2, pace), footAt(0.3, pace)];
    expect(a.up).toBeCloseTo(ANKLE, 2);
    expect(b.up).toBeCloseTo(ANKLE, 2);
    expect(a.forward - b.forward).toBeCloseTo(0.1 * pace.stride, 2);
  });

  it('land on the heel, leave from the toes, and never jump', () => {
    for (const v of [0.6, 1.4, 2.4, 4.6]) {
      const pace = paceAt(v);
      expect(footAt(0, pace).tip).toBeLessThan(0);
      expect(footAt(pace.stance - 1e-6, pace).tip).toBeGreaterThan(0.5);
      for (let i = 0; i < 200; i++) {
        const [p, q] = [footAt(i / 200, pace), footAt(((i + 1) / 200) % 1, pace)];
        expect(Math.abs(p.forward - q.forward)).toBeLessThan(0.05);
        expect(Math.abs(p.up - q.up)).toBeLessThan(0.05);
        expect(p.up).toBeGreaterThan(0.08);
      }
    }
  });
});

describe('his legs', () => {
  it('put the ankle where it is asked, the knee bending forward', () => {
    const { thigh, shin } = legAt(0.2, 0.75);
    expect(LEGS[0] * Math.sin(thigh) + LEGS[1] * Math.sin(shin)).toBeCloseTo(0.2, 5);
    expect(LEGS[0] * Math.cos(thigh) + LEGS[1] * Math.cos(shin)).toBeCloseTo(0.75, 5);
    expect(thigh).toBeGreaterThan(shin);
  });

  it('only stretch when it is out of reach', () => {
    const { thigh, shin } = legAt(0.3, 2);
    expect(thigh - shin).toBeLessThan(0.1);
    expect(Number.isFinite(thigh)).toBe(true);
  });
});

describe('his open coat', () => {
  const [front, , back] = TAILS;

  it('is pushed forward in front by the leg in front, and not behind', () => {
    expect(tailAt(front, 0.5, 0.2, 0).high).toBeGreaterThan(0.3);
    expect(tailAt(back, 0.5, 0.2, 0).high).toBeCloseTo(0, 5);
  });

  it('lifts at the back when the calf comes up under it', () => {
    const hang = tailAt(back, 0, 0, 0);
    const kicked = tailAt(back, -0.2, -0.9, 0);
    expect(hang.high + hang.low).toBeCloseTo(0, 5);
    expect(kicked.high + kicked.low).toBeLessThan(-0.2);
  });

  it('streams behind him in the wind', () => {
    expect(tailAt(back, 0, 0, 0.3).high).toBeLessThan(-0.2);
  });
});
