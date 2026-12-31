import { describe, expect, it } from 'vitest';
import { hipsOver } from './body-pose';
import { KICK, kneeDance, ROUND } from './knee-dance';

const BONES = { joint: 0.08, sole: 0.08, knee: 0.075 };
const hips = (t: number) => hipsOver(kneeDance(t).pose, [0.46, 0.46], BONES);
const wide = (t: number) => {
  const [l, r] = kneeDance(t).hands;
  return (l?.at[0] ?? 0) - (r?.at[0] ?? 0);
};
/** Into the round, in beats. */
const at = (beats: number) => beats * KICK;

describe('the knee dance', () => {
  it('waits on his feet with the arms folded, then goes down low', () => {
    expect(hips(-1)).toBeGreaterThan(0.95);
    expect(wide(-1)).toBeLessThan(0);
    expect(hips(at(1.8))).toBeLessThan(0.65);
  });

  it('kicks one leg out straight after the other, the other knee bent under him', () => {
    for (const n of [1, 2, 3, 4, 5, 6]) {
      const { legs } = kneeDance(at(n + 0.6)).pose;
      const [out, under] = n % 2 ? [legs[1], legs[0]] : [legs[0], legs[1]];
      expect(out[2]).toBeLessThan(0.2);
      expect(out[0]).toBeLessThan(-1);
      // To the side as well, so that it is seen from in front.
      expect(Math.abs(out[1])).toBeGreaterThan(0.5);
      expect(under[2]).toBeGreaterThan(1.9);
    }
  });

  it('leaps with arms and legs wide, shows his back, and turns round again', () => {
    for (const from of [8, 10]) {
      const air = kneeDance(at(from + 0.66));
      expect(air.pose.up).toBeGreaterThan(0.25);
      expect(wide(at(from + 1.2))).toBeGreaterThan(1.2);
    }
    expect(Math.cos(kneeDance(at(9.5)).pose.hips[1])).toBeCloseTo(-1);
    expect(Math.cos(kneeDance(at(11.5)).pose.hips[1])).toBeCloseTo(1);
  });

  it('is one smooth movement, again and again, and never in the ground', () => {
    const angles = (t: number) => {
      const { pose: p, hands } = kneeDance(t);
      return [
        // A whole turn is no turn.
        Math.sin(p.hips[1]),
        Math.cos(p.hips[1]),
        p.hips[0],
        p.up,
        ...p.chest,
        ...p.head,
        ...p.legs.flat(),
        ...hands.flatMap((h) => h?.at ?? []),
      ];
    };
    let was = angles(-0.5);
    for (let t = -0.5; t < at(ROUND * 2 + 2); t += 1 / 60) {
      const now = angles(t);
      expect(now.every(Number.isFinite)).toBe(true);
      expect(Math.max(...now.map((a, i) => Math.abs(a - was[i]))), `${t}`).toBeLessThan(0.5);
      expect(kneeDance(t).pose.up).toBeGreaterThanOrEqual(0);
      was = now;
    }
  });
});
