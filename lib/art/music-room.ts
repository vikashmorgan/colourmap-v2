/**
 * The aliens' music room (docs/specs/drive-music-room.md): where everything stands and where you can go.
 * Pure, no three.js. A round hall, the same on both sides: in the middle a black pool of magnetic liquid,
 * seven aliens round it. Drawn in metres for somebody of 1.8 m; what is walked is in the game's own.
 */

import { LOOP, ORB, PARTS, SPAN } from './alien-jam';
import { type Shot, shotIn } from './bar-shots';

export const SIZE = 1.62;
export const HALL = { r: 15, high: 13 } as const;
export const POOL = 7.2;
/** The wheel in the pool: from where to where its colours lie. */
export const BAND = { from: 3.5, to: 6.1 } as const;
/** The ball that floats over the middle. */
export const BALL = { y: 3.5, r: 0.92 } as const;

const at = (deg: number, r: number): [number, number] => {
  const a = (deg * Math.PI) / 180;
  return [Math.sin(a) * r, -Math.cos(a) * r];
};
export interface Stand {
  /** How far round they stand from the far end, to your right as +. */
  deg: number;
  at: [number, number];
  /** They look at the middle. */
  yaw: number;
}
const stand = (deg: number, r: number): Stand => {
  const p = at(deg, r);
  return { deg, at: p, yaw: Math.atan2(-p[0], -p[1]) };
};
const FAR = { melt: [0, 10.6], giant: [39, 10.9], voice: [84, 11], water: [126, 10.4] } as const;
/** Where each of the seven stands, in the order of PARTS. */
export const STANDS: readonly Stand[] = PARTS.slice(0, ORB).map(({ sound, side }) => {
  const [deg, r] = FAR[sound as keyof typeof FAR];
  return stand(deg * side, r);
});

/** What you touch when you play one: a ball round them and what they play (as it is drawn). */
export const TOUCH: readonly { at: [number, number, number]; r: number }[] = [
  ...STANDS.map(({ at: [x, z] }, i) => {
    const big = { melt: [3, 3], giant: [3, 2.5], voice: [2, 1.7], water: [1.4, 1.35] } as const;
    const [y, r] = big[PARTS[i].sound as keyof typeof big];
    const k = PARTS[i].sound === 'melt' ? 1.08 : 0.92;
    return { at: [x * k, y, z * k] as [number, number, number], r };
  }),
  { at: [0, BALL.y, 0], r: BALL.r * 1.25 },
];

/** Which chord lies under a place on the pool, or null in the black. The first begins at the far end. */
export function chordAt(x: number, z: number): number | null {
  const r = Math.hypot(x, z);
  if (r < BAND.from - 0.4 || r > BAND.to + 0.4) return null;
  const u = Math.atan2(x, -z) / (Math.PI * 2);
  return Math.floor((((u % 1) + 1) % 1) * LOOP.length) % LOOP.length;
}
/** Where in its range a note is, 0 to 1. */
export const heightOf = (who: number, midi: number) =>
  Math.min(1, Math.max(0, (midi - PARTS[who].low) / SPAN));

/* ── Walking in it (the game's metres) ────────────────────── */

/** The dome of liquid round the hall, as it stands on the sand. */
export const SHELL = { r: 16.4, high: 14.6 } as const;
/** Its door, on the line of the mirror: half as wide as this, and this high. */
export const DOOR = { half: 1.7, high: 4.6 } as const;
/** The sand before it that you can walk on: this far to the sides, and this far out. */
export const SAND = { half: 12, to: 34 } as const;

export const REACH = SAND.to * SIZE + 2;
/** You come over the sand, with the whole dome before you. */
export const COMES_IN = { x: 0, z: 29 * SIZE, yaw: Math.PI } as const;
/** Where you stand when you get up from your seat. */
export const GETS_UP = { x: 0, z: 11.2 * SIZE, yaw: Math.PI } as const;
const EDGE = 0.9;

/** How far you have come: on the sand, in the hall, on the pool, or in the middle of it. */
export type Where = 'sand' | 'hall' | 'pool' | 'middle';
export const MIDDLE = 1.3;
export function whereIs(x: number, z: number): Where {
  const r = Math.hypot(x, z) / SIZE;
  if (r > HALL.r) return 'sand';
  if (r > POOL) return 'hall';
  return r > MIDDLE ? 'pool' : 'middle';
}

export const closedAt = (x: number, z: number): boolean => {
  const [u, v] = [Math.abs(x) / SIZE, z / SIZE];
  const r = Math.hypot(u, v);
  if (r < HALL.r - EDGE) return false;
  if (v > 0 && u < DOOR.half - 0.45 && r < SHELL.r + 1.4) return false;
  return r < SHELL.r + 1.2 || v < 8 || u > SAND.half || v > SAND.to;
};
export function solids(): [number, number, number][] {
  return STANDS.flatMap(({ at: [x, z], deg }, i): [number, number, number][] => {
    const own: [number, number, number] = [x * SIZE, z * SIZE, 0.5 * SIZE];
    const [tx, tz] = at(deg, Math.hypot(x, z) - (PARTS[i].sound === 'melt' ? -1.5 : 1.3));
    return [own, [tx * SIZE, tz * SIZE, (i ? 0.8 : 1.3) * SIZE]];
  });
}
/** Whether a camera can be there: in the hall, in the door, or outside and clear of the spikes. */
const openAt = (x: number, z: number, door: boolean): boolean => {
  const r = Math.hypot(x, z) / SIZE;
  return (
    r < HALL.r - 1.8 || r > SHELL.r + 3 || (door && z > 0 && Math.abs(x) / SIZE < DOOR.half - 0.2)
  );
};
export function backFrom(x: number, z: number, dx: number, dz: number, far: number): number {
  // Once you are in the hall the camera comes in after you: it does not stay in the door.
  const inHall = Math.hypot(x, z) / SIZE < HALL.r - 1.8;
  for (let d = 0.25; d < far; d += 0.25)
    if (!openAt(x + dx * d, z + dz * d, !inHall)) return Math.max(0.8, d - 0.25);
  return far;
}
export const underRoof = (x: number, z: number) => {
  const r = Math.hypot(x, z) / SIZE;
  if (r > SHELL.r + 3) return 40 * SIZE;
  if (r > HALL.r - 1.8 && z > 0 && Math.abs(x) / SIZE < DOOR.half) return (DOOR.high - 0.9) * SIZE;
  const u = Math.min(1, r / HALL.r);
  return (HALL.high * Math.sqrt(1 - u * u) + 1.5) * SIZE;
};
/* ── Where you look from ──────────────────────────────────── */

/** Your seat: on the line of the mirror, a little above the pool. */
export function seat(t: number): Shot {
  const a = 0.05 * Math.sin(t * 0.11);
  const p: [number, number, number] = [
    Math.sin(a) * 12.1,
    5.7 + 0.2 * Math.sin(t * 0.17),
    Math.cos(a) * 12.1,
  ];
  return { at: p, to: p, look: [0, 1.9, -2.2], fov: 56, time: 1 };
}
const [HORN, SINGER, DRUM] = [STANDS[2], STANDS[3], STANDS[6]];
/** The film: each picture, one after the other, round and round. */
export const SHOTS: Shot[] = [
  { at: [0, 5, 12.4], to: [0, 3.4, 10.4], look: [0, 2.3, -3], fov: 54, time: 12 },
  { at: [0.01, 11.6, 0.6], to: [0.01, 9.6, 0.5], look: [0, 0, 0], fov: 62, time: 11 },
  {
    at: [SINGER.at[0] - 1.9, 2.5, SINGER.at[1] + 1.9],
    to: [SINGER.at[0] - 1.7, 2.3, SINGER.at[1] + 1.4],
    look: [0, 1.9, -1.2],
    fov: 56,
    time: 10,
  },
  { at: [-3.4, 0.9, 5.6], to: [-1.6, 0.8, 5.9], look: [1.6, 1.9, -5], fov: 50, time: 11 },
  {
    at: [HORN.at[0] - 1.2, 1.5, HORN.at[1] + 6.2],
    to: [HORN.at[0] - 2.2, 1.8, HORN.at[1] + 5.4],
    look: [HORN.at[0] - 0.3, 2.9, HORN.at[1] + 0.5],
    fov: 54,
    time: 10,
  },
  {
    at: [DRUM.at[0] - 3.4, 1.9, DRUM.at[1] - 2.6],
    to: [DRUM.at[0] - 3.1, 1.7, DRUM.at[1] - 1.7],
    look: [DRUM.at[0] - 0.4, 1.35, DRUM.at[1] - 0.2],
    fov: 46,
    time: 9,
  },
  { at: [-1.4, 2.0, -4.6], to: [1.4, 2.5, -4.6], look: [0, 3.1, -11], fov: 62, time: 11 },
];
export const filmAt = (t: number) => shotIn(SHOTS, t);
