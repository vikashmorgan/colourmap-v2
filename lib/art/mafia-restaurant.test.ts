import { describe, expect, it } from 'vitest';
import {
  atDoor,
  BITE,
  backFrom,
  COMES_IN,
  COUNTER,
  closedAt,
  DOOR,
  FORKED,
  forkAt,
  HALL,
  HIS,
  KITCHEN,
  noteAt,
  PLATE,
  REACH,
  radioAt,
  SEAT,
  SHOTS,
  SIZE,
  solids,
  TABLES,
} from './mafia-restaurant';
import { stepWalker, TownMap, type Walker } from './town-walk';

const map = () => {
  const m = new TownMap(REACH, () => 0, closedAt);
  for (const s of solids()) m.stand(...s);
  return m;
};

describe('walking in the restaurant', () => {
  it('keeps you out of the walls, the recess and from behind the counter', () => {
    const at = (x: number, z: number) => closedAt(x * SIZE, z * SIZE);
    expect(at(HALL.half, 0)).toBe(true);
    expect(at(0, HALL.to)).toBe(true);
    expect(at(0, HALL.from)).toBe(true);
    expect(at(COUNTER.x + 0.5, 0)).toBe(true);
    expect(at(0, 0)).toBe(false);
  });

  it('begins on free ground at the door, looking down the room to the Boss', () => {
    expect(map().free(COMES_IN.x, COMES_IN.z)).toBe(true);
    expect(atDoor([COMES_IN.x, COMES_IN.z])).toBe(false);
    const way = Math.atan2(HIS.x * SIZE - COMES_IN.x, HIS.z * SIZE - COMES_IN.z);
    expect(Math.cos(way - COMES_IN.yaw)).toBeGreaterThan(0.98);
  });

  it('has a way to his table, to the counter and to the door', () => {
    const m = map();
    const step = 0.3;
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
      Math.min(...been.map((p) => Math.hypot(p[0] - x * SIZE, p[1] - z * SIZE))) / SIZE;
    expect(near(HIS.x, HIS.z + HIS.r + 0.3)).toBeLessThan(0.9);
    expect(near(COUNTER.x, 0)).toBeLessThan(1.5);
    expect(been.some((p) => atDoor(p))).toBe(true);
  });

  it('never walks through a table', () => {
    const t = TABLES[3];
    const m = map();
    const w: Walker = { pos: [t.x * SIZE, (t.z + 2) * SIZE], yaw: Math.PI, speed: 0 };
    for (let i = 0; i < 150; i++) {
      stepWalker(w, { x: 0, y: 1, run: false }, m, 1 / 30);
      const d = Math.hypot(w.pos[0] - t.x * SIZE, w.pos[1] - t.z * SIZE);
      expect(d).toBeGreaterThan(t.r * SIZE);
    }
  });

  it('knows the door', () => {
    expect(atDoor([DOOR.x * SIZE, (HALL.to - 0.8) * SIZE])).toBe(true);
    expect(atDoor([0, 0])).toBe(false);
  });

  it('hears the radio best at the kitchen door', () => {
    expect(radioAt(HALL.half * SIZE, KITCHEN.z * SIZE)).toBe(1);
    const seat = radioAt(SEAT.at[0] * SIZE, SEAT.at[2] * SIZE);
    const door = radioAt(COMES_IN.x, COMES_IN.z);
    expect(seat).toBeGreaterThan(door);
    expect(door).toBeGreaterThan(0);
  });

  it('stops the camera before a wall', () => {
    expect(backFrom(0, 0, 0, 1, 5)).toBe(5);
    expect(backFrom(0, (HALL.to - 1) * SIZE, 0, 1, 9)).toBeLessThan(SIZE);
    expect(backFrom(0, (HALL.to - 0.2) * SIZE, 0, 1, 9)).toBe(0.8);
  });
});

describe('at his table', () => {
  it('sets you across from the Boss, your plate before you on the cloth', () => {
    expect(SEAT.at[2]).toBeGreaterThan(HIS.z + HIS.r);
    expect(Math.hypot(PLATE[0] - HIS.x, PLATE[2] - HIS.z)).toBeLessThan(HIS.r);
    expect(PLATE[2]).toBeGreaterThan(HIS.z);
  });

  it('takes the fork down, winds, and brings it to your mouth without a jump', () => {
    const { down, wind } = BITE;
    expect(forkAt(0)).toEqual({ from: 0, to: 1, k: 0, wound: 0 });
    expect(forkAt(down + wind / 2)).toMatchObject({ from: 1, to: 1 });
    expect(forkAt(down + wind / 2).wound).toBeCloseTo(0.5);
    expect(forkAt(FORKED)).toEqual({ from: 1, to: 2, k: 1, wound: 1 });
    let last = 0;
    for (let t = 0; t <= FORKED; t += 0.05) {
      const f = forkAt(t);
      const at = f.from + (f.to - f.from) * f.k;
      expect(at - last).toBeGreaterThanOrEqual(0);
      expect(at - last).toBeLessThan(0.2);
      last = at;
    }
  });

  it('has a bookkeeper who writes line after line, looks up, and never jumps', () => {
    expect(noteAt(0)).toEqual({ along: 0, line: 0, off: 0, up: 0 });
    let last = noteAt(0);
    let writes = 0;
    let looks = 0;
    for (let t = 0; t < 60; t += 0.05) {
      const n = noteAt(t);
      for (const k of ['along', 'line', 'off', 'up'] as const) {
        expect(n[k]).toBeGreaterThanOrEqual(0);
        expect(n[k]).toBeLessThanOrEqual(1);
        expect(Math.abs(n[k] - last[k])).toBeLessThan(0.2);
      }
      // He only looks up with the pencil off the page.
      if (n.up > 0.1) expect(n.off).toBeGreaterThan(0);
      if (n.off === 0) writes++;
      if (n.up > 0.9) looks++;
      last = n;
    }
    expect(writes).toBeGreaterThan(looks * 4);
    expect(looks).toBeGreaterThan(0);
  });

  it('takes every photograph from inside the room', () => {
    for (const s of SHOTS)
      for (const [x, y, z] of [s.at, s.to]) {
        expect(Math.abs(x)).toBeLessThan(HALL.half);
        expect(y).toBeLessThan(HALL.high);
        expect(z).toBeGreaterThan(HALL.from);
        expect(z).toBeLessThan(HALL.to);
      }
  });
});
