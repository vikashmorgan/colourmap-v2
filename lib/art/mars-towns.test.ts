import { describe, expect, it } from 'vitest';
import { insideSolid, marsCitySolids } from './mars-city';
import { SULFUR } from './mars-sulfur';
import {
  BRIDGE_LAND,
  bridgeAt,
  CLIFF_GAP,
  CLIFF_HOMES,
  CLIFF_SAUCERS,
  CLIFF_TOPS,
  CRATER_SPIRE,
  CRATER_TOPS,
  CRATER_WORKS,
  MARS_CLIFF,
  MARS_CRATER,
  MARS_MESAS,
  MESA_BRIDGES,
  MESA_WORKS,
  marsTownSolids,
  mesaTop,
  saucerOut,
  type Works,
} from './mars-towns';
import { ARENA, MARS_GROUND, marsDishSpots, newBattle, type Vec3 } from './space';

const G = MARS_GROUND;
const town = marsTownSolids(G);
const all = marsCitySolids(G);
const flat = (x: number, z: number) => Math.hypot(x, z);
/** No building of a town stands in another. */
function apart(works: Works[]) {
  works.forEach((a, i) => {
    for (const b of works.slice(i + 1))
      expect(flat(a.x - b.x, a.z - b.z), `${a.kind} ${b.kind}`).toBeGreaterThan(a.r + b.r);
  });
}

describe('the cliff city, the crater city and the mesa towns', () => {
  it('stands every town inside the field, clear of the old city, the dishes and the gates', () => {
    const ownTags = new Set(town.map((s) => s.tag));
    // Crystals grow close round the towns; they are checked in space-crystals.test.ts.
    // The railway stops at each; that it touches none is checked in mars-rail.test.ts.
    // The wall village is built onto the cliff city; wall-village.test.ts checks how they join.
    const others = all.filter(
      (s) =>
        !ownTags.has(s.tag) &&
        s.tag !== 'crystal' &&
        s.tag !== 'wall-village' &&
        !s.tag.startsWith('rail'),
    );
    for (const s of town) {
      const p: Vec3 =
        s.kind === 'box'
          ? [(s.min[0] + s.max[0]) / 2, (s.min[1] + s.max[1]) / 2, (s.min[2] + s.max[2]) / 2]
          : s.kind === 'column'
            ? [s.x, (s.y0 + s.y1) / 2, s.z]
            : s.pos;
      expect(flat(p[0], p[2])).toBeLessThan(ARENA);
      expect(others.some((o) => insideSolid(o, p, 150))).toBe(false);
    }
    for (const d of marsDishSpots()) expect(town.some((s) => insideSolid(s, d, 40))).toBe(false);
    // All of it counts as the city's: you bump it, and nothing starts inside it.
    for (const s of town) expect(all).toContainEqual(s);
    const b = newBattle(11, { place: 'mars' });
    for (const c of b.crafts) expect(town.some((s) => insideSolid(s, c.pos, 20))).toBe(false);
  });

  it('cuts homes into the cliff face and hangs saucers out from it, all solid', () => {
    const c = MARS_CLIFF;
    expect(CLIFF_HOMES.length).toBeGreaterThan(30);
    for (const h of CLIFF_HOMES) {
      expect(h.z).toBeGreaterThan(c.z0);
      expect(h.z).toBeLessThan(c.z1);
      expect(h.y + h.h).toBeLessThan(c.high);
    }
    // The rock is solid just behind the face, open in front of it.
    const mid = (c.z0 + c.z1) / 2;
    expect(town.some((s) => insideSolid(s, [c.x - 10, G + 200, mid]))).toBe(true);
    expect(town.some((s) => insideSolid(s, [c.x + 10, G + 120, -900]))).toBe(false);
    for (const s of CLIFF_SAUCERS)
      expect(town.some((x) => insideSolid(x, [c.x + saucerOut(s), G + s.y, s.z]))).toBe(true);
  });

  it('splits the cliff with a canyon you can fly through, over and under the smelter', () => {
    const { z, ball } = CLIFF_GAP;
    const at = (x: number, y: number) => town.some((s) => insideSolid(s, [x, G + y, z], 4));
    for (let x = MARS_CLIFF.x - MARS_CLIFF.deep - 20; x < MARS_CLIFF.x + 40; x += 10) {
      expect(at(x, 180)).toBe(false);
      expect(at(x, 320)).toBe(false);
    }
    expect(at(MARS_CLIFF.x - ball.in, ball.y)).toBe(true);
    // Rock on either side of it, and no home hangs in it.
    for (const s of [-1, 1])
      expect(
        town.some((q) =>
          insideSolid(q, [MARS_CLIFF.x - 40, G + 200, z + s * (CLIFF_GAP.half + 5)]),
        ),
      ).toBe(true);
    for (const h of CLIFF_HOMES)
      expect(Math.abs(h.z - z) - h.w / 2).toBeGreaterThan(CLIFF_GAP.half);
  });

  it('stands domes and towers on the cliff top, clear of the canyon', () => {
    for (const t of CLIFF_TOPS) {
      expect(Math.abs(t.z - CLIFF_GAP.z)).toBeGreaterThan(CLIFF_GAP.half + t.r);
      const p: Vec3 = [MARS_CLIFF.x - t.in, G + MARS_CLIFF.high * 0.93 + t.r * 0.4, t.z];
      expect(town.some((s) => insideSolid(s, p))).toBe(true);
    }
  });

  it('rings the crater with rock, leaves a tunnel in, and keeps the way to the lake open', () => {
    const k = MARS_CRATER;
    const R = k.rim + k.thick / 2;
    // Solid all round the wall; open where the tunnel goes through.
    for (let a = 0.3; a < Math.PI * 2 - 0.3; a += 0.1) {
      const p: Vec3 = [k.x + Math.cos(k.gate + a) * R, G + 60, k.z + Math.sin(k.gate + a) * R];
      expect(town.some((s) => insideSolid(s, p))).toBe(true);
    }
    for (let d = k.rim + k.thick + 20; d > 160; d -= 20) {
      const p: Vec3 = [k.x + Math.cos(k.gate) * d, G + 70, k.z + Math.sin(k.gate) * d];
      expect(town.some((s) => insideSolid(s, p, 30))).toBe(false);
    }
    // The tower in the lake.
    expect(town.some((s) => insideSolid(s, [k.x, G + CRATER_SPIRE.high - 20, k.z]))).toBe(true);
  });

  it('stands the crater’s domes between lake and wall, and more on the wall, none in another', () => {
    const k = MARS_CRATER;
    expect(CRATER_WORKS.length).toBeGreaterThanOrEqual(8);
    const lake = SULFUR.find((f) => f.id === 'crater');
    for (const w of CRATER_WORKS) {
      const d = flat(w.x - k.x, w.z - k.z);
      expect(d + w.r).toBeLessThan(k.rim);
      expect(d - w.r).toBeGreaterThan((lake?.r ?? 0) * 0.8);
    }
    for (const w of CRATER_TOPS) {
      const d = flat(w.x - k.x, w.z - k.z);
      expect(d).toBeGreaterThan(k.rim);
      expect(d).toBeLessThan(k.rim + k.thick);
    }
    apart([...CRATER_WORKS, ...CRATER_TOPS]);
  });

  it('puts a dome town on each mesa with bridges between, and the mesas are solid', () => {
    for (const m of MARS_MESAS) {
      const on = MESA_WORKS.filter((w) => flat(w.x - m.x, w.z - m.z) < m.r);
      expect(on.length).toBeGreaterThanOrEqual(4);
      for (const w of on) expect(w.y).toBeLessThan(m.h);
      expect(town.some((s) => insideSolid(s, [m.x, G + m.h / 2, m.z]))).toBe(true);
    }
    apart(MESA_WORKS);
  });

  it('joins every mesa to every other with an arch that lands well in on both tops', () => {
    expect(MESA_BRIDGES).toHaveLength(3);
    for (const [i, j] of MESA_BRIDGES) {
      const [a, b] = [MARS_MESAS[i], MARS_MESAS[j]];
      for (const [m, u] of [
        [a, 0],
        [b, 1],
      ] as const) {
        const [x, y, z] = bridgeAt(i, j, u);
        expect(flat(x - m.x, z - m.z)).toBeLessThan(m.r * 0.65);
        expect(y - mesaTop(m)).toBeCloseTo(BRIDGE_LAND.up);
        // Its landing stands clear of the town's buildings.
        for (const w of MESA_WORKS) expect(flat(x - w.x, z - w.z)).toBeGreaterThan(w.r + 18);
      }
      // High in the middle, with room for ships under it.
      expect(bridgeAt(i, j, 0.5)[1]).toBeGreaterThan(Math.min(a.h, b.h) + 40);
    }
  });
});
