/**
 * Where on Mars you ride (docs/specs/drive-lizard.md): the open dunes in the north, under the fallen
 * copper ring and the orange moon. How high the sand really stands, and what is solid. Pure: no
 * three.js.
 */

import type { Vec2 } from './lizard-ride';
import { marsCitySolids } from './mars-city';
import { MARS_WIND } from './mars-light';
import { FALLEN_RING, ringSolids } from './mars-ring';
import { DUNE_TILE, sandHeight } from './mars-sand';

/** The dunes you may ride in: a circle, soft at its edge. */
export const DUNES = { x: -300, z: 3300, r: 1300 };
/** Where a ride starts, and the way it faces (0 is +z). */
export interface Begin {
  at: Vec2;
  yaw: number;
}
/** Where you start, facing the fallen ring with the moon behind it. */
export const START: Begin = (() => {
  const at: Vec2 = [-640, 2590];
  return { at, yaw: Math.atan2(FALLEN_RING.x + 120 - at[0], FALLEN_RING.z - at[1]) };
})();

/** How high the biggest dune stands over the desert floor's own dips (m). */
export const DUNE_HIGH = 15;

/** The height of the very dunes the sand's picture draws, so what you climb is what you see. `level`
 * (0 to 1) is how flat the desert lies there. */
export function duneLift(x: number, z: number, level: number): number {
  const [wx, wz] = MARS_WIND;
  const u = -(x * wx + z * wz) / DUNE_TILE;
  const v = (x * wz - z * wx) / DUNE_TILE;
  return 0.12 + DUNE_HIGH * sandHeight(u - Math.floor(u), v - Math.floor(v)) * (1 - level);
}

/** Something solid, as a ring on the sand. */
export interface Post {
  x: number;
  z: number;
  r: number;
  /** How high it stands: from over that, it is no bar. Left out, it is endless. */
  top?: number;
}

/** Everything standing in the dunes that a rider would run into: what is lower than you ride. */
export function posts(): Post[] {
  const out: Post[] = [];
  const near = (x: number, z: number, r: number) =>
    Math.hypot(x - DUNES.x, z - DUNES.z) < DUNES.r + r + 60;
  for (const s of [...marsCitySolids(0), ...ringSolids(0)]) {
    // The rocks have their true shape instead (lizard-rocks.ts).
    if (s.tag === 'formation') continue;
    if (s.kind === 'ball') {
      // As wide as it is at your height; one that floats over you is no bar.
      const gap = Math.max(0, s.pos[1] - 5, -s.pos[1]);
      if (gap < s.r && near(s.pos[0], s.pos[2], s.r))
        out.push({ x: s.pos[0], z: s.pos[2], r: Math.sqrt(s.r ** 2 - gap ** 2) });
    } else if (s.kind === 'column') {
      if (s.y0 < 5 && near(s.x, s.z, s.r)) out.push({ x: s.x, z: s.z, r: s.r });
    }
  }
  return out;
}

/** Out of every post. */
export function clearOf(all: Post[], p: Vec2, r: number, y = Number.NEGATIVE_INFINITY): Vec2 {
  let [x, z] = p;
  for (const s of all) {
    if (s.top !== undefined && y > s.top - 0.4) continue;
    const dx = x - s.x;
    const dz = z - s.z;
    const min = s.r + r;
    if (Math.abs(dx) >= min || Math.abs(dz) >= min) continue;
    const d = Math.hypot(dx, dz);
    if (d >= min) continue;
    const k = d > 0.001 ? min / d : 0;
    x = k ? s.x + dx * k : s.x + min;
    z = s.z + dz * k;
  }
  return [x, z];
}

/** Out of every post, and back inside the dunes. */
export function holdIn(all: Post[], p: Vec2, r: number, y?: number): Vec2 {
  let [x, z] = clearOf(all, p, r, y);
  const dx = x - DUNES.x;
  const dz = z - DUNES.z;
  const d = Math.hypot(dx, dz);
  if (d > DUNES.r) {
    x = DUNES.x + (dx / d) * DUNES.r;
    z = DUNES.z + (dz / d) * DUNES.r;
  }
  return [x, z];
}
