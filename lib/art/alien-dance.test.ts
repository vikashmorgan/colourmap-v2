import { describe, expect, it } from 'vitest';
import {
  ALIEN_DANCES,
  alienDance,
  BENDS,
  DANCES,
  type Flow,
  flowBetween,
  TURNS,
  type V3,
} from './alien-dance';

const angle = (a: V3, b: V3) =>
  Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])));
const DT = 1 / 30;
const ROUND = TURNS.each * ALIEN_DANCES.length;
/** The joints of both arms at a moment. */
const parts = (f: Flow) => f.arms.flatMap((a) => [a.upper, a.fore, a.hand, a.palm]);

describe('the slow dances of the aliens', () => {
  it('bend no elbow and no wrist further than one goes, and keep the palm square to the fingers', () => {
    for (const name of ALIEN_DANCES)
      for (let t = 0; t < 30; t += 0.1)
        for (const { upper, fore, hand, palm } of DANCES[name](t).arms) {
          for (const v of [upper, fore, hand, palm]) expect(Math.hypot(...v)).toBeCloseTo(1, 5);
          expect(angle(upper, fore), name).toBeLessThan(BENDS.elbow + 1e-6);
          expect(angle(fore, hand), name).toBeLessThan(BENDS.wrist + 1e-6);
          expect(angle(hand, palm), name).toBeCloseTo(Math.PI / 2, 4);
        }
  });

  it('are slow, and flow into one another without a jump', () => {
    let worst = 0;
    for (let t = 0; t < ROUND + 10; t += DT) {
      const [a, b] = [parts(alienDance(t)), parts(alienDance(t + DT))];
      a.forEach((v, i) => {
        worst = Math.max(worst, angle(v, b[i]) / DT);
      });
    }
    // Radians a second.
    expect(worst).toBeLessThan(2.2);
  });

  it('never stand still', () => {
    for (const name of ALIEN_DANCES)
      for (let t = 0; t < 12; t += 1.5) {
        const [a, b] = [parts(DANCES[name](t)), parts(DANCES[name](t + 0.5))];
        const most = Math.max(...a.map((v, i) => angle(v, b[i])));
        expect(most, `${name} at ${t}`).toBeGreaterThan(0.08);
      }
  });

  it('run as one wave: what the left hand does, the right hand does later', () => {
    // When each part is highest, from the fingers of his left hand to those of his right one.
    const line = (t: number) => {
      const [l, r] = DANCES.wave(t).arms;
      return [l.hand, l.fore, l.upper, r.upper, r.fore, r.hand].map((v) => v[1]);
    };
    const peaks = [0, 1, 2, 3, 4, 5].map((k) => {
      let best = [0, -9];
      // Each is looked for in the round after the one before it.
      for (let t = k * 0.4; t < k * 0.4 + 4.6; t += 0.05)
        if (line(t)[k] > best[1]) best = [t, line(t)[k]];
      return best[0];
    });
    for (let k = 1; k < peaks.length; k++) expect(peaks[k]).toBeGreaterThan(peaks[k - 1]);
  });

  it('keep two who dance out of step, and do only what they are asked', () => {
    expect(alienDance(3, 0)).not.toEqual(alienDance(3, 41));
    const only = alienDance(TURNS.each * 3, 0, ['tide']);
    expect(only.arms[0].upper[0]).toBeGreaterThan(0);
    expect(only).toEqual(alienDance(TURNS.each * 3, 0, ['tide', 'tide']));
  });

  it('blend from one to the other', () => {
    const [a, b] = [DANCES.tide(1), DANCES.orbit(1)];
    expect(flowBetween(a, b, 0)).toBe(a);
    expect(flowBetween(a, b, 1)).toBe(b);
    const half = flowBetween(a, b, 0.5);
    expect(half.hips[1]).toBeCloseTo((a.hips[1] + b.hips[1]) / 2);
    for (const { hand, palm } of half.arms) expect(angle(hand, palm)).toBeCloseTo(Math.PI / 2, 4);
  });
});
