import { describe, expect, it } from 'vitest';
import { insideSolid, marsCitySolids } from './mars-city';
import { MARS_SHIPS, marsShipSolids, onShip, SHIP, SHIP_RING, shipWidth } from './mars-ships';
import { MARS_GROUND, type Vec3 } from './space';

const G = MARS_GROUND;

describe('the landed motherships', () => {
  it('are wide amidships and close to a point at the prow', () => {
    expect(shipWidth(0)).toBe(1);
    expect(shipWidth(-1)).toBeGreaterThan(0.7);
    expect(shipWidth(1)).toBeLessThan(0.35);
  });

  it('turn a place on the ship to its place in the world', () => {
    const s = { ...MARS_SHIPS[0], x: 100, z: 50, yaw: Math.PI / 2, scale: 2 };
    const [x, z] = onShip(s, 0, 10);
    expect(x).toBeCloseTo(120);
    expect(z).toBeCloseTo(50);
  });

  it('are solid in their sides, open along the trench and through the ring engine', () => {
    for (const s of MARS_SHIPS) {
      const solids = marsShipSolids(s, G);
      const hit = (x: number, y: number, z: number, near = 0) => {
        const [wx, wz] = onShip(s, x, z);
        const p: Vec3 = [wx, G + y * s.scale, wz];
        return solids.some((q) => insideSolid(q, p, near));
      };
      for (const side of [-1, 1]) expect(hit(side * 80, 40, 0)).toBe(true);
      expect(hit(0, 20, 0)).toBe(true);
      for (let z = -330; z < 220; z += 15)
        expect(hit(0, SHIP.deck - 6, z, 10), `trench at ${z}`).toBe(false);
      expect(hit(0, SHIP_RING.y, SHIP_RING.z, 20)).toBe(false);
      expect(hit(SHIP_RING.r + SHIP_RING.thick / 2, SHIP_RING.y, SHIP_RING.z)).toBe(true);
    }
  });

  it('count as part of the land, clear of everything else on it', () => {
    const all = marsCitySolids(G);
    const others = all.filter((s) => !s.tag.startsWith('ship'));
    for (const s of MARS_SHIPS) {
      for (const q of marsShipSolids(s, G)) expect(all).toContainEqual(q);
      for (const z of [-180, 0, 180])
        for (const x of [-90, 90]) {
          const [wx, wz] = onShip(s, x, z);
          expect(others.some((q) => insideSolid(q, [wx, G + 40, wz], 20))).toBe(false);
        }
    }
  });
});
