import { describe, expect, it } from 'vitest';
import { newBike, STILL, stepBike } from './bike-ride';
import {
  COUNT,
  follow,
  LINE,
  LONG,
  MARKS,
  newRace,
  onLine,
  POND,
  type RaceEvent,
  START_S,
  stepRace,
  tuned,
  wayOn,
  yourStart,
} from './gang-race';
import type { Tune } from './rebel-shop';

const FLAT = { floor: () => 0, hold: (p: [number, number]) => p };

/** Rides it as somebody would who steers for the line; `gas` how hard. */
function rides(gas: number, tune: Tune = 'steady', boosts = false, most = 400) {
  const race = newRace();
  const { at, yaw } = yourStart();
  const b = newBike(FLAT, at, yaw, tuned(tune));
  const events: RaceEvent[] = [];
  let worst = 0;
  while (!race.over && race.t < most) {
    const { side } = wayOn(race, b.pos, b.yaw);
    const pad = race.t < 0 ? STILL : { x: Math.max(-1, Math.min(1, side * 2.4)), y: gas };
    if (
      boosts &&
      Math.abs(side) < 0.12 &&
      Math.abs(onLine(race.you.s + 90).bend) < 0.003 &&
      b.rest === 0 &&
      b.boost === 0
    )
      b.boost = b.feel.boost.time;
    stepBike(b, FLAT, pad, 1 / 30);
    events.push(...stepRace(race, b.pos, 1 / 30));
    if (race.t > 5) worst = Math.max(worst, follow(race.you.s, b.pos).far);
  }
  return { race, events, worst };
}

describe('the line', () => {
  it('leaves the town, comes by the station, the camp and the lake, and is home again', () => {
    const [a, b] = [LINE[0].at, LINE[LINE.length - 1].at];
    expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeLessThan(5);
    expect(LONG).toBeGreaterThan(3500);
    expect(LONG).toBeLessThan(5500);
    expect(MARKS.map((m) => m.s)).toEqual([...MARKS.map((m) => m.s)].sort((p, q) => p - q));
  });
  it('goes all the way round the water, and never into it', () => {
    let round = 0;
    let last: number | null = null;
    for (const { at } of LINE) {
      const [dx, dz] = [at[0] - POND.x, at[1] - POND.z];
      expect(Math.hypot(dx, dz)).toBeGreaterThan(POND.r + 15);
      if (Math.hypot(dx, dz) > POND.round + 12) continue;
      const a = Math.atan2(dx, dz);
      if (last !== null) round += Math.atan2(Math.sin(a - last), Math.cos(a - last));
      last = a;
    }
    expect(Math.abs(round)).toBeGreaterThan(Math.PI * 2);
  });
  it('has no bend a bike could not take', () => {
    const { cruise, turn } = tuned('steady');
    for (const { bend } of LINE) expect(Math.abs(bend) * cruise).toBeLessThan(turn * 0.85);
  });
});

describe('the race', () => {
  it('counts down, and nobody moves before the start', () => {
    const race = newRace();
    const { at } = yourStart();
    const seen: RaceEvent[] = [];
    for (let t = 0; t < COUNT - 0.05; t += 0.05) seen.push(...stepRace(race, at, 0.05));
    expect(seen).toEqual([
      { type: 'count', n: 3 },
      { type: 'count', n: 2 },
      { type: 'count', n: 1 },
    ]);
    expect(race.rivals.every((r) => r.speed === 0 && r.s <= START_S)).toBe(true);
    for (let i = 0; i < 4; i++) seen.push(...stepRace(race, at, 0.05));
    expect(seen.at(-1)).toEqual({ type: 'go' });
  });
  it('takes about two minutes, tells the places on the way, and ends once', () => {
    const { race, events, worst } = rides(1);
    expect(race.over).toBe(true);
    expect(race.t).toBeGreaterThan(75);
    expect(race.t).toBeLessThan(150);
    expect(worst).toBeLessThan(30);
    const marks = events.flatMap((e) => (e.type === 'mark' ? [e.id] : []));
    expect(marks).toEqual(['station', 'camp', 'lake']);
    expect(events.filter((e) => e.type === 'home')).toHaveLength(1);
    expect(stepRace(race, [0, 0], 1)).toEqual([]);
  });
  it('is won by whoever uses the boost, whatever the mechanic did', () => {
    expect(rides(1, 'fast', true).race.place).toBe(1);
    expect(rides(1, 'steady', true).race.place).toBe(1);
  });
  it('is not won by whoever dawdles, but they stay in sight and he comes home', () => {
    const { race } = rides(0.72);
    expect(race.over).toBe(true);
    expect(race.place).toBeGreaterThan(2);
  });
  it('keeps them near you all the way', () => {
    const { race } = rides(1);
    for (const r of race.rivals) expect(Math.abs(r.s - race.you.s)).toBeLessThan(420);
  });
  it('opens them up when you leave them behind: out of reach you stay in sight', () => {
    const race = newRace();
    race.t = 0;
    // You ride the line itself, faster than any of them cares to.
    for (let s = START_S; s < 3600; s += 68 / 30) stepRace(race, onLine(s).at, 1 / 30);
    expect(race.place).toBe(1);
    for (const r of race.rivals) expect(race.you.s - r.s).toBeLessThan(420);
  });
  it('with fewer riders on a phone, places count only those', () => {
    expect(newRace(true).rivals).toHaveLength(3);
  });
});

describe('where you are on it', () => {
  it('cannot be cut short: the other side of the lake does not count', () => {
    const lake = MARKS[2].s;
    const across = onLine(lake + 260).at;
    expect(follow(lake, across).s).toBeLessThan(lake + 100);
  });
  it('stays where it was while you are astray, and shows you the way back', () => {
    const { at, yaw } = onLine(1000);
    const off: [number, number] = [at[0] + Math.cos(yaw) * 200, at[1] - Math.sin(yaw) * 200];
    expect(follow(1000, off).s).toBe(1000);
    const race = newRace();
    race.you.s = 1000;
    // It lies to the right of whoever is left of it.
    expect(wayOn(race, off, yaw).side).toBeGreaterThan(0.8);
  });
});
