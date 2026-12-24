/**
 * The landed motherships (docs/specs/drive-space.md, "Round 24"). Asked 2026-12-24: "how can the
 * motherships on Mars have that kind of architecture so that they fit that mood and atmosphere?"
 * Hulls that came down long ago and became towns: half sunk, a trench down the back to fly along,
 * a ring engine at the stern to fly through. Pure: where they lie and what you bump into.
 */

import type { MarsSolid } from './mars-city';
import type { Vec3 } from './space';

export interface LandedShip {
  id: 'gates' | 'domes';
  /** The hull's middle on the floor; its prow points along `yaw` (0 is +z). */
  x: number;
  z: number;
  yaw: number;
  scale: number;
}

export const MARS_SHIPS: LandedShip[] = [
  // Between the forged gate and the stone one, so the row of gates runs through its engine.
  { id: 'gates', x: -1560, z: -745, yaw: Math.PI - 0.1, scale: 1 },
  { id: 'domes', x: 1060, z: 1120, yaw: 0.75, scale: 1.45 },
];

/** The hull, before its scale: half its length, half its width, its deck, and the trench in it. */
export const SHIP = { long: 230, wide: 124, deck: 66, trench: { half: 38, floor: 34 } };
/** The ring engine at the stern: its opening, how thick it is, how high its middle, how far back. */
export const SHIP_RING = { r: 58, thick: 15, y: 92, z: -212 };

/** How much of its full width the hull has at `u` along it (-1 stern, 1 prow). */
export function shipWidth(u: number): number {
  return u < 0 ? 1 - 0.22 * u * u : Math.sqrt(Math.max(0, 1 - (u * 0.985) ** 3.2));
}

/** A place on the ship, given from its middle with the prow along +z, in the world's x and z. */
export function onShip(s: LandedShip, x: number, z: number): [number, number] {
  const [c, d] = [Math.cos(s.yaw), Math.sin(s.yaw)];
  return [s.x + (x * c + z * d) * s.scale, s.z + (z * c - x * d) * s.scale];
}

/** Two rows of columns for the sides, a low row for the trench's floor, balls round the ring. */
export function marsShipSolids(s: LandedShip, ground: number): MarsSolid[] {
  const out: MarsSolid[] = [];
  const k = s.scale;
  const { half, floor } = SHIP.trench;
  for (let z = -200; z <= 190; z += 26) {
    const w = SHIP.wide * shipWidth(z / SHIP.long);
    const r = (w - half) / 2;
    if (r > 8)
      for (const side of [-1, 1]) {
        const [x, zz] = onShip(s, side * (half + r), z);
        out.push({
          kind: 'column',
          x,
          z: zz,
          r: r * k,
          y0: ground,
          y1: ground + SHIP.deck * k,
          tag: 'ship',
        });
      }
    const [x, zz] = onShip(s, 0, z);
    out.push({
      kind: 'column',
      x,
      z: zz,
      r: half * k,
      y0: ground,
      y1: ground + floor * k,
      tag: 'ship-trench',
    });
  }
  const R = SHIP_RING.r + SHIP_RING.thick / 2;
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * Math.PI * 2;
    const [x, z] = onShip(s, Math.cos(a) * R, SHIP_RING.z);
    const pos: Vec3 = [x, ground + (SHIP_RING.y + Math.sin(a) * R) * k, z];
    out.push({ kind: 'ball', pos, r: (SHIP_RING.thick / 2) * k, tag: 'ship-ring' });
  }
  return out;
}
