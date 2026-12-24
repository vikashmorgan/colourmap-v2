import { describe, expect, it } from 'vitest';
import {
  CITADEL,
  CLAY_HOUSES,
  DESERT_TOWN,
  desertTownSolids,
  offStreet,
  TOWN_PALMS,
  TOWN_STREET,
  TOWN_TOWER,
  TOWN_WALL,
  TOWN_WAY,
  WALL_POSTS,
} from './desert-town';
import { marsCitySolids } from './mars-city';
import { cityFeet, levelAt, MARS_MAP } from './mars-light';
import { OASIS } from './mars-oasis';
import { ARENA } from './space';

describe('where the desert town stands', () => {
  it('is by the oasis but off its ground, inside the field and clear of the rest of Mars', () => {
    const off = Math.hypot(DESERT_TOWN.x - OASIS.x, DESERT_TOWN.z - OASIS.z);
    expect(off - DESERT_TOWN.r).toBeGreaterThan(OASIS.r);
    expect(off - DESERT_TOWN.r).toBeLessThan(OASIS.r + 60);
    expect(Math.hypot(DESERT_TOWN.x, DESERT_TOWN.z) + DESERT_TOWN.r).toBeLessThan(ARENA);
    for (const s of marsCitySolids(0)) {
      if (s.tag === 'desert-town') continue;
      const [x, z, r] =
        s.kind === 'box'
          ? [
              (s.min[0] + s.max[0]) / 2,
              (s.min[2] + s.max[2]) / 2,
              Math.hypot(s.max[0] - s.min[0], s.max[2] - s.min[2]) / 2,
            ]
          : s.kind === 'ball'
            ? [s.pos[0], s.pos[2], s.r]
            : [s.x, s.z, s.r];
      expect(Math.hypot(x - DESERT_TOWN.x, z - DESERT_TOWN.z)).toBeGreaterThan(DESERT_TOWN.r + r);
    }
  });

  it('stands on level sand, inside the picture of the shade', () => {
    const feet = cityFeet();
    for (const b of CLAY_HOUSES)
      expect(levelAt(DESERT_TOWN.x + b.x, DESERT_TOWN.z + b.z, feet)).toBe(1);
    expect(DESERT_TOWN.x + DESERT_TOWN.r).toBeLessThan(MARS_MAP.x1);
  });
});

describe('its plan', () => {
  it('packs many houses of every kind, lower toward the wall, none inside another', () => {
    expect(CLAY_HOUSES.length).toBeGreaterThan(80);
    expect(new Set(CLAY_HOUSES.map((b) => b.kind)).size).toBe(5);
    const plain = CLAY_HOUSES.filter((b) => b.kind === 'house' || b.kind === 'steps');
    const mean = (l: typeof plain) => l.reduce((n, b) => n + b.h, 0) / l.length;
    const out = (b: (typeof plain)[number]) => Math.hypot(b.x, b.z);
    expect(mean(plain.filter((b) => out(b) < 190))).toBeGreaterThan(
      1.5 * mean(plain.filter((b) => out(b) > 250)),
    );
    for (const [i, a] of CLAY_HOUSES.entries())
      for (const b of CLAY_HOUSES.slice(i + 1))
        expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(
          Math.min(a.hx, a.hz) + Math.min(b.hx, b.hz),
        );
  });

  it('keeps the houses inside the wall and out of the citadel', () => {
    for (const b of CLAY_HOUSES) {
      const d = Math.hypot(b.x, b.z);
      const wide = Math.max(b.hx, b.hz);
      expect(d + wide).toBeLessThan(DESERT_TOWN.r - TOWN_WALL.thick);
      expect(d - wide).toBeGreaterThan(CITADEL.r * 1.2);
    }
  });

  it('leaves the street open from the lake, through the gate, to the citadel', () => {
    const solids = desertTownSolids(0);
    const [c, s] = [Math.cos(TOWN_WAY), Math.sin(TOWN_WAY)];
    for (let d = 112; d < 480; d += 4)
      for (const q of solids) {
        if (q.kind !== 'column') continue;
        const [x, z] = [DESERT_TOWN.x + c * d, DESERT_TOWN.z + s * d];
        expect(Math.hypot(q.x - x, q.z - z)).toBeGreaterThan(q.r + 10);
      }
    expect(offStreet(c * 200, s * 200)).toBeCloseTo(0);
    expect(offStreet(-c * 200, -s * 200)).toBe(Number.POSITIVE_INFINITY);
  });

  it('has a wall with gaps, and one tower taller than all else', () => {
    const round = (Math.PI * 2 * DESERT_TOWN.r) / TOWN_WALL.step;
    expect(WALL_POSTS.length).toBeLessThan(round - 6);
    expect(WALL_POSTS.length).toBeGreaterThan(round * 0.7);
    expect(WALL_POSTS.filter((p) => p.tower).length).toBeGreaterThan(8);
    expect(TOWN_TOWER.h).toBeGreaterThan(CITADEL.tower);
    for (const b of CLAY_HOUSES) expect(b.h).toBeLessThan(CITADEL.tower);
  });

  it('grows palms on the way to the lake and in the yards, never in the street or a house', () => {
    expect(TOWN_PALMS.length).toBeGreaterThan(30);
    expect(TOWN_PALMS.some((p) => Math.hypot(p.x, p.z) > DESERT_TOWN.r + 100)).toBe(true);
    for (const p of TOWN_PALMS) {
      expect(offStreet(p.x, p.z)).toBeGreaterThanOrEqual(TOWN_STREET - 4);
      for (const b of CLAY_HOUSES)
        expect(Math.hypot(b.x - p.x, b.z - p.z)).toBeGreaterThan(Math.max(b.hx, b.hz));
    }
  });
});

describe('what you can hit', () => {
  it('makes every house, the citadel, its dome, the tower and the wall solid, on the floor', () => {
    const solids = desertTownSolids(-320);
    expect(solids).toHaveLength(CLAY_HOUSES.length + 7 + WALL_POSTS.length);
    for (const s of solids) {
      expect(s.tag).toBe('desert-town');
      if (s.kind === 'column') expect(s.y0).toBe(-320);
    }
    expect(marsCitySolids(-320).filter((s) => s.tag === 'desert-town')).toHaveLength(solids.length);
  });
});
