/**
 * The Rebel town and the Pirate town on Mars (asked 2026-12-26: "a cool like rebel town and a cool
 * pirate town. And they all both need their atmosphere"). Pure: where each stands, how far its
 * sky reaches, and what stands along its street.
 *
 * Both are built at the size of whoever walks in them, and each is a place of its own
 * (docs/specs/drive-towns.md): these are the spots on Mars they belong to. In each plan x runs along the street, from the gate toward its landmark, and z across it.
 */

import { TELLER } from './fortune';
import { MARS_SUN } from './mars-light';
import { ARENA, BIKER_BAR, RING, ringAt, ringOf } from './rebel-plan';
import { byTheTwins, TWINS, TWINS_PART, type TwinName } from './twins';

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

/** The other way: a place in the world's x and z, in a town's plan. */
export function fromTown(t: Town, wx: number, wz: number): [number, number] {
  const [c, s] = [Math.cos(t.yaw), Math.sin(t.yaw)];
  const [dx, dz] = [wx - t.x, wz - t.z];
  return [dx * c - dz * s, dx * s + dz * c];
}

/** The square under the Rebels' ship. A duel needs 13 m of floor, and room for the camera to 22
 * (duel-arenas.ts). */
export const MARKET = { x: 97, z: 6, floor: 13, clear: 22 };
/** The hall in the back of the Rebels' ship: its middle, and how far round it the sand lies level. */
export const SHIP_HALL = { x: 160, z: 2, r: 44, from: 127, end: 189, half: 23 };
/** The stew pot at the end of the street, and the two old pumps: by the workshop, and in the hall. */
export const STEW = { x: 56, z: 5.4 };
export const PUMPS = [
  { x: -15, z: -21 },
  { x: 140, z: -8.6 },
] as const;
/** Drums with a fire in them, to stand round. */
export const DRUMS = [
  { x: -66, z: 5.4 },
  { x: 36, z: -5 },
] as const;
/** The masts down both sides of the Rebels' street, and how far out they stand. */
export const MASTS = { from: -90, step: 15, n: 4, out: 9.6 };

/** What somebody is doing where they stand. */
export type Deed = 'smoke' | 'drink' | 'warm' | 'stir' | 'mend';
/** Somebody in the Rebel town who is busy: where their feet are, the way they face, and what with.
 * The things they use are the town's. */
export type Busy = Post & { does: Deed };
/** Standing `away` metres from a thing, `turn` round it, and looking at it. */
const by = (at: { x: number; z: number }, turn: number, away: number, does: Deed): Busy => ({
  x: at.x - Math.sin(turn) * away,
  z: at.z - Math.cos(turn) * away,
  yaw: turn,
  does,
});
/** Leaning with the back against a mast, facing the street. */
const lean = (i: number, side: number): Busy => ({
  x: MASTS.from + i * MASTS.step,
  z: side * (MASTS.out - 0.55),
  yaw: side > 0 ? Math.PI : 0,
  does: 'smoke',
});
export const REBEL_DEEDS: readonly Busy[] = [
  // The first fire inside the gate: two warm their hands, and one looks on with a smoke.
  by(DRUMS[0], 0.5, 1.6, 'warm'),
  by(DRUMS[0], 2.7, 1.6, 'warm'),
  lean(2, 1),
  // Outside the bar.
  { x: -50.6, z: 7.4, yaw: Math.PI / 2, does: 'drink' },
  { x: -48.2, z: 7.4, yaw: -Math.PI / 2, does: 'drink' },
  // The pump by the workshop.
  by({ x: PUMPS[0].x, z: PUMPS[0].z + 0.3 }, Math.PI, 1.05, 'mend'),
  lean(4, 1),
  by(DRUMS[1], Math.PI, 1.6, 'warm'),
  by(DRUMS[1], -1.1, 1.6, 'warm'),
  // The stew, and two who wait for it.
  by(STEW, 0.4, 1.15, 'stir'),
  by(STEW, 2.5, 1.9, 'drink'),
  by(STEW, -1.7, 1.9, 'drink'),
  // The pump in the ship's hall.
  by({ x: PUMPS[1].x, z: PUMPS[1].z + 0.3 }, Math.PI, 1.05, 'mend'),
];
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

/** Where the Rebels' robots are: Uncle Jim, the boss of the town, between the fires where the
 * market opens on the desert; a captain
 * before the bar and one at the fire, a pilot by the workshop, a scout walking the gate, and the Twins on
 * guard at it. */
export type RebelName = 'uncleJim' | 'tallCaptain' | 'sandCaptain' | 'pilot' | 'scout' | TwinName;
export const REBEL_SPOTS: Record<RebelName, Post> = {
  uncleJim: { x: 118.6, z: 13.6, yaw: -Math.PI / 2 - 0.3 },
  tallCaptain: { x: -44, z: 7.4, yaw: Math.PI + 0.5 },
  sandCaptain: { x: 32.6, z: -7.4, yaw: -0.8 },
  pilot: { x: -9, z: -19, yaw: 2.2 },
  scout: { x: -101, z: -7.4, yaw: Math.PI / 2, to: [-76, -7.4] },
  dusk: TWINS.dusk,
  dawn: TWINS.dawn,
};

/** Everybody with a place of their own, on each side. */
export const POSTS: Record<TownSide, readonly Post[]> = {
  rebel: Object.values(REBEL_SPOTS),
  pirate: Object.values(PIRATE_SPOTS),
  outpost: [],
};

/** How high the plates of the hall in the Rebels' ship lie over the sand, and the step up to its
 * control room (components/space/rebel-ship.ts). 0 outside it. */
export function hallFloor(x: number, z: number): number {
  const out = Math.abs(z - SHIP_HALL.z);
  if (x < SHIP_HALL.from || x > SHIP_HALL.end || out > SHIP_HALL.half) return 0;
  const step = Math.min(1, Math.max(0, x - SHIP_HALL.end + 11.8));
  return out < 10.5 ? 0.14 + 0.36 * step : 0.14;
}

/** What you stand before when you can go into the bikers' bar. */
export const BIKERS_DOOR = 'The bikers’ bar';
/** What you read when you stand before the boss of the town, from this near (m). */
export const BOSS = { name: 'Uncle Jim, boss of the town', near: 8 } as const;
/** What the part of town at a place in its plan is called. */
export function partOf(side: TownSide, x: number, z: number): string {
  const near = (a: number, b: number, r: number) => Math.hypot(x - a, z - b) < r;
  if (side === 'rebel') {
    if (near(REBEL_SPOTS.uncleJim.x, REBEL_SPOTS.uncleJim.z, BOSS.near)) return BOSS.name;
    if (byTheTwins(x, z)) return TWINS_PART.name;
    if (near(SHIP_HALL.x, SHIP_HALL.z, 32)) return 'The ship';
    if (near(MARKET.x, MARKET.z, 32)) return 'The market';
    if (near(...ringAt(BIKER_BAR.rad + 1, BIKER_BAR.deg), 6)) return BIKERS_DOOR;
    if (near(TELLER.x, TELLER.z, 9)) return 'The fortune teller';
    const { r, deg } = ringOf(x, z);
    const off = ((deg - ARENA) * Math.PI) / 180;
    if (r * Math.cos(off) > 50 && r * Math.cos(off) < 132 && Math.abs(r * Math.sin(off)) < 34)
      return 'The arena';
    if (x < -96 && r < RING.wall + 100 && Math.abs(z) < 24) return 'The gate';
    if (r > RING.wall + 3) return 'The open sand';
    if (r < RING.square + 2) return 'The square';
    if (Math.abs(z) < 12) return 'The street';
    return 'Behind the street';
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
