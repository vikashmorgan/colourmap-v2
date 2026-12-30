import { describe, expect, it } from 'vitest';
import {
  armOut,
  CHARGE,
  type Charge,
  chargeOf,
  FLINCH,
  FREEZE,
  flinch,
  flowOf,
  GUNS,
  HUSH,
  KEEPS,
  newCharge,
  newFists,
  PUNCHES,
  pressFire,
  punching,
  SPARKS,
  stepCharge,
  stepFists,
  throwPunch,
  WEIGHT,
} from './combat';

const DT = 1 / 60;

describe('taking a hit', () => {
  it('throws a body back at once and has it straight again in under half a second', () => {
    expect(flinch(0)).toBe(0);
    expect(flinch(FLINCH.back)).toBeCloseTo(1, 5);
    expect(flinch(0.25)).toBeLessThan(0.6);
    expect(flinch(FLINCH.straight)).toBe(0);
    expect(flinch(9)).toBe(0);
  });
});

describe('your fists', () => {
  const press = (times: number) => {
    const f = newFists();
    const landed: string[] = [];
    let left = times;
    for (let t = 0; t < 3; t += DT) {
      if (left > 0 && !f.asked) {
        throwPunch(f, 1);
        left--;
      }
      const p = stepFists(f, DT);
      if (p) landed.push(p.id);
      if (!punching(f) && f.asked) throwPunch(f, 1);
    }
    return landed;
  };

  it('goes jab, cross, hook, and round again', () => {
    expect(press(4)).toEqual(['jab', 'cross', 'hook', 'jab']);
  });

  it('begins again with the jab after a pause', () => {
    const f = newFists();
    throwPunch(f, null);
    while (punching(f)) stepFists(f, DT);
    expect(f.next).toBe(1);
    for (let t = 0; t < KEEPS + 0.05; t += DT) stepFists(f, DT);
    expect(f.next).toBe(0);
  });

  it('lands each punch once, with the arm all the way out', () => {
    for (const p of PUNCHES) {
      expect(armOut(p, p.lands)).toBeCloseTo(1, 5);
      expect(armOut(p, p.lands * 0.4)).toBeLessThan(0);
      expect(armOut(p, p.lasts)).toBeCloseTo(0, 5);
    }
  });

  it('has the hook hit hardest', () => {
    const [jab, cross, hook] = PUNCHES;
    expect(hook.damage).toBeGreaterThan(cross.damage);
    expect(hook.shoves).toBeGreaterThan(jab.shoves * 3);
  });
});

describe('your guns', () => {
  it('gives the laser more to say than the pistol, a little at a time', () => {
    const each = (g: (typeof GUNS)['laser']) => g.damage / g.again;
    expect(each(GUNS.laser)).toBeGreaterThan(each(GUNS.pistol));
    expect(GUNS.laser.damage).toBeLessThan(GUNS.pistol.damage / 2);
    // Three lines of it tear as much as one shot of the pistol.
    expect(GUNS.laser.tears * 3).toBeGreaterThanOrEqual(GUNS.pistol.tears);
  });

  it('keeps sparks few', () => {
    expect(SPARKS.hit).toBeLessThan(8);
    expect(SPARKS.broke).toBeLessThan(16);
  });
});

describe('holding Fire', () => {
  const hold = (c: Charge, time: number) => {
    for (let t = 0; t < time; t += DT) {
      stepCharge(c, true, DT);
      // The gun gives what is owed at once.
      if (c.owes === 'tap') c.owes = null;
    }
  };

  it('owes a quick shot at once, however short the tap', () => {
    const c = newCharge();
    pressFire(c);
    stepCharge(c, false, DT);
    expect(c.owes).toBe('tap');
    expect(chargeOf(c)).toBe(0);
  });

  it('owes the big ray once it is full and you let go, and nothing before that', () => {
    const c = newCharge();
    hold(c, CHARGE.full / 2);
    expect(chargeOf(c)).toBeGreaterThan(0);
    expect(chargeOf(c)).toBeLessThan(1);
    stepCharge(c, false, DT);
    expect(c.owes).toBeNull();
    hold(c, CHARGE.full + 0.1);
    expect(chargeOf(c)).toBe(1);
    expect(c.owes).toBeNull();
    stepCharge(c, false, DT);
    expect(c.owes).toBe('big');
    expect(chargeOf(c)).toBe(0);
  });

  it('gathers nothing while the first shot is still to come', () => {
    const c = newCharge();
    for (let i = 0; i < 100; i++) stepCharge(c, true, DT);
    expect(c.held).toBe(0);
    expect(c.owes).toBe('tap');
  });
});

describe('Fire that is never let go', () => {
  it('sends the big ray by itself with somebody under the cross, and gathers again', () => {
    const c = newCharge();
    const step = (time: number, on: boolean) => {
      for (let t = 0; t < time; t += DT) {
        stepCharge(c, true, DT, on);
        if (c.owes === 'tap') c.owes = null;
      }
    };
    step(3, false);
    expect(chargeOf(c)).toBe(1);
    expect(c.owes).toBeNull();
    step(CHARGE.waits + 0.1, true);
    expect(c.owes).toBe('big');
    expect(chargeOf(c)).toBe(0);
    c.owes = null;
    step(CHARGE.full + 0.1, false);
    expect(chargeOf(c)).toBe(1);
  });
});

describe('the weight of a hit', () => {
  it('all but stops the world, then lets it go slowly, then as before', () => {
    expect(flowOf(WEIGHT)).toBe(FREEZE.pace);
    expect(flowOf(HUSH.time)).toBe(HUSH.pace);
    expect(flowOf(0)).toBe(1);
  });
});
