import { describe, expect, it } from 'vitest';
import { insideSolid, marsCitySolids } from './mars-city';
import {
  bridgeEnds,
  CLIFF_HOMES,
  CLIFF_SAUCERS,
  CRATER_RIM,
  CRATER_TOWERS,
  MARS_CLIFF,
  MARS_CRATER,
  MARS_MESAS,
  MESA_BRIDGES,
  MESA_TOWERS,
  marsTownSolids,
  saucerOut,
} from './mars-towns';
import { ARENA, MARS_GROUND, marsDishSpots, newBattle, type Vec3 } from './space';

const G = MARS_GROUND;
const town = marsTownSolids(G);
const all = marsCitySolids(G);
const flat = (x: number, z: number) => Math.hypot(x, z);

describe('the cliff city, the crater city and the mesa towns', () => {
  it('stands every town inside the field, clear of the old city, the dishes and the gates', () => {
    const ownTags = new Set(town.map((s) => s.tag));
    const others = all.filter((s) => !ownTags.has(s.tag));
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

  it('rings the crater with rock, leaves a tunnel in, and keeps the way to the spire open', () => {
    const k = MARS_CRATER;
    expect(CRATER_RIM.length).toBeGreaterThan(24);
    const R = k.rim + k.thick / 2;
    // Solid on the rim away from the tunnel; open where the tunnel goes through.
    const onRim = (a: number): Vec3 => [k.x + Math.cos(a) * R, G + 60, k.z + Math.sin(a) * R];
    expect(town.some((s) => insideSolid(s, onRim(k.gate + Math.PI)))).toBe(true);
    for (let d = k.rim + k.thick + 20; d > 160; d -= 20) {
      const p: Vec3 = [k.x + Math.cos(k.gate) * d, G + 70, k.z + Math.sin(k.gate) * d];
      expect(town.some((s) => insideSolid(s, p))).toBe(false);
    }
    expect(CRATER_TOWERS.length).toBeGreaterThan(40);
    expect(town.some((s) => insideSolid(s, [k.x, G + 300, k.z]))).toBe(true);
  });

  it('puts a town on each mesa with bridges between, and the mesas are solid', () => {
    for (const [i, m] of MARS_MESAS.entries()) {
      expect(MESA_TOWERS.filter((t) => t.mesa === i).length).toBeGreaterThanOrEqual(6);
      expect(town.some((s) => insideSolid(s, [m.x, G + m.h / 2, m.z]))).toBe(true);
      for (const t of MESA_TOWERS.filter((x) => x.mesa === i))
        expect(flat(t.x - m.x, t.z - m.z)).toBeLessThan(m.r * 0.8);
    }
    for (const [i, j] of MESA_BRIDGES) {
      const [a, b] = bridgeEnds(i, j);
      expect(a[1]).toBe(MARS_MESAS[i].h);
      expect(b[1]).toBe(MARS_MESAS[j].h);
      expect(flat(a[0] - MARS_MESAS[i].x, a[2] - MARS_MESAS[i].z)).toBeLessThan(MARS_MESAS[i].r);
    }
  });
});
