import { describe, expect, it } from 'vitest';
import {
  type Battle,
  dist,
  EMBER_AT,
  GATE_SPACE,
  HULL_HALF,
  IDLE_PAD,
  newBattle,
  PORTAL_A,
  PORTAL_B,
  RAIDER_AT,
  RAIDER_HALF,
  REPAIR_AT,
  solidsOf,
  step,
  type Vec3,
} from './space';
import {
  BLUE_CLUSTER,
  CLUSTER_REACH,
  CRYSTAL_METEORS,
  clearOfMeteors,
  clusterSpots,
  meteorSolids,
} from './space-meteors';
import { OUTPOSTS } from './space-outposts';
import { NOVA_AT } from './space-supernova';
import { SWARM_AT } from './space-swarm';

const reach = (m: (typeof CRYSTAL_METEORS)[number]) => m.size * 1.3;
const solidAt = (b: Battle, p: Vec3) => [...solidsOf(b)].some((r) => dist(r.pos, p) < r.r);

describe('the crystal meteorites', () => {
  it('are big, one colour each, no two alike', () => {
    expect(new Set(CRYSTAL_METEORS.map((m) => m.look)).size).toBe(CRYSTAL_METEORS.length);
    // Longer than your carrier is wide.
    for (const m of CRYSTAL_METEORS) expect(m.size * 2).toBeGreaterThan(HULL_HALF);
  });

  it('keep clear of each other, the stations, both fleets and every place you fly to', () => {
    for (const m of CRYSTAL_METEORS) {
      for (const q of CRYSTAL_METEORS)
        if (q !== m) expect(dist(m.at, q.at)).toBeGreaterThan(reach(m) + reach(q));
      for (const o of OUTPOSTS) expect(dist(m.at, o.pos)).toBeGreaterThan(reach(m) + o.reach);
      expect(dist(m.at, EMBER_AT)).toBeGreaterThan(reach(m) + HULL_HALF);
      expect(dist(m.at, RAIDER_AT)).toBeGreaterThan(reach(m) + RAIDER_HALF);
      for (const p of [PORTAL_A.pos, PORTAL_B.pos, GATE_SPACE.pos, REPAIR_AT, NOVA_AT, SWARM_AT])
        expect(dist(m.at, p)).toBeGreaterThan(reach(m) + 200);
    }
  });

  it('leave no hoop, mine, fighter or drifting rock inside one', () => {
    const b = newBattle();
    for (const m of CRYSTAL_METEORS)
      for (const x of [...b.hoops, ...b.mines, ...b.crafts, ...b.rocks])
        expect(dist(x.pos, m.at)).toBeGreaterThan(reach(m));
    expect(clearOfMeteors(CRYSTAL_METEORS[0].at, 1)).toBe(false);
    expect(clearOfMeteors([0, 0, 0], 1)).toBe(true);
  });

  it('are solid in space, however far they have turned, and not there over Mars', () => {
    const b = newBattle();
    for (const m of CRYSTAL_METEORS) {
      const l = Math.hypot(...m.up);
      for (const h of [-0.6, 0, 0.6])
        expect(solidAt(b, m.at.map((v, i) => v + (m.up[i] / l) * h * m.size) as Vec3)).toBe(true);
    }
    expect(b.crystals).toEqual(meteorSolids());
    expect(newBattle(11, { place: 'mars' }).crystals).toEqual([]);
  });

  it('puts copper by the split rock, and blue nowhere but in its own cluster', () => {
    const split = OUTPOSTS.find((o) => o.kind === 'split');
    const near = [...CRYSTAL_METEORS].sort(
      (a, b) => dist(a.at, split?.pos as Vec3) - dist(b.at, split?.pos as Vec3),
    )[0];
    expect(near.look).toBe('whole-copper');
    expect(CRYSTAL_METEORS.some((m) => m.look === BLUE_CLUSTER.look)).toBe(false);
  });
});

describe('the blue cluster', () => {
  const TIMES = Array.from({ length: 400 }, (_, i) => i * 7);

  it('circles its middle without two crystals ever touching', () => {
    for (const t of TIMES) {
      const spots = clusterSpots(t);
      spots.forEach((s, i) => {
        expect(dist(s.at, BLUE_CLUSTER.at)).toBeCloseTo(BLUE_CLUSTER.bodies[i].far);
        for (const q of spots.slice(i + 1))
          expect(dist(s.at, q.at)).toBeGreaterThan(1.05 * (s.size + q.size));
      });
    }
    // The two great ones stay across from each other.
    const [a, b] = clusterSpots(33);
    expect(dist(a.at, b.at)).toBeCloseTo(BLUE_CLUSTER.bodies[0].far + BLUE_CLUSTER.bodies[1].far);
  });

  it('keeps clear of everything else in space', () => {
    const b = newBattle();
    const { at } = BLUE_CLUSTER;
    for (const m of CRYSTAL_METEORS)
      expect(dist(at, m.at)).toBeGreaterThan(CLUSTER_REACH + reach(m));
    for (const o of OUTPOSTS) expect(dist(at, o.pos)).toBeGreaterThan(CLUSTER_REACH + o.reach);
    expect(dist(at, EMBER_AT)).toBeGreaterThan(CLUSTER_REACH + HULL_HALF);
    expect(dist(at, RAIDER_AT)).toBeGreaterThan(CLUSTER_REACH + RAIDER_HALF);
    for (const p of [PORTAL_A.pos, PORTAL_B.pos, GATE_SPACE.pos, REPAIR_AT, NOVA_AT, SWARM_AT])
      expect(dist(at, p)).toBeGreaterThan(CLUSTER_REACH + 200);
    for (const x of [...b.hoops, ...b.mines, ...b.crafts, ...b.rocks])
      expect(dist(x.pos, at)).toBeGreaterThan(CLUSTER_REACH);
    expect(clearOfMeteors(at, 1)).toBe(false);
  });

  it('is solid where it is now, not where it was', () => {
    const b = newBattle();
    const before = clusterSpots(0)[0].at;
    expect(solidAt(b, before)).toBe(true);
    b.time = BLUE_CLUSTER.bodies[0].period / 4;
    step(b, IDLE_PAD, 1 / 60);
    expect(solidAt(b, clusterSpots(b.time)[0].at)).toBe(true);
    expect(b.crystals).toEqual(meteorSolids(b.time));
  });
});
