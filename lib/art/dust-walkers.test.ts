import { describe, expect, it } from 'vitest';
import {
  footAt,
  GAIT,
  HAUNTS,
  HERDS,
  LEGS,
  LONER,
  lonerAt,
  MET,
  meetingAt,
  opening,
  PACE,
  roundOf,
  STEP_LONG,
  WALKERS,
  walkersAt,
} from './dust-walkers';
import { insideSolid, marsCitySolids } from './mars-city';
import { MARS_EGGS } from './mars-eggs';
import { FORMATIONS, reachOf } from './mars-formations';

const LONGEST = Math.max(...HERDS.map(roundOf));

describe('the dust walkers', () => {
  it('go three by three, one behind the other', () => {
    expect(WALKERS).toBe(HERDS.length * 3 + 1);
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

  it('carry no light, but for the one that walks alone', () => {
    for (const t of [0, 50, 400]) expect(walkersAt(t).filter((w) => w.light)).toHaveLength(1);
    expect(walkersAt(0)[WALKERS - 1].light).toBe(true);
  });

  it('come out of the dust just after you arrive, whenever that is, between you and the low sun', () => {
    for (const now of [0, 37, 512, 4000]) {
      const shift = meetingAt(now);
      const h = HERDS[MET];
      expect(opening(h, now + shift)).toBeLessThan(0.5);
      expect(opening(h, now + shift + 13)).toBeGreaterThan(0.95);
      const three = walkersAt(now + 5, shift).slice(MET * 3, MET * 3 + 3);
      for (const w of three) {
        expect(w.there).toBe(1);
        // North of the city's towers as you see them from the gate, on their way toward it.
        expect(w.z).toBeLessThan(-800);
        expect(w.way[1]).toBeGreaterThan(0.9);
      }
      // The lone one keeps its own time.
      expect(walkersAt(now, shift)[WALKERS - 1]).toEqual(lonerAt(now));
    }
  });

  it('lets the lighthouse wander: gone about half the time, and somewhere else each time', () => {
    let seen = 0;
    const places = new Set<string>();
    for (let t = 0; t < LONER.round * HAUNTS.length; t++) {
      const w = lonerAt(t);
      if (w.there > 0.5) {
        seen++;
        places.add(
          HAUNTS.findIndex((h) => Math.abs(Math.hypot(w.x - h.x, w.z - h.z) - h.r) < 1).toString(),
        );
      }
    }
    const share = seen / (LONER.round * HAUNTS.length);
    expect(share).toBeGreaterThan(0.2);
    expect(share).toBeLessThan(0.6);
    expect(places.size).toBe(HAUNTS.length);
    // It looks where it goes.
    const [a, b] = [lonerAt(40), lonerAt(40.1)];
    const l = Math.hypot(b.x - a.x, b.z - a.z);
    expect(l).toBeCloseTo(LONER.pace * 0.1, 3);
    expect(((b.x - a.x) * a.way[0] + (b.z - a.z) * a.way[1]) / l).toBeCloseTo(1, 3);
  });

  it('keeps the lighthouse clear of rocks, buildings and golden eggs', () => {
    const solids = marsCitySolids(0);
    for (const h of HAUNTS)
      for (let u = 0; u <= 1; u += 0.02) {
        const a = h.from + (h.to - h.from) * u;
        const [x, z] = [h.x + Math.cos(a) * h.r, h.z + Math.sin(a) * h.r];
        for (const y of [10, 200, 480])
          expect(solids.some((s) => insideSolid(s, [x, y, z], 90))).toBe(false);
        for (const f of FORMATIONS)
          expect(Math.hypot(f.x - x, f.z - z)).toBeGreaterThan(reachOf(f));
        for (const e of MARS_EGGS) expect(Math.hypot(e[0] - x, e[2] - z)).toBeGreaterThan(150);
      }
  });
});
