import { describe, expect, it } from 'vitest';
import { type BruteBlow, blowOf, brutePose, GESTURE, gestureAt, poseOf } from './crab-moves';
import { type CrabState, SNAP_AT, SNAP_TIME } from './space-crabs';

const crab = (state: CrabState = 'run', since = 3, hurt = 0) => ({ id: 1, state, since, hurt });

describe("the golden crab's gestures", () => {
  it('has a new one each time, and goes through them all', () => {
    const seen = new Set<string>();
    for (let n = 0; n < 6; n++) seen.add(gestureAt((n + 0.2) * GESTURE, 0).what);
    expect(seen.size).toBe(6);
  });

  it('waves its big claw, folds its eyes and stands up tall while it stands still', () => {
    const lifts: number[] = [];
    const eyes: number[] = [];
    const ups: number[] = [];
    for (let t = 0; t < GESTURE * 6; t += 0.05) {
      const p = poseOf(t, crab(), 0, 0);
      lifts.push(p.right.lift);
      eyes.push(p.eyeL);
      ups.push(p.up);
    }
    expect(Math.min(...lifts)).toBeLessThan(-0.7);
    expect(Math.max(...eyes)).toBeGreaterThan(0.9);
    expect(Math.max(...ups)).toBeGreaterThan(0.15);
  });

  it('tucks its arms in and tips over to run', () => {
    const run = poseOf(1, crab(), 7, 6);
    expect(run.up).toBeLessThan(0);
    expect(run.roll).not.toBe(0);
  });

  it('rears with its claws open, then lunges and shuts them as the snap lands', () => {
    const rear = poseOf(1, crab('snap', SNAP_TIME * 0.2), 0, 0);
    const hit = poseOf(1, crab('snap', SNAP_TIME * SNAP_AT), 0, 0);
    expect(rear.pitch).toBeLessThan(-0.2);
    expect(rear.left.open).toBeGreaterThan(0.6);
    expect(hit.ahead).toBeGreaterThan(0.5);
    expect(hit.left.open).toBe(0);
    expect(poseOf(1, crab('snap', SNAP_TIME * 0.95), 0, 0).ahead).toBe(0);
  });

  it('hunkers down when hit, guards as it backs off, and flings its claws wide in the air', () => {
    expect(poseOf(1, crab('run', 1, 1), 0, 0)).toMatchObject({ up: -0.2, eyeL: 0.9 });
    expect(poseOf(1, crab('back', 0.3), 3, 0).left.lift).toBeLessThan(-0.3);
    expect(poseOf(1, crab('drop', 0.3), 0, 0).left.open).toBeGreaterThan(0.5);
  });
});

describe("the big crab's moves", () => {
  it('never throws the same blow twice running', () => {
    for (let n = 0; n < 6; n++) expect(blowOf(2, n)).not.toBe(blowOf(2, n + 1));
  });

  it.each<BruteBlow>(['hook', 'slam', 'jab'])('winds up its %s back, and lands it forward', (b) => {
    const wound = brutePose(1, crab('snap', SNAP_TIME * 0.38), 0, b);
    const hit = brutePose(1, crab('snap', SNAP_TIME * SNAP_AT), 0, b);
    expect(wound.ahead).toBeLessThan(-0.1);
    expect(hit.ahead).toBeGreaterThan(0.35);
    expect(hit.lean).toBeGreaterThan(wound.lean);
  });

  it('is never quite still, and rolls over its feet as it walks', () => {
    const still = brutePose(1, crab(), 0, 'hook');
    expect(brutePose(1.4, crab(), 0, 'hook').shift).not.toBe(still.shift);
    const shifts = Array.from(
      { length: 20 },
      (_, i) => brutePose(i * 0.1, crab(), 1, 'hook').shift,
    );
    expect(Math.max(...shifts) - Math.min(...shifts)).toBeGreaterThan(0.2);
  });

  it('lands heavily, beats its claws as it backs off, and rocks back when hit', () => {
    expect(brutePose(1, crab('run', 0.05), 0, 'hook').sink).toBeGreaterThan(0.25);
    expect(brutePose(1, crab('back', 0.4), 0, 'hook').armL[0]).toBeLessThan(-1);
    expect(brutePose(1, crab('drop', 0.4), 0, 'hook').armL[0]).toBeLessThan(-2);
    expect(brutePose(1, crab('run', 3, 1), 0, 'hook').lean).toBeLessThan(0);
  });
});
