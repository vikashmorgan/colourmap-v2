import { describe, expect, it } from 'vitest';
import { REBEL_TOWN } from './faction-towns';
import { DUNES } from './lizard-land';
import {
  bendAt,
  duskAt,
  MARKS,
  onTrail,
  STOPS,
  sandAt,
  swing,
  TRAIL,
  TRAIL_HEAD,
  toPlan,
  townFar,
  trailPosts,
} from './rebel-trail';

describe('the road to the Rebel town', () => {
  it('runs inside the dunes you may ride, all the way to where the town opens', () => {
    for (let x = TRAIL.from; x <= TRAIL.end; x += 10) {
      const [wx, wz] = onTrail(x);
      expect(Math.hypot(wx - DUNES.x, wz - DUNES.z)).toBeLessThan(DUNES.r - 40);
    }
  });

  it('bends out in the dunes and is straight from the ribs on', () => {
    expect(Math.max(...[-900, -800, -700].map((x) => Math.abs(swing(x))))).toBeGreaterThan(10);
    for (const x of [STOPS.ribs.from, STOPS.ribs.to, TRAIL.gate]) {
      expect(swing(x)).toBeCloseTo(0);
      expect(bendAt(x)).toBeCloseTo(0);
    }
  });

  it('goes to the world and back', () => {
    const [x, z] = toPlan(onTrail(-450, 7));
    expect(x).toBeCloseTo(-450);
    expect(z).toBeCloseTo(7);
  });

  it('starts you on it, facing down it', () => {
    const { at, yaw } = TRAIL_HEAD;
    const [x, z] = toPlan(at);
    const on = toPlan([at[0] + Math.sin(yaw) * 30, at[1] + Math.cos(yaw) * 30]);
    expect(Math.abs(z - swing(x))).toBeLessThan(1);
    expect(on[0]).toBeGreaterThan(x + 25);
  });

  it('has no way-mark among the ribs, which carry the lamps there', () => {
    expect(MARKS.length).toBeGreaterThan(15);
    const { from, to } = STOPS.ribs;
    expect(MARKS.some((m) => m.x > from && m.x < to)).toBe(false);
  });

  it('is clear to ride from end to end, with solid things beside it', () => {
    const posts = trailPosts(() => 5);
    for (let x = TRAIL.from; x <= TRAIL.end; x += 2) {
      const [wx, wz] = onTrail(x);
      for (const p of posts) expect(Math.hypot(wx - p.x, wz - p.z) - p.r).toBeGreaterThan(4);
    }
    for (const p of posts) expect(p.top).toBeGreaterThan(5);
    const [bx, bz] = onTrail(STOPS.bell.x, STOPS.bell.off);
    expect(posts.some((p) => Math.hypot(bx - p.x, bz - p.z) < p.r)).toBe(true);
  });

  it('lets the evening and the sand come with the town, from whichever side', () => {
    expect(townFar([REBEL_TOWN.x + 30, REBEL_TOWN.z + 40])).toBeCloseTo(50);
    expect([duskAt(900), duskAt(150)]).toEqual([0, 1]);
    expect(duskAt(400)).toBeGreaterThan(duskAt(600));
    expect([sandAt(260), sandAt(204)]).toEqual([0, 1]);
    expect(sandAt(215)).toBeGreaterThan(sandAt(240));
  });
});
