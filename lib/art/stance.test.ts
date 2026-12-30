import { describe, expect, it } from 'vitest';
import {
  atDrum,
  BURPS,
  burpAt,
  clap,
  DOWN_IN_ONE,
  DRUM,
  FIRE,
  fistUp,
  grieves,
  laughs,
  listens,
  mixStance,
  points,
  STAND,
  type Stance,
  shakesArm,
  speaks,
  stance,
  stanceAt,
  strides,
  TOAST,
  wipes,
  works,
  wrestlingArm,
} from './stance';

/** Every number of a stance, to see that it does not jump. */
const all = (s: Stance) =>
  [s.seat, s.lean, s.twist, s.palms, s.look, s.hands, s.elbows, s.feet].flat(3) as number[];
const jump = (f: (t: number) => Stance) => {
  let most = 0;
  for (let t = 0; t < 6; t += 1 / 60) {
    const [a, b] = [all(f(t)), all(f(t + 1 / 60))];
    a.forEach((v, i) => {
      most = Math.max(most, Math.abs(v - b[i]));
    });
  }
  return most;
};

describe('how the bikers stand', () => {
  it('goes from one stance to the next, and stays at the last', () => {
    const [a, b] = [stance({ lean: 0 }), stance({ lean: 1 })];
    expect(mixStance(a, b, 0.5).lean).toBe(0.5);
    const line = [
      [1, a],
      [2, b],
    ] as const;
    expect(stanceAt(line, 0).lean).toBe(0);
    expect(stanceAt(line, 1.5).lean).toBeCloseTo(0.5);
    expect(stanceAt(line, 9).lean).toBe(1);
  });

  it('never jumps, whatever they do', () => {
    const moves = {
      clap,
      fistUp,
      speaks,
      points,
      laughs,
      shakesArm,
      works,
      grieves,
      listens,
      wipes,
    };
    for (const [name, f] of Object.entries(moves)) {
      expect(jump(f), name).toBeLessThan(0.16);
      for (const v of all(f(1.7))) expect(Number.isFinite(v)).toBe(true);
    }
    expect(jump((t) => strides(t, 1))).toBeLessThan(0.16);
    expect(jump((t) => burpAt(t))).toBeLessThan(0.2);
  });

  it('claps: the hands meet and part, each biker in his own time', () => {
    const gaps = Array.from({ length: 60 }, (_, i) => {
      const [l, r] = clap(i / 60).hands;
      return l[0] - r[0];
    });
    expect(Math.min(...gaps)).toBeLessThan(0.22);
    expect(Math.max(...gaps)).toBeGreaterThan(0.4);
    expect(clap(1, 1)).not.toEqual(clap(1, 2));
  });

  it('puts one foot before the other, and stands still when he does not walk', () => {
    const [l, r] = strides(0.22, 1).feet;
    expect(l[2] * r[2]).toBeLessThan(0);
    const still = strides(0.22, 0);
    expect(still.feet[0][2]).toBeCloseTo(still.feet[1][2]);
    expect(still.seat).toBe(STAND);
  });
});

describe('at the drum', () => {
  it('leans over it, more the harder it is', () => {
    expect(atDrum(0, 1, 0).lean).toBeGreaterThan(atDrum(0, 0, 0).lean);
  });
  it('holds one hand with the other: both arms meet over the middle', () => {
    for (const at of [-1, -0.4, 0, 0.7, 1]) {
      const [a, b] = [wrestlingArm(at, 1), wrestlingArm(-at, -1)];
      const wrist = ({ elbow, way }: typeof a) => elbow.map((v, i) => v + way[i] * 0.4);
      const [p, q] = [wrist(a), wrist(b)];
      // The other one looks back at him: his left is on the other side.
      expect(p[1]).toBeCloseTo(q[1], 5);
      expect(Math.hypot(...a.way)).toBeCloseTo(1);
      expect(p[1]).toBeGreaterThan(DRUM.high);
    }
    expect(wrestlingArm(1, 1).way[1]).toBeLessThan(wrestlingArm(0, 1).way[1]);
  });
});

describe('the shots', () => {
  it('the glass goes up, and down in one with his head back', () => {
    expect(TOAST.hands[1][1]).toBeGreaterThan(1.3);
    expect(DOWN_IN_ONE.look[0]).toBeLessThan(-0.3);
  });
  it('his head is right back while the fire comes', () => {
    for (const t of [FIRE[0], (FIRE[0] + FIRE[1]) / 2, FIRE[1]]) expect(burpAt(t)).toEqual(BURPS);
    expect(burpAt(1.4).look[0]).toBeGreaterThan(0);
    expect(burpAt(9).look[0]).toBeCloseTo(0);
  });
});
