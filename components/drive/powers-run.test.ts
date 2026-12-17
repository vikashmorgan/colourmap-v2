import { describe, expect, it } from 'vitest';

import {
  BLAZE,
  ENERGY,
  FIREBALL,
  gainXp,
  POWER,
  RING,
  raise,
  START_LOADOUT,
} from '@/lib/art/ship-powers';
import { COAST, makeTrack, pointAt } from '@/lib/art/track';
import { newVehicle } from '@/lib/art/vehicle';
import type { Racer } from './arsenal-run';
import { PowersRun } from './powers-run';

const track = makeTrack(COAST);
const racer = (s: number, u: number, speed = 0): Racer => {
  const p = pointAt(track, s, u);
  const v = newVehicle('ship', p.x, p.y, 0);
  v.vx = speed;
  return { s, u, v };
};

function run(
  school: 'electric' | 'fire' | 'laser',
  ranks: Partial<typeof START_LOADOUT.ranks> = {},
) {
  const r = new PowersRun();
  let l = { ...START_LOADOUT, school };
  l = gainXp(l, school, 1e6);
  for (const [p, n] of Object.entries(ranks))
    for (let i = 1; i < (n ?? 1); i++) l = raise(l, p as keyof typeof l.ranks);
  r.setLoadout(l);
  return r;
}

describe('PowersRun', () => {
  it('fires a key of the school, spends energy, and earns that school XP', () => {
    const r = run('electric');
    const you = racer(100, 0);
    const hit = r.fire(0, 0, you, [racer(150, 1)]);
    expect(hit?.power).toBe('bolt');
    expect(hit?.hits).toEqual([{ i: 0, damage: 28 }]);
    expect(r.energy).toBe(ENERGY.MAX - POWER.bolt.cost);
    expect(r.loadout.xp.electric).toBe(1e6 + 28);
    // Still cooling.
    expect(r.fire(0, 0.1, you, [])).toBeNull();
    r.step(1, 1, track, you, []);
    expect(r.energy).toBe(ENERGY.MAX - POWER.bolt.cost + ENERGY.REGEN);
    expect(r.frame(1.05, track, you, []).zaps).toHaveLength(0);
  });

  it('bolts and shocks draw even when nothing is in reach', () => {
    const r = run('electric');
    const you = racer(100, 0);
    r.fire(0, 0, you, []);
    r.fire(1, 0, you, []);
    expect(r.frame(0.05, track, you, []).zaps).toHaveLength(3);
  });

  it('stuns at rank 3: the rival slows', () => {
    const r = run('electric', { shock: 3 });
    const you = racer(100, 0);
    const rival = racer(101, 6, 40);
    const hit = r.fire(1, 0, you, [rival]);
    expect(hit?.hits[0].damage).toBe(40);
    r.step(0.1, 0.1, track, you, [rival]);
    expect(rival.v.vx).toBeLessThan(40);
    expect(r.frame(0.1, track, you, [rival]).stunned).toHaveLength(1);
  });

  it('the storm ring wears down all inside while it holds, and guards at rank 3', () => {
    const r = run('electric', { ring: 3 });
    const you = racer(100, 0);
    r.fire(2, 0, you, []);
    expect(r.guardUntil()).toBe(RING.last(3));
    expect(r.activeUntil('ring')).toBe(RING.last(3));
    const out = r.step(0.5, 0.5, track, you, [racer(103, 2, 30), racer(160, 0)]);
    expect(out.hits).toEqual([{ i: 0, damage: RING.dps(3) * 0.5 }]);
    expect(r.frame(0.5, track, you, []).ring?.r).toBe(RING.radius(3));
  });

  it('fireballs fly, burst on a racer, and leave burning road at rank 3', () => {
    const r = run('fire', { fireball: 3 });
    const you = racer(100, 0);
    const rival = racer(160, 0);
    r.fire(0, 0, you, [rival]);
    expect(r.frame(0, track, you, [rival]).fireballs).toHaveLength(3);
    let hits = 0;
    let bursts = 0;
    for (let k = 1; k <= 20; k++) {
      const out = r.step(0.05, k * 0.05, track, you, [rival]);
      hits += out.hits.length;
      bursts += out.bursts.length;
    }
    expect(hits).toBeGreaterThan(0);
    expect(bursts).toBeGreaterThan(0);
    expect(r.frame(1, track, you, [rival]).patches.length).toBeGreaterThan(0);
    expect(r.loadout.xp.fire).toBeGreaterThan(1e6 + FIREBALL.DAMAGE);
  });

  it('the flamethrower burns those in its cone, who keep burning from rank 2', () => {
    const r = run('fire', { flame: 2 });
    const you = racer(100, 0);
    const rival = racer(110, 1);
    r.fire(1, 0, you, [rival]);
    const out = r.step(0.1, 0.1, track, you, [rival]);
    expect(out.hits.length).toBe(2);
    expect(r.frame(0.1, track, you, [rival]).flame).not.toBeNull();
    expect(r.frame(0.1, track, you, [rival]).burning).toHaveLength(1);
    const later = r.step(0.1, 2.8, track, you, [rival]);
    expect(later.hits).toHaveLength(1);
  });

  it('the blaze makes rams bite, pushes from rank 2, and ends in a nova at rank 3', () => {
    const r = run('fire', { blaze: 3 });
    const you = racer(100, 0);
    expect(r.ram(0, 10, 0)).toBe(10);
    r.fire(2, 0, you, []);
    expect(r.ram(0, 10, 0.1)).toBe(BLAZE.FLAT + 10 * BLAZE.ram(3));
    expect(r.ram(0, 10, 0.2)).toBe(0);
    expect(r.step(0.1, 0.3, track, you, []).thrust).toBeGreaterThan(0);
    expect(r.frame(0.3, track, you, []).blaze).not.toBeNull();
    const end = r.step(0.1, BLAZE.last(3) + 0.1, track, you, [racer(105, 0)]);
    expect(end.hits).toEqual([{ i: 0, damage: BLAZE.NOVA.DAMAGE }]);
    expect(end.bursts).toHaveLength(1);
  });

  it('the rail goes through everyone in line; the prism fans', () => {
    const r = run('laser', { rail: 3 });
    const you = racer(100, 0);
    const hit = r.fire(0, 0, you, [racer(150, 1), racer(250, -1), racer(150, 8)]);
    expect(hit?.hits.map((h) => h.i)).toEqual([0, 1]);
    r.energy = ENERGY.MAX;
    const fan = r.fire(1, 0, you, [racer(200, 0)]);
    expect(fan?.hits).toHaveLength(1);
    expect(r.frame(0.01, track, you, [racer(200, 0)]).zaps.length).toBe(4);
  });

  it('the drone circles and lasers the nearest ahead on its beat', () => {
    const r = run('laser');
    const you = racer(100, 0);
    const rival = racer(140, 0);
    r.fire(2, 0, you, [rival]);
    expect(r.frame(0, track, you, [rival]).drone).not.toBeNull();
    expect(r.step(0.1, 0.5, track, you, [rival]).hits).toHaveLength(0);
    const out = r.step(0.1, 1, track, you, [rival]);
    expect(out.hits).toHaveLength(1);
    const f = r.frame(1, track, you, [rival]);
    expect(f.zaps[0].drone).toBe(true);
    expect(f.zaps[0].a).toEqual(f.drone);
  });

  it('switches school, and resets', () => {
    const r = run('laser');
    r.switchSchool();
    expect(r.loadout.school).toBe('electric');
    r.fire(2, 0, racer(0, 0), []);
    r.reset();
    expect(r.energy).toBe(ENERGY.MAX);
    expect(r.activeUntil('ring')).toBe(-99);
    expect(r.activeUntil('bolt')).toBe(-99);
  });
});
