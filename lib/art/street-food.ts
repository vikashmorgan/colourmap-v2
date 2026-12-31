/**
 * Where aliens cook on the neon street (docs/specs/drive-street-food.md): two restaurants and two
 * delicatessens on the ground floors of its houses. Pure: who is where. Asked 2026-12-31: "Add alien
 * restaurants and delis in the town floor", "Futuristic and groovy and Steam a bit Vintage".
 *
 * Places are in the front's own space, as it is built: x out of the wall toward the street, z along it.
 */

import { type FoodKind, FRONTS, type Front, HALF_WAY } from './neon-street';
import type { Spot } from './town-walk';

/** How deep the rooms are (m). */
export const DEEP = { kitchen: 5.4, diner: 7, jars: 5, smokehouse: 5.4 } as const;
/** How much bigger than a robot of the builder (1.8 m) everybody in the street is. */
export const BIG = 1.85;
/** The counters' tops and the stools' seats (m). */
export const COUNTER = 2;
export const STOOL = 1.3;
/** The ring counter of the diner: its middle, half its straight run, and the line its dishes go
 * round on. */
export const RING = { x: -3.3, z: 3.9, half: 4.6, r: 1.5 } as const;

/** The house each of them is in. */
export const houseOf = (food: FoodKind): Front => FRONTS.find((f) => f.food === food) as Front;

/** A place in a front's own space, as the whole street counts it. */
export function inStreet(f: Front, x: number, z: number): Spot {
  const mid = (f.z0 + f.z1) / 2;
  return [f.side * (HALF_WAY - x), mid - f.side * z];
}
/** Which way somebody in a front faces, as the whole street counts it. */
export const facing = (f: Front, yaw: number) => (f.side > 0 ? yaw + Math.PI : yaw);

/** What the header calls the pavement before each of them: after its sign, as everywhere here. */
export const FOOD_NAMES: Record<FoodKind, string> = {
  kitchen: 'The steaming bowl',
  diner: 'The planet on a plate',
  jars: 'The jar',
  smokehouse: 'The moon fish',
};
/** How far out of a front you stand before it (m). */
const BEFORE = 5.4;
export function foodBefore([x, z]: Spot): FoodKind | undefined {
  return FRONTS.find(
    (f) =>
      f.food &&
      z > f.z0 &&
      z < f.z1 &&
      Math.sign(x) === f.side &&
      Math.abs(x) < HALF_WAY &&
      HALF_WAY - Math.abs(x) < BEFORE,
  )?.food;
}

/** How long a dish takes once round the ring (s), and how many there are. */
export const DISHES = 12;
const ROUND = 46;
/** Where a dish on the ring is at a time: across, along, and which way it is carried. */
export function dishAt(i: number, t: number): [number, number, number] {
  const { x, z, half, r } = RING;
  const bend = Math.PI * r;
  const long = 4 * half + 2 * bend;
  let s = ((((i / DISHES + t / ROUND) % 1) + 1) % 1) * long;
  if (s < 2 * half) return [x + r, z - half + s, 0];
  s -= 2 * half;
  if (s < bend) {
    const a = s / r;
    return [x + Math.cos(a) * r, z + half + Math.sin(a) * r, -a];
  }
  s -= bend;
  if (s < 2 * half) return [x - r, z + half - s, Math.PI];
  const a = (s - 2 * half) / r;
  return [x - Math.cos(a) * r, z - half - Math.sin(a) * r, Math.PI - a];
}
