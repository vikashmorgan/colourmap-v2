/**
 * Bodies of flesh, made of numbers (docs/specs/drive-blade.md, "The living lizard men"). Muscles are
 * set down as lumps along the bones; their skin is drawn over all of them at once, so an arm grows out
 * of a shoulder instead of being stuck in it. Asked 2026-12-27: "some real lizard men". Pure: no three.js.
 */

import type { V3 } from './blade-moves';

/** A lump: a tapering rod from `a` to `b`, or an egg (`r3`) about `a`. */
export interface Lump {
  /** The bone it goes with. */
  bone: number;
  a: V3;
  b?: V3;
  r0: number;
  r1?: number;
  r3?: V3;
  /** How softly it flows into what is there already (m). */
  soft?: number;
  /** Taken away instead of added. */
  hollow?: boolean;
}

export interface Flesh {
  position: Float32Array;
  normal: Float32Array;
  index: Uint32Array;
  /** Four bones a point, and how much each moves it. */
  bones: Uint16Array;
  weights: Float32Array;
}

const SOFT = 0.035;

/** How far a point is from one lump's skin (m; inside it, less than nothing). */
export function lumpAt(l: Lump, x: number, y: number, z: number): number {
  let px = x - l.a[0];
  let py = y - l.a[1];
  let pz = z - l.a[2];
  // Square roots by hand: `Math.hypot` is many times slower, and this runs millions of times.
  if (l.r3) {
    const ex = px / l.r3[0];
    const ey = py / l.r3[1];
    const ez = pz / l.r3[2];
    const k0 = Math.sqrt(ex * ex + ey * ey + ez * ez);
    const gx = ex / l.r3[0];
    const gy = ey / l.r3[1];
    const gz = ez / l.r3[2];
    const k1 = Math.sqrt(gx * gx + gy * gy + gz * gz);
    return k1 < 1e-6 ? -Math.min(l.r3[0], l.r3[1], l.r3[2]) : (k0 * (k0 - 1)) / k1;
  }
  let r = l.r0;
  if (l.b) {
    const bx = l.b[0] - l.a[0];
    const by = l.b[1] - l.a[1];
    const bz = l.b[2] - l.a[2];
    const along = (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz || 1);
    const t = along < 0 ? 0 : along > 1 ? 1 : along;
    px -= bx * t;
    py -= by * t;
    pz -= bz * t;
    r += ((l.r1 ?? r) - r) * t;
  }
  return Math.sqrt(px * px + py * py + pz * pz) - r;
}

/** All of them as one: how far a point is from the skin. */
export function skinAt(lumps: Lump[], x: number, y: number, z: number): number {
  let d = 9;
  for (const l of lumps) {
    const k = l.soft ?? SOFT;
    const e = l.hollow ? -lumpAt(l, x, y, z) : lumpAt(l, x, y, z);
    const h = Math.max(0, k - Math.abs(d - e)) / k;
    d = l.hollow ? Math.max(d, e) + h * h * k * 0.25 : Math.min(d, e) - h * h * k * 0.25;
  }
  return d;
}

/** Which way is out, at a point: felt at the four corners of a small pyramid round it. */
export function outAt(lumps: Lump[], p: V3, e = 0.002): V3 {
  const [x, y, z] = p;
  const a = skinAt(lumps, x + e, y - e, z - e);
  const b = skinAt(lumps, x - e, y - e, z + e);
  const c = skinAt(lumps, x - e, y + e, z - e);
  const d = skinAt(lumps, x + e, y + e, z + e);
  const gx = a - b - c + d;
  const gy = c + d - a - b;
  const gz = b + d - a - c;
  const l = Math.hypot(gx, gy, gz) || 1;
  return [gx / l, gy / l, gz / l];
}

/** Brings a point to `off` over the skin: clothes and straps lie on it like this. */
export function onto(lumps: Lump[], p: V3, off = 0): V3 {
  let q = p;
  for (let i = 0; i < 6; i++) {
    const d = skinAt(lumps, ...q) - off;
    if (Math.abs(d) < 5e-4) break;
    const n = outAt(lumps, q);
    q = [q[0] - n[0] * d, q[1] - n[1] * d, q[2] - n[2] * d];
  }
  return q;
}

/** How quickly a bone's hold on the skin fades with distance (m). */
const HOLD = 0.02;

const nearest = new Float32Array(256);
/** The four bones that move a point, strongest first. */
export function heldBy(lumps: Lump[], p: V3): [number, number][] {
  let least = 9;
  let most = 0;
  nearest.fill(9);
  for (const l of lumps) {
    if (l.hollow) continue;
    const d = lumpAt(l, p[0], p[1], p[2]);
    if (d < nearest[l.bone]) nearest[l.bone] = d;
    if (d < least) least = d;
    if (l.bone > most) most = l.bone;
  }
  const all: [number, number][] = [];
  for (let b = 0; b <= most; b++)
    if (nearest[b] < least + HOLD * 7) all.push([b, Math.exp((least - nearest[b]) / HOLD)]);
  all.sort((a, b) => b[1] - a[1]);
  all.length = Math.min(4, all.length);
  let sum = 0;
  for (const [, w] of all) sum += w;
  for (const a of all) a[1] /= sum;
  while (all.length < 4) all.push([0, 0]);
  return all;
}

/** Cells to a block: whole blocks far from the skin are passed over. */
const BLOCK = 8;

function around(lumps: Lump[]): [V3, V3] {
  const low: V3 = [9, 9, 9];
  const top: V3 = [-9, -9, -9];
  for (const l of lumps) {
    if (l.hollow) continue;
    for (const [p, r] of [
      [l.a, l.r0],
      [l.b ?? l.a, l.b ? (l.r1 ?? l.r0) : l.r0],
    ] as const)
      for (const i of [0, 1, 2]) {
        const w = l.r3?.[i] ?? r;
        low[i] = Math.min(low[i], p[i] - w);
        top[i] = Math.max(top[i], p[i] + w);
      }
  }
  return [low, top];
}

/** Draws the skin over the lumps, its points about `h` apart. */
export function flesh(lumps: Lump[], h: number): Flesh {
  const [low, top] = around(lumps);
  const o = low.map((n) => n - h * 2.5) as V3;
  const n = [0, 1, 2].map((i) => Math.ceil((top[i] - o[i] + h * 2.5) / h / BLOCK) * BLOCK);
  const [nx, ny, nz] = n.map((c) => c + 1);
  const id = (i: number, j: number, k: number) => i + nx * (j + ny * k);
  const step = [1, nx, nx * ny];
  const field = new Float32Array(nx * ny * nz).fill(1);
  const reach = (BLOCK * h * Math.sqrt(3)) / 2;
  const blocks: { at: V3; lumps: Lump[] }[] = [];
  for (let bk = 0; bk < n[2]; bk += BLOCK)
    for (let bj = 0; bj < n[1]; bj += BLOCK)
      for (let bi = 0; bi < n[0]; bi += BLOCK) {
        const mid = [bi, bj, bk].map((b, i) => o[i] + (b + BLOCK / 2) * h) as V3;
        // An egg's distance is only a guess far out: twice the room for those.
        const near = lumps.filter(
          (l) => lumpAt(l, ...mid) * (l.r3 ? 0.55 : 1) < reach + (l.soft ?? SOFT) + h,
        );
        if (near.every((l) => l.hollow)) continue;
        blocks.push({ at: [bi, bj, bk], lumps: near });
        for (let k = bk; k <= bk + BLOCK; k++)
          for (let j = bj; j <= bj + BLOCK; j++)
            for (let i = bi; i <= bi + BLOCK; i++)
              field[id(i, j, k)] = skinAt(near, o[0] + i * h, o[1] + j * h, o[2] + k * h);
      }

  // One point in every cell the skin goes through, then a square across every edge it crosses.
  const position: number[] = [];
  const normal: number[] = [];
  const bones: number[] = [];
  const weights: number[] = [];
  const index: number[] = [];
  const point = new Int32Array(nx * ny * nz).fill(-1);
  for (const { at, lumps: near } of blocks)
    for (let k = at[2]; k < at[2] + BLOCK; k++)
      for (let j = at[1]; j < at[1] + BLOCK; j++)
        for (let i = at[0]; i < at[0] + BLOCK; i++) {
          let [x, y, z, c] = [0, 0, 0, 0];
          for (let e = 0; e < 12; e++) {
            const axis = e >> 2;
            const one = (axis + 1) % 3;
            const two = (axis + 2) % 3;
            const at0 = id(i, j, k) + (e & 1) * step[one] + ((e >> 1) & 1) * step[two];
            const a = field[at0];
            const b = field[at0 + step[axis]];
            if (a < 0 === b < 0) continue;
            const from = [0, 0, 0];
            from[one] = e & 1;
            from[two] = (e >> 1) & 1;
            from[axis] = a / (a - b);
            x += from[0];
            y += from[1];
            z += from[2];
            c++;
          }
          if (!c) continue;
          const p: V3 = [o[0] + (i + x / c) * h, o[1] + (j + y / c) * h, o[2] + (k + z / c) * h];
          // Already within a hair of the skin: one step puts it there.
          const out = outAt(near, p);
          const off = skinAt(near, p[0], p[1], p[2]);
          for (const n of [0, 1, 2]) p[n] -= out[n] * off;
          point[id(i, j, k)] = position.length / 3;
          position.push(...p);
          normal.push(...out);
          for (const [b, w] of heldBy(near, p)) {
            bones.push(b);
            weights.push(w);
          }
        }
  for (let k = 1; k < nz - 1; k++)
    for (let j = 1; j < ny - 1; j++)
      for (let i = 1; i < nx - 1; i++) {
        const at = id(i, j, k);
        const inside = field[at] < 0;
        for (let axis = 0; axis < 3; axis++) {
          if (inside === field[at + step[axis]] < 0) continue;
          const u = step[(axis + 1) % 3];
          const w = step[(axis + 2) % 3];
          const q = [at - u - w, at - w, at, at - u].map((c) => point[c]);
          if (q.some((c) => c < 0)) continue;
          if (inside) index.push(q[0], q[1], q[2], q[0], q[2], q[3]);
          else index.push(q[0], q[2], q[1], q[0], q[3], q[2]);
        }
      }
  return {
    position: new Float32Array(position),
    normal: new Float32Array(normal),
    index: new Uint32Array(index),
    bones: new Uint16Array(bones),
    weights: new Float32Array(weights),
  };
}
