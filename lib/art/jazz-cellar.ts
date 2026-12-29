/**
 * The jazz cellar under the Mars city (docs/specs/drive-jazz-bars.md): where everything stands and where
 * you can walk. Pure, no three.js. The room is drawn in metres for robots of 1.8 m; in the game everybody
 * is about 3 m, so all of it stands `SIZE` times as big, and what is walked is in the game's own metres.
 */

import type { Spot } from './town-walk';

export const SIZE = 1.62;

/* ── The room, as it is drawn ─────────────────────────────── */

export const ROOM = { half: 6.5, wall: 2.1, crown: 5.7, from: -10, to: 10 } as const;
/** The great pipe: the band stands in its mouth. */
export const PIPE = { r: 2.6, y: 2.45, long: 13 } as const;
export const STAGE = { y: 0.36, r: 3.3, z: ROOM.from + 0.1 } as const;
export const BAR = { x: 3.95, from: -5.2, to: 4.6, high: 1.12, deep: 0.62 } as const;
export const STAIR = { x: -3.7, z: 7.2, r: 1.15, high: 4.9 } as const;
export const WHEEL = { x: -5.5, y: 1.5, z: 1.1, r: 1.75 } as const;
/** Tables: place, and who sits where round them (angles, 0 toward +z). */
export const TABLES: { x: number; z: number; seats: number[] }[] = [
  { x: -1.55, z: -4.3, seats: [0.5, 2.2, -1.7] },
  { x: 1.35, z: -3.6, seats: [0.1, -1.6] },
  { x: -0.35, z: -1.5, seats: [0.7, -1.4] },
  { x: -2.7, z: -0.8, seats: [0.3, 1.7] },
  { x: 1.5, z: 0.6, seats: [0.9, -0.7] },
  { x: -1.3, z: 2.4, seats: [0.2, -1.8] },
];
export const LAMP = { x: 0, y: 3.35, z: 0.2 } as const;
export const STOOLS = [-4.4, -3.3, -2.2, -1.1, 0, 1.1, 2.2, 3.3];
/** How far a chair stands from the middle of its table. */
export const SEAT = 0.72;

/** How high the vault is over a place this far from the middle. */
export function vaultAt(x: number): number {
  const u = Math.min(1, Math.abs(x) / ROOM.half);
  return ROOM.wall + (ROOM.crown - ROOM.wall) * Math.sqrt(1 - u * u);
}

/* ── Walking in it (the game's metres) ────────────────────── */

/** How far the map of it reaches. */
export const REACH = Math.hypot(ROOM.half, ROOM.to) * SIZE + 2;
/** A few steps from the stair, with the whole room before you. */
export const COMES_IN = { x: 0.1 * SIZE, z: 5.4 * SIZE, yaw: Math.PI } as const;

/** Outside the walls, on the stage, behind the bar, or in the works along the left wall. */
export function closedAt(gx: number, gz: number): boolean {
  const [x, z] = [gx / SIZE, gz / SIZE];
  const edge = 0.34;
  if (Math.abs(x) > ROOM.half - edge || z > ROOM.to - edge || z < ROOM.from + edge) return true;
  if (Math.hypot(x, z - STAGE.z) < STAGE.r + 0.2) return true;
  if (x > BAR.x - BAR.deep / 2 - 0.1 && z > BAR.from - 0.3 && z < BAR.to + 0.2) return true;
  // The pump, its two cylinders and the benches.
  return x < -4.85 && z < 6.5;
}

/** Everything round that stops you: middle x and z, and how wide. */
export function solids(): [number, number, number][] {
  const out: [number, number, number][] = [];
  for (const t of TABLES) {
    out.push([t.x, t.z, 0.4]);
    for (const a of t.seats) out.push([t.x + Math.sin(a) * SEAT, t.z + Math.cos(a) * SEAT, 0.26]);
  }
  for (const z of STOOLS) out.push([BAR.x - BAR.deep / 2 - 0.5, z, 0.2]);
  out.push([STAIR.x, STAIR.z, STAIR.r]);
  for (const z of [-4.4, 5]) out.push([-4.75, z, 0.42]);
  return out.map(([x, z, r]) => [x * SIZE, z * SIZE, r * SIZE]);
}

/** How far the camera can go back from here before it is in a wall. */
export function backFrom(x: number, z: number, dx: number, dz: number, far: number): number {
  const [w, n, s] = [(ROOM.half - 0.5) * SIZE, (ROOM.from + 0.5) * SIZE, (ROOM.to - 0.4) * SIZE];
  for (let d = 0.25; d < far; d += 0.25) {
    const [cx, cz] = [x + dx * d, z + dz * d];
    const stair = Math.hypot(cx / SIZE - STAIR.x, cz / SIZE - STAIR.z) < STAIR.r + 0.3;
    if (stair || Math.abs(cx) > w || cz < n || cz > s) return Math.max(0.8, d - 0.25);
  }
  return far;
}
/** How high it may be there: under the brick, and under the lamp of horns. */
export const underRoof = (x: number, z: number) => {
  const lamp = Math.hypot(x / SIZE - LAMP.x, z / SIZE - LAMP.z) < 1.5 ? LAMP.y - 0.5 : 9;
  return Math.min(vaultAt(x / SIZE) - 0.35, lamp) * SIZE;
};

/** Near enough to the stair to go up. */
export const atStair = ([x, z]: Spot) =>
  Math.hypot(x / SIZE - STAIR.x, z / SIZE - STAIR.z) < STAIR.r + 1.15;

/* ── Sitting down to listen ───────────────────────────────── */

export interface Shot {
  at: [number, number, number];
  look: [number, number, number];
  fov: number;
  /** Where it has drifted to at its end. */
  to: [number, number, number];
  time: number;
}
/** The pictures you see while you listen, one after the other, round and round. */
export const SHOTS: Shot[] = [
  { at: [0.15, 1.35, -3.5], to: [0.05, 1.45, -4.3], look: [0.1, 2.35, -10], fov: 58, time: 11 },
  { at: [1.25, 1.75, -5.5], to: [0.85, 1.6, -5.9], look: [0.32, 1.78, -8.05], fov: 34, time: 9 },
  { at: [-1.9, 1.55, 7.0], to: [-1.2, 1.65, 6.1], look: [0.5, 2.2, -7], fov: 52, time: 11 },
  { at: [-1.35, 1.3, -6.0], to: [-1.15, 1.3, -6.3], look: [-0.95, 1.35, -8.75], fov: 38, time: 9 },
  { at: [2.4, 1.6, 5.4], to: [2.2, 1.5, 4.2], look: [4.4, 1.55, -4], fov: 46, time: 9 },
  { at: [1.35, 1.2, -5.9], to: [1.55, 1.25, -6.1], look: [1.75, 1.75, -8.7], fov: 38, time: 9 },
];

/** Which picture it is after `t` seconds of looking at these, and how far through it (0 to 1). */
export function shotOf(shots: Shot[], t: number): { shot: Shot; nr: number; k: number } {
  let left = t % shots.reduce((s, v) => s + v.time, 0);
  for (const [nr, shot] of shots.entries()) {
    if (left < shot.time) return { shot, nr, k: left / shot.time };
    left -= shot.time;
  }
  return { shot: shots[0], nr: 0, k: 0 };
}
export const shotAt = (t: number) => shotOf(SHOTS, t);
