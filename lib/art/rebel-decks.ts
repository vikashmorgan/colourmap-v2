/**
 * What you walk on in the Rebel town that is not sand (docs/specs/drive-towns.md, "The ship"; asked
 * 2026-12-27: "you can enter from the wing that's on the sand" and "staircases, maybe 1 or 2 to go
 * behind"). Pure: one list of straight decks and stairs in the town's plan. The town builds its planks
 * and railings from it, and your feet read their height from it, so the two can never part.
 */

import { ARENA, inward, ringAt } from './rebel-plan';

/** A place in the plan: along the street, up, across it. */
export type Place = readonly [x: number, y: number, z: number];

export interface Deck {
  a: Place;
  b: Place;
  /** Half its width. */
  half: number;
  /** Which part of its left and of its right side has a railing (0 at a, 1 at b), seen from a to b. */
  left?: readonly [number, number];
  right?: readonly [number, number];
  /** A railing across its end at b. */
  shut?: boolean;
  /** It is a floor the ship has anyway: nothing is built for it. */
  bare?: boolean;
}

/** The stern: the middle of its torn end, how it lies, how high its middle is there and how much higher
 * at the tail, how long and how thick it is. It points out from the middle of the town. */
const [sternX, sternZ] = ringAt(62, ARENA);
export const STERN = {
  x: sternX,
  z: sternZ,
  yaw: inward(ARENA),
  y: 14,
  up: 26,
  long: 152,
  r: 36,
} as const;
/** Its floor, which is the arena's: how deep it runs in, and half its width. Then the sand goes on. */
export const STERN_FLOOR = { from: 4, to: -66, half: 13 } as const;
/** The rows of seats up both sides: where they begin and end, how many, and how far out and how high
 * the last one lies. */
export const SEATS = { from: -7, to: -62, rows: 11, out: 32.4, high: 9 } as const;
/** The door over the wing: how far down the hull, and how high its sill lies. */
export const STERN_DOOR = { x: -29.9, y: 9, half: 2.5 } as const;

/** A place on the stern's own axes (x from its tail to its torn end at 0), in the plan. */
export function sternAt([x, y, z]: Place): Place {
  const [c, s] = [Math.cos(STERN.yaw), Math.sin(STERN.yaw)];
  return [STERN.x + x * c + z * s, y, STERN.z - x * s + z * c];
}

const { x: DOOR, y: SILL, half: DOOR_HALF } = STERN_DOOR;
const inStern = (a: Place, b: Place, rest: Omit<Deck, 'a' | 'b'>): Deck => ({
  a: sternAt(a),
  b: sternAt(b),
  ...rest,
});

/** The gaps between the houses with stairs in them, over the pipeline and on to what lies behind. */
export const STAIRS = [217, 299.5] as const;
const BRIDGE = 4.6;
const both = { left: [0, 1], right: [0, 1] } as const;
const SEAT_MID = (SEATS.from + SEATS.to) / 2;
const SEAT_HALF = (SEATS.from - SEATS.to) / 2;

export const DECKS: readonly Deck[] = [
  // Up the wing that lies in the sand, and in through the door: you come out over the last row of seats.
  inStern([DOOR, 0.2, -66], [DOOR, SILL, -36], { half: DOOR_HALF, ...both }),
  inStern([DOOR, SILL, -36], [DOOR, SILL, -SEATS.out + 1], { half: DOOR_HALF }),
  inStern([STERN_FLOOR.from, 0.14, 0], [STERN_FLOOR.to, 0.14, 0], {
    half: STERN_FLOOR.half,
    bare: true,
  }),
  ...[-1, 1].map((s) =>
    inStern([SEAT_MID, 0.4, s * STERN_FLOOR.half], [SEAT_MID, SEATS.high, s * SEATS.out], {
      half: SEAT_HALF,
      bare: true,
    }),
  ),
  ...STAIRS.flatMap((deg): Deck[] => {
    const at = (r: number, y: number): Place => {
      const [x, z] = ringAt(r, deg);
      return [x, y, z];
    };
    return [
      { a: at(50, 0), b: at(57.5, BRIDGE), half: 1.25, ...both },
      { a: at(57.5, BRIDGE), b: at(67, BRIDGE), half: 1.25, ...both },
      { a: at(67, BRIDGE), b: at(74.5, 0), half: 1.25, ...both },
    ];
  }),
];

/** How high the deck lies over the sand at a place in the plan; 0 where there is none. */
export function deckAt(x: number, z: number): number {
  let high = 0;
  for (const { a, b, half } of DECKS) {
    const [dx, dz] = [b[0] - a[0], b[2] - a[2]];
    const long = Math.hypot(dx, dz);
    const along = ((x - a[0]) * dx + (z - a[2]) * dz) / long;
    const off = Math.abs((x - a[0]) * dz - (z - a[2]) * dx) / long;
    if (along < 0 || along > long || off > half) continue;
    high = Math.max(high, a[1] + ((b[1] - a[1]) * along) / long);
  }
  return high;
}
