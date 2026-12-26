import { describe, expect, it } from 'vitest';
import {
  bendLeg,
  crabYaw,
  DART,
  DUTY,
  darting,
  footAt,
  goldGo,
  LEGS,
  legPhase,
  REACH,
  stepRate,
} from './crab-gait';

const down = (phase: number, leg: (typeof LEGS)[number]) => (phase + legPhase(leg)) % 1 < DUTY;

describe('how a real crab walks', () => {
  it('has eight walking legs, four a side, mirrored', () => {
    expect(LEGS).toHaveLength(8);
    for (const l of LEGS.filter((x) => x.side === 1)) {
      const twin = LEGS.find((x) => x.side === -1 && x.i === l.i);
      expect(twin?.home[0]).toBeCloseTo(-l.home[0]);
      expect(twin?.home[2]).toBeCloseTo(l.home[2]);
    }
  });

  it('keeps enough feet down on both sides at every moment', () => {
    for (let p = 0; p < 1; p += 0.02)
      for (const side of [1, -1])
        expect(LEGS.filter((l) => l.side === side && down(p, l)).length).toBeGreaterThanOrEqual(1);
    for (let p = 0; p < 1; p += 0.02)
      expect(LEGS.filter((l) => down(p, l)).length).toBeGreaterThanOrEqual(3);
  });

  it('leaves a foot that is down where it is on the ground', () => {
    const v: [number, number] = [4, 1];
    const rate = stepRate(Math.hypot(...v));
    const dt = 0.004;
    for (const l of LEGS) {
      const p = 0.1 - legPhase(l) + 1;
      const a = footAt(l, p, v);
      const b = footAt(l, p + rate * dt, v);
      expect(a[1]).toBe(0);
      expect((b[0] - a[0]) / dt).toBeCloseTo(-v[0], 1);
      expect((b[2] - a[2]) / dt).toBeCloseTo(-v[1], 1);
    }
  });

  it('lifts a foot on its way forward, and never reaches further than it can', () => {
    const l = LEGS[1];
    const mid = DUTY + (1 - DUTY) / 2 - legPhase(l) + 1;
    expect(footAt(l, mid, [6, 0])[1]).toBeGreaterThan(0.2);
    for (let p = 0; p < 1; p += 0.05) {
      const f = footAt(l, p, [40, 0]);
      expect(Math.abs(f[0] - l.home[0])).toBeLessThanOrEqual(REACH / 2 + 1e-6);
    }
  });

  it('stands on its feet when it is still, and steps round when it turns', () => {
    for (const l of LEGS) expect(footAt(l, 0.7, [0, 0])).toEqual(l.home);
    expect(footAt(LEGS[0], 0.05, [0, 0], 2)).not.toEqual(LEGS[0].home);
  });

  it('bends a leg to put its foot just where it should be', () => {
    const hip: [number, number, number] = [0.8, 0.6, 0.2];
    const foot: [number, number, number] = [2.1, 0, 0.7];
    const b = bendLeg(hip, foot, 1, 1.32);
    const reach = Math.cos(b.hip) * 1 + Math.cos(b.hip + b.knee) * 1.32;
    const y = hip[1] + Math.sin(b.hip) * 1 + Math.sin(b.hip + b.knee) * 1.32;
    expect(y).toBeCloseTo(foot[1]);
    expect(hip[0] + Math.cos(b.yaw) * reach).toBeCloseTo(foot[0]);
    expect(hip[2] - Math.sin(b.yaw) * reach).toBeCloseTo(foot[2]);
    // The knee stands up above the hip.
    expect(Math.sin(b.hip)).toBeGreaterThan(0.3);
  });

  it('goes side-on, and turns to face you only to snap', () => {
    expect(Math.abs(crabYaw(0, 1, 'run'))).toBeGreaterThan(1.2);
    expect(crabYaw(0.4, -1, 'snap')).toBe(0.4);
  });

  it('darts, then stands stock still', () => {
    expect(darting(0.6, 0)).toBe(1);
    expect(darting(DART.go + 0.3, 0)).toBe(0);
    expect(goldGo({ id: 0, since: DART.go + 0.3, side: 1 }, 20)[0]).toBe(0);
    expect(goldGo({ id: 0, since: 0.6, side: 1 }, 20)[0]).toBeGreaterThan(0.8);
    expect(goldGo({ id: 0, since: 0.6, side: 1 }, 20, false)[0]).toBe(0);
  });
});
