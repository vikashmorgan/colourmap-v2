/**
 * Three buildings that stand alone on Mars, far from every town (docs/specs/drive-lone-buildings.md):
 * the Sky Post on its stilts, the Red Lamp Station and the Scrap Tower. Asked 2026-12-28, with three
 * pictures: "Three cool buildings for another area or isolated spots". Where they stand, what of them
 * is solid, and how the letter birds fly. Pure: no three.js.
 */

import type { MarsSolid } from './mars-city';

/** A solid part in the building's own plan (m): its front looks to +z, its foot is at 0. */
type Part =
  | { box: [x0: number, x1: number, y0: number, y1: number, z0: number, z1: number] }
  | { post: [x: number, z: number, r: number, y0: number, y1: number] };

export type LoneId = 'post' | 'station' | 'scrap';
export interface LoneBuilding {
  id: LoneId;
  x: number;
  z: number;
  /** Quarter turns about up: 1 turns its front from +z to +x, into the low sun. */
  quarter: number;
  /** How high its highest point stands. */
  high: number;
  parts: Part[];
}

/** Half the way between the Sky Post's legs, across and deep, and how high its deck lies. */
export const STILTS = { x: 4.4, z: 3.6, deck: 34 };
/** The station's round tower. */
export const TANK = { x: 5, z: -3, r: 9, low: 11, top: 47 };
/** The gap between the scrap tower and its small neighbour: wide enough to ride through. */
export const SCRAP_GATE = { x0: 14, x1: 25, high: 17 };

export const LONE: Record<LoneId, LoneBuilding> = {
  post: {
    id: 'post',
    x: 3520,
    z: 1060,
    quarter: 1,
    high: 74,
    parts: [
      // You can walk in under it, between its legs.
      ...[-1, 1].flatMap((i) =>
        [-1, 1].map((k): Part => ({ post: [i * STILTS.x, k * STILTS.z, 1.3, 0, STILTS.deck] })),
      ),
      { box: [-9.5, 9.5, 33, 43, -7, 7] },
      { box: [-9, 12, 43, 60, -6, 6] },
      { post: [-10.5, 3, 5, 0, 5] },
      { post: [10.5, 4.5, 4.2, 0, 6] },
    ],
  },
  station: {
    id: 'station',
    x: 3700,
    z: -100,
    quarter: 1,
    high: 63,
    parts: [
      { box: [-23, 17, 0, 12, -11, 9] },
      { post: [TANK.x, TANK.z, TANK.r + 1, 0, TANK.top] },
      { post: [TANK.x, TANK.z, TANK.r + 5, TANK.top - 3, TANK.top + 4] },
      { box: [17, 28, 0, 12, -9, 7] },
    ],
  },
  scrap: {
    id: 'scrap',
    x: 1600,
    z: -2930,
    quarter: 1,
    high: 112,
    parts: [
      { box: [-13, SCRAP_GATE.x0 - 1, 0, 48, -8, 8] },
      { box: [-19, 17, 46, 84, -11, 11] },
      { box: [SCRAP_GATE.x0 - 1, SCRAP_GATE.x1 + 1, SCRAP_GATE.high, 27, -6, 6] },
      { box: [SCRAP_GATE.x1 + 1, 45, 0, 30, -8, 8] },
    ],
  },
};
export const LONE_IDS = Object.keys(LONE) as LoneId[];

/** A place in a building's own plan, on the map. */
export function onLone(b: LoneBuilding, x: number, z: number): [number, number] {
  const [s, c] = [
    [0, 1],
    [1, 0],
    [0, -1],
    [-1, 0],
  ][b.quarter % 4];
  return [b.x + x * c + z * s, b.z - x * s + z * c];
}

/** What you cannot fly, ride or walk through. */
export function loneSolids(ground: number): MarsSolid[] {
  return LONE_IDS.flatMap((id) => {
    const b = LONE[id];
    const tag = `lone-${id}`;
    return b.parts.map((p): MarsSolid => {
      if ('post' in p) {
        const [x, z, r, y0, y1] = p.post;
        const [wx, wz] = onLone(b, x, z);
        return { kind: 'column', x: wx, z: wz, r, y0: ground + y0, y1: ground + y1, tag };
      }
      const [x0, x1, y0, y1, z0, z1] = p.box;
      const [ax, az] = onLone(b, x0, z0);
      const [bx, bz] = onLone(b, x1, z1);
      return {
        kind: 'box',
        min: [Math.min(ax, bx), ground + y0, Math.min(az, bz)],
        max: [Math.max(ax, bx), ground + y1, Math.max(az, bz)],
        tag,
      };
    });
  });
}

/** Where a letter bird is, in the Sky Post's own plan, and how it holds itself. */
export interface Letter {
  x: number;
  y: number;
  z: number;
  yaw: number;
  /** Its wings, from -1 (down) to 1 (up). */
  wing: number;
}
export const BIRDS = 16;

/** The tin birds that carry the post: each on a wide ring of its own, coming home and leaving again. */
export function letterBirds(t: number): Letter[] {
  return Array.from({ length: BIRDS }, (_, i) => {
    const own = (i * 0.618) % 1;
    const way = i % 3 ? 1 : -1;
    const r0 = 17 + 26 * own;
    const at = (u: number): [number, number, number] => {
      const a = way * u * (9 / r0) + i * 2.4;
      const r = r0 * (1 + 0.32 * Math.sin(u * 0.21 + i));
      return [Math.cos(a) * r, 48 + 17 * Math.sin(u * 0.17 + i * 1.9), Math.sin(a) * r];
    };
    const [x, y, z] = at(t);
    const [x1, , z1] = at(t + 0.05);
    // A few beats, then a glide.
    const beats = Math.max(0, Math.sin(t * 0.7 + i * 1.3) + 0.35) / 1.35;
    return {
      x,
      y,
      z,
      yaw: Math.atan2(x1 - x, z1 - z),
      wing: 0.22 + 0.78 * Math.min(1, beats * 1.6) * Math.sin(t * 11 + i * 2),
    };
  });
}
