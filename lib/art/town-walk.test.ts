import { describe, expect, it } from 'vitest';
import { ROLL, startRoll } from './roll';
import { GIRTH, NEAREST, RUN, stepWalker, TownMap, WALK, type Walker } from './town-walk';

const flat = () => 0;
/** A wall as two triangles: from (x, z0) to (x, z1), from height `low` to `high`. */
const wall = (x: number, z0: number, z1: number, low: number, high: number) => ({
  p: [x, low, z0, x, low, z1, x, high, z1, x, high, z0],
  index: [0, 1, 2, 0, 2, 3],
});
const mapWith = (...walls: ReturnType<typeof wall>[]) => {
  const map = new TownMap(40, flat);
  for (const w of walls) map.read(w.p, w.index);
  return map;
};
const you = (o: Partial<Walker> = {}): Walker => ({
  pos: [0, 0],
  yaw: Math.PI / 2,
  speed: 0,
  ...o,
});
const walk = (w: Walker, map: TownMap, secs: number, pad = { x: 0, y: 1, run: false }) => {
  for (let t = 0; t < secs; t += 1 / 60) stepWalker(w, pad, map, 1 / 60);
};

describe('what is solid', () => {
  it('reads a wall off its triangles, all along it', () => {
    const map = mapWith(wall(5, -10, 10, 0, 4));
    for (let z = -9; z <= 9; z += 0.5) expect(map.free(5, z)).toBe(false);
    expect(map.free(5 - GIRTH - 0.9, 0)).toBe(true);
    expect(map.free(5, 12)).toBe(true);
  });

  it('lets you step over what is low and under what is high', () => {
    const map = mapWith(wall(5, -10, 10, 0, 0.4), wall(8, -10, 10, 3.2, 5));
    expect(map.free(5, 0)).toBe(true);
    expect(map.free(8, 0)).toBe(true);
    // But a camera over your head minds the high one.
    expect(map.open(8, 0)).toBe(false);
    expect(map.open(5, 0)).toBe(true);
  });

  it('measures from the ground, wherever that is', () => {
    const map = new TownMap(40, () => 4);
    const w = wall(5, -10, 10, 0, 4.3);
    map.read(w.p, w.index);
    expect(map.free(5, 0)).toBe(true);
  });

  it('reads only the triangles asked for, so it can be done a little at a time', () => {
    const map = new TownMap(40, flat);
    const [one, two] = [wall(5, -10, 10, 0, 4), wall(15, -10, 10, 0, 4)];
    const p = [...one.p, ...two.p];
    const index = [...one.index, ...two.index.map((i) => i + 4)];
    map.read(p, index, 0, 2);
    expect([map.free(5, 0), map.free(15, 0)]).toEqual([false, true]);
    map.read(p, index, 2, 4);
    expect([map.free(5, 0), map.free(15, 0)]).toEqual([false, false]);
  });

  it('keeps you out of the water and on the map', () => {
    const map = new TownMap(40, flat, (x) => x > 10);
    expect(map.free(11, 0)).toBe(false);
    expect(map.free(9, 0)).toBe(true);
    expect(map.free(0, 39.8)).toBe(false);
    expect(map.free(0, 300)).toBe(false);
  });

  it('takes round things, and finds the nearest free ground', () => {
    const map = mapWith();
    map.stand(0, 0, 3);
    expect(map.free(0, 0)).toBe(false);
    const at = map.nearest(0, 0);
    expect(at && map.free(...at)).toBe(true);
    expect(at && Math.hypot(...at)).toBeLessThan(5);
    map.stand(0, 0, 12);
    expect(map.nearest(0, 0, 4)).toBeNull();
  });

  it('brings the camera in before a wall, never closer than your back', () => {
    const map = mapWith(wall(-5, -10, 10, 0, 6));
    expect(map.clear(0, 0, -1, 0, 8)).toBeGreaterThan(3);
    expect(map.clear(0, 0, -1, 0, 8)).toBeLessThan(5);
    expect(map.clear(-4, 0, -1, 0, 8)).toBe(NEAREST);
    expect(map.clear(0, 0, 1, 0, 8)).toBe(8);
  });
});

describe('walking', () => {
  it('walks, and works up to a sprint, sooner with the stick pushed all the way', () => {
    const w = you();
    walk(w, mapWith(), 2);
    expect(w.speed).toBeCloseTo(WALK, 1);
    expect(w.pos[0]).toBeGreaterThan(7);
    expect(w.pos[1]).toBeCloseTo(0);
    const wide = new TownMap(120, flat);
    walk(w, wide, 3);
    expect(w.speed).toBeCloseTo(RUN, 0);
    const held = you();
    walk(held, wide, 2.9, { x: 0, y: 1, run: true });
    expect(held.speed).toBeCloseTo(RUN, 0);
  });

  it('turns, and backs away slowly', () => {
    const w = you();
    walk(w, mapWith(), 0.5, { x: 1, y: 0, run: false });
    expect(w.yaw).toBeLessThan(Math.PI / 2);
    expect(w.pos).toEqual([0, 0]);
    const back = you();
    walk(back, mapWith(), 1, { x: 0, y: -1, run: true });
    expect(back.pos[0]).toBeLessThan(-2);
    expect(back.pos[0]).toBeGreaterThan(-WALK);
  });

  it('never goes through a wall, however slow the frames', () => {
    const map = mapWith(wall(6, -30, 30, 0, 4));
    const w = you({ speed: RUN });
    for (let i = 0; i < 60; i++) stepWalker(w, { x: 0, y: 1, run: true }, map, 0.25);
    expect(w.pos[0]).toBeLessThan(6);
  });

  it('slides along a wall it meets at a slant', () => {
    const map = mapWith(wall(6, -30, 30, 0, 4));
    const w = you({ yaw: Math.PI / 4 });
    walk(w, map, 4);
    expect(w.pos[0]).toBeLessThan(6);
    expect(w.pos[1]).toBeGreaterThan(9);
  });

  it('stands still against a wall it meets head on', () => {
    const map = mapWith(wall(6, -30, 30, 0, 4), wall(-1, -30, 30, 0, 0.1));
    map.stand(7, 0, 5);
    const w = you();
    walk(w, map, 3);
    expect(Math.abs(w.speed)).toBeLessThan(WALK);
    // However long you push, you never sprint on the spot.
    walk(w, map, 6);
    expect(Math.abs(w.speed)).toBeLessThan(WALK);
  });

  it('rolls to a side without turning, and no further than the wall', () => {
    const map = mapWith(wall(12, -30, 30, 0, 4));
    const w = you({ yaw: 0 });
    const pad = { x: 0, y: 0, run: false };
    expect(startRoll(w, { x: -1, y: 0 })).toBe(true);
    walk(w, map, 0.8, pad);
    expect(w.yaw).toBe(0);
    expect(w.pos[0]).toBeCloseTo(ROLL.far, 1);
    expect(w.pos[1]).toBeCloseTo(0);
    for (let i = 0; i < 4; i++) {
      walk(w, map, 0.3, pad);
      startRoll(w, { x: -1, y: 0 });
      walk(w, map, 0.8, pad);
    }
    expect(w.pos[0]).toBeGreaterThan(10);
    expect(w.pos[0]).toBeLessThan(12);
  });
});
