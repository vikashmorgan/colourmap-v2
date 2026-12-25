import { describe, expect, it } from 'vitest';
import {
  dragStand,
  faceStand,
  IDLE_TURN,
  newStand,
  PITCH_MAX,
  PITCH_REST,
  REST_S,
  releaseStand,
  stepStand,
} from './ship-stand';

const run = (s: ReturnType<typeof newStand>, seconds: number) => {
  for (let i = 0; i < seconds * 60; i++) stepStand(s, 1 / 60);
};

describe('the ship stand', () => {
  it('turns slowly by itself', () => {
    const s = newStand();
    run(s, 10);
    expect(s.yaw).toBeGreaterThan(3);
    expect(s.spin).toBeCloseTo(IDLE_TURN, 1);
  });

  it('spins all the way round under your finger, either way, and tips only a little', () => {
    const s = newStand();
    for (let i = 0; i < 80; i++) dragStand(s, 10, 10, 1 / 60);
    expect(s.yaw).toBeGreaterThan(Math.PI * 2);
    expect(s.pitch).toBe(PITCH_MAX);
    for (let i = 0; i < 160; i++) dragStand(s, -10, -10, 1 / 60);
    expect(s.yaw).toBeLessThan(-Math.PI * 2);
    expect(s.pitch).toBe(-PITCH_MAX);
  });

  it('stays put while held, runs on after a flick, then settles and turns again at rest', () => {
    const s = newStand();
    for (let i = 0; i < 10; i++) dragStand(s, -12, 8, 1 / 60);
    const flicked = s.yaw;
    releaseStand(s);
    run(s, 0.5);
    expect(s.yaw).toBeLessThan(flicked - 0.5);
    run(s, REST_S + 6);
    expect(s.spin).toBeCloseTo(IDLE_TURN, 1);
    expect(s.pitch).toBeCloseTo(PITCH_REST, 1);

    dragStand(s, 20, 0, 1 / 60);
    const held = s.yaw;
    run(s, 1);
    expect(s.yaw).toBe(held);
    releaseStand(s);
    run(s, 1);
    expect(s.yaw).toBeCloseTo(held, 2);
  });

  it('turns the short way to a side and stays, until you turn it', () => {
    const s = newStand();
    s.yaw = Math.PI * 4 + 0.5;
    faceStand(s, 0.8);
    run(s, 6);
    expect(s.yaw).toBeCloseTo(Math.PI * 4 + 0.8, 3);
    dragStand(s, 5, 0, 1 / 60);
    expect(s.face).toBeNull();
    faceStand(s, 0.8);
    faceStand(s, null);
    const at = s.yaw;
    releaseStand(s);
    run(s, REST_S + 3);
    expect(s.yaw).toBeGreaterThan(at);
  });
});
