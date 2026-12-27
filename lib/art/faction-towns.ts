/**
 * The Rebel town and the Pirate town on Mars (asked 2026-12-26: "a cool like rebel town and a cool
 * pirate town. And they all both need their atmosphere"). Pure: where each stands, how far its
 * sky reaches, and what stands along its street.
 *
 * Both are built at the size of whoever walks in them, and each is a place of its own
 * (docs/specs/drive-towns.md): these are the spots on Mars they belong to. In each plan x runs along the street, from the gate toward its landmark, and z across it.
 */

import { MARS_SUN } from './mars-light';

export interface Town {
  x: number;
  z: number;
  /** How far out it stands (m). */
  r: number;
  /** The turn about up that lays its street the right way (three.js, +x turned). */
  yaw: number;
}

/** Its street runs straight into the low sun. */
export const REBEL_TOWN: Town = {
  x: 560,
  z: 3540,
  r: 170,
  yaw: Math.atan2(-MARS_SUN[2], MARS_SUN[0]),
};
/** The green lake with the old pumps in it: rough, and far from the gold (asked 2026-12-26: "too
 * golden for pirates"). The town stands on its south shore, its street running down to the water. */
export const PIRATE_LAKE = 'house';
export const PIRATE_TOWN: Town = { x: 745, z: -676, r: 150, yaw: Math.PI / 2 };
/** Where the water begins at its shipyard, along the street. */
export const PIRATE_SHORE = 74;

/** A place in a town's plan, in the world's x and z. */
export function inTown(t: Town, x: number, z: number): [number, number] {
  const [c, s] = [Math.cos(t.yaw), Math.sin(t.yaw)];
  return [t.x + x * c + z * s, t.z - x * s + z * c];
}

/** The square under the Rebels' ship. A duel needs 13 m of floor, and room for the camera to 22
 * (duel-arenas.ts). */
export const MARKET = { x: 97, z: 6, floor: 13, clear: 22 };
/** The Pirates' fighting pit: a ring of plates 15 m out. */
export const PIT = { x: -29, z: 0, r: 15 };
/** Their piers: how far across the street each lies, and how long it is. All start 6 m inland. */
export const PIERS = [
  { z: 34, long: 52 },
  { z: 60, long: 38 },
  { z: -26, long: 44 },
] as const;
export const PIER = { wide: 4.4, top: 2.4 } as const;

/** The pirates' outpost, in a gap between two ridges in the northern dunes: the first place you reach
 * on foot from the crash, coming in from the east (lib/art/outpost.ts). */
export const OUTPOST: Town = { x: -800, z: 2888, r: 120, yaw: Math.atan2(-16, -145) };

export type TownSide = 'rebel' | 'pirate' | 'outpost';
export const TOWNS: Record<TownSide, { name: string; href: string; at: Town }> = {
  rebel: { name: 'Rebel town', href: '/rebel-town', at: REBEL_TOWN },
  pirate: { name: 'Pirate town', href: '/pirate-town', at: PIRATE_TOWN },
  outpost: { name: 'The hidden outpost', href: '/pirate-outpost', at: OUTPOST },
};

/** Where the pirates who have a name stand: three people, and three lizards at the gate and the pit.
 * Kept clear for them (x, z, and which way they face). */
export const PIRATE_SPOTS = {
  hask: { x: -54, z: 8.4, yaw: Math.PI },
  dray: { x: -88, z: -2.5, yaw: -Math.PI / 2 },
  tamber: { x: 25, z: 9, yaw: Math.PI },
  skarn: { x: -101, z: 5.6, yaw: -Math.PI / 2 },
  vesk: { x: -101, z: -5.6, yaw: -Math.PI / 2 },
  grit: { x: -9, z: 5, yaw: -Math.PI / 2 },
} as const;

/** A place in a town's plan where somebody with a name stands, and which way they face; with `to`,
 * they walk there and back. */
export interface Post {
  x: number;
  z: number;
  yaw: number;
  to?: readonly [number, number];
}

/** Where the Rebels' robots are: their leader between the fires where the
 * market opens on the desert; a captain
 * before the bar and one at the fire, a pilot by the workshop, and a scout walking the gate. */
export type RebelName = 'leader' | 'tallCaptain' | 'sandCaptain' | 'pilot' | 'scout';
export const REBEL_SPOTS: Record<RebelName, Post> = {
  leader: { x: 118.6, z: 13.6, yaw: -Math.PI / 2 - 0.3 },
  tallCaptain: { x: -50, z: 8, yaw: Math.PI + 0.5 },
  sandCaptain: { x: 32.6, z: -7.4, yaw: -0.8 },
  pilot: { x: -12, z: -7.6, yaw: -0.6 },
  scout: { x: -101, z: -7.4, yaw: Math.PI / 2, to: [-76, -7.4] },
};

/** What somebody is doing where they stand. */
export type Deed = 'smoke' | 'drink' | 'warm' | 'stir' | 'mend';
/** Where the Rebels are busy with something, and what; the things they use are the town's. */
export const REBEL_DEEDS: readonly (Post & { does: Deed })[] = [
  // Round the two fire barrels, on the far side of them: the street sees their faces by the fire.
  { x: 36.4, z: -6.9, yaw: -0.2, does: 'warm' },
  { x: 38.4, z: -5.4, yaw: -1, does: 'smoke' },
  { x: -65.7, z: 7.3, yaw: -3, does: 'warm' },
  { x: -63.6, z: 6.4, yaw: -2.3, does: 'drink' },
  // At the tables of the bar, turned to whoever comes in from the gate.
  { x: -42.4, z: 5.4, yaw: -1.8, does: 'drink' },
  { x: -48.8, z: 5, yaw: -2.2, does: 'smoke' },
];

/** Everybody with a place of their own, on each side. */
export const POSTS: Record<TownSide, readonly Post[]> = {
  rebel: Object.values(REBEL_SPOTS),
  pirate: Object.values(PIRATE_SPOTS),
  outpost: [],
};

/** What the part of town at a place in its plan is called. */
export function partOf(side: TownSide, x: number, z: number): string {
  const near = (a: number, b: number, r: number) => Math.hypot(x - a, z - b) < r;
  if (side === 'rebel') {
    if (near(MARKET.x, MARKET.z, 32)) return 'The market';
    if (near(96, -58, 40)) return 'The crashed ship';
    if (x < -96) return 'The gate';
    if (Math.abs(z) < 12) return 'The street';
    return Math.hypot(x, z) > REBEL_TOWN.r ? 'The open sand' : 'Behind the street';
  }
  if (side === 'outpost') {
    if (x < -84) return 'The dunes';
    return x < -26 ? 'The crack' : 'The camp';
  }
  if (onPier(x, z)) return 'The piers';
  if (near(PIT.x, PIT.z, PIT.r)) return 'The pit';
  if (x < -96) return 'The gate';
  if (x > -62 && x < -46 && z > 10 && z < 30) return 'The tavern';
  if (x > 12) return 'The shipyard';
  return Math.abs(z) < 11 ? 'The street' : 'Behind the towers';
}

/** Whether a place in the Pirates' plan is on one of their piers. */
export const onPier = (x: number, z: number): boolean =>
  PIERS.some(
    (p) =>
      Math.abs(z - p.z) < PIER.wide / 2 && x > PIRATE_SHORE - 6 && x < PIRATE_SHORE - 6 + p.long,
  );
