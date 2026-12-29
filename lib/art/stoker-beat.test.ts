import { describe, expect, it } from 'vitest';
import { canyonHalf, inCave, onCanyon, POSTS } from './space-canyon-land';
import { BEAT, beatAt, onBeat } from './stoker-beat';

const PACE = 1;
const ROUND = 2 * (BEAT.stands + 2 * BEAT.turns + BEAT.far / PACE);

describe('the beat of a steam robot', () => {
  it('stands at home, walks to the far end, stands, and comes back', () => {
    expect(beatAt(0, PACE)).toEqual({ along: 0, turned: 0, walk: 0 });
    const far = beatAt(ROUND / 2 + 1, PACE);
    expect(far.along).toBe(BEAT.far);
    expect(far.walk).toBe(0);
    expect(beatAt(ROUND + 1, PACE).along).toBeCloseTo(0);
    expect(beatAt(BEAT.stands + BEAT.turns + 3, PACE).turned).toBe(1);
    expect(beatAt(ROUND / 2 + BEAT.stands + BEAT.turns + 3, PACE).turned).toBe(-1);
  });

  it('never jumps, and never goes faster than his feet', () => {
    let last = beatAt(0, PACE);
    for (let t = 0.05; t < ROUND * 1.2; t += 0.05) {
      const now = beatAt(t, PACE);
      expect(Math.abs(now.along - last.along)).toBeLessThan(0.05 * PACE + 1e-6);
      if (now.along !== last.along) expect(now.walk).toBe(1);
      expect(Math.abs(Math.abs(now.turned) - Math.abs(last.turned))).toBeLessThan(0.06);
      last = now;
    }
  });

  it('stays in the mine, beside the way, and faces where he goes', () => {
    const posts = POSTS.filter((p) => p.who === 'stoker');
    expect(posts.length).toBeGreaterThan(1);
    for (const post of posts)
      for (let t = 0; t < ROUND; t += 0.5) {
        const now = beatAt(t, PACE);
        const { at, yaw } = onBeat(post, now);
        const { s, off } = onCanyon(at[0], at[2]);
        expect(inCave(s)).toBeGreaterThan(0);
        expect(Math.abs(off)).toBeGreaterThan(20);
        expect(Math.abs(off)).toBeLessThan(canyonHalf(s) + 1);
        if (now.turned !== 1 || now.along > BEAT.far - 1) continue;
        const next = onBeat(post, { ...now, along: now.along + 1 }).at;
        const way = Math.atan2(next[0] - at[0], next[2] - at[2]);
        expect(Math.cos(way - yaw)).toBeGreaterThan(0.95);
      }
  });
});
