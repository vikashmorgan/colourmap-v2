import { describe, expect, it } from 'vitest';
import { duck, finish, newFight, PUNCHES, punch, SWINGS, stepFight } from './fist-fight';
import { DOWN_AT, goesDown, guard, hisMove, triumphs, yourMove } from './fist-moves';

const reachOf = (m: ReturnType<typeof yourMove>) =>
  m.step + Math.max(...m.stance.hands.map((h) => h[2]));

describe('your moves', () => {
  it('every punch lands farthest at the moment it counts', () => {
    for (const p of PUNCHES) {
      const f = newFight();
      f.you.act = p.id;
      const at = (s: number) => {
        f.you.s = s;
        return reachOf(yourMove(f));
      };
      expect(at(p.lands), p.id).toBeGreaterThan(at(0) + 0.1);
      expect(at(p.lands)).toBeGreaterThanOrEqual(at(p.lands * 0.6));
      expect(at(p.lands)).toBeGreaterThan(at(p.lasts));
    }
  });
  it('is low under his swing', () => {
    const f = newFight();
    duck(f);
    f.you.s = 0.2;
    expect(yourMove(f).stance.seat).toBeLessThan(guard(0).seat - 0.2);
  });
  it('draws all the way back for the big one', () => {
    const f = newFight();
    f.him.act = 'reels';
    expect(finish(f)).toBe(true);
    f.you.s = 0.42;
    expect(yourMove(f).stance.hands[1][2]).toBeLessThan(0);
    f.you.s = 0.63;
    expect(reachOf(yourMove(f))).toBeGreaterThan(1);
  });
  it('is thrown back when hit, and sits down when it is lost', () => {
    const f = newFight();
    f.you.act = 'hurt';
    expect(yourMove(f).step).toBeLessThan(-0.2);
    f.over = 'lost';
    f.you.s = 2;
    expect(yourMove(f).stance.seat).toBeLessThan(0.3);
  });
  it('holds both fists up when it is won', () => {
    for (const [, y] of triumphs(1).hands) expect(y).toBeGreaterThan(1.75);
  });
});

describe('his moves', () => {
  it('shows each swing where you can see it, and comes to you with it', () => {
    for (const swing of Object.keys(SWINGS) as (keyof typeof SWINGS)[]) {
      const f = newFight();
      Object.assign(f.him, { act: 'shows', swing, s: SWINGS[swing].shows * 0.8 });
      const shown = hisMove(f);
      expect(shown.stance.hands[1][2], swing).toBeLessThan(0);
      Object.assign(f.him, { act: 'swings', s: SWINGS[swing].comes });
      expect(reachOf(hisMove(f)), swing).toBeGreaterThan(reachOf(shown) + 0.3);
      Object.assign(f.him, { act: 'after', s: SWINGS[swing].after });
      expect(hisMove(f).step).toBeCloseTo(0);
    }
  });
  it('gives way where a punch lands, and drops his hands when he reels', () => {
    const f = newFight();
    const before = hisMove(f);
    Object.assign(f.him, { hit: 0, hard: 1 });
    expect(hisMove(f).step).toBeLessThan(before.step - 0.15);
    Object.assign(f.him, { act: 'reels', hit: 9 });
    expect(hisMove(f).stance.hands[0][1]).toBeLessThan(1.15);
  });
  it('goes down on his back and stays there', () => {
    expect(goesDown(0).tilt).toBe(0);
    expect(goesDown(DOWN_AT).tilt).toBeCloseTo(Math.PI / 2);
    expect(goesDown(8).tilt).toBeCloseTo(Math.PI / 2);
    const f = newFight();
    f.him.act = 'down';
    f.him.s = 4;
    expect(hisMove(f)).toEqual(goesDown(4));
  });
  it('a whole fight never tears him apart: no piece of him jumps', () => {
    const f = newFight();
    let was = hisMove(f);
    let most = 0;
    for (let i = 0; i < 900; i++) {
      punch(f);
      stepFight(f, 1 / 60);
      const now = hisMove(f);
      most = Math.max(most, Math.abs(now.step - was.step));
      was = now;
    }
    expect(most).toBeLessThan(0.3);
  });
});
