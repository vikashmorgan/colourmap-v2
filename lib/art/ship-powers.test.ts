import { describe, expect, it } from 'vitest';

import {
  blazeRam,
  boltChain,
  canRaise,
  droneTarget,
  ENERGY,
  gainXp,
  inFlame,
  inRing,
  jagged,
  LEVELS,
  levelOf,
  levelProgress,
  nextSchool,
  POWER,
  POWERS,
  parseLoadout,
  pointsLeft,
  powerAt,
  prismHits,
  railHits,
  raise,
  ready,
  regen,
  SCHOOL,
  SCHOOLS,
  START_LOADOUT,
  shockTargets,
} from './ship-powers';

describe('the schools (2026-12-17: electricity, fire, "maybe the third category will be lasers")', () => {
  it('has three schools of three powers, one on each key', () => {
    expect(SCHOOLS).toEqual(['electric', 'fire', 'laser']);
    for (const s of SCHOOLS) {
      expect(SCHOOL[s].powers).toHaveLength(3);
      SCHOOL[s].powers.forEach((p, slot) => {
        expect(POWER[p].school).toBe(s);
        expect(POWER[p].slot).toBe(slot);
        expect(powerAt(s, slot as 0 | 1 | 2)).toBe(p);
      });
    }
    expect(POWERS).toHaveLength(9);
  });

  it('cycles the schools', () => {
    expect(nextSchool('electric')).toBe('fire');
    expect(nextSchool('fire')).toBe('laser');
    expect(nextSchool('laser')).toBe('electric');
  });
});

describe('energy', () => {
  it('refills up to full', () => {
    expect(regen(0, 1)).toBe(ENERGY.REGEN);
    expect(regen(98, 1)).toBe(ENERGY.MAX);
  });

  it('fires only with the energy and once cooled down', () => {
    expect(ready('bolt', 100, -99, 0)).toBe(true);
    expect(ready('bolt', POWER.bolt.cost - 1, -99, 0)).toBe(false);
    expect(ready('bolt', 100, 0, POWER.bolt.cooldown / 2)).toBe(false);
  });
});

describe('mastery and the tree', () => {
  it('levels from XP, with progress to the next', () => {
    expect(levelOf(0)).toBe(1);
    expect(levelOf(299)).toBe(1);
    expect(levelOf(300)).toBe(2);
    expect(levelOf(1e6)).toBe(LEVELS.length);
    expect(levelProgress(550)).toEqual({ k: 0.5, next: 800 });
    expect(levelProgress(1e6)).toEqual({ k: 1, next: null });
  });

  it('opens rank 1 of every power, and buys rank 2 and 3 with points from levels', () => {
    let l = START_LOADOUT;
    expect(pointsLeft(l, 'fire')).toBe(0);
    expect(canRaise(l, 'fireball')).toBe(false);
    expect(raise(l, 'fireball')).toBe(l);
    l = gainXp(l, 'fire', 800);
    expect(pointsLeft(l, 'fire')).toBe(2);
    expect(pointsLeft(l, 'electric')).toBe(0);
    l = raise(raise(l, 'fireball'), 'fireball');
    expect(l.ranks.fireball).toBe(3);
    expect(pointsLeft(l, 'fire')).toBe(0);
    expect(canRaise(gainXp(l, 'fire', 1e6), 'fireball')).toBe(false);
  });

  it('ignores no XP', () => {
    expect(gainXp(START_LOADOUT, 'laser', 0)).toBe(START_LOADOUT);
  });

  it('reads a kept loadout, falling back on anything wrong', () => {
    expect(parseLoadout(null)).toEqual(START_LOADOUT);
    expect(parseLoadout('not json')).toEqual(START_LOADOUT);
    const kept = parseLoadout(
      JSON.stringify({
        school: 'fire',
        ranks: { flame: 2, bolt: 7 },
        xp: { fire: 400, laser: -3 },
      }),
    );
    expect(kept.school).toBe('fire');
    expect(kept.ranks.flame).toBe(2);
    expect(kept.ranks.bolt).toBe(1);
    expect(kept.xp).toEqual({ electric: 0, fire: 400, laser: 0 });
    // Ranks past the points earned drop back.
    const cheat = parseLoadout(JSON.stringify({ school: 'nope', ranks: { rail: 3 }, xp: {} }));
    expect(cheat.school).toBe('electric');
    expect(cheat.ranks.rail).toBe(1);
  });
});

describe('what they hit', () => {
  const t = (ds: number, du: number) => ({ ds, du });

  it('the bolt strikes the nearest ahead, then jumps on by rank', () => {
    const racers = [t(80, 1), t(30, -2), t(55, 4), t(-20, 0), t(300, 0)];
    expect(boltChain(racers, 1)).toEqual([1]);
    expect(boltChain(racers, 2)).toEqual([1, 2]);
    expect(boltChain(racers, 3)).toEqual([1, 2, 0]);
    expect(boltChain([t(-5, 0)], 3)).toEqual([]);
    // Nobody within reach of the last: the chain stops.
    expect(boltChain([t(10, 0), t(200, 0)], 3)).toEqual([0]);
  });

  it('the side shock reaches beside you: the nearest at rank 1, all from rank 2', () => {
    const racers = [t(2, 8), t(-3, -6), t(30, 0), t(0, 13)];
    expect(shockTargets(racers, 1)).toEqual([1]);
    expect(shockTargets(racers, 2)).toEqual([1, 0]);
    expect(shockTargets(racers, 3)).toEqual([1, 0, 3]);
  });

  it('the ring and the flame cone', () => {
    expect(inRing(t(6, 5), 1)).toBe(false);
    expect(inRing(t(6, 5), 2)).toBe(true);
    expect(inFlame(t(10, 2), 1)).toBe(true);
    expect(inFlame(t(10, 6), 1)).toBe(false);
    expect(inFlame(t(10, 6), 3)).toBe(true);
    expect(inFlame(t(-2, 0), 3)).toBe(false);
    expect(inFlame(t(30, 0), 1)).toBe(false);
  });

  it('the rail passes through everyone in line; the prism fans out', () => {
    expect(railHits([t(20, 1), t(200, -2), t(20, 5), t(400, 0)])).toEqual([0, 1]);
    expect(prismHits([t(100, 5), t(50, 0)], 1)).toEqual([-1, 1, 0]);
    expect(prismHits([], 2)).toHaveLength(5);
  });

  it('the drone takes the nearest ahead within reach', () => {
    expect(droneTarget([t(100, 0), t(40, 3), t(-10, 0)])).toBe(1);
    expect(droneTarget([t(500, 0)])).toBe(-1);
  });

  it('a ram while ablaze bites harder by rank', () => {
    expect(blazeRam(10, 1)).toBe(50);
    expect(blazeRam(10, 3)).toBe(60);
  });

  it('a jagged line runs end to end in n pieces', () => {
    const a = { x: 0, y: 0, z: 0 };
    const b = { x: 10, y: 0, z: 0 };
    const pts = jagged(a, b, 5, 1, () => 0.9);
    expect(pts).toHaveLength(6);
    expect(pts[0]).toBe(a);
    expect(pts[5]).toBe(b);
    expect(pts[2].y).not.toBe(0);
  });
});
