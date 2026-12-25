/**
 * The rocks in the dunes as the lizard meets them (docs/specs/drive-lizard.md): the sand banked
 * against each formation, and the rock itself up to a steep slope, is ground to run up and over; only
 * what is steeper is a wall. Clefts too narrow for a lizard are filled with sand. Read off the very
 * shapes the rocks are drawn from (mars-formations.ts). Pure: no three.js.
 */

import type { Post } from './lizard-land';
import { FORMATIONS, type Formation, STYLES } from './mars-formations';

/** The grid the rocks are read on (m). */
export const CELL = 3;
/** The steepest rock a lizard climbs (its rise over its run); steeper is a face to go round. */
export const STEEP = 2.2;
/** No rock here. */
export const NONE = -1e3;

export interface Rocks {
  /** The height of a formation's sand or rock over the plain, or NONE. */
  height(x: number, z: number): number;
  /** The steep faces, as posts. Each has the height of its rock over the plain: from above, you may
   * jump off it. */
  walls: Post[];
  /** The sand that lies in the clefts, to be drawn. */
  gullies: Gully[];
}

/** A square sheet of heights, `n` by `n`, CELL apart, from its corner. */
export interface Gully {
  x0: number;
  z0: number;
  n: number;
  /** How high the ground is, sand and all. */
  h: Float32Array;
  /** How deep the sand is on the rock there. */
  deep: Float32Array;
}

/** The top of a formation's lowest surface over a point of its own space: sand under an arch. */
export function topAt(f: Formation, x: number, z: number): number {
  const { field, half } = STYLES[f.kind];
  if (Math.abs(x) > half[0] || Math.abs(z) > half[1]) return NONE;
  let y = -2;
  for (let i = 0; i < 90; i++) {
    const d = field(x, y, z);
    if (d > -0.05) return y > -2 ? y : NONE;
    y += Math.max(0.1, -d);
  }
  return y;
}

/** How round the bottom of a filled cleft is (m). */
const ROUND = 4;
/** How far each way a cleft is felt for, in cells. */
const FEEL = 5;

/**
 * Lays sand in every cleft until its bottom is as round as ROUND: a closing by a paraboloid, which
 * goes one way and then the other because a square is a sum. Slopes and crests stay as they are.
 */
export function fillClefts(h: Float32Array, n: number): Float32Array {
  const pass = (from: Float32Array, step: number, sign: 1 | -1) => {
    const out = new Float32Array(from.length);
    for (let k = 0; k < from.length; k++) {
      if (from[k] < 0) {
        out[k] = NONE;
        continue;
      }
      const i = step === 1 ? k % n : Math.floor(k / n);
      let best = from[k];
      for (let d = -FEEL; d <= FEEL; d++) {
        if (i + d < 0 || i + d >= n) continue;
        const v = from[k + d * step];
        if (v < 0) continue;
        const bowl = v - (sign * (d * CELL) ** 2) / (2 * ROUND);
        best = sign > 0 ? Math.max(best, bowl) : Math.min(best, bowl);
      }
      out[k] = best;
    }
    return out;
  };
  let full = pass(pass(pass(pass(h, 1, 1), n, 1), 1, -1), n, -1);
  // The wind smooths what lies there.
  for (let turn = 0; turn < 3; turn++)
    full = full.map((y, k) => {
      if (y - h[k] < 0.3) return y;
      const near = [k - 1, k + 1, k - n, k + n].map((q) => full[q] ?? NONE);
      if (near.some((v) => v < 0)) return y;
      return Math.max(h[k], (y * 2 + near[0] + near[1] + near[2] + near[3]) / 6);
    });
  return full;
}

function sheetOf(f: Formation): Gully {
  const reach = Math.hypot(...STYLES[f.kind].half) * f.scale + CELL;
  const n = Math.ceil((reach * 2) / CELL) + 1;
  const [x0, z0] = [f.x - reach, f.z - reach];
  const h = new Float32Array(n * n);
  const [c, s] = [Math.cos(f.yaw), Math.sin(f.yaw)];
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const dx = x0 + i * CELL - f.x;
      const dz = z0 + j * CELL - f.z;
      // Back into the formation's own space: the inverse of onPlain.
      const top = topAt(f, (dx * c - dz * s) / f.scale, (dx * s + dz * c) / f.scale);
      h[j * n + i] = top === NONE ? NONE : top * f.scale;
    }
  const full = fillClefts(h, n);
  return { x0, z0, n, h: full, deep: full.map((y, k) => y - h[k]) };
}

export function readRocks(near: (f: Formation) => boolean): Rocks {
  const sheets = FORMATIONS.filter(near).map(sheetOf);
  const walls: Post[] = [];
  for (const { x0, z0, n, h } of sheets)
    for (let j = 1; j < n - 1; j++)
      for (let i = 1; i < n - 1; i++) {
        const k = j * n + i;
        if (h[k] < 0) continue;
        const flat = (v: number) => Math.max(0, v);
        const dx = (flat(h[k + 1]) - flat(h[k - 1])) / (2 * CELL);
        const dz = (flat(h[k + n]) - flat(h[k - n])) / (2 * CELL);
        if (Math.hypot(dx, dz) > STEEP)
          walls.push({ x: x0 + i * CELL, z: z0 + j * CELL, r: CELL * 0.8, top: h[k] });
      }
  return {
    walls,
    gullies: sheets,
    height(x, z) {
      let best = NONE;
      for (const { x0, z0, n, h } of sheets) {
        const u = (x - x0) / CELL;
        const v = (z - z0) / CELL;
        const [i, j] = [Math.floor(u), Math.floor(v)];
        if (i < 0 || j < 0 || i >= n - 1 || j >= n - 1) continue;
        const k = j * n + i;
        // Past the edge of its sand there is nothing to blend with.
        if (h[k] < 0 || h[k + 1] < 0 || h[k + n] < 0 || h[k + n + 1] < 0) continue;
        const [a, b] = [u - i, v - j];
        const top = h[k] + (h[k + 1] - h[k]) * a;
        const low = h[k + n] + (h[k + n + 1] - h[k + n]) * a;
        best = Math.max(best, top + (low - top) * b);
      }
      return best;
    },
  };
}
