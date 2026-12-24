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
  playerOf,
  RAIDER_AT,
  RAIDER_HALF,
  REPAIR_AT,
  REPAIR_RADIUS,
  rockAhead,
  solidsOf,
  step,
  type Vec3,
} from './space';
import {
  clearOfOutposts,
  OUTPOST_KINDS,
  OUTPOSTS,
  outpostAxes,
  outpostPoint,
  outpostSolids,
  outpostsFor,
  RING,
  RING_SIDE,
  SPLIT,
} from './space-outposts';
import { NOVA_AT } from './space-supernova';
import { SWARM_AT } from './space-swarm';

const plan = (kind: string) => {
  const o = OUTPOSTS.find((x) => x.kind === kind);
  if (!o) throw new Error(kind);
  return o;
};
const solidAt = (b: Battle, p: Vec3, pad = 5) =>
  [...solidsOf(b)].some((r) => dist(r.pos, p) < r.r + pad);

describe('the copper outposts', () => {
  it('stands one of each in the field, and only the chosen ones', () => {
    expect(OUTPOSTS.map((o) => o.kind)).toEqual(OUTPOST_KINDS);
    expect(outpostsFor('all')).toHaveLength(OUTPOST_KINDS.length);
    expect(outpostsFor('ring').map((o) => o.kind)).toEqual(['ring']);
    expect(outpostsFor('none')).toEqual([]);
    expect(outpostSolids('none')).toEqual([]);
  });

  it('keeps clear of each other, both fleets, the portals, the gate, the station and the lights', () => {
    for (const o of OUTPOSTS) {
      for (const q of OUTPOSTS)
        if (q !== o) expect(dist(o.pos, q.pos)).toBeGreaterThan(o.reach + q.reach);
      expect(dist(o.pos, EMBER_AT)).toBeGreaterThan(o.reach + HULL_HALF);
      expect(dist(o.pos, RAIDER_AT)).toBeGreaterThan(o.reach + RAIDER_HALF);
      for (const p of [PORTAL_A.pos, PORTAL_B.pos, GATE_SPACE.pos, SWARM_AT, NOVA_AT])
        expect(dist(o.pos, p)).toBeGreaterThan(o.reach + 200);
      expect(dist(o.pos, REPAIR_AT)).toBeGreaterThan(o.reach + REPAIR_RADIUS);
    }
  });

  it('leaves no hoop, mine, fighter or drifting rock inside one', () => {
    const b = newBattle();
    for (const o of OUTPOSTS) {
      for (const h of b.hoops) expect(dist(h.pos, o.pos)).toBeGreaterThan(o.reach + 30);
      for (const m of b.mines) expect(dist(m.pos, o.pos)).toBeGreaterThan(o.reach);
      for (const c of b.crafts) expect(dist(c.pos, o.pos)).toBeGreaterThan(o.reach);
      for (const r of b.rocks) expect(dist(r.pos, o.pos)).toBeGreaterThan(o.reach + r.r);
    }
    expect(clearOfOutposts('all', OUTPOSTS[0].pos, 5)).toBe(false);
    expect(clearOfOutposts('none', OUTPOSTS[0].pos, 5)).toBe(true);
  });

  it('has its own square directions, up where the plan says', () => {
    for (const o of OUTPOSTS) {
      const [x, y, z] = outpostAxes(o);
      const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
      for (const v of [x, y, z]) expect(Math.hypot(...v)).toBeCloseTo(1);
      expect(dot(x, y)).toBeCloseTo(0);
      expect(dot(y, z)).toBeCloseTo(0);
      expect(dot(y, o.up)).toBeGreaterThan(0.99 * Math.hypot(...o.up));
      // Right-handed, so nothing is drawn inside out.
      expect(x[1] * y[2] - x[2] * y[1]).toBeCloseTo(z[0]);
      for (const [bx, by, bz, r] of o.balls)
        expect((Math.hypot(bx, by, bz) + r) * o.scale).toBeLessThanOrEqual(o.reach);
    }
  });

  it('stands big: every station is about twice the size it was built at', () => {
    for (const o of OUTPOSTS) expect(o.scale).toBeGreaterThanOrEqual(1.8);
    // The smallest is still bigger than your carrier is long.
    expect(Math.min(...OUTPOSTS.map((o) => o.reach * 2))).toBeGreaterThan(700);
  });

  it('is solid where the ring mine grew its side of domes', () => {
    const b = newBattle();
    const ring = plan('ring');
    const [nx, ny, nz] = RING_SIDE.n;
    const up = (h: number) => outpostPoint(ring, [nx * h, ny * h, nz * h]);
    expect(solidAt(b, up(RING_SIDE.h + 20))).toBe(true);
    expect(solidAt(b, up(150))).toBe(false);
  });

  it('lets you fly between the ring and its rock, and through the split', () => {
    const b = newBattle();
    const ring = plan('ring');
    const between = (RING.rock + RING.r - RING.w) / 2;
    expect(solidAt(b, outpostPoint(ring, [between, 0, 0]))).toBe(false);
    expect(solidAt(b, outpostPoint(ring, [RING.r, 0, 0]))).toBe(true);
    const split = plan('split');
    for (const z of [-140, -70, 0, 70, 140])
      expect(solidAt(b, outpostPoint(split, [0, SPLIT.core + 24, z]))).toBe(false);
    expect(solidAt(b, outpostPoint(split, [SPLIT.out + 40, 0, 0]))).toBe(true);
    expect(solidAt(b, outpostPoint(split, [0, 0, 0]))).toBe(true);
  });

  it('is solid: pilots see it coming, and flying into it bumps you out', () => {
    const b = newBattle();
    b.rocks = [];
    const drill = plan('drill');
    const you = playerOf(b);
    you.pos = [drill.pos[0], drill.pos[1] - 60 * drill.scale, drill.pos[2] - 240 * drill.scale];
    you.yaw = 0;
    you.pitch = 0;
    expect(rockAhead(b, you, 200)).not.toBeNull();
    you.pos = outpostPoint(drill, [0, -60, 0]);
    step(b, { turn: 0, climb: 0, fire: false, boost: false }, 1 / 60);
    expect(b.events.some((e) => e.type === 'bump')).toBe(true);
  });

  it('is only in space, and only when chosen', () => {
    expect(newBattle(11, { place: 'mars' }).outposts).toEqual([]);
    expect(newBattle(11, { mines: 'none' }).outposts).toEqual([]);
    expect(newBattle(11, { mines: 'town' }).outposts).toHaveLength(plan('town').balls.length);
  });
});
