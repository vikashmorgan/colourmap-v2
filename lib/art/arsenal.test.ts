import { describe, expect, it } from 'vitest';

import {
  ARM,
  ARMS,
  BOMB,
  bumpDamage,
  cloudPuff,
  EMPTY_ARSENAL,
  fire,
  grabs,
  grant,
  hurt,
  inCloud,
  LASER,
  laserHit,
  nextArm,
  ORB,
  orbGives,
  orbsBetween,
  ROLL,
  rivalFires,
  rollAt,
  rollSymbol,
  sharkTarget,
} from '@/lib/art/arsenal';

describe('the arsenal (2026-12-06: "each attack power has its own symbol")', () => {
  it('has five powers, each named, coloured, with its ammo per grab', () => {
    expect(ARMS).toEqual(['laser', 'shot', 'bomb', 'shark', 'smoke', 'shield']);
    expect(ARM.laser.grab).toBe(5);
    expect(ARM.shield.name).toBe('Force shield');
    for (const a of ARMS) expect(ARM[a].max).toBeGreaterThanOrEqual(ARM[a].grab);
  });

  it('counts the ammo ("5 lasers left"), up to its most', () => {
    let a = grant(EMPTY_ARSENAL, 'laser');
    expect(a.ammo.laser).toBe(5);
    expect(a.pick).toBe('laser');
    a = grant(grant(a, 'laser'), 'laser');
    expect(a.ammo.laser).toBe(ARM.laser.max);
    a = grant(a, 'shot');
    expect(a.pick).toBe('laser');
  });

  it('fires the picked power, cools down, and moves on once it runs out', () => {
    let a = grant(grant(EMPTY_ARSENAL, 'shield'), 'shot');
    expect(a.pick).toBe('shield');
    const f1 = fire(a, 10)!;
    expect(f1.arm).toBe('shield');
    expect(f1.a.ammo.shield).toBe(1);
    expect(fire(f1.a, 10.1)).toBeNull();
    const f2 = fire(f1.a, 11)!;
    expect(f2.a.ammo.shield).toBe(0);
    expect(f2.a.pick).toBe('shot');
    a = f2.a;
    for (let i = 0; i < 3; i++) a = fire(a, 20 + i)!.a;
    expect(a.pick).toBeNull();
    expect(fire(a, 30)).toBeNull();
  });

  it('switches between the powers held', () => {
    const a = grant(grant(grant(EMPTY_ARSENAL, 'laser'), 'smoke'), 'shark');
    expect(nextArm(a).pick).toBe('shark');
    expect(nextArm(nextArm(a)).pick).toBe('smoke');
    expect(nextArm(nextArm(nextArm(a))).pick).toBe('laser');
    expect(nextArm(EMPTY_ARSENAL).pick).toBeNull();
  });
});

describe('the fire orbs ("you have to grab the fire dots to get the powers")', () => {
  it('stand along the road at one of three places across, none in a gap', () => {
    const orbs = orbsBetween(0, 5000, (s) => s > 1000 && s < 1100);
    expect(orbs.length).toBeGreaterThan(7);
    for (const o of orbs) {
      expect([-ORB.ACROSS, 0, ORB.ACROSS]).toContain(o.u);
      expect(o.s > 1000 && o.s < 1100).toBe(false);
    }
    expect(new Set(orbs.map((o) => o.u)).size).toBe(3);
    expect(orbsBetween(2000, 3000).every((o) => o.s >= 2000 && o.s <= 3000)).toBe(true);
  });

  it('are grabbed by driving through them', () => {
    const o = { k: 1, s: 500, u: 5 };
    expect(grabs(o, 501, 4)).toBe(true);
    expect(grabs(o, 501, 0)).toBe(false);
    expect(grabs(o, 510, 5)).toBe(false);
  });

  it('give every power, the same each time for the same orb', () => {
    const got = new Set<string>();
    for (let k = 0; k < 200; k++) got.add(orbGives(k, 0));
    expect(got).toEqual(new Set(ARMS));
    expect(orbGives(17, 2)).toBe(orbGives(17, 2));
  });
});

describe('the roller ("a casino roller that rolls and clicks: laser unlocked")', () => {
  it('spins, slowing, clicking past its symbols, and lands on what you won', () => {
    expect(rollAt(0).pos).toBe(0);
    expect(rollAt(ROLL.SPIN).done).toBe(true);
    expect(rollAt(ROLL.SPIN).clicks).toBe(ROLL.PASS);
    const early = rollAt(0.2).pos;
    const late = rollAt(ROLL.SPIN - 0.2).pos - rollAt(ROLL.SPIN - 0.4).pos;
    expect(early).toBeGreaterThan(late);
    for (const arm of ARMS) expect(rollSymbol(ROLL.PASS, arm)).toBe(arm);
    expect(rollSymbol(ROLL.PASS - 1, 'shot')).toBe('laser');
  });
});

describe('the hits ("lower their life bars until they explode")', () => {
  it('lasers the nearest racer in line ahead, not one behind or aside', () => {
    expect(
      laserHit([
        { ds: 80, du: 1 },
        { ds: 40, du: 0.5 },
      ]),
    ).toBe(1);
    expect(laserHit([{ ds: -20, du: 0 }])).toBe(-1);
    expect(laserHit([{ ds: 40, du: 8 }])).toBe(-1);
    expect(laserHit([{ ds: LASER.REACH + 10, du: 0 }])).toBe(-1);
  });

  it('sends the shark after the nearest racer ahead', () => {
    expect(
      sharkTarget([
        { ds: 300, du: 5 },
        { ds: 120, du: -6 },
        { ds: -10, du: 0 },
      ]),
    ).toBe(1);
    expect(sharkTarget([{ ds: -50, du: 0 }])).toBe(-1);
  });

  it('takes life, never below nothing; a hard bump hurts, a brush does not', () => {
    expect(hurt(30, 45)).toBe(0);
    expect(hurt(100, 20)).toBe(80);
    expect(bumpDamage(2)).toBe(0);
    expect(bumpDamage(10)).toBeGreaterThan(10);
  });

  it('lets a rival behind you and lined up fire back now and then', () => {
    expect(rivalFires(-60, 1, 0.01)).toBe(true);
    expect(rivalFires(-60, 1, 0.9)).toBe(false);
    expect(rivalFires(30, 0, 0.01)).toBe(false);
    expect(rivalFires(-60, 8, 0.01)).toBe(false);
  });
});

describe('the smoke bomb ("a smoke bomb like the orange smoke bubbles from the pyres")', () => {
  it('bursts into a cloud that billows out, hangs, cools and is gone', () => {
    expect(ARM.bomb.name).toBe('Smoke bomb');
    expect(inCloud(2, 3)).toBe(true);
    expect(inCloud(BOMB.R + 1, 0)).toBe(false);
    const early = cloudPuff(3, 0.3);
    const late = cloudPuff(3, BOMB.CLOUD * 0.6);
    expect(early).not.toBeNull();
    expect(late).not.toBeNull();
    expect(early!.heat).toBeGreaterThan(late!.heat);
    expect(cloudPuff(3, BOMB.CLOUD + 0.1)).toBeNull();
    for (let j = 0; j < BOMB.PUFFS; j++) {
      const q = cloudPuff(j, 2);
      if (q) expect(Math.hypot(q.a, q.c)).toBeLessThan(BOMB.R + 1);
    }
  });

  it('slows you less than the rivals it was thrown at', () => {
    expect(BOMB.YOU_SLOW).toBeLessThan(BOMB.SLOW);
  });
});
