import { describe, expect, it } from 'vitest';
import {
  type Land,
  LIFE,
  newRide,
  type Ride,
  type RideEvent,
  rollOnFoot,
  STILL,
  startOn,
  stepRide,
  stepsOut,
  takeEvents,
  type Vec2,
} from './lizard-ride';
import {
  AT_YOU,
  BLOW,
  DOWN_TIME,
  floor,
  offLine,
  PISTOL,
  POUNCE,
  RAIDER_BITE,
  type RaiderKind,
  UP_AGAIN,
} from './raiders';

const LAND: Land = { floor: () => 0, hold: (p) => p };
const DT = 1 / 60;

/** You on foot at the origin facing +z, and nobody else but these. */
function meet(...foes: [RaiderKind, Vec2][]): Ride {
  const r = newRide(LAND, [0, 0], 0, () => 0.5, true);
  startOn(r, 'foot', [0, 0], 0, LAND);
  r.wild = [];
  r.wait = Number.POSITIVE_INFINITY;
  r.den = Number.POSITIVE_INFINITY;
  for (const [kind, at] of foes) stepsOut(r, LAND, kind, at);
  return r;
}
/** Runs until `when`, or for so long; what happened on the way. */
function run(r: Ride, s: number, when: () => boolean = () => false, pad = STILL) {
  const seen: RideEvent[] = [];
  for (let t = 0; t < s && !when(); t += DT) {
    stepRide(r, LAND, pad, DT);
    seen.push(...takeEvents(r));
  }
  return seen;
}

describe('a Scavenger with a bat', () => {
  it('walks up to you, and his blow lands if you stand there', () => {
    const r = meet(['scavenger', [0, 12]]);
    const [c] = r.crabs;
    expect(c.state).toBe('run');
    run(r, 8, () => c.raider?.act === 'blow');
    expect(r.life).toBe(LIFE);
    run(r, BLOW.scavenger.time);
    expect(r.life).toBe(LIFE - RAIDER_BITE.scavenger);
  });

  it('hits only air when you roll', () => {
    const r = meet(['scavenger', [0, 3]]);
    const [c] = r.crabs;
    run(r, 8, () => c.raider?.act === 'blow' && c.since > BLOW.scavenger.time * 0.35);
    expect(rollOnFoot(r, { x: 1, y: 0, fire: false })).toBe(true);
    run(r, BLOW.scavenger.time * 0.5);
    expect(r.life).toBe(LIFE);
  });

  it('waits his turn: never more than two swing at once', () => {
    const r = meet(
      ['scavenger', [0, 6]],
      ['scavenger', [6, 2]],
      ['scavenger', [-6, 2]],
      ['scavenger', [0, -6]],
    );
    let most = 0;
    run(r, 12, () => {
      most = Math.max(most, r.crabs.filter((c) => c.raider?.act === 'blow').length);
      return false;
    });
    expect(most).toBeGreaterThan(0);
    expect(most).toBeLessThanOrEqual(AT_YOU);
  });

  it('falls when he is shot, lies there, and is gone', () => {
    const r = meet(['scavenger', [0, 14]]);
    const [c] = r.crabs;
    run(r, 10, () => c.state === 'pop', { ...STILL, fire: true });
    expect(c.state).toBe('pop');
    run(r, DOWN_TIME * 0.8);
    expect(r.crabs).toHaveLength(1);
    run(r, DOWN_TIME * 0.4);
    expect(r.crabs).toHaveLength(0);
  });
});

describe('the one with the gun', () => {
  const aims = (r: Ride) => run(r, 6, () => r.crabs[0].raider?.act === 'aim');

  it('shows his line first, then shoots whoever stands still', () => {
    const r = meet(['gunner', [0, 13]]);
    expect(aims(r).some((e) => e.type === 'raider' && e.what === 'aim')).toBe(true);
    const seen = run(r, PISTOL.aim + 0.05);
    expect(seen.some((e) => e.type === 'raider' && e.what === 'shot')).toBe(true);
    expect(r.life).toBe(LIFE - RAIDER_BITE.gunner);
  });

  it('misses if you step aside once the line stands still', () => {
    const r = meet(['gunner', [0, 13]]);
    aims(r);
    run(r, PISTOL.aim * PISTOL.follow + 0.02);
    r.you.pos = [1.4, 0];
    const seen = run(r, PISTOL.aim);
    expect(seen.some((e) => e.type === 'raider' && e.what === 'miss')).toBe(true);
    expect(r.life).toBe(LIFE);
  });

  it('keeps his distance', () => {
    const r = meet(['gunner', [0, 4]]);
    run(r, 5);
    expect(Math.hypot(...r.crabs[0].pos)).toBeGreaterThan(PISTOL.near - 1.5);
  });
});

describe('Treads', () => {
  it('leaps from afar, and comes down where you were', () => {
    const r = meet(['treads', [0, 14]]);
    const [c] = r.crabs;
    if (c.raider) c.raider.leap = 0;
    run(r, 3, () => c.raider?.act === 'pounce');
    expect(c.raider?.act).toBe('pounce');
    let high = 0;
    r.you.pos = [9, 0];
    const seen = run(r, POUNCE.wind + POUNCE.fly + 0.1, () => {
      high = Math.max(high, c.y);
      return false;
    });
    expect(high).toBeGreaterThan(POUNCE.high * 0.9);
    expect(seen.some((e) => e.type === 'raider' && e.what === 'slam')).toBe(true);
    expect(r.life).toBe(LIFE);
  });

  it('lies there after your kick, and gets up again', () => {
    const r = meet(['treads', [0, 3]]);
    const [c] = r.crabs;
    floor(c);
    run(r, UP_AGAIN * 0.9);
    expect(c.raider?.act).toBe('floored');
    expect(r.life).toBe(LIFE);
    run(r, UP_AGAIN * 0.2);
    expect(c.raider?.act).not.toBe('floored');
  });
});

it('a line reaches only what is before the gun', () => {
  expect(offLine([0, 0], [0, 5], [2, 9])).toBeCloseTo(2);
  expect(offLine([0, 0], [0, 5], [0, -3])).toBe(Number.POSITIVE_INFINITY);
});
