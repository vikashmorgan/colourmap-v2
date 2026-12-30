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
/** The filling station before its door, in the station's own plan: a wing of a roof over two pumps, the
 * kvass machine, and beyond them the old road, which goes by from -x to +x and on. */
export const FORECOURT = {
  roof: { x: -2, z: 29, wide: 24, deep: 12, high: 9.4 },
  posts: [
    [-9, 28],
    [5, 28],
  ],
  pumps: [
    [-5, 29],
    [1, 29],
  ],
  sign: { x: -23, z: 41 },
  kvass: { x: -2.6, z: 13.6 },
  bikes: { x: -30, z: 24, step: 4.6 },
  /** The pipelines, away to the left and to the right along the road: which way, where, how high and
   * how thick. */
  pipes: [
    { way: 1, x: 28, z: 3, y: 3.4, r: 1 },
    { way: 1, x: 28, z: 6.4, y: 3, r: 0.7 },
    { way: -1, x: -23, z: 5, y: 2.6, r: 1.25 },
    { way: -1, x: -23, z: 1.4, y: 3.2, r: 0.6 },
  ],
} satisfies Record<string, unknown>;
/** How far out the pipelines and the road are still there, away from the story (m). */
export const PIPES_LONG = 96;
/** Where a pipe goes up, over and down again, right beside the hall: from here to there along it (m).
 * It is the way round to the back door. */
export const HOOP: [number, number] = [2.5, 10.5];
const [IN, OUT] = [HOOP[0] + 1.25, HOOP[1] - 1.25];
/** The road before it: the middle of it in the station's plan, and half as wide as it is. */
export const OLD_ROAD = { z: 53, half: 5 };
/**
 * What was left lying round the station, "un peu comme dans une décharge" (Vikash, 2026-12-29), in its
 * plan: piles of tires (where, how wide, how many high), a rusty truck, and a space truck half under
 * the sand, on the side one comes from. `turn`: 0 looks to +z.
 */
export const SCRAPYARD = {
  heaps: [
    { x: -46, z: 27, wide: 6.6, high: 7 },
    { x: 27, z: 22, wide: 4.6, high: 5 },
    { x: -14, z: 68, wide: 5.4, high: 5 },
    { x: 44, z: 40, wide: 3.4, high: 4 },
  ],
  truck: { x: 25, z: 36, turn: -1.02 },
  space: { x: -84, z: 33, turn: -0.95 },
} as const;
/** The gap between the scrap tower and its small neighbour: wide enough to ride through. */
export const SCRAP_GATE = { x0: 14, x1: 25, high: 17 };

/** Something long that lies at an angle, as posts along it. */
const lying = (
  { x, z, turn }: { x: number; z: number; turn: number },
  along: number[],
  r: number,
  high: number,
): Part[] =>
  along.map((k) => ({ post: [x + Math.sin(turn) * k, z + Math.cos(turn) * k, r, 0, high] }));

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
      // Before its door: the pumps, the posts of the roof, the sign, the machine, the old bikes.
      ...FORECOURT.pumps.map(([x, z]): Part => ({ post: [x, z, 1.3, 0, 6] })),
      ...FORECOURT.posts.map(([x, z]): Part => ({ post: [x, z, 1, 0, 9] })),
      { box: [-14, 10, 9, 10.6, 23, 35] },
      { post: [FORECOURT.sign.x, FORECOURT.sign.z, 2, 0, 22] },
      { box: [-4.2, -1, 0, 6.6, 12, 15] },
      { box: [-32, -9.6, 0, 3, 21.5, 27] },
      ...SCRAPYARD.heaps.map(
        ({ x, z, wide, high }): Part => ({
          post: [x, z, wide * 0.92, 0, high * 0.75],
        }),
      ),
      ...lying(SCRAPYARD.truck, [-6, -2, 2, 6], 2.9, 6.4),
      ...lying(SCRAPYARD.space, [-20, -13, -6, 1, 7], 4.6, 9),
      // The pipelines.
      { box: [28, 28 + IN, 0, 4.6, 1.8, 7.3] },
      { box: [28 + OUT, PIPES_LONG, 0, 4.6, 1.8, 7.3] },
      { box: [-PIPES_LONG, -23 - OUT, 0, 4, 0.6, 6.4] },
      { box: [-23 - IN, -23, 0, 4, 0.6, 6.4] },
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
