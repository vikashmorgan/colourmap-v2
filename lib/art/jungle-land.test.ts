import { describe, expect, it } from 'vitest';
import {
  CAVE_DEEP,
  CAVE_LIP,
  CAVE_WIDE,
  CITY,
  caveFloor,
  caveWide,
  DEEP_LAKE,
  DOOR,
  DOOR_R,
  DOOR_UP,
  doorAt,
  doorSolids,
  inJungleGround,
  jungleHold,
  jungleLand,
  LEDGES,
  lakeEdge,
  MINE,
  mineRoom,
  PADS,
  shoreAt,
  TEMPLE,
} from './jungle-land';
import { insideSolid } from './mars-city';
import type { Vec3 } from './space';

const G = -320;
const inMine = (r: number, y: number): Vec3 => [MINE.x + r, G + CAVE_LIP + y, MINE.z];

describe('the ground of the jungle', () => {
  it('has a red lake of six petals in the middle, and dry level pads round it', () => {
    expect(shoreAt(0, 0)).toBeLessThan(-200);
    expect(jungleLand(0, 0)).toBeLessThan(0);
    const petal = (k: number) => lakeEdge((k * Math.PI) / 6);
    const outs = Array.from({ length: 12 }, (_, i) => i).filter(
      (i) => petal(i) > petal(i - 1) && petal(i) > petal(i + 1),
    );
    expect(outs).toHaveLength(6);
    expect(jungleLand(DOOR.x, DOOR.z)).toBeCloseTo(DOOR.y, 0);
    // The clock temple has a court of its own, built up from the hill.
    for (const p of PADS.filter((q) => q !== TEMPLE && shoreAt(q.x, q.z) > 20))
      expect(Math.abs(jungleLand(p.x, p.z) - p.y)).toBeLessThan(1.5);
  });

  it('balances the city in the west with the mine in the east', () => {
    expect(CITY.x).toBe(-MINE.x);
    expect(CITY.z).toBe(MINE.z);
  });
});

describe('the great mine', () => {
  it('opens under its mouth into a cavern far wider and 600 m deep', () => {
    expect(caveWide(-40)).toBeLessThan(MINE.r);
    expect(Math.max(...LEDGES.map((l) => l.wall))).toBeGreaterThan(MINE.r * 1.7);
    expect(caveFloor(0)).toBe(-CAVE_DEEP);
    expect(caveFloor(DEEP_LAKE + 100)).toBeGreaterThan(-CAVE_DEEP);
    expect(caveFloor(CAVE_WIDE)).toBe(-548);
    expect(caveWide(5000)).toBe(304);
  });

  it('knows its open air from the rock round it, and leaves the rest to the forest', () => {
    expect(mineRoom(inMine(0, -300), G)).toBeGreaterThan(200);
    expect(mineRoom(inMine(560, -300), G)).toBeLessThan(0);
    expect(mineRoom(inMine(0, 40), G)).toBeNull();
    expect(mineRoom([0, G - 100, 0], G)).toBeNull();
  });
});

describe('flying over it and down into it', () => {
  it('leaves a ship in open air alone, over the trees, over the mouth and in the mine', () => {
    for (const p of [[0, G + 200, 0] as Vec3, inMine(0, 30), inMine(0, -20), inMine(200, -400)])
      expect(jungleHold(p, G, 6)).toBe(p);
  });

  it('holds a ship over the lake, the hills and the forest floor by the mouth', () => {
    expect(jungleHold([0, G - 40, 0], G, 6)[1]).toBe(G + 6);
    const [x, z] = [900, -1900];
    expect(jungleHold([x, G - 9, z], G, 6)[1]).toBeCloseTo(G + jungleLand(x, z) + 6);
    expect(jungleHold(inMine(340, -5), G, 6)[1]).toBeGreaterThan(G + MINE.y);
  });

  it('holds a ship off the walls and the floor of the mine', () => {
    const wall = jungleHold(inMine(600, -270), G, 6);
    expect(wall[0] - MINE.x).toBeCloseTo(caveWide(-270) - 6);
    expect(wall[1]).toBe(inMine(0, -270)[1]);
    const floor = jungleHold(inMine(0, -900), G, 6);
    expect(floor[1]).toBeCloseTo(G + CAVE_LIP - CAVE_DEEP + 6);
  });

  it('gives back a point with air round it, wherever it started', () => {
    for (let r = 0; r <= 620; r += 31)
      for (let y = -800; y <= 40; y += 17) {
        const p = jungleHold(inMine(r, y), G, 6);
        expect(inJungleGround(p, G), `${r} ${y}`).toBe(false);
      }
  });

  it('stops shots in the hills and the rock, not in the mouth of the mine', () => {
    expect(inJungleGround([0, G - 1, 0], G)).toBe(true);
    expect(inJungleGround([0, G + 1, 0], G)).toBe(false);
    expect(inJungleGround(inMine(100, 2), G)).toBe(false);
    expect(inJungleGround(inMine(580, -200), G)).toBe(true);
  });
});

describe('the two doors', () => {
  it('stand on their floors with the way through them open and stone all round', () => {
    for (const place of ['mars', 'jungle'] as const) {
      const { pos, yaw } = doorAt(place, G);
      const solids = doorSolids(place, G);
      const across = (d: number, up = 0): Vec3 => [
        pos[0] + Math.cos(yaw) * d,
        pos[1] + up,
        pos[2] - Math.sin(yaw) * d,
      ];
      for (let d = -DOOR_R; d <= DOOR_R; d += 8)
        expect(solids.some((s) => insideSolid(s, across(d), 5))).toBe(false);
      for (const p of [across(86), across(-86), across(0, 86), across(100, -40)])
        expect(solids.some((s) => insideSolid(s, p))).toBe(true);
    }
    expect(doorAt('mars', G).pos[1]).toBe(G + DOOR_UP);
  });

  it('both look at the middle of their own side', () => {
    for (const place of ['mars', 'jungle'] as const) {
      const { pos, yaw } = doorAt(place, G);
      expect(pos[0] * Math.sin(yaw) + pos[2] * Math.cos(yaw)).toBeLessThan(0);
    }
  });
});
