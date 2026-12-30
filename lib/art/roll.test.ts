import { describe, expect, it } from 'vitest';
import type { OnFoot } from './on-foot';
import {
  curlOf,
  dropRoll,
  lowOf,
  ROLL,
  SLIDE,
  slideOf,
  sliding,
  startRoll,
  startSlide,
  stepRoll,
  wayOf,
} from './roll';

const DT = 1 / 60;
/** Rolls to the end, and gives how far it went and which way. */
const all = (who: OnFoot, pad: { x: number; y: number }) => {
  expect(startRoll(who, pad)).toBe(true);
  let far = 0;
  let turn = 0;
  for (let i = 0; i < 200 && who.roll; i++) {
    const now = stepRoll(who, DT);
    far += (now?.speed ?? 0) * DT;
    turn = now?.turn ?? turn;
  }
  return { far, turn };
};

describe('which way he rolls', () => {
  it.each([
    [{ x: 0, y: 0 }, 'ahead'],
    [{ x: 0.1, y: -0.2 }, 'ahead'],
    [{ x: 0, y: 1 }, 'ahead'],
    [{ x: 0, y: -1 }, 'back'],
    [{ x: -1, y: 0 }, 'left'],
    [{ x: 1, y: 0 }, 'right'],
    [{ x: 1, y: 1 }, 'right'],
    [{ x: -0.3, y: 0.9 }, 'ahead'],
  ])('%o goes %s', (pad, way) => {
    expect(wayOf(pad)).toBe(way);
  });
});

describe('the roll', () => {
  it.each([
    [{ x: 0, y: 0 }, 0],
    [{ x: 0, y: -1 }, Math.PI],
    [{ x: -1, y: 0 }, Math.PI / 2],
    [{ x: 1, y: 0 }, -Math.PI / 2],
  ])('goes its length that way, and then he stands: %o', (pad, turn) => {
    const who: OnFoot = { speed: 0 };
    const went = all(who, pad);
    expect(went.far).toBeCloseTo(ROLL.far, 1);
    expect(went.turn).toBe(turn);
    expect(who.roll).toBeNull();
    expect(who.speed).toBe(0);
  });

  it('keeps the pace of a sprint going forward, and ends it going any other way', () => {
    const ahead: OnFoot = { speed: 11, going: 9 };
    expect(all(ahead, { x: 0, y: 1 }).far).toBeGreaterThan(11 * ROLL.time * 0.95);
    expect(ahead).toMatchObject({ speed: 11, going: 9 });
    const back: OnFoot = { speed: 11, going: 9 };
    all(back, { x: 0, y: -1 });
    expect(back).toMatchObject({ speed: 0, going: 0 });
  });

  it('is not cut short by another, and needs a moment on his feet after it', () => {
    const who: OnFoot = { speed: 0 };
    startRoll(who, { x: 0, y: 1 });
    stepRoll(who, DT);
    expect(startRoll(who, { x: 1, y: 0 })).toBe(false);
    expect(who.roll?.way).toBe('ahead');
    while (who.roll) stepRoll(who, DT);
    expect(startRoll(who, { x: 1, y: 0 })).toBe(false);
    for (let t = 0; t <= ROLL.rest + DT; t += DT) expect(stepRoll(who, DT)).toBeNull();
    expect(startRoll(who, { x: 1, y: 0 })).toBe(true);
    dropRoll(who);
    expect(stepRoll(who, DT)).toBeNull();
  });

  it('starts and ends upright and uncurled, and is curled up while he is upside down', () => {
    expect(curlOf({ way: 'left', t: 0 })).toEqual({ round: 0, tuck: 0 });
    expect(curlOf({ way: 'left', t: 1 })).toEqual({ round: 1, tuck: 0 });
    let was = 0;
    for (let t = 0; t <= 1; t += 0.02) {
      const { round, tuck } = curlOf({ way: 'back', t });
      expect(round).toBeGreaterThanOrEqual(was);
      if (round > 0.25 && round < 0.75) expect(tuck).toBeGreaterThan(0.95);
      was = round;
    }
  });
});

describe('the slide', () => {
  it('needs you running, and your feet under you', () => {
    expect(startSlide({ speed: 2 }, 0)).toBe(false);
    expect(startSlide({ speed: 6, rested: 0 }, 0)).toBe(false);
    const who: OnFoot = { speed: 6 };
    expect(startSlide(who, 1)).toBe(true);
    expect(slideOf(who)?.slide).toBe(1);
    expect(startSlide(who, 1)).toBe(false);
  });

  it('goes its length, fast at first, and comes out of it at the pace you had', () => {
    const who: OnFoot = { speed: 5 };
    startSlide(who, 0);
    const pace: number[] = [];
    while (sliding(who)) pace.push(stepRoll(who, DT)?.speed ?? 0);
    expect(pace.length * DT).toBeCloseTo(SLIDE.time, 1);
    expect(pace.reduce((a, b) => a + b * DT, 0)).toBeGreaterThan(SLIDE.far - 0.1);
    expect(pace[0]).toBeGreaterThan(10);
    expect(pace.at(-1)).toBeCloseTo(5);
  });

  it('takes him down, along, and up again', () => {
    expect(lowOf({ t: 0 })).toBe(0);
    expect(lowOf({ t: 0.5 })).toBe(1);
    expect(lowOf({ t: 1 })).toBe(0);
  });

  it('is no slide when he only rolls', () => {
    const who: OnFoot = { speed: 6 };
    startRoll(who, { x: 0, y: 1 });
    expect(slideOf(who)).toBeNull();
  });
});
