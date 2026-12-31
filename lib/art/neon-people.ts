/**
 * Walking in the neon street and who is out there (docs/specs/drive-neon-street.md). Pure: in the
 * street's own plan, z along it and x across it (neon-street.ts).
 */

import { COURT, ENDS, HALF_WAY, TOWER_FOOT } from './neon-street';
import { FOOD_NAMES, foodBefore } from './street-food';
import { chance, type Soul, stretch } from './town-people';
import type { Spot, TownMap, Walker } from './town-walk';

export const NEON_PLACE = { name: 'Neon street', href: '/neon-street' };

/** Chains hang across the street before its two ends (m). */
export const CHAINS = [ENDS[0] + 5, ENDS[1] - 5] as const;
/** Far enough from the middle for all of it. */
export const REACH = Math.max(-ENDS[0], ENDS[1]) + 4;
/** Where you come in, with the whole street before you. */
export const NEON_START: Walker = { pos: [-1.2, -78], yaw: 0, speed: 0 };
/** What you can go into from the street: the jazz cellar and the mafia restaurant. */
export type StreetDoor = 'cellar' | 'restaurant';
/** Where each door is. */
const DOOR_AT: Record<StreetDoor, Spot> = { cellar: [33, 0], restaurant: [8.5, 94] };
/** Where you come out of each, with your back to it: far enough from a wall to see yourself. */
export const OUT_OF: Record<StreetDoor, Walker> = {
  cellar: { pos: [30, 0], yaw: -Math.PI / 2, speed: 0 },
  restaurant: { pos: [2, 94], yaw: -Math.PI / 2, speed: 0 },
};
/** The street, coming out of one of its doors. */
export const streetFrom = (door: StreetDoor) => `${NEON_PLACE.href}?from=${door}`;
/** The door `from` in the address means, if it is one. */
export const doorNamed = (from?: string): StreetDoor | undefined =>
  (Object.keys(OUT_OF) as StreetDoor[]).find((d) => d === from);
/** The door you stand before, near enough to go in. */
export const doorAt = ([x, z]: Spot): StreetDoor | undefined =>
  (Object.keys(DOOR_AT) as StreetDoor[]).find(
    (d) => Math.hypot(x - DOOR_AT[d][0], z - DOOR_AT[d][1]) < 5.2,
  );

/** Where nobody can stand: in a house, past the chains, or on the stairs at the end of the court. */
export function shut(x: number, z: number): boolean {
  if (z < CHAINS[0] || z > CHAINS[1]) return true;
  if (Math.abs(x) < HALF_WAY) return false;
  return !(x > 0 && x < TOWER_FOOT - 1.5 && z > COURT.z0 && z < COURT.z1);
}

/** The parts of the street, each called after its sign: up to where it reaches along it. */
const PARTS: readonly [number, string][] = [
  [-60, 'The pipe bridge'],
  [-28, 'The oil can'],
  [12, 'The saxophone'],
  [36, 'The hand'],
  [70, 'The crocodile'],
  [Number.POSITIVE_INFINITY, 'The hotel'],
];
export function partOfStreet(x: number, z: number): string {
  if (x > HALF_WAY) return 'The jazz court';
  const food = foodBefore([x, z]);
  if (food) return FOOD_NAMES[food];
  return (PARTS.find(([to]) => z < to) as [number, string])[1];
}

/** Who stands talking, and round what spot: before the bars, at the corner, down in the court. */
const TALKS: readonly { at: Spot; r: number; n: number }[] = [
  { at: [5.6, -41], r: 1.3, n: 2 },
  { at: [-5, -37], r: 1.3, n: 2 },
  { at: [-5.2, 6], r: 1.5, n: 3 },
  { at: [19, -3], r: 1.4, n: 3 },
  { at: [26.5, 3.4], r: 1.3, n: 2 },
  { at: [5.2, 26], r: 1.3, n: 2 },
  { at: [5.2, 64], r: 1.5, n: 3 },
  { at: [-5, 96], r: 1.3, n: 2 },
];
/** Ways people walk: along both pavements, down the middle, and in and out of the court. */
const WAYS: readonly [Spot, Spot][] = [
  [
    [-3.8, -98],
    [-3.6, 40],
  ],
  [
    [3.4, 34],
    [3.8, -96],
  ],
  [
    [0.4, -20],
    [0.8, 110],
  ],
  [
    [-3.4, 130],
    [-3.8, 24],
  ],
  [
    [-2.4, 1],
    [30, 0.6],
  ],
  [
    [3.6, 132],
    [3.4, 40],
  ],
  [
    [2, -90],
    [1.6, 8],
  ],
];

/** Everybody out tonight. */
export function streetfolk(map: TownMap): Soul[] {
  const r = chance(619);
  let next = 0;
  const look = () => ({ lag: r(), who: next++ });
  const talks = TALKS.flatMap(({ at, r: far, n }) =>
    Array.from({ length: n }, (_, i): Soul | null => {
      const a = ((i + 0.4 * r()) / n) * Math.PI * 2;
      const spot = map.nearest(at[0] + Math.cos(a) * far, at[1] + Math.sin(a) * far, 1);
      if (!spot) return null;
      const yaw = Math.atan2(at[0] - spot[0], at[1] - spot[1]);
      return { a: spot, b: spot, yaw, pace: 0, ...look() };
    }).filter((s) => s !== null),
  );
  const walks = WAYS.flatMap(([from, to], i): Soul[] => {
    const way = stretch(map, from, to);
    if (!way) return [];
    return [{ a: way[0], b: way[1], yaw: 0, pace: 2 + 0.7 * r() + 0.05 * i, ...look() }];
  });
  return [...talks, ...walks];
}
