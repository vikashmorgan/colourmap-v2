import { describe, expect, it } from 'vitest';
import { newBike, STILL, stepBike } from './bike-ride';
import {
  ASTRAY,
  COUNT,
  campBike,
  follow,
  GROVE,
  LINE,
  LONG,
  LOOP,
  MARKS,
  nearest,
  newRace,
  onLine,
  RIVER,
  SANDS,
  START_S,
  stepRace,
  wayOn,
  yourStart,
} from './camp-race';
import { REBEL_TOWN } from './faction-towns';
import type { RaceEvent } from './gang-race';
import { DUNES } from './lizard-land';

const FLAT = { floor: () => 0, hold: (p: [number, number]) => p };

/** Rides it as somebody would who steers for the line. */
function rides(gas: number, most = 400) {
  const race = newRace();
  const { at, yaw } = yourStart();
  const b = newBike(FLAT, at, yaw, campBike());
  const events: RaceEvent[] = [];
  let worst = 0;
  let apart = 0;
  while (!race.over && race.t < most) {
    const { side } = wayOn(race, b.pos, b.yaw);
    const pad = race.t < 0 ? STILL : { x: Math.max(-1, Math.min(1, side * 2.4)), y: gas };
    stepBike(b, FLAT, pad, 1 / 30);
    events.push(...stepRace(race, b.pos, 1 / 30));
    if (race.t > 5) worst = Math.max(worst, follow(race.you.s, b.pos).far);
    for (const r of race.rivals) apart = Math.max(apart, Math.abs(r.s - race.you.s));
  }
  return { race, events, worst, apart };
}

describe('the line', () => {
  it('closes without a corner, all round the town and inside the dunes', () => {
    const [a, b] = [onLine(0), onLine(LOOP)];
    expect(Math.hypot(a.at[0] - b.at[0], a.at[1] - b.at[1])).toBeLessThan(0.1);
    let round = 0;
    LINE.forEach(({ at }, i) => {
      const to = LINE[(i + 1) % LINE.length].at;
      const way = ([x, z]: readonly number[]) => Math.atan2(x - REBEL_TOWN.x, z - REBEL_TOWN.z);
      const d = way(to) - way(at);
      round += Math.atan2(Math.sin(d), Math.cos(d));
      expect(Math.hypot(at[0] - REBEL_TOWN.x, at[1] - REBEL_TOWN.z)).toBeGreaterThan(
        REBEL_TOWN.r + 10,
      );
      expect(Math.hypot(at[0] - DUNES.x, at[1] - DUNES.z)).toBeLessThan(DUNES.r - 40);
    });
    expect(Math.abs(round)).toBeCloseTo(Math.PI * 2, 3);
  });
  it('has no bend a bike could not take', () => {
    const { cruise, turn } = campBike();
    for (const { bend } of LINE) expect(Math.abs(bend) * cruise).toBeLessThan(turn * 0.85);
  });
  it('comes to the river, the mushrooms and the magnetic sand in this order', () => {
    const all = [START_S, RIVER.from, RIVER.to, GROVE.from, GROVE.to, SANDS.from, SANDS.to, LOOP];
    expect(all).toEqual([...all].sort((a, b) => a - b));
    expect(nearest(onLine(1000).at)).toBeCloseTo(1000, -1);
  });
});

describe('the race', () => {
  it('counts down, and nobody moves before the start', () => {
    const race = newRace();
    const { at } = yourStart();
    const seen: RaceEvent[] = [];
    for (let t = 0; t < COUNT - 0.05; t += 0.05) seen.push(...stepRace(race, at, 0.05));
    expect(seen.map((e) => e.type)).toEqual(['count', 'count', 'count']);
    expect(race.rivals.every((r) => r.speed === 0 && r.s <= START_S)).toBe(true);
    for (let i = 0; i < 4; i++) seen.push(...stepRace(race, at, 0.05));
    expect(seen.at(-1)).toEqual({ type: 'go' });
  });
  it('goes round twice in about two minutes, names the places once, and ends once', () => {
    const { race, events, worst, apart } = rides(1);
    expect(race.over).toBe(true);
    expect(race.you.s).toBeGreaterThanOrEqual(LONG);
    expect(race.t).toBeGreaterThan(90);
    expect(race.t).toBeLessThan(160);
    expect(worst).toBeLessThan(30);
    expect(apart).toBeLessThan(420);
    expect(events.flatMap((e) => (e.type === 'mark' ? [e.id] : []))).toEqual(
      MARKS.map((m) => m.id),
    );
    expect(events.filter((e) => e.type === 'home')).toHaveLength(1);
    expect(stepRace(race, [0, 0], 1)).toEqual([]);
  });
  it('is not won by whoever dawdles, but he comes home', () => {
    const { race } = rides(0.7);
    expect(race.over).toBe(true);
    expect(race.place).toBeGreaterThan(2);
  });
  it('has fewer riders on a phone', () => {
    expect(newRace(true).rivals).toHaveLength(3);
  });
  it('keeps your place while you are astray, and shows you the way back', () => {
    const { at, yaw } = onLine(1000);
    const off = onLine(1000, ASTRAY * 2).at;
    expect(Math.hypot(off[0] - at[0], off[1] - at[1])).toBeCloseTo(ASTRAY * 2);
    expect(follow(1000, off).s).toBe(1000);
    const race = newRace();
    race.you.s = 1000;
    expect(wayOn(race, off, yaw).side).toBeGreaterThan(0.8);
  });
});
