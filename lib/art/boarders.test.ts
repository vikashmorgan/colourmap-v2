import { describe, expect, it } from 'vitest';
import {
  type Boarding,
  CRAWL_TIME,
  FIRST_WAVE,
  HOME_WAIT,
  LEAP_TIME,
  lotOf,
  MOST,
  newBoarding,
  onHull,
  REST,
  stepBoarding,
} from './boarders';
import { MOUND_FIELD } from './mound-hunt';
import {
  type Battle,
  type BattleEvent,
  BOOST,
  DEFAULT_SETUP,
  IDLE_PAD,
  newBattle,
  PART_HP,
  type Pad,
  playerOf,
  ROLL_TIME,
  startRoll,
} from './space';

const DT = 1 / 60;

/** You alone, flying straight; only the clocks the aliens care about run. */
function flight(place: 'space' | 'mars' = 'space') {
  const b = newBattle(11, { ...DEFAULT_SETUP, place, mines: 'none' });
  b.crafts = [playerOf(b)];
  b.rocks = [];
  const s = newBoarding();
  const seen: BattleEvent[] = [];
  const run = (secs: number, pad: Pad = IDLE_PAD) => {
    for (let t = 0; t < secs; t += DT) {
      b.events = [];
      b.spin = Math.max(0, b.spin - DT);
      b.rollCool = Math.max(0, b.rollCool - DT);
      stepBoarding(b, s, pad, DT);
      seen.push(...b.events);
    }
  };
  /** Lets a lot land and settle to its work. */
  const board = () => {
    s.next = 0;
    run(LEAP_TIME + CRAWL_TIME + 1.2);
  };
  return { b, s, seen, run, board };
}
const says = (seen: BattleEvent[], what: 'leap' | 'on' | 'off') =>
  seen.filter((e) => e.type === 'boarders' && e.what === what).length;
const alive = (s: Boarding) => s.list.filter((a) => a.phase !== 'thrown').length;

describe('aliens on your ship', () => {
  it('leaves you in peace at first, then leaps and lands', () => {
    const { s, seen, run } = flight();
    run(FIRST_WAVE - 1);
    expect(s.list).toHaveLength(0);
    run(1.2);
    expect(says(seen, 'leap')).toBe(1);
    run(LEAP_TIME + 1);
    expect(onHull(s)).toHaveLength(2);
    expect(says(seen, 'on')).toBeGreaterThan(0);
  });

  it('comes in bigger lots, with a warden now and then, never more than fit', () => {
    expect(lotOf(0)).toEqual(['mason', 'mason']);
    expect(lotOf(2)[0]).toBe('warden');
    for (let i = 0; i < 20; i++) expect(lotOf(i).length).toBeLessThanOrEqual(MOST);
  });

  it('gnaws at two parts until they break, then moves on to the last', () => {
    const { b, s, seen, run, board } = flight();
    board();
    const parts = s.list.map((a) => a.part);
    expect(new Set(parts).size).toBe(2);
    const hull = playerOf(b).hp;
    run(12);
    const broke = seen.flatMap((e) => (e.type === 'part' ? [e.part] : []));
    expect(broke).toEqual(expect.arrayContaining(parts));
    expect(seen.some((e) => e.type === 'bite')).toBe(true);
    expect(playerOf(b).hp).toBeLessThan(hull);
    expect(onHull(s).every((a) => !parts.includes(a.part))).toBe(true);
  });

  it('is thrown off by a roll, and stays away a while', () => {
    const { b, s, seen, run, board } = flight();
    board();
    expect(startRoll(b, 1)).toBe(true);
    run(ROLL_TIME);
    expect(onHull(s)).toHaveLength(0);
    expect(says(seen, 'off')).toBe(1);
    run(REST[0] - 2);
    expect(alive(s)).toBe(0);
    expect(s.list).toHaveLength(0);
  });

  it('misses you when you roll as it lands', () => {
    const { b, s, seen, run } = flight();
    s.next = 0;
    run(LEAP_TIME - 0.05);
    startRoll(b, -1);
    run(0.5);
    expect(says(seen, 'on')).toBe(0);
    expect(says(seen, 'off')).toBe(1);
  });

  it('needs two rolls for a warden', () => {
    const { b, s, run, board } = flight();
    s.waves = 2;
    board();
    startRoll(b, 1);
    run(ROLL_TIME);
    expect(onHull(s).map((a) => a.kind)).toEqual(['warden']);
    run(1.5);
    expect(startRoll(b, 1)).toBe(true);
    run(ROLL_TIME);
    expect(onHull(s)).toHaveLength(0);
  });

  it('can still be shaken off with broken wings, by hard turns on boost', () => {
    const { b, s, run, board } = flight();
    board();
    b.parts.wings = 0;
    expect(startRoll(b, 1)).toBe(false);
    run(1.5, { ...IDLE_PAD, turn: 1 });
    expect(onHull(s)).toHaveLength(2);
    playerOf(b).speed = BOOST;
    run(3, { ...IDLE_PAD, turn: 1, boost: true });
    expect(onHull(s)).toHaveLength(0);
  });

  it('is swept off by a Shockwave', () => {
    const { b, s, board } = flight();
    board();
    b.events = [{ type: 'shockwave', pos: [0, 0, 0], struck: [] }];
    stepBoarding(b, s, IDLE_PAD, DT);
    expect(onHull(s)).toHaveLength(0);
  });

  it('lets go when you dock or go down, and does no harm then', () => {
    for (const change of [
      (b: Battle) => {
        b.docked = true;
      },
      (b: Battle) => {
        b.phase = 'down';
      },
    ]) {
      const { b, s, run, board } = flight();
      board();
      change(b);
      const parts = { ...b.parts };
      run(3);
      expect(s.list).toHaveLength(0);
      expect(b.parts).toEqual(parts);
    }
  });

  it('comes soon when you fly low by the mounds, up from the sand', () => {
    const { b, s, run } = flight('mars');
    playerOf(b).pos = [MOUND_FIELD.x + 100, MOUND_FIELD.y + 60, MOUND_FIELD.z];
    run(HOME_WAIT + 0.1);
    expect(s.list.length).toBeGreaterThan(0);
    for (const a of s.list) expect(a.from[1]).toBe(MOUND_FIELD.y);
    expect(b.parts.engine).toBe(PART_HP);
  });
});
