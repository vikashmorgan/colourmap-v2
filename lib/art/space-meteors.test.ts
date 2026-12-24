import { describe, expect, it } from 'vitest';
import {
  type Battle,
  dist,
  EMBER_AT,
  GATE_SPACE,
  HULL_HALF,
  newBattle,
  PORTAL_A,
  PORTAL_B,
  RAIDER_AT,
  RAIDER_HALF,
  REPAIR_AT,
  solidsOf,
  type Vec3,
} from './space';
import { CRYSTAL_METEORS, clearOfMeteors, meteorSolids } from './space-meteors';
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
});
