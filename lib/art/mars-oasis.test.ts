import { describe, expect, it } from 'vitest';
import { marsCitySolids } from './mars-city';
import { cityFeet, levelAt, MARS_LIGHT } from './mars-light';
import {
  BLUE_HOLE,
  clearOfDomes,
  depthAt,
  ISLET,
  landAt,
  OASIS,
  OASIS_DOMES,
  OASIS_MAP,
  OASIS_PALMS,
  OASIS_WATER,
  oasisMap,
  oasisSolids,
  PIER,
  shoreAt,
  shoreRadius,
} from './mars-oasis';
import { ARENA, GROUND_CLEAR, MARS_GROUND, marsDishSpots } from './space';

/** The middle of a solid on the floor, and how wide it is. */
const spotOf = (s: ReturnType<typeof marsCitySolids>[number]) => {
  if (s.kind === 'box')
    return {
      x: (s.min[0] + s.max[0]) / 2,
      z: (s.min[2] + s.max[2]) / 2,
      r: Math.hypot(s.max[0] - s.min[0], s.max[2] - s.min[2]) / 2,
    };
  return s.kind === 'ball' ? { x: s.pos[0], z: s.pos[2], r: s.r } : { x: s.x, z: s.z, r: s.r };
};

describe('where the oasis stands', () => {
  it('has its own ground on Mars, inside the field, clear of everything else', () => {
    expect(Math.hypot(OASIS.x, OASIS.z) + OASIS.r).toBeLessThan(ARENA);
    for (const s of marsCitySolids(0).filter((q) => !q.tag.startsWith('oasis'))) {
      const p = spotOf(s);
      expect(Math.hypot(p.x - OASIS.x, p.z - OASIS.z)).toBeGreaterThan(OASIS.r + p.r);
    }
    for (const [x, , z] of marsDishSpots())
      expect(Math.hypot(x - OASIS.x, z - OASIS.z)).toBeGreaterThan(OASIS.r);
  });

  it('lies on level sand', () => {
    const feet = cityFeet();
    for (const [x, z] of [
      [0, 0],
      [600, 0],
      [0, -700],
    ])
      expect(levelAt(OASIS.x + x, OASIS.z + z, feet)).toBe(1);
  });
});

describe('the water', () => {
  it('goes from almost nothing at the shore, over a pale shelf, down into the blue hole', () => {
    const a = Math.PI;
    const along = [4, 60, 150].map((s) => {
      const d = shoreRadius(a) - s;
      return depthAt(Math.cos(a) * d, Math.sin(a) * d);
    });
    expect(along[0]).toBeLessThan(1);
    expect(along[1]).toBeGreaterThan(along[0]);
    expect(along[1]).toBeLessThan(8);
    expect(along[2]).toBeGreaterThan(along[1]);
    expect(depthAt(BLUE_HOLE.x, BLUE_HOLE.z)).toBeGreaterThan(BLUE_HOLE.deep);
  });

  it('leaves the islet and the beach dry', () => {
    expect(depthAt(ISLET.x, ISLET.z)).toBe(0);
    expect(depthAt(OASIS.r - 50, 0)).toBe(0);
    expect(shoreAt(ISLET.x, ISLET.z)).toBeLessThan(-30);
  });

  it('lies over its floor, and no dune pokes above the lowest you can fly', () => {
    for (let x = -OASIS.r; x <= OASIS.r; x += 20)
      for (let z = -OASIS.r; z <= OASIS.r; z += 20) {
        const y = landAt(x, z);
        expect(y).toBeLessThan(GROUND_CLEAR);
        if (shoreAt(x, z) > 0) expect(y).toBeLessThan(OASIS_WATER);
      }
  });
});

describe('the domes and palms', () => {
  it('stands domes on land, or on a deck over the shallows, never over the hole', () => {
    for (const d of OASIS_DOMES) {
      if (d.deck) {
        expect(depthAt(d.x, d.z)).toBeGreaterThan(0);
        expect(depthAt(d.x, d.z)).toBeLessThan(16);
      } else expect(shoreAt(d.x, d.z)).toBeLessThan(-d.r * 0.6);
    }
    expect(OASIS_DOMES.some((d) => d.deck > 0)).toBe(true);
  });

  it('stands some domes on one more floor, solid too, and leaves the great dome as it was', () => {
    const raised = OASIS_DOMES.filter((d) => d.floor > 0);
    expect(raised.length).toBeGreaterThanOrEqual(4);
    expect(raised.length).toBeLessThan(OASIS_DOMES.length);
    expect(OASIS_DOMES.find((d) => d.kind === 'great')?.floor).toBe(0);
    const solids = oasisSolids(0);
    const floors = solids.filter((s) => s.tag === 'oasis-floor');
    expect(floors).toHaveLength(raised.length);
    for (const [i, s] of floors.entries()) {
      if (s.kind !== 'column') throw new Error('a floor is a column');
      expect(s.r).toBeGreaterThan(raised[i].r);
      expect(s.y1).toBeGreaterThanOrEqual(raised[i].floor);
    }
  });

  it('keeps the domes apart', () => {
    OASIS_DOMES.forEach((a, i) => {
      for (const b of OASIS_DOMES.slice(i + 1))
        expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(a.r + b.r);
    });
  });

  it('runs the pier from the shore to the islet over shallow water', () => {
    expect(shoreAt(...PIER[PIER.length - 1])).toBeLessThan(0);
    for (const p of PIER) expect(depthAt(...p)).toBeLessThan(16);
  });

  it('grows many palms, all on dry sand and none through a dome', () => {
    expect(OASIS_PALMS.length).toBeGreaterThan(150);
    for (const p of OASIS_PALMS) {
      expect(shoreAt(p.x, p.z)).toBeLessThan(0);
      expect(clearOfDomes(p.x, p.z, 8)).toBe(true);
    }
  });

  it('makes every dome and the tower solid', () => {
    const solids = oasisSolids(MARS_GROUND);
    expect(solids.filter((s) => s.tag === 'oasis-dome')).toHaveLength(OASIS_DOMES.length);
    expect(solids.filter((s) => s.tag === 'oasis-tower')).toHaveLength(1);
    expect(marsCitySolids(0).filter((s) => s.tag === 'oasis-dome')).toHaveLength(
      OASIS_DOMES.length,
    );
  });
});

describe('the ground picture', () => {
  const map = oasisMap(MARS_LIGHT);
  const at = (x: number, z: number) => {
    const i = Math.floor(((x + OASIS.r) / (OASIS.r * 2)) * OASIS_MAP);
    const j = Math.floor(((z + OASIS.r) / (OASIS.r * 2)) * OASIS_MAP);
    return Array.from(map.slice((j * OASIS_MAP + i) * 4, (j * OASIS_MAP + i) * 4 + 4));
  };

  it('holds the depth and the way to the shore', () => {
    expect(at(BLUE_HOLE.x, BLUE_HOLE.z)[0]).toBeGreaterThan(220);
    expect(at(700, 0)[0]).toBe(0);
    expect(at(0, 0)[1]).toBeGreaterThan(200);
    expect(at(700, 0)[1]).toBeLessThan(60);
  });

  it('throws shade away from the sun, and is green under the palms', () => {
    const d = OASIS_DOMES[0];
    // The sun stands toward +x, so the shade falls toward -x.
    expect(at(d.x - d.r * 1.4, d.z + d.r * 0.3)[2]).toBeGreaterThan(200);
    expect(at(d.x + d.r * 1.6, d.z)[2]).toBeLessThan(100);
    const p = OASIS_PALMS[0];
    expect(at(p.x, p.z)[3]).toBeGreaterThan(150);
    expect(at(-790, -790)[3]).toBe(0);
  });
});
