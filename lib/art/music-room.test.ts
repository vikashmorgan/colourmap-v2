import { describe, expect, it } from 'vitest';
import { LOOP, ORB, PARTS, SPAN } from './alien-jam';
import {
  BAND,
  backFrom,
  COMES_IN,
  chordAt,
  closedAt,
  DOOR,
  filmAt,
  GETS_UP,
  HALL,
  heightOf,
  POOL,
  SAND,
  SHELL,
  SHOTS,
  SIZE,
  STANDS,
  seat,
  solids,
  TOUCH,
  underRoof,
  whereIs,
} from './music-room';

describe('the plan of the music room', () => {
  it('is the same on both sides, with one alien on the line of the mirror', () => {
    expect(STANDS).toHaveLength(ORB);
    expect(STANDS[0].at[0]).toBeCloseTo(0);
    for (const [a, b] of [
      [1, 2],
      [3, 4],
      [5, 6],
    ]) {
      expect(STANDS[a].at[0]).toBeCloseTo(-STANDS[b].at[0]);
      expect(STANDS[a].at[1]).toBeCloseTo(STANDS[b].at[1]);
      expect(STANDS[a].yaw).toBeCloseTo(-STANDS[b].yaw);
    }
    for (const { at } of STANDS) {
      expect(Math.hypot(...at)).toBeGreaterThan(POOL + 1);
      expect(Math.hypot(...at)).toBeLessThan(HALL.r - 2);
    }
    expect(TOUCH).toHaveLength(PARTS.length);
  });

  it('has a tile of the wheel for each chord, and black in the middle', () => {
    const r = (BAND.from + BAND.to) / 2;
    const seen = LOOP.map((_, i) => {
      const a = ((i + 0.5) / LOOP.length) * Math.PI * 2;
      return chordAt(Math.sin(a) * r, -Math.cos(a) * r);
    });
    expect(seen).toEqual([...LOOP.keys()]);
    expect(chordAt(0.1, 0)).toBeNull();
    expect(chordAt(POOL, 0)).toBeNull();
    expect(heightOf(0, PARTS[0].low)).toBe(0);
    expect(heightOf(0, PARTS[0].low + SPAN * 2)).toBe(1);
  });

  it('lets you walk from the sand through the door to the middle, and nowhere through the wall', () => {
    const seen = new Set<string>();
    for (let z = COMES_IN.z; z >= 0; z -= 0.5) {
      expect(closedAt(0, z)).toBe(false);
      seen.add(whereIs(0, z));
    }
    expect([...seen]).toEqual(['sand', 'hall', 'pool', 'middle']);
    expect(closedAt(HALL.r * SIZE, 0)).toBe(true);
    expect(closedAt(0, -SHELL.r * SIZE)).toBe(true);
    expect(closedAt(DOOR.half * SIZE, SHELL.r * SIZE)).toBe(true);
    expect(closedAt(0, (SAND.to + 1) * SIZE)).toBe(true);
    expect(closedAt((SAND.half + 1) * SIZE, 28 * SIZE)).toBe(true);
    expect(closedAt(GETS_UP.x, GETS_UP.z)).toBe(false);
    for (const [x, z, r] of solids()) {
      expect(Math.hypot(x - COMES_IN.x, z - COMES_IN.z)).toBeGreaterThan(r + 1);
      // There is always a way past between them and the pool, or behind them.
      expect(r).toBeLessThan(2.2);
    }
    // The camera stays on this side of the ribs.
    expect(backFrom(GETS_UP.x, GETS_UP.z, 0, 1, 6.4)).toBeLessThan(6.4);
    expect(backFrom(COMES_IN.x, COMES_IN.z, 0, 1, 6.4)).toBe(6.4);
    // In the door it follows you, under the arch.
    expect(backFrom(0, (HALL.r - 0.5) * SIZE, 0, 1, 6.4)).toBe(6.4);
    expect(underRoof(0, HALL.r * SIZE)).toBeLessThan(DOOR.high * SIZE);
    expect(underRoof(0, 30 * SIZE)).toBeGreaterThan(20);
    expect(backFrom(0, 9, 0, -1, 6.4)).toBe(6.4);
    expect(underRoof(0, 0)).toBeGreaterThan(underRoof(HALL.r * SIZE, 0));
  });

  it('looks from inside the hall, seated and in every picture of the film', () => {
    const inside = ([x, y, z]: readonly number[]) =>
      (Math.hypot(x, z) / (HALL.r - 1)) ** 2 + (y / HALL.high) ** 2 < 1;
    for (const t of [0, 9, 31]) expect(inside(seat(t).at)).toBe(true);
    for (const s of SHOTS) expect(inside(s.at) && inside(s.to)).toBe(true);
    expect(filmAt(0).shot).toBe(SHOTS[0]);
    expect(filmAt(SHOTS[0].time + 1).shot).toBe(SHOTS[1]);
  });
});
