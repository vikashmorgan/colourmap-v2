import { describe, expect, it } from 'vitest';
import {
  CART,
  CASH,
  COACH,
  COACH_NAME,
  eyeOf,
  FALL,
  firstLook,
  GUARDS,
  LESSON,
  LESSON_LONG,
  momentAt,
  PALMS,
  PLANTS,
  REACH,
  ROACH,
  ROOF,
  SUN,
  turned,
  YOGI,
} from './jack-yoga';

describe("Jack's morning yoga", () => {
  it('keeps everybody and everything inside the rail', () => {
    const at = [YOGI, COACH, ROACH, ...GUARDS, CART, CASH].map((p) => [p.x, p.z]);
    for (const [x, z] of [...at, ...PLANTS, ...PALMS])
      expect(Math.hypot(x, z)).toBeLessThan(ROOF.r - 0.3);
  });

  it('is in the morning: the sun is up, and low', () => {
    const up = SUN[1] / Math.hypot(...SUN);
    expect(up).toBeGreaterThan(0.2);
    expect(up).toBeLessThan(0.7);
  });

  it('says one line at a time, each long enough to read', () => {
    LESSON.forEach((l, i) => {
      if (i) expect(l.at).toBeGreaterThan(LESSON[i - 1].at + LESSON[i - 1].long);
      expect(l.long).toBeGreaterThan(l.text.length / 16);
      expect(momentAt(l.at + 1).said).toBe(l);
    });
    expect(momentAt(0).said).toBeNull();
  });

  it('shakes him after the coach has shouted, not after his own words', () => {
    const [shout, word] = [LESSON[2], LESSON[3]];
    expect(shout.who).toBe(COACH_NAME);
    expect(momentAt(shout.at + 1.5).cross).toBe(1);
    expect(momentAt(shout.at + 1.5).shake).toBeGreaterThan(0.5);
    expect(momentAt(word.at + 2).cross).toBe(0);
    expect(momentAt(word.at + 2).shake).toBeLessThan(0.05);
  });

  it('lets him fall into his money, and stand again before it goes round', () => {
    const hit = FALL.at + FALL.down;
    expect(momentAt(FALL.at - 0.1).fall).toBe(0);
    expect(momentAt(hit - 0.2).burst).toBeLessThan(0);
    expect(momentAt(hit + 0.1)).toMatchObject({ fall: 1, shake: 0 });
    expect(momentAt(hit + 0.1).burst).toBeGreaterThan(0);
    expect(momentAt(LESSON_LONG - 0.1).fall).toBe(0);
    expect(momentAt(LESSON_LONG + 5)).toEqual(momentAt(5));
  });

  it('lets you go round and closer, but not under the roof or through him', () => {
    const l = firstLook(1.7);
    expect(turned(l, 1, 0).round).toBeCloseTo(l.round + 1);
    expect(turned(l, 0, -9).up).toBe(REACH.low);
    expect(turned(l, 0, 9).up).toBe(REACH.high);
    expect(turned(l, 0, 0, 0.01).far).toBe(REACH.near);
    expect(turned(l, 0, 0, 99).far).toBe(REACH.far);
    expect(turned({ ...l, far: 23 }, 1, 0).far).toBe(23);
    for (const look of [l, turned(l, 2, -9, 99)]) {
      expect(eyeOf(look)[1]).toBeGreaterThan(ROOF.y + ROOF.rail);
      expect(Math.hypot(...eyeOf(look).map((v, i) => v - look.at[i]))).toBeCloseTo(look.far);
    }
  });

  it('stands further off on a tall screen, to have them all in the picture', () => {
    expect(firstLook(0.5).far).toBeGreaterThan(firstLook(1.7).far);
    expect(firstLook(0.5).fov).toBeGreaterThan(firstLook(0.8).fov);
  });
});
