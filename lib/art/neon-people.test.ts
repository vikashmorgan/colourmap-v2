import { beforeAll, describe, expect, it } from 'vitest';
import {
  atArch,
  CHAINS,
  FROM_CELLAR,
  NEON_START,
  partOfStreet,
  REACH,
  shut,
  streetfolk,
} from './neon-people';
import { ENDS, HUNG, TOWER_FOOT } from './neon-street';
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

  it('lets you come up from the cellar with your back to its arch', () => {
    expect(partOfStreet(...FROM_CELLAR.pos)).toBe('The jazz court');
    expect(map.free(...FROM_CELLAR.pos)).toBe(true);
    expect(Math.sin(FROM_CELLAR.yaw)).toBe(-1);
  });

  it('knows when you stand before the arch, and not from the rest of the court', () => {
    expect(atArch(FROM_CELLAR.pos)).toBe(true);
    expect(atArch([20, 0])).toBe(false);
    expect(atArch(NEON_START.pos)).toBe(false);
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
