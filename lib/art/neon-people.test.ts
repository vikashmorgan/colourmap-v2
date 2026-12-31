import { beforeAll, describe, expect, it } from 'vitest';
import {
  CHAINS,
  doorAt,
  doorNamed,
  NEON_START,
  OUT_OF,
  partOfStreet,
  REACH,
  shut,
  streetFrom,
  streetfolk,
} from './neon-people';
import { ENDS, FRONTS, HUNG, TOWER_FOOT } from './neon-street';
import { type Soul, soulAt } from './town-people';
import { stepWalker, TownMap } from './town-walk';

let map: TownMap;
let souls: Soul[];
beforeAll(() => {
  map = new TownMap(REACH, () => 0, shut);
  souls = streetfolk(map);
});

describe('where you can walk', () => {
  it('starts on open ground, facing up the street', () => {
    expect(map.free(...NEON_START.pos)).toBe(true);
    expect(NEON_START.yaw).toBe(0);
  });

  it('lets you come out of each door with your back to it', () => {
    for (const door of ['cellar', 'restaurant'] as const) {
      const { pos, yaw } = OUT_OF[door];
      expect(map.free(...pos)).toBe(true);
      expect(Math.sin(yaw)).toBe(-1);
      expect(doorNamed(new URL(streetFrom(door), 'http://x').searchParams.get('from') ?? '')).toBe(
        door,
      );
    }
    expect(partOfStreet(...OUT_OF.cellar.pos)).toBe('The jazz court');
  });

  it('has the restaurant door in the middle of its own house, and no door elsewhere', () => {
    const house = FRONTS.filter((f) => f.restaurant);
    expect(house).toHaveLength(1);
    expect(OUT_OF.restaurant.pos[1]).toBe((house[0].z0 + house[0].z1) / 2);
    expect(doorAt([6, 94])).toBe('restaurant');
    expect(doorAt([30, 0])).toBe('cellar');
    for (const pos of [NEON_START.pos, [-5, 94], [5.5, 84], [20, 0]] as const)
      expect(doorAt([...pos])).toBeUndefined();
    expect(doorNamed()).toBeUndefined();
    expect(doorNamed('hotel')).toBeUndefined();
  });

  it('is the street and the court, not the houses, nor past the chains', () => {
    expect(shut(0, 0)).toBe(false);
    expect(shut(20, 0)).toBe(false);
    expect(shut(20, 30)).toBe(true);
    expect(shut(-12, 0)).toBe(true);
    expect(shut(TOWER_FOOT, 0)).toBe(true);
    for (const [i, z] of CHAINS.entries()) {
      expect(shut(0, z + (i ? 1 : -1))).toBe(true);
      expect(z > ENDS[0] && z < ENDS[1]).toBe(true);
    }
  });

  it('stops you at the chains however long you run', () => {
    const w = { ...NEON_START, pos: [...NEON_START.pos] as [number, number] };
    for (let i = 0; i < 30 * 40; i++) stepWalker(w, { x: 0, y: 1, run: true }, map, 1 / 30);
    expect(w.pos[1]).toBeGreaterThan(CHAINS[1] - 3);
    expect(w.pos[1]).toBeLessThan(CHAINS[1]);
  });

  it('names each part after what hangs there', () => {
    expect(partOfStreet(20, 0)).toBe('The jazz court');
    const at = (sign: string) => HUNG.find((h) => h.sign === sign)?.at as readonly number[];
    expect(partOfStreet(0, at('oil')[2])).toBe('The oil can');
    expect(partOfStreet(0, at('saxophone')[2])).toBe('The saxophone');
    expect(partOfStreet(0, at('hand')[2])).toBe('The hand');
    expect(partOfStreet(0, at('crocodile')[2])).toBe('The crocodile');
    expect(partOfStreet(0, at('hotel')[2])).toBe('The hotel');
    // On the pavement before a counter, after the sign over it.
    expect(partOfStreet(-6, -20)).toBe('The steaming bowl');
    expect(partOfStreet(6, -19)).toBe('The jar');
  });
});

describe('who is out', () => {
  it('has people talking and people walking', () => {
    expect(souls.filter((s) => s.pace === 0).length).toBeGreaterThan(12);
    expect(souls.filter((s) => s.pace > 0)).toHaveLength(7);
  });

  it('keeps everybody on the street, wherever they are in their walk', () => {
    for (const s of souls)
      for (let t = 0; t < 200; t += 7) expect(shut(...soulAt(s, t).at)).toBe(false);
  });

  it('turns those who talk toward somebody', () => {
    const still = souls.filter((s) => s.pace === 0);
    for (const s of still) {
      const near = still.filter((o) => o !== s && Math.hypot(o.a[0] - s.a[0], o.a[1] - s.a[1]) < 4);
      expect(near.length).toBeGreaterThan(0);
      const faces = near.some(
        (o) => Math.sin(s.yaw) * (o.a[0] - s.a[0]) + Math.cos(s.yaw) * (o.a[1] - s.a[1]) > 0,
      );
      expect(faces).toBe(true);
    }
  });
});
