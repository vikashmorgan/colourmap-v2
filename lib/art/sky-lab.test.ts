import { describe, expect, it } from 'vitest';
import {
  BENCHES,
  backFrom,
  COMES_IN,
  closedAt,
  inRoom,
  MUSHROOMS,
  NOTES,
  nearest,
  PLINTH,
  ROOM,
  SIZE,
  STANDS,
  shotOf,
  solids,
  stopOf,
  TABLE,
  THEMES,
  underRoof,
  VISITOR,
  WORKER,
} from './sky-lab';

const inGame = ([x, z]: readonly [number, number]): [number, number] => [x * SIZE, z * SIZE];

describe('the Sky Maps lab', () => {
  it('has eight themes of two colours, and six benches with a question and three ideas each', () => {
    expect(new Set(THEMES.map((t) => t.id)).size).toBe(8);
    for (const t of THEMES) for (const c of t.colours) expect(c).toMatch(/^#[0-9a-f]{6}$/);
    expect(new Set(BENCHES.map((b) => b.id)).size).toBe(6);
    for (const b of BENCHES) {
      expect(b.ask.endsWith('?')).toBe(true);
      expect(b.know && b.next).toBeTruthy();
      expect(new Set(b.ways).size).toBe(3);
    }
  });

  it('keeps everybody and everything inside, and apart from each other', () => {
    for (const s of STANDS) {
      expect(Math.hypot(s.x, s.z) + PLINTH).toBeLessThan(ROOM.r - 1);
      expect(Math.hypot(s.x, s.z) - PLINTH).toBeGreaterThan(TABLE.r + 2);
      for (const of of [WORKER, VISITOR, NOTES])
        expect(Math.hypot(...inRoom(s, of.x, of.z))).toBeLessThan(ROOM.r - 0.5);
    }
    const all = solids();
    expect(all).toHaveLength(1 + STANDS.length * 2 + MUSHROOMS.length);
    all.forEach(([x, z, r], i) => {
      for (const [x2, z2, r2] of all.slice(i + 1))
        expect(Math.hypot(x - x2, z - z2)).toBeGreaterThan(r + r2);
    });
  });

  it('turns every bench to the middle of the room', () => {
    for (const s of STANDS) {
      const [x, z] = inRoom(s, 0, 1);
      expect(Math.hypot(x, z)).toBeCloseTo(Math.hypot(s.x, s.z) - 1);
    }
  });

  it('lets you in, and not out between the ribs', () => {
    expect(closedAt(COMES_IN.x, COMES_IN.z)).toBe(false);
    expect(closedAt(ROOM.r * SIZE, 0)).toBe(true);
    for (const [x, z, r] of solids())
      expect(Math.hypot(COMES_IN.x - x, COMES_IN.z - z)).toBeGreaterThan(r + 0.5);
  });

  it('offers what you stand in front of', () => {
    STANDS.forEach((s, i) => {
      expect(nearest(inGame(inRoom(s, 0, 2)))).toBe(i);
      expect(nearest(inGame(inRoom(s, VISITOR.x, VISITOR.z)))).toBe(i);
    });
    expect(nearest([0, 2 * SIZE])).toBe('table');
    expect(nearest([COMES_IN.x, COMES_IN.z])).toBeNull();
  });

  it('opens at a bench by its name', () => {
    expect(stopOf('table')).toBe('table');
    expect(stopOf('cards')).toBe(0);
    expect(stopOf('bodies')).toBe(5);
    expect(stopOf('door')).toBeNull();
    expect(stopOf(null)).toBeNull();
  });

  it('looks at each from inside the room, straight on', () => {
    for (const stop of [...STANDS.keys(), 'table' as const]) {
      const { at, look } = shotOf(stop);
      expect(Math.hypot(at[0], at[2])).toBeLessThan(ROOM.r);
      expect(Math.hypot(at[0] - look[0], at[2] - look[2])).toBeGreaterThan(3);
    }
  });

  it('stands further back where the picture is narrow', () => {
    const far = (wide: number) => {
      const { at, look } = shotOf(0, wide);
      return Math.hypot(at[0] - look[0], at[2] - look[2]);
    };
    expect(far(1.4)).toBeGreaterThan(far(1.78) + 0.5);
    expect(far(2.2)).toBeCloseTo(far(0.46));
  });

  it('keeps the camera within the ribs and under the roof', () => {
    expect(backFrom(0, 0, 0, 1, 4)).toBe(4);
    const edge = (ROOM.r - 1.5) * SIZE;
    const back = backFrom(edge, 0, 1, 0, 6);
    expect(back).toBeLessThan(6);
    expect(edge + back).toBeLessThan(ROOM.r * SIZE);
    expect(underRoof(0, 0)).toBeLessThan(ROOM.high * SIZE);
    expect(underRoof(0, 0)).toBeGreaterThan(underRoof(ROOM.r * SIZE, 0));
  });
});
