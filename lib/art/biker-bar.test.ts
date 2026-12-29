import { describe, expect, it } from 'vitest';
import {
  atHole,
  atJuke,
  BAR,
  backFrom,
  COMES_IN,
  closedAt,
  HOLE,
  HULL,
  hullAt,
  LAMP,
  nearJuke,
  POKER,
  REACH,
  SHOTS,
  SIZE,
  SPOTS,
  shotAt,
  solids,
  underRoof,
  WALL,
} from './biker-bar';
import { stepWalker, TownMap, type Walker } from './town-walk';

const map = () => {
  const m = new TownMap(REACH, () => 0, closedAt);
  for (const s of solids()) m.stand(...s);
  return m;
};
/** Every half metre you can walk to from where you come in. */
const been = () => {
  const m = map();
  const step = 0.5;
  const seen = new Set<string>();
  const next: [number, number][] = [[COMES_IN.x, COMES_IN.z]];
  const out: [number, number][] = [];
  while (next.length) {
    const [x, z] = next.pop() as [number, number];
    const key = `${Math.round(x / step)},${Math.round(z / step)}`;
    if (seen.has(key) || !m.free(x, z)) continue;
    seen.add(key);
    out.push([x, z]);
    next.push([x + step, z], [x - step, z], [x, z + step], [x, z - step]);
  }
  return out;
};

describe('the bikers’ bar', () => {
  it('is closed at the hull, behind the bar and at the wall of photographs', () => {
    const at = (x: number, z: number) => closedAt(x * SIZE, z * SIZE);
    expect(at(0, BAR.z)).toBe(true);
    expect(at(0, HULL.to)).toBe(true);
    expect(at(-4.9, 0)).toBe(true);
    expect(at(WALL.x, 3)).toBe(true);
    expect(at(0, 3)).toBe(false);
    // In the hole you can stand where elsewhere the hull is.
    expect(at(-4.9, HOLE.z - 0.4)).toBe(false);
  });

  it('comes down from its crown to the sides', () => {
    expect(hullAt(0)).toBeCloseTo(HULL.r + HULL.y);
    expect(hullAt(5)).toBeLessThan(hullAt(2));
    expect(hullAt(99)).toBe(HULL.y);
  });
});

describe('walking in it', () => {
  it('begins on free ground, and has a way to the jukebox, the bar, the booth and out again', () => {
    const all = been();
    const near = (x: number, z: number) =>
      Math.min(...all.map((p) => Math.hypot(p[0] - x * SIZE, p[1] - z * SIZE)));
    expect(all.length).toBeGreaterThan(100);
    expect(all.some((p) => atJuke(p))).toBe(true);
    expect(all.some((p) => atHole(p))).toBe(true);
    expect(near(1.8, BAR.z + 1.1)).toBeLessThan(1);
    expect(near(SPOTS.booth[0] - 1.4, SPOTS.booth[2])).toBeLessThan(1);
    expect(near(1, 7.5)).toBeLessThan(1);
  });

  it('never walks into the cards', () => {
    const [x, , z] = SPOTS.poker;
    const m = map();
    const w: Walker = { pos: [0.6 * SIZE, z * SIZE], yaw: Math.PI / 2, speed: 0 };
    for (let i = 0; i < 200; i++) {
      stepWalker(w, { x: 0, y: 1, run: false }, m, 1 / 30);
      expect(Math.hypot(w.pos[0] - x * SIZE, w.pos[1] - z * SIZE)).toBeGreaterThan(
        POKER.seat * SIZE,
      );
    }
  });

  it('does not begin at the hole nor at the jukebox, and hears it louder from near', () => {
    const at = [COMES_IN.x, COMES_IN.z] as const;
    expect(atHole([...at])).toBe(false);
    expect(atJuke([...at])).toBe(false);
    expect(nearJuke([(SPOTS.juke[0] + 1) * SIZE, SPOTS.juke[2] * SIZE])).toBe(1);
    expect(nearJuke([4 * SIZE, 8 * SIZE])).toBeLessThan(0.2);
  });
});

describe('the camera', () => {
  it('stops before the hull', () => {
    expect(backFrom(0, 0, 0, 1, 5)).toBe(5);
    expect(backFrom(3 * SIZE, 0, 1, 0, 9)).toBeLessThan(2 * SIZE);
  });

  it('stays under the hanging bike, the card lamp and the hull', () => {
    expect(underRoof(LAMP.x * SIZE, LAMP.z * SIZE)).toBeLessThan(LAMP.y * SIZE);
    expect(underRoof(SPOTS.poker[0] * SIZE, SPOTS.poker[2] * SIZE)).toBeLessThan(2 * SIZE);
    for (const x of [0, 2, 4.3])
      expect(underRoof(x * SIZE, 7 * SIZE)).toBeLessThan(hullAt(x) * SIZE);
  });

  it('sees every picture from inside the hull', () => {
    expect(shotAt(0).nr).toBe(0);
    for (const s of SHOTS)
      for (const [x, y, z] of [s.at, s.to]) {
        expect(y).toBeLessThan(hullAt(x));
        expect(y).toBeGreaterThan(0.5);
        expect(z).toBeGreaterThan(HULL.from);
        expect(z).toBeLessThan(HULL.to);
      }
  });
});
