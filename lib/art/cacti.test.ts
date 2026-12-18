import { describe, expect, it } from 'vitest';

import { CACTI, cactusById, hookPose, punchPose } from './cacti';

describe('CACTI', () => {
  it('has three brawlers with unique ids, all wearing shades', () => {
    expect(CACTI).toHaveLength(3);
    expect(new Set(CACTI.map((c) => c.id)).size).toBe(3);
    expect(new Set(CACTI.map((c) => c.shades))).toEqual(new Set(['aviator', 'round', 'visor']));
  });

  it('finds one by id and falls back to the first', () => {
    expect(cactusById('burr').shape).toBe('barrel');
    expect(cactusById('nobody')).toBe(CACTI[0]);
  });
});

describe('punchPose', () => {
  it('rests in the guard before and after', () => {
    for (const k of ['shoulder', 'elbow', 'twist', 'lean'] as const) {
      expect(punchPose(0)[k]).toBeCloseTo(0);
      expect(punchPose(1)[k]).toBeCloseTo(0);
    }
  });

  it('draws the fist back, then drives it out straight', () => {
    const back = punchPose(0.4);
    const out = punchPose(0.7);
    expect(back.elbow).toBeLessThan(0);
    expect(back.twist).toBeGreaterThan(0);
    expect(out.elbow).toBeGreaterThan(1);
    expect(out.shoulder).toBeLessThan(0);
    expect(out.twist).toBeLessThan(0);
  });

  it('clamps strike outside 0..1', () => {
    expect(punchPose(-2)).toEqual(punchPose(0));
    expect(punchPose(3)).toEqual(punchPose(1));
  });
});

describe('hookPose', () => {
  it('rests before and after', () => {
    for (const k of ['shoulder', 'elbow', 'twist', 'lean', 'swing'] as const) {
      expect(hookPose(0)[k]).toBeCloseTo(0);
      expect(hookPose(1)[k]).toBeCloseTo(0);
    }
  });

  it('swings round flat with the body turning through it', () => {
    const p = hookPose(0.7);
    expect(p.swing).toBeGreaterThan(0.8);
    expect(p.twist).toBeLessThan(-0.5);
    expect(p.elbow).toBeLessThan(1);
  });
});
