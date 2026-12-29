/**
 * The insides of the communists on Mars (docs/specs/drive-communist-insides.md): the generals' hall, the
 * works and the old launch station. Where everything stands, where you can walk, what the camera shows.
 * Pure, no three.js. Everything here is in the rooms' own metres, made for robots of 1.8 m; you are about
 * 3 m in the game, so whoever walks here is drawn `SIZE` times smaller, and walks on a map that is that
 * much bigger.
 */

import type { Shot } from './jazz-cellar';

export const SIZE = 1.62;
export type RoomId = 'hall' | 'works' | 'pit';
export type P3 = [number, number, number];

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const ease = (x: number, from: number, to: number) => {
  const k = clamp01((x - from) / (to - from));
  return k * k * (3 - 2 * k);
};

/* ── The generals' hall ───────────────────────────────────── */

export const HALL = {
  r: 22.7,
  drum: 6.4,
  shell: 15.2,
  way: 4,
  door: { z: 27, half: 2.15, high: 5.7 },
  pillars: { x: 5.4, high: 9.6, z: [13.2, 8.6, 4, -0.6, -5.2, -9.8] },
  bears: { x: 2.95, z: 19.2 },
  dais: { z: -12.4, y: 0.96 },
  screen: -16.4,
} as const;
/** The steps up to the general: how wide and how deep each one is, the lowest first. */
export const STEPS = Array.from({ length: 4 }, (_, i) => ({
  wide: 9.4 - i * 0.7,
  deep: 7 - i * 0.62,
  top: (i + 1) * 0.24,
}));

function hallGround(x: number, z: number): number {
  let y = 0;
  for (const s of STEPS)
    if (Math.abs(x) < s.wide / 2 && z < HALL.screen + s.deep && z > HALL.screen) y = s.top;
  return y;
}
function hallClosed(x: number, z: number): boolean {
  if (z > HALL.door.z - 0.7 || z < HALL.screen + 0.4) return true;
  if (Math.abs(x) < HALL.way - 0.5 && z > 17) return false;
  // Between the wall of the way in and the wall of the drum there is nothing to see.
  return Math.hypot(x, z) > HALL.r - 0.8 || (Math.abs(x) < HALL.way + 1 && z > 17);
}

/* ── The works ────────────────────────────────────────────── */

export const WORKS = { half: 10, long: 16.5, high: 10, rise: 3.2, slot: 1.7, bay: 5.5 } as const;
/** The door out of it, in the wall behind you as you come in. */
export const WORKS_DOOR = { x: 4.6, half: 1.5, high: 3.6 } as const;
/** The racer that is done, and the cart of parts in the lane. */
export const DONE = { x: -3.1, z: 8.2, r: 1.7 } as const;
export const CART = { x: -4.33, z: 4.72, r: 0.85 } as const;

/* ── The launch station ───────────────────────────────────── */

export const PIT = { r: 9.4, high: 9.6, mouth: 4.35, mouthHigh: 6, hole: 5.2, body: 4.3 } as const;
export const WALK = { r: 7.9, y: 5.1 } as const;
export const DESK = { r: 7.75, wide: 3.1, a: [-2.3, -1.86, -1.42, -0.98] } as const;
/** Where the endless game stands, and how far from it they sit. */
export const CHESS = { x: -2.75, z: 2.75, turn: 0.35, off: 0.78, high: 0.62 } as const;

/** How deep the sand lies: in from the mouth and up along the walls. */
export function sand(x: number, z: number): number {
  const inward = ease(z, 2.6, 10.5) * (0.25 + 0.75 * ease(Math.abs(x), 0.7, 4.6));
  const wall =
    ease(Math.hypot(x, z), 7.2, 9.6) *
    0.5 *
    (0.35 + 0.65 * Math.sin(Math.atan2(x, z) * 2.4 + 0.6) ** 2);
  return inward * 1.15 + wall + 0.02 * Math.sin(x * 5 + z * 2) * inward - 0.03;
}
/** The same sand, and what lies outside the mouth. */
export function dunes(x: number, z: number): number {
  if (z <= 9.6) return sand(x, z);
  return (
    0.25 + 0.55 * ease(Math.abs(x), 1, 6) + 0.1 * Math.sin(x * 0.7 + z * 0.4) + (z - 9.6) * 0.03
  );
}
function pitClosed(x: number, z: number): boolean {
  if (z > 11.6) return true;
  if (Math.abs(x) < PIT.mouth - 0.45 && z > 7) return false;
  return Math.hypot(x, z) > PIT.r - 0.5;
}

/* ── Walking through them ─────────────────────────────────── */

export interface Plan {
  /** What it is called, and what is said while it comes. */
  name: string;
  /** How far the map of it reaches. */
  reach: number;
  /** Where you stand as you come in. */
  comesIn: { x: number; z: number; yaw: number };
  /** Its door, how near you must be to it, and where it leads. */
  door: { x: number; z: number; near: number; to: RoomId; label: string };
  ground: (x: number, z: number) => number;
  /** Where nobody can stand, whatever is there to be seen. */
  closed: (x: number, z: number) => boolean;
  /** Where its sound comes from, when it is one thing in the room: how far off it is heard. */
  radio?: { x: number; z: number; far: number };
  /** Round things that are not part of the room itself. */
  solids: [number, number, number][];
  /** The camera stays under this. */
  roof: number;
  /** The first look, before it comes down to your shoulder. */
  first: { at: P3; look: P3 };
  /** The pictures you see while you look around, one after the other. */
  shots: Shot[];
}

export const PLANS: Record<RoomId, Plan> = {
  hall: {
    name: "The generals' hall",
    reach: 29,
    comesIn: { x: 0, z: 21.8, yaw: Math.PI },
    door: { x: 0, z: 26, near: 1.7, to: 'works', label: 'On to the factory' },
    ground: hallGround,
    closed: hallClosed,
    solids: [-1, 1].map((s) => [s * HALL.bears.x, HALL.bears.z, 0.9]),
    roof: 7.5,
    first: { at: [0, 3.4, 25.4], look: [0, 2.9, -12] },
    shots: [
      { at: [0, 1.75, 25.4], to: [0, 1.85, 23.6], look: [0, 2.6, -12], fov: 54, time: 10 },
      { at: [0.5, 1.7, 24.6], to: [0.2, 1.6, 23.7], look: [-0.9, 1.9, 12], fov: 60, time: 8 },
      { at: [1.6, 1.95, -6.2], to: [1.1, 1.9, -7.2], look: [-0.1, 1.95, -12.8], fov: 44, time: 10 },
      { at: [0.3, 1.7, 1.9], to: [0, 1.65, 0.9], look: [-1.2, 1.45, -6], fov: 56, time: 9 },
      { at: [0, 4.6, -9.4], to: [0, 5.4, -8.8], look: [0, 1.4, 14], fov: 58, time: 9 },
    ],
  },
  works: {
    name: 'The factory',
    reach: 20,
    comesIn: { x: 5.3, z: 13.2, yaw: Math.PI },
    door: { x: WORKS_DOOR.x, z: 16.2, near: 1.9, to: 'pit', label: 'On to the launch station' },
    ground: () => 0,
    radio: { x: -3.3, z: 10.5, far: 18 },
    closed: (x, z) => Math.abs(x) > WORKS.half - 0.5 || Math.abs(z) > WORKS.long - 0.4,
    solids: [
      [DONE.x, DONE.z, DONE.r],
      [CART.x, CART.z, CART.r],
    ],
    roof: 8,
    first: { at: [1.2, 3.6, 15.4], look: [0, 4.2, -12] },
    shots: [
      { at: [0.2, 2.5, 14.6], to: [0.2, 2.6, 13.2], look: [-0.2, 4.3, -12], fov: 62, time: 10 },
      { at: [0.7, 3.4, -2.6], to: [0.6, 3.6, -4.2], look: [0.5, 5.9, -16], fov: 72, time: 11 },
      { at: [-2, 1.7, 11.2], to: [-1.7, 1.75, 10.6], look: [-4, 2.2, -3], fov: 56, time: 9 },
      { at: [4.6, 1.9, 1.6], to: [4.6, 2.0, 0.4], look: [5.6, 4.0, -9.6], fov: 58, time: 9 },
    ],
  },
  pit: {
    name: 'The old launch station',
    reach: 14,
    comesIn: { x: -1.1, z: 8.4, yaw: Math.PI - 0.1 },
    door: { x: 0, z: 10.8, near: 1.7, to: 'hall', label: "On to the generals' hall" },
    ground: (x, z) => Math.max(0, dunes(x, z)),
    closed: pitClosed,
    solids: [[CHESS.x, CHESS.z, 0.6]],
    roof: WALK.y - 0.35,
    first: { at: [0.9, 2.6, 11.2], look: [-0.1, 3.0, -3] },
    shots: [
      { at: [0.7, 1.75, 8.9], to: [0.4, 1.75, 8.0], look: [-0.1, 2.9, -3], fov: 66, time: 11 },
      { at: [-2, 1.75, 0.4], to: [-2.2, 1.75, 0.0], look: [-7, 1.75, -1.1], fov: 76, time: 9 },
      { at: [-1.6, 1.45, 5.1], to: [-1.9, 1.4, 4.8], look: [-2.6, 1.1, 1.8], fov: 56, time: 9 },
      { at: [-0.3, 1.6, 4.6], to: [0.1, 1.6, 4.4], look: [2.3, 1.95, 0.7], fov: 60, time: 9 },
      { at: [0.4, 1.9, 3.4], to: [1.0, 1.9, 3.0], look: [4.5, 2.7, -7.5], fov: 66, time: 10 },
    ],
  },
};
export const ROOM_IDS = Object.keys(PLANS) as RoomId[];

/** How far the camera can go back from here before it leaves the room. */
export function backFrom(
  plan: Plan,
  x: number,
  z: number,
  dx: number,
  dz: number,
  far: number,
  open: (x: number, z: number) => boolean = () => true,
): number {
  for (let d = 0.1; d < far; d += 0.15) {
    const [cx, cz] = [x + dx * d, z + dz * d];
    if (plan.closed(cx, cz) || !open(cx, cz)) return Math.max(0, d - 0.3);
  }
  return far;
}

/** Near enough to the door to go on. */
export const atDoor = ({ door }: Plan, x: number, z: number) =>
  Math.hypot(x - door.x, z - door.z) < door.near;

/** How near you are to the radio: 1 beside it, 0 where it is far. 1 everywhere in a room that is all sound. */
export function nearRadio({ radio }: Plan, x: number, z: number): number {
  if (!radio) return 1;
  return Math.max(0, 1 - Math.max(0, Math.hypot(x - radio.x, z - radio.z) - 1.5) / radio.far);
}
