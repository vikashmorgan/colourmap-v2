import { describe, expect, it } from 'vitest';
import { insideSolid, MARS_TOWERS, type MarsSolid, marsCitySolids, pushOut } from './mars-city';
import { MOST_PAD, mapOf, SolidMap } from './solid-map';
import { FIGHTER_RADIUS, MARS_GROUND, newBattle, radiusOf, type Vec3 } from './space';

const G = -320;
const solids = marsCitySolids(G);
const map = new SolidMap(solids);

/** The plain way: every solid in the list, one after another. */
const allPushes = (list: MarsSolid[], p: Vec3, pad: number) => {
  const out: Vec3[] = [];
  let here = p;
  for (const s of list) {
    const to = pushOut(s, here, pad);
    if (to) {
      out.push(to);
      here = to;
    }
  }
  return out;
};

/** Places close to solids, inside and just out of them, and some in the open. */
const spots: Vec3[] = solids.flatMap((s, i): Vec3[] => {
  const [x, y, z, r] =
    s.kind === 'box'
      ? [s.min[0], (s.min[1] + s.max[1]) / 2, (s.min[2] + s.max[2]) / 2, 0]
      : s.kind === 'column'
        ? [s.x, (s.y0 + s.y1) / 2, s.z, s.r]
        : [...s.pos, s.r];
  const a = i * 2.4;
  return [2, 11, 60].map((off) => [x + Math.cos(a) * (r + off), y, z + Math.sin(a) * (r + off)]);
});

describe('the city by squares', () => {
  it('finds what the whole list would, everywhere', () => {
    for (const pad of [0, 14, MOST_PAD])
      for (const p of spots)
        expect(map.at(p, pad)).toBe(solids.find((s) => insideSolid(s, p, pad)) ?? null);
  });

  it('pushes a ship out exactly as the whole list would, one solid after another', () => {
    let pushed = 0;
    for (const p of spots) {
      const got = [...map.pushes(p, FIGHTER_RADIUS)];
      expect(got).toEqual(allPushes(solids, p, FIGHTER_RADIUS));
      pushed += got.length;
    }
    expect(pushed).toBeGreaterThan(300);
  });

  it('goes on from the same place in the list when a push lands on another square', () => {
    // Out of the wide box into a ball far over its edge; the ball before it in the list is passed.
    const row: MarsSolid[] = [
      { kind: 'ball', pos: [-210, 0, 0], r: 30, tag: 'before' },
      { kind: 'box', min: [-200, -500, -500], max: [900, 500, 500], tag: 'wide' },
      { kind: 'ball', pos: [-215, 0, 0], r: 30, tag: 'after' },
    ];
    const p: Vec3 = [-100, 0, 0];
    const got = [...new SolidMap(row).pushes(p, 4)];
    expect(got).toHaveLength(2);
    expect(got).toEqual(allPushes(row, p, 4));
  });

  it('sees a tower on the line ahead, and nothing on a clear line', () => {
    const t = MARS_TOWERS[0];
    expect(map.ahead([t.x - 120, G + 100, t.z], [1, 0, 0], 140, 10)?.tag).toBe(t.kind);
    expect(map.ahead([0, 2000, 0], [1, 0, 0], 140, 10)).toBeNull();
  });

  it('asks about few solids at a time, however many the city has', () => {
    const { city } = newBattle(3, { place: 'mars' });
    expect(city.length).toBeGreaterThan(2000);
    let asked = 0;
    const seen = new SolidMap(
      city.map(
        (s) =>
          new Proxy(s, {
            get(o, k) {
              if (k === 'kind') asked++;
              return Reflect.get(o, k);
            },
          }),
      ),
    );
    asked = 0;
    const crowd = MARS_TOWERS.map((t): Vec3 => [t.x, MARS_GROUND + 60, t.z - t.hz - 30]);
    for (const p of crowd) seen.at(p, 14);
    expect(asked / crowd.length).toBeLessThan(city.length / 20);
  });

  it('makes a list its map only once, and no ship is wider than it allows for', () => {
    expect(mapOf(solids)).toBe(mapOf(solids));
    for (const kind of ['bigsputnik', 'sputnik', 'manta'] as const)
      expect(radiusOf(kind)).toBeLessThan(MOST_PAD);
  });
});

it('knows how high things reach over a place', () => {
  const map = new SolidMap([
    { kind: 'box', min: [0, 0, 0], max: [10, 40, 10], tag: 'a' },
    { kind: 'column', x: 5, z: 5, r: 2, y0: 0, y1: 90, tag: 'b' },
    { kind: 'ball', pos: [100, 20, 0], r: 8, tag: 'c' },
  ]);
  expect(map.top(1, 1)).toBe(40);
  expect(map.top(5, 5)).toBe(90);
  expect(map.top(100, 3)).toBe(28);
  expect(map.top(13, 5)).toBe(Number.NEGATIVE_INFINITY);
  expect(map.top(13, 5, 4)).toBe(40);
});
