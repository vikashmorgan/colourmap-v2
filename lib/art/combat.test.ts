import { describe, expect, it } from 'vitest';
import {
  armOut,
  FLINCH,
  flinch,
  GUNS,
  KEEPS,
  newFists,
  PUNCHES,
  punching,
  SPARKS,
  stepFists,
  throwPunch,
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
