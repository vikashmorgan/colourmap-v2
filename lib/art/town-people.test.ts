import { describe, expect, it } from 'vitest';
import { PIRATE_SPOTS, type TownSide } from './faction-towns';
import { soulAt, townsfolk } from './town-people';
import { TownMap } from './town-walk';

const open = () => new TownMap(200, () => 0);

describe('who is out this evening', () => {
  it.each([
    'rebel',
    'pirate',
  ] as const)('fills the %s town with people on free ground', (side: TownSide) => {
    const map = open();
    map.stand(-60, 0, 6);
    const all = townsfolk(side, map);
    expect(all.length).toBeGreaterThan(20);
    expect(new Set(all).size).toBe(all.length);
    expect(all.some((s) => s.pace > 0)).toBe(true);
    expect(all.some((s) => s.pace === 0)).toBe(true);
    for (const s of all) {
      expect(map.free(...s.a)).toBe(true);
      expect(map.free(...s.b)).toBe(true);
    }
  });

  it('is the same crowd every time', () => {
    expect(townsfolk('rebel', open())).toEqual(townsfolk('rebel', open()));
  });

  it('begins with a walker and somebody standing: those are built in full', () => {
    const [a, b] = townsfolk('pirate', open());
    expect(a.pace).toBeGreaterThan(0);
    expect(b.pace).toBe(0);
  });

  it('lets nobody stand where a named pirate will', () => {
    for (const s of townsfolk('pirate', open()).filter((o) => !o.pace))
      for (const k of Object.values(PIRATE_SPOTS))
        expect(Math.hypot(s.a[0] - k.x, s.a[1] - k.z)).toBeGreaterThanOrEqual(2.5);
  });

  it('leaves out who has no room', () => {
    const full = new TownMap(
      200,
      () => 0,
      () => true,
    );
    expect(townsfolk('rebel', full)).toEqual([]);
  });
});

describe('where they are', () => {
  const soul = { a: [0, 0], b: [10, 0], yaw: 1, lag: 0, pace: 2, tall: 1, cloth: 0 } as const;
  const s = { ...soul, a: [0, 0] as [number, number], b: [10, 0] as [number, number] };

  it('walks there and back, facing the way they go', () => {
    expect(soulAt(s, 2).at[0]).toBeCloseTo(4);
    expect(soulAt(s, 2).yaw).toBeCloseTo(Math.PI / 2);
    expect(soulAt(s, 8).at[0]).toBeCloseTo(4);
    expect(soulAt(s, 8).yaw).toBeCloseTo(Math.PI * 1.5);
  });

  it('stands where it stands', () => {
    expect(soulAt({ ...s, b: s.a, pace: 0 }, 99)).toEqual({ at: [0, 0], yaw: 1 });
  });
});
