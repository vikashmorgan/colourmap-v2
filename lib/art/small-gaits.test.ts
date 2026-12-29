import { describe, expect, it } from 'vitest';
import {
  BONES,
  bend,
  fitful,
  GAITS,
  type Gait,
  gaitOf,
  IDLE,
  IDLES,
  idleNow,
  nextPhase,
  onBody,
  type P3,
  poseOf,
  stepAt,
  walking,
} from './small-gaits';

const dist = (a: P3, b: P3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const phases = Array.from({ length: 40 }, (_, i) => i / 40);

describe('how the small robots walk', () => {
  it('has walks for two feet and walks for all fours', () => {
    expect(new Set(GAITS.map((g) => g.id)).size).toBe(GAITS.length);
    expect(GAITS.filter((g) => 'hands' in g).map((g) => g.id)).toEqual([
      'monkey',
      'gollum',
      'drag',
    ]);
    expect(gaitOf('limp').name).toBe('Limp');
    expect(gaitOf('no such walk')).toBe(GAITS[0]);
  });

  it.each(
    GAITS.map((g) => [g.id, g as Gait] as const),
  )('keeps the %s off its own floor', (_, g) => {
    for (const speed of [g.pace, g.pace * 3])
      for (const phase of phases) {
        const p = walking(g, phase, speed);
        for (const { p: at } of [...p.feet, ...p.hands]) expect(at[1]).toBeGreaterThan(-0.02);
        for (const v of [...p.hips, p.pitch, p.nod]) expect(Number.isFinite(v)).toBe(true);
      }
  });

  it('leaves a foot where it stands while the body goes on over it', () => {
    const g = gaitOf('march');
    const { long, duty } = stepAt(g, g.pace);
    const at = (u: number) => walking(g, (u + g.feet[0]) % 1, g.pace).feet[0].p[2] + u * long;
    const early = at(duty * 0.2);
    expect(at(duty * 0.5)).toBeCloseTo(early, 2);
    expect(at(duty * 0.8)).toBeCloseTo(early, 2);
  });

  it('takes longer steps when it hurries, and steps to turn on the spot', () => {
    const g = gaitOf('waddle');
    expect(stepAt(g, g.pace * 4).long).toBeGreaterThan(stepAt(g, g.pace).long);
    expect(stepAt(g, 99).long).toBeLessThanOrEqual(2.3);
    expect(nextPhase(g, 0.2, 0, 0, 0.1)).toBeCloseTo(0.2);
    expect(nextPhase(g, 0.2, 0, 2, 0.1)).toBeGreaterThan(0.2);
    const wrapped = nextPhase(g, 0.99, 3, 0, 0.1);
    expect(wrapped).toBeGreaterThanOrEqual(0);
    expect(wrapped).toBeLessThan(1);
  });

  it('creeps in fits and starts, but the march is steady', () => {
    const paces = Array.from({ length: 200 }, (_, i) => fitful(gaitOf('gollum'), i * 0.1));
    expect(Math.min(...paces)).toBeLessThan(0.4);
    expect(Math.max(...paces)).toBeGreaterThan(1.3);
    expect(fitful(gaitOf('march'), 3)).toBe(1);
  });

  it('waits squatting or standing, and finds something to do each time', () => {
    const wait = { phase: 0, speed: 0, go: 0, t: 0 };
    expect(poseOf(gaitOf('monkey'), wait).hips[1]).toBeLessThan(
      poseOf(gaitOf('march'), wait).hips[1],
    );
    const seen = new Set(Array.from({ length: 60 }, (_, i) => idleNow(i * IDLE.every).kind));
    expect(seen).toEqual(new Set(IDLES));
  });

  it('passes from waiting to walking without a jump', () => {
    const g = gaitOf('drag');
    const all = Array.from({ length: 50 }, (_, i) =>
      poseOf(g, { phase: 0.3, speed: g.pace, go: i / 49, t: 1 }),
    );
    for (let i = 1; i < all.length; i++)
      expect(dist(all[i].hips, all[i - 1].hips)).toBeLessThan(0.03);
  });
});

describe('its limbs', () => {
  it('bends a knee so that both bones keep their length', () => {
    const [a, b] = BONES.leg;
    const { joint, end } = bend([0, 0.3, 0], [0.02, 0, 0.05], [a, b], [0, 0, 1]);
    expect(dist([0, 0.3, 0], joint)).toBeCloseTo(a);
    expect(dist(joint, end)).toBeCloseTo(b);
    expect(joint[2]).toBeGreaterThan(0.02);
  });

  it('stops short of what it cannot reach, and copes with a pole along the limb', () => {
    const far = bend([0, 1, 0], [0, -5, 0], [0.2, 0.2], [0, 1, 0]);
    expect(dist([0, 1, 0], far.end)).toBeLessThan(0.4);
    expect(far.joint.every(Number.isFinite)).toBe(true);
  });

  it('carries the shoulders with the body', () => {
    const still = { hips: [0, 0.36, 0] as P3, pitch: 0, yaw: 0, roll: 0 };
    expect(onBody(still, [0.1, 0.2, 0])).toEqual([0.1, 0.56, 0]);
    expect(onBody({ ...still, pitch: 1 }, [0, 0.2, 0])[2]).toBeGreaterThan(0.1);
  });
});
