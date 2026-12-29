import { describe, expect, it } from 'vitest';
import type { Vec2 } from './small-follow';
import { gaitOf } from './small-gaits';
import { type Comer, newPlay, PLAY, type Play, scared, stepPlay } from './small-play';

const SPOT = { at: [100, 50] as Vec2, yaw: 0.7 };
const FAR: Comer = { pos: [100, 900], speed: 0 };
const seeded = () => {
  let i = 7;
  return () => {
    i = (i * 16807) % 2147483647;
    return i / 2147483647;
  };
};
const make = () => {
  const rand = seeded();
  const play = newPlay(SPOT, ['waddle', 'monkey', 'hop'].map(gaitOf), rand);
  const run = (secs: number, you: Comer | ((t: number) => Comer), each?: (p: Play) => void) => {
    for (let t = 0; t < secs; t += 1 / 30) {
      stepPlay(play, typeof you === 'function' ? you(t) : you, 1 / 30, rand);
      each?.(play);
    }
  };
  return { play, run };
};
/** How far off the middle of the road. */
const aside = ([x, z]: Vec2) =>
  Math.abs((x - SPOT.at[0]) * Math.cos(SPOT.yaw) - (z - SPOT.at[1]) * Math.sin(SPOT.yaw));

describe('the little ones on the road', () => {
  it('gather what lies about into a heap, toss some of it, kick it over and begin again', () => {
    const { play, run } = make();
    const did = new Set<string>();
    let [full, over, high] = [0, 0, 0];
    let was = 0;
    run(150, FAR, (p) => {
      for (const k of p.kids) did.add(k.does);
      const n = p.things.filter((t) => t.heaped).length;
      if (n === p.things.length && was < n) full++;
      if (n === 0 && was === p.things.length) over++;
      was = n;
      for (const t of p.things) if (t.by !== null) high = Math.max(high, t.up);
      // Nobody has what another has.
      const held = p.kids.map((k) => k.thing).filter((t) => t !== null);
      expect(new Set(held).size).toBe(held.length);
    });
    expect(did).toEqual(new Set(['look', 'fetch', 'pick', 'toss', 'carry']));
    expect(full).toBeGreaterThan(1);
    expect(over).toBeGreaterThan(0);
    expect(high).toBeGreaterThan(0.3);
    for (const t of play.things) expect(aside(t.pos)).toBeLessThan(20);
  });

  it('are off the road before you are there, however fast you come', () => {
    for (const speed of [4, 20, 45]) {
      const { play, run } = make();
      run(9, FAR);
      const start = 200;
      const at = (t: number): Comer => {
        const d = speed * t - start;
        return {
          pos: [SPOT.at[0] + Math.sin(SPOT.yaw) * d, SPOT.at[1] + Math.cos(SPOT.yaw) * d],
          speed,
        };
      };
      run((start - 7) / speed, at);
      for (const k of play.kids) expect(aside(k.pal.pos), `${speed} m/s`).toBeGreaterThan(3.6);
    }
  });

  it('take what they hold along, and come back with it when you are gone', () => {
    const { play, run } = make();
    let t = 0;
    while (!play.kids.some((k) => k.does === 'carry') && t++ < 60) run(0.2, FAR);
    const i = play.kids.findIndex((k) => k.does === 'carry');
    const had = play.kids[i].thing;
    const you: Comer = { pos: [...SPOT.at], speed: 0 };
    run(5, you);
    expect(play.kids.map((k) => k.does)).toEqual(['hide', 'hide', 'hide']);
    expect(play.kids[i].thing).toBe(had);
    expect(play.things[had ?? 0].pos).toEqual(play.kids[i].pal.pos);
    // As long as you stand there they stay away, and look at you.
    run(6, you);
    expect(play.kids.every((k) => k.does === 'hide')).toBe(true);
    run(PLAY.calm + 12, FAR);
    expect(play.kids.some((k) => k.does !== 'hide')).toBe(true);
    expect(play.things[had ?? 0].by === i && play.kids[i].does === 'hide').toBe(false);
  });

  it('are scared sooner of somebody fast', () => {
    const you = { pos: [100, 90] as Vec2, speed: 0 };
    expect(scared(SPOT, you)).toBe(false);
    expect(scared(SPOT, { ...you, speed: 30 })).toBe(true);
  });
});
