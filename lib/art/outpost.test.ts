import { describe, expect, it } from 'vitest';
import { faceAt, HEARTH, laneAt, POD, ridgeAt, WALL, wallAt } from './outpost';

describe('the crack the outpost lies in', () => {
  it('cannot be seen into from the sand: it turns by more than it is wide', () => {
    const [mouth, camp] = [laneAt(-80), laneAt(-15)];
    expect(Math.abs(mouth.mid - camp.mid)).toBeGreaterThan(mouth.half * 2);
  });

  it('is wide enough to walk all the way in, opens for the camp, and is shut at the back', () => {
    for (let x = -130; x <= 40; x += 2) expect(laneAt(x).half, `at ${x}`).toBeGreaterThan(3);
    expect(laneAt(HEARTH.x).half).toBeGreaterThan(15);
    expect(laneAt(90).half).toBeLessThan(0);
  });

  it('has two ridges that are no pair, higher than the pod, and run out into the sand', () => {
    expect(Math.abs(ridgeAt(-100, -1) - ridgeAt(-100, 1))).toBeGreaterThan(10);
    for (const side of [-1, 1]) {
      expect(ridgeAt(POD.x + 20, side)).toBeGreaterThan(POD.high);
      expect(ridgeAt(-138, side)).toBeCloseTo(0);
      expect(ridgeAt(160, side)).toBeCloseTo(0);
    }
  });
});

describe('its walls', () => {
  it('stand either side of the lane', () => {
    const { mid } = laneAt(0);
    expect(faceAt(0, 1, 5)).toBeGreaterThan(mid + 8);
    expect(faceAt(0, -1, 5)).toBeLessThan(mid - 8);
  });

  it('start under the sand and end under it again', () => {
    expect(wallAt(0, 1, 0).y).toBeLessThan(0);
    expect(wallAt(0, 1, WALL.length - 1).y).toBeLessThan(0);
  });
});
