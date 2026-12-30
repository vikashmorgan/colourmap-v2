import { describe, expect, it } from 'vitest';

import {
  atStair,
  BAR,
  backFrom,
  COMES_IN,
  CREW,
  closedAt,
  LAMP,
  REACH,
  ROOM,
  SHOTS,
  SIZE,
  STAGE,
  STAIR,
  shotAt,
  solids,
  TABLES,
  underRoof,
  vaultAt,
} from './jazz-cellar';
import { stepWalker, TownMap, type Walker } from './town-walk';

const map = () => {
  const m = new TownMap(REACH, () => 0, closedAt);
  for (const s of solids()) m.stand(...s);
  return m;
};

describe('the room', () => {
  it('has its crown over the middle and comes down to the walls', () => {
    expect(vaultAt(0)).toBeCloseTo(ROOM.crown);
    expect(vaultAt(ROOM.half)).toBeCloseTo(ROOM.wall);
    expect(vaultAt(-99)).toBeCloseTo(ROOM.wall);
  });

  it('keeps you off the stage, out of the walls and from behind the bar', () => {
    const at = (x: number, z: number) => closedAt(x * SIZE, z * SIZE);
    expect(at(0, STAGE.z + 1)).toBe(true);
    expect(at(ROOM.half, 0)).toBe(true);
    expect(at(0, ROOM.to)).toBe(true);
    expect(at(BAR.x + 0.6, 0)).toBe(true);
    expect(at(-5.4, 1)).toBe(true);
    expect(at(0, 0.5)).toBe(false);
  });
});

describe('walking in it', () => {
  it('begins on free ground, looking at the stage', () => {
    expect(map().free(COMES_IN.x, COMES_IN.z)).toBe(true);
    const way = Math.atan2(-COMES_IN.x, STAGE.z * SIZE - COMES_IN.z);
    expect(Math.cos(way - COMES_IN.yaw)).toBeGreaterThan(0.98);
  });

  it('has a way to the band, to the bar and to the stair, round the tables', () => {
    const m = map();
    const step = 0.5;
    const key = (x: number, z: number) => `${Math.round(x / step)},${Math.round(z / step)}`;
    const seen = new Set<string>();
    const next: [number, number][] = [[COMES_IN.x, COMES_IN.z]];
    const been: [number, number][] = [];
    while (next.length) {
      const [x, z] = next.pop() as [number, number];
      if (seen.has(key(x, z)) || !m.free(x, z)) continue;
      seen.add(key(x, z));
      been.push([x, z]);
      next.push([x + step, z], [x - step, z], [x, z + step], [x, z - step]);
    }
    const near = (x: number, z: number) =>
      Math.min(...been.map((p) => Math.hypot(p[0] - x * SIZE, p[1] - z * SIZE)));
    expect(near(0, STAGE.z + STAGE.r)).toBeLessThan(2);
    expect(near(BAR.x - 1.3, 4)).toBeLessThan(1);
    expect(been.some((p) => atStair(p))).toBe(true);
  });

  it('has the Miami crew on free ground, and you go round them', () => {
    for (const c of CREW) {
      const others = solids().filter(([x, z]) => x !== c.x * SIZE || z !== c.z * SIZE);
      expect(others).toHaveLength(solids().length - 1);
      for (const [x, z, r] of others)
        expect(Math.hypot(c.x * SIZE - x, c.z * SIZE - z), c.who).toBeGreaterThan(r + 0.3);
      expect(closedAt(c.x * SIZE, c.z * SIZE), c.who).toBe(false);
      expect(map().free(c.x * SIZE, c.z * SIZE)).toBe(false);
    }
  });

  it('never walks through a table', () => {
    const m = map();
    const t = TABLES[5];
    const w: Walker = { pos: [t.x * SIZE, (t.z + 2) * SIZE], yaw: Math.PI, speed: 0 };
    for (let i = 0; i < 200; i++) {
      stepWalker(w, { x: 0, y: 1, run: false }, m, 1 / 30);
      const d = Math.hypot(w.pos[0] - t.x * SIZE, w.pos[1] - t.z * SIZE);
      expect(d).toBeGreaterThan(0.4 * SIZE);
    }
  });

  it('knows the foot of the stair', () => {
    expect(atStair([STAIR.x * SIZE, (STAIR.z - 1.8) * SIZE])).toBe(true);
    expect(atStair([0, 0])).toBe(false);
  });
});

describe('the camera', () => {
  it('stops before a wall and before the stair', () => {
    expect(backFrom(0, 0, 0, 1, 5)).toBe(5);
    expect(backFrom(0, (ROOM.to - 2) * SIZE, 0, 1, 9)).toBeLessThan(2 * SIZE);
    expect(backFrom(0, STAIR.z * SIZE, -1, 0, 9)).toBeLessThan(-STAIR.x * SIZE);
  });

  it('stays under the brick and under the lamp', () => {
    expect(underRoof(LAMP.x, LAMP.z * SIZE)).toBeLessThan(LAMP.y * SIZE);
    expect(underRoof(0, 7 * SIZE)).toBeLessThan(ROOM.crown * SIZE);
  });

  it('goes through the pictures and round again, all of them inside the room', () => {
    const all = SHOTS.reduce((s, v) => s + v.time, 0);
    expect(shotAt(0)).toMatchObject({ nr: 0, k: 0 });
    expect(shotAt(SHOTS[0].time + 0.01).nr).toBe(1);
    expect(shotAt(all + 0.01).nr).toBe(0);
    for (const s of SHOTS)
      for (const [x, y, z] of [s.at, s.to]) {
        expect(Math.abs(x)).toBeLessThan(ROOM.half);
        expect(y).toBeLessThan(vaultAt(x));
        expect(z).toBeGreaterThan(ROOM.from);
        expect(z).toBeLessThan(ROOM.to);
      }
  });
});
