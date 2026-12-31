import { describe, expect, it } from 'vitest';
import { POSTS, REBEL_DEEDS, REBEL_SPOTS, type TownSide } from './faction-towns';
import { postAt, soulAt, townsfolk } from './town-people';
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

  it.each([
    'rebel',
    'pirate',
  ] as const)('lets nobody in the %s town stand where somebody with a name will', (side) => {
    for (const s of townsfolk(side, open()).filter((o) => !o.pace))
      for (const k of POSTS[side])
        expect(Math.hypot(s.a[0] - k.x, s.a[1] - k.z)).toBeGreaterThanOrEqual(2.5);
  });

  it('keeps the places a story asks for free', () => {
    const [first] = townsfolk('outpost', open()).filter((o) => !o.pace);
    const post = { x: first.a[0], z: first.a[1], yaw: 0 };
    for (const s of townsfolk('outpost', open(), [post]).filter((o) => !o.pace))
      expect(Math.hypot(s.a[0] - post.x, s.a[1] - post.z)).toBeGreaterThanOrEqual(2.5);
  });

  it('gives each thing there is to do to one of the Rebels, where it is to be done', () => {
    const all = townsfolk('rebel', open());
    const busy = all.filter((s) => s.does);
    expect(busy.map((s) => s.does)).toEqual(REBEL_DEEDS.map((d) => d.does));
    busy.forEach((s, i) => {
      expect(Math.hypot(s.a[0] - REBEL_DEEDS[i].x, s.a[1] - REBEL_DEEDS[i].z)).toBeLessThan(0.1);
      expect(s.pace).toBe(0);
    });
    // Those near each other do not look alike.
    expect(new Set(all.map((s) => s.who)).size).toBe(all.length);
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
  const soul = {
    a: [0, 0],
    b: [10, 0],
    yaw: 1,
    lag: 0,
    pace: 2,
    who: 0,
  } as const;
  const s = { ...soul, a: [0, 0] as [number, number], b: [10, 0] as [number, number] };

  it('walks there and back, facing the way they go', () => {
    expect(soulAt(s, 2).at[0]).toBeCloseTo(4);
    expect(soulAt(s, 2).yaw).toBeCloseTo(Math.PI / 2);
    expect(soulAt(s, 8).at[0]).toBeCloseTo(4);
    expect(soulAt(s, 8).yaw).toBeCloseTo(Math.PI * 1.5);
  });

  it('takes a rest at each end when it is one of the Rebels, and says when it walks', () => {
    const r = { ...s, b: [21, 0] as [number, number], rests: true };
    expect(soulAt(r, 5).pace).toBe(1);
    expect(soulAt(r, 12)).toMatchObject({ at: [21, 0], pace: 0 });
    expect(soulAt(r, 18).pace).toBe(1);
  });

  it('stands where it stands', () => {
    expect(soulAt({ ...s, b: s.a, pace: 0 }, 99)).toEqual({ at: [0, 0], yaw: 1, pace: 0 });
  });
});

describe('where those with a name are', () => {
  it('leaves whoever has a post at it', () => {
    const { x, z, yaw } = REBEL_SPOTS.uncleJim;
    expect(postAt(REBEL_SPOTS.uncleJim, 77)).toEqual({ at: [x, z], yaw, pace: 0 });
  });

  it('walks a round there and back without a jump, facing the way it goes', () => {
    const post = REBEL_SPOTS.scout;
    let was = postAt(post, 0);
    let far = 0;
    for (let t = 1 / 30; t < 80; t += 1 / 30) {
      const now = postAt(post, t);
      const [dx, dz] = [now.at[0] - was.at[0], now.at[1] - was.at[1]];
      const step = Math.hypot(dx, dz);
      expect(step).toBeLessThan(0.09);
      if (step > 0.05) {
        expect((dx * Math.sin(now.yaw) + dz * Math.cos(now.yaw)) / step).toBeGreaterThan(0.99);
      }
      const turned = now.yaw - was.yaw;
      expect(Math.abs(Math.atan2(Math.sin(turned), Math.cos(turned)))).toBeLessThan(0.15);
      far = Math.max(far, Math.hypot(now.at[0] - post.x, now.at[1] - post.z));
      was = now;
    }
    expect(far).toBeCloseTo(25, 1);
  });
});
