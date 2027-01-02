import { describe, expect, it } from 'vitest';
import { ROOMS, STARTERS } from './sky-company';
import {
  atFamily,
  atTable,
  atWall,
  BIG,
  backFrom,
  besideFamily,
  COMES_IN,
  closedAt,
  DOMES,
  deepest,
  facing,
  familyAt,
  fromAbove,
  GARDEN,
  hungIn,
  inFrontOf,
  MUSIC,
  placeOf,
  roofEye,
  roomAt,
  SIZE,
  seed,
  solids,
  tableAt,
  underRoof,
  viewFrom,
  WAYS,
  workAt,
} from './sky-compound';

const far = (a: readonly number[], b: readonly number[]) =>
  Math.hypot(...a.map((v, i) => v - b[i]));

describe('the plan', () => {
  it('has a room for each part of the company, none in another', () => {
    expect(DOMES).toHaveLength(ROOMS.length);
    DOMES.forEach((a, i) => {
      DOMES.slice(i + 1).forEach((b) => {
        expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(a.r + b.r + 1);
      });
    });
  });
  it('joins the five in a loop, and each to the centre', () => {
    for (let i = 1; i < 6; i++) expect(WAYS.filter((w) => w.includes(i))).toHaveLength(3);
    expect(WAYS.filter((w) => w.includes(0))).toHaveLength(5);
  });
  it('can be walked from any room to those it is joined to, and not out of it', () => {
    for (const [a, b] of WAYS)
      for (let k = 0; k <= 1; k += 0.05) {
        const [p, q] = [DOMES[a], DOMES[b]];
        const [x, z] = [(p.x + (q.x - p.x) * k) * SIZE, (p.z + (q.z - p.z) * k) * SIZE];
        expect(closedAt(x, z)).toBe(false);
        expect(underRoof(x, z)).toBeGreaterThan(2 * SIZE);
      }
    expect(closedAt(0, 9 * SIZE)).toBe(true);
    expect(closedAt(200, 0)).toBe(true);
  });
  it('lets you in on free ground, in the overview', () => {
    const { x, z } = COMES_IN;
    expect(roomAt(x, z)).toBe(0);
    expect(closedAt(x, z)).toBe(false);
    for (const [a, b, r] of solids()) expect(Math.hypot(a - x, b - z)).toBeGreaterThan(r + 0.5);
    expect(roomAt(200, 0)).toBeNull();
  });
  it('keeps the camera inside', () => {
    expect(backFrom(0, 0, 0, 1, 50)).toBeLessThan(DOMES[0].r * SIZE);
    expect(backFrom(0, 0, 0, 1, 3)).toBe(3);
  });
});

describe('a room', () => {
  it('has all it shows inside its walls', () => {
    DOMES.forEach((d, nr) => {
      const inside = ([x, z]: readonly number[]) => Math.hypot(x - d.x, z - d.z);
      for (const wide of [0.46, 1.78])
        for (const s of [atTable(nr, wide), atWall(nr, 0, wide)])
          expect(inside([s.at[0], s.at[2]])).toBeLessThan(d.r - 0.5);
      for (const view of ['table', 'wall', 'team'] as const)
        for (const i of [0, 1]) expect(inside(workAt(nr, i, view).at)).toBeLessThan(d.r - 0.5);
      for (const { zone, row } of hungIn(nr, STARTERS)) {
        const { at } = placeOf(nr, zone, row, 0);
        expect(inside([at[0], at[2]])).toBeLessThan(d.r);
      }
      expect(inside(tableAt(nr))).toBeLessThan(d.r - 1);
    });
  });
  it('shows two cards of a column and moves the rest up', () => {
    expect(placeOf(1, 0, 0, 0).seen).toBe(1);
    expect(placeOf(1, 0, 5, 0).seen).toBe(0);
    expect(placeOf(1, 0, 5, 4).seen).toBe(1);
    expect(placeOf(1, 0, 0, 3).seen).toBe(0);
    expect([0, 2, 5, 30].map(deepest)).toEqual([0, 0, 3, 7]);
  });
  it('counts to the right as you look at the wall', () => {
    const d = DOMES[2];
    const [l, r] = [inFrontOf(2, -0.5, 4), inFrontOf(2, 0.5, 4)];
    // To the right of the way you look.
    const right = ([x, z]: readonly number[]) =>
      (x - d.x) * -Math.cos(d.out) + (z - d.z) * Math.sin(d.out);
    expect(right(r)).toBeGreaterThan(right(l));
  });
  it('has one part of the wall before you upright, and nearly all of it lying down', () => {
    expect([0, 1, 2, 3].map((z) => facing(z, 0.46))).toEqual([0, 1, 2, 3]);
    expect([0, 3].map((z) => facing(z, 1.78))).toEqual([0.5, 2.5]);
  });
  it('has room for your eyes between you and its work', () => {
    for (const nr of DOMES.keys()) expect(far(viewFrom(nr), tableAt(nr))).toBeGreaterThan(3);
  });
});

describe('the big dome', () => {
  const d = DOMES[BIG];
  const inside = ([x, z]: readonly number[]) => Math.hypot(x - d.x, z - d.z);
  it('is the largest, with eight families side by side round you', () => {
    for (const o of DOMES) if (o !== d) expect(o.r).toBeLessThan(d.r);
    for (let i = 0; i < 8; i++) {
      const { at } = familyAt(i);
      expect(inside(at) + 1.6).toBeLessThan(d.r);
      expect(far(at, familyAt((i + 1) % 8).at)).toBeGreaterThan(3 * GARDEN.big);
      for (const side of [0, 1]) expect(inside(besideFamily(i, side).at)).toBeLessThan(d.r - 0.5);
    }
  });
  it('has the one you look at in the middle of a phone, and right of the words on a wide screen', () => {
    for (let i = 0; i < 8; i++)
      for (const wide of [0.46, 1.78]) {
        const { at, look } = atFamily(i, wide);
        const [x, z] = familyAt(i).at;
        const a = [look[0] - at[0], look[2] - at[2]];
        const b = [x - at[0], z - at[2]];
        // How far to the right of the middle of the picture, in radians.
        const right = Math.asin(
          (a[0] * b[1] - a[1] * b[0]) / (Math.hypot(...a) * Math.hypot(...b)),
        );
        if (wide < 1) expect(Math.abs(right)).toBeLessThan(0.01);
        else expect(right).toBeGreaterThan(0.15);
      }
  });
});

describe('the music room beside the loop', () => {
  it('touches no other dome, and you cannot walk into it from the rooms', () => {
    for (const d of DOMES)
      expect(Math.hypot(d.x - MUSIC.x, d.z - MUSIC.z)).toBeGreaterThan(d.r + MUSIC.r + 1);
    expect(roomAt(MUSIC.x * SIZE, MUSIC.z * SIZE)).toBeNull();
    expect(closedAt(MUSIC.x * SIZE, MUSIC.z * SIZE)).toBe(true);
  });
});

describe('from above', () => {
  it('has the whole plan in the picture, upright or not', () => {
    for (const wide of [0.46, 1, 1.78]) {
      const s = fromAbove(wide);
      const high = far(s.at, s.look);
      const half = Math.tan(((wide < 1 ? s.fov * 1.45 : s.fov) * Math.PI) / 360) * high;
      for (const d of [...DOMES, MUSIC]) expect(Math.abs(d.x) + d.r).toBeLessThan(half * wide);
    }
  });
  it('opens like a flower, one light for each card, on its own roof', () => {
    const lights = Array.from({ length: 20 }, (_, i) => seed(4, i));
    const d = DOMES[4];
    lights.forEach((a, i) => {
      expect(Math.hypot(a[0] - d.x, a[2] - d.z)).toBeLessThan(roofEye(4).r);
      for (const b of lights.slice(i + 1)) expect(far(a, b)).toBeGreaterThan(0.5);
    });
  });
});
