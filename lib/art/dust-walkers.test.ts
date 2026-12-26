import { describe, expect, it } from 'vitest';
import {
  footAt,
  GAIT,
  HERDS,
  LEGS,
  opening,
  PACE,
  roundOf,
  STEP_LONG,
  WALKERS,
  walkersAt,
} from './dust-walkers';
import { insideSolid, marsCitySolids } from './mars-city';
import { FORMATIONS, reachOf } from './mars-formations';

const LONGEST = Math.max(...HERDS.map(roundOf));

describe('the dust walkers', () => {
  it('go three by three, one behind the other', () => {
    expect(WALKERS).toBe(HERDS.length * 3);
    for (const h of HERDS) {
      expect(h.walkers).toHaveLength(3);
      for (const [i, w] of h.walkers.entries())
        if (i) expect(w.back - h.walkers[i - 1].back).toBeGreaterThan(250);
    }
    // In one line: from the first through the last runs the way they walk.
    const t = roundOf(HERDS[0]) * 0.5 - HERDS[0].start;
    const [a, b, c] = walkersAt(t);
    for (const w of [b, c]) {
      const [x, z] = [a.x - w.x, a.z - w.z];
      expect(x * a.way[1] - z * a.way[0]).toBeCloseTo(0, 5);
      expect(x * a.way[0] + z * a.way[1]).toBeGreaterThan(0);
    }
  });

  it('never let a foot slide while it is down', () => {
    // As far as the body goes on, the foot goes back beside it.
    for (const s of [0, 0.2, 0.5]) {
      const back = footAt(s).ahead - footAt(s + 0.1).ahead;
      expect(back).toBeCloseTo(0.1 * STEP_LONG, 6);
      expect(footAt(s).up).toBe(0);
    }
    const [a, b] = [walkersAt(20)[0], walkersAt(21)[0]];
    expect(Math.hypot(b.x - a.x, b.z - a.z)).toBeCloseTo(PACE, 5);
    expect((b.step - a.step) * STEP_LONG * a.size).toBeCloseTo(PACE, 5);
  });

  it('keep two feet or more on the ground and join each step to the next', () => {
    for (let s = 0; s < 1; s += 0.01) {
      const down = LEGS.filter((l) => footAt(s + 1 - l.at).up === 0).length;
      expect(down).toBeGreaterThanOrEqual(2);
    }
    expect(footAt(0.9999).ahead).toBeCloseTo(GAIT.reach, 2);
    expect(footAt(GAIT.down + 1e-6).ahead).toBeCloseTo(-GAIT.reach, 2);
  });

  it('are shadows most of the time, and plain to see for a while each crossing', () => {
    for (const h of HERDS) {
      const round = roundOf(h);
      let clear = 0;
      for (let i = 0; i < 400; i++) if (opening(h, (i / 400) * round) > 0.5) clear++;
      expect(clear / 400).toBeGreaterThan(0.08);
      expect(clear / 400).toBeLessThan(0.25);
    }
  });

  it('come out of the dust and go back into it, never popping in or out', () => {
    let before = walkersAt(0);
    for (let t = 0.25; t < LONGEST * 2; t += 0.25) {
      const now = walkersAt(t);
      now.forEach((w, i) => {
        expect(Math.abs(w.there - before[i].there)).toBeLessThan(0.03);
        // Only one that is gone may turn round and start again elsewhere.
        if (Math.hypot(w.x - before[i].x, w.z - before[i].z) > PACE)
          expect(w.there + before[i].there).toBeLessThan(0.001);
      });
      before = now;
    }
  });

  it('come back the other way', () => {
    const h = HERDS[0];
    const mid = roundOf(h) * 0.5 - h.start;
    expect(walkersAt(mid)[0].way[0]).toBeCloseTo(-walkersAt(mid + roundOf(h))[0].way[0]);
  });

  it('walk clear of everything that stands on Mars', () => {
    const solids = marsCitySolids(0);
    for (const h of HERDS)
      for (let u = 0; u <= 1; u += 0.02) {
        const x = h.from[0] + (h.to[0] - h.from[0]) * u;
        const z = h.from[1] + (h.to[1] - h.from[1]) * u;
        for (const y of [10, 200, 480])
          expect(solids.some((s) => insideSolid(s, [x, y, z], 90))).toBe(false);
        for (const f of FORMATIONS)
          expect(Math.hypot(f.x - x, f.z - z)).toBeGreaterThan(reachOf(f));
      }
  });
});
