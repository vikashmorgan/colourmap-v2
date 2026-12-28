/**
 * Walking in the towns (docs/specs/drive-towns.md). Pure: what is solid is read off the triangles of
 * the town itself, so changing how a town looks never needs a second plan of its walls. Everything is
 * in the town's own plan: x along the street, z across it. You are 3 m tall here, as everybody is.
 */

import { brokeStride, type OnFoot, paceOf } from './on-foot';
import { stepRoll } from './roll';

export type Spot = [number, number];

/** A square of the map (m). */
const CELL = 0.4;
/** What stops you stands between your shin and the top of your head over the ground. */
const BODY = [0.6, 2.7] as const;
/** What stops the camera, which flies over your head. */
const HEAD = [2.7, 6.2] as const;
const SOLID = 1;
const SCREEN = 2;
/** The longest side of a piece that is one mark, squared (m²). */
const FINE = 0.4 ** 2;
/** How far the ground where a town stands rises and falls round its middle (m). */
const HILLS = 5;
/** Half as wide as you are (m). */
export const GIRTH = 0.55;

export class TownMap {
  private n: number;
  private cells: Uint8Array;
  private high: Float32Array;

  constructor(
    /** How far out the map reaches, and you can walk. */
    readonly reach: number,
    readonly ground: (x: number, z: number) => number,
    /** Ground nobody can stand on: water. */
    private closed: (x: number, z: number) => boolean = () => false,
  ) {
    this.n = Math.ceil((reach * 2) / CELL);
    this.cells = new Uint8Array(this.n * this.n);
    this.high = new Float32Array(this.n * this.n).fill(Number.NaN);
  }

  private cell(x: number, z: number): number {
    const i = Math.floor((x + this.reach) / CELL);
    const j = Math.floor((z + this.reach) / CELL);
    return i < 0 || j < 0 || i >= this.n || j >= this.n ? -1 : j * this.n + i;
  }

  /** The ground under a square, worked out once. */
  private under(k: number): number {
    if (Number.isNaN(this.high[k]))
      this.high[k] = this.ground(
        ((k % this.n) + 0.5) * CELL - this.reach,
        (Math.floor(k / this.n) + 0.5) * CELL - this.reach,
      );
    return this.high[k];
  }

  /** Marks everything these triangles stand in the way of: those from `from` up to `to`. */
  read(p: ArrayLike<number>, index: ArrayLike<number>, from = 0, to = index.length / 3) {
    for (let t = from * 3; t < to * 3; t += 3) {
      const [a, b, c] = [index[t] * 3, index[t + 1] * 3, index[t + 2] * 3];
      this.fill(p[a], p[a + 1], p[a + 2], p[b], p[b + 1], p[b + 2], p[c], p[c + 1], p[c + 2]);
    }
  }

  /** Halves a triangle until each piece is no bigger than a square, leaving out what is too high or
   * too low to matter. */
  private fill(
    ax: number,
    ay: number,
    az: number,
    bx: number,
    by: number,
    bz: number,
    cx: number,
    cy: number,
    cz: number,
  ) {
    if (Math.min(ay, by, cy) > HEAD[1] + HILLS || Math.max(ay, by, cy) < BODY[0] - HILLS) return;
    const ab = (ax - bx) ** 2 + (ay - by) ** 2 + (az - bz) ** 2;
    const bc = (bx - cx) ** 2 + (by - cy) ** 2 + (bz - cz) ** 2;
    const ca = (cx - ax) ** 2 + (cy - ay) ** 2 + (cz - az) ** 2;
    const most = Math.max(ab, bc, ca);
    if (most < FINE) {
      this.mark((ax + bx + cx) / 3, (ay + by + cy) / 3, (az + bz + cz) / 3);
      return;
    }
    if (most === ab) {
      const [x, y, z] = [(ax + bx) / 2, (ay + by) / 2, (az + bz) / 2];
      this.fill(ax, ay, az, x, y, z, cx, cy, cz);
      this.fill(x, y, z, bx, by, bz, cx, cy, cz);
    } else if (most === bc) {
      const [x, y, z] = [(bx + cx) / 2, (by + cy) / 2, (bz + cz) / 2];
      this.fill(ax, ay, az, bx, by, bz, x, y, z);
      this.fill(ax, ay, az, x, y, z, cx, cy, cz);
    } else {
      const [x, y, z] = [(cx + ax) / 2, (cy + ay) / 2, (cz + az) / 2];
      this.fill(ax, ay, az, bx, by, bz, x, y, z);
      this.fill(x, y, z, bx, by, bz, cx, cy, cz);
    }
  }

  private mark(x: number, y: number, z: number) {
    const k = this.cell(x, z);
    if (k < 0) return;
    if ((this.cells[k] & (SOLID | SCREEN)) === (SOLID | SCREEN)) return;
    const h = y - this.under(k);
    if (h > BODY[0] && h < BODY[1]) this.cells[k] |= SOLID;
    else if (h >= HEAD[0] && h < HEAD[1]) this.cells[k] |= SCREEN;
  }

  /** Something round that stands in your way. */
  stand(x: number, z: number, r: number) {
    for (let a = -r; a <= r; a += CELL / 2)
      for (let b = -r; b <= r; b += CELL / 2) {
        const k = Math.hypot(a, b) <= r ? this.cell(x + a, z + b) : -1;
        if (k >= 0) this.cells[k] |= SOLID;
      }
  }

  /** Whether somebody `r` wide can stand here. */
  free(x: number, z: number, r = GIRTH): boolean {
    if (Math.hypot(x, z) > this.reach - r - CELL || this.closed(x, z)) return false;
    const m = Math.ceil(r / CELL);
    for (let i = -m; i <= m; i++)
      for (let j = -m; j <= m; j++) {
        if (Math.hypot(i, j) * CELL > r) continue;
        if (this.cells[this.cell(x + i * CELL, z + j * CELL)] & SOLID) return false;
      }
    return true;
  }

  /** Whether you see over this place: nothing from your knees to the camera. */
  open(x: number, z: number): boolean {
    const k = this.cell(x, z);
    return k < 0 || this.cells[k] === 0;
  }

  /** How far back from your head the camera can go, up to `far`. */
  clear(x: number, z: number, dx: number, dz: number, far: number): number {
    for (let d = 1; d < far; d += CELL / 2)
      if (!this.open(x + dx * d, z + dz * d)) return Math.max(NEAREST, d - 0.6);
    return far;
  }

  /** The nearest free ground, or null when there is none within `far`. */
  nearest(x: number, z: number, far = 30): Spot | null {
    for (let d = 0; d <= far; d += 0.5)
      for (let a = 0; a < Math.PI * 2; a += 0.5 / Math.max(0.5, d)) {
        const at: Spot = [x + Math.cos(a) * d, z + Math.sin(a) * d];
        if (this.free(...at)) return at;
      }
    return null;
  }
}

/** The camera never comes closer to you than this (m). */
export const NEAREST = 1.6;

export interface Pad {
  x: number;
  y: number;
  run: boolean;
}

export interface Walker extends OnFoot {
  pos: Spot;
  /** Which way you face: 0 is +z, a quarter turn is +x. */
  yaw: number;
}

export const WALK = 4.4;
export const RUN = 14;
const TURN = 2.3;
/** Ways round what you walk into: the turns tried, nearest first. */
const ROUND = [0, 0.35, -0.35, 0.7, -0.7, 1.05, -1.05, 1.35, -1.35];
/** You never move farther than this without looking (m). */
const STEP = 0.3;

/** Goes `left` metres that way, round whatever stands in it. Gives back how far you got. */
function goBy(w: Walker, map: TownMap, way: number, by: number): number {
  let left = by;
  let gone = 0;
  while (left > 1e-6) {
    const step = Math.min(STEP, left);
    left -= step;
    for (const turn of ROUND) {
      const d = step * Math.cos(turn);
      const at: Spot = [w.pos[0] + Math.sin(way + turn) * d, w.pos[1] + Math.cos(way + turn) * d];
      if (!map.free(...at)) continue;
      w.pos = at;
      gone += d;
      break;
    }
  }
  return gone;
}

export function stepWalker(w: Walker, pad: Pad, map: TownMap, dt: number) {
  // Walking backwards you steer the way a person does, not a car.
  const roll = stepRoll(w, dt);
  if (roll) {
    goBy(w, map, w.yaw + roll.turn, roll.speed * dt);
    return;
  }
  w.yaw -= pad.x * TURN * dt;
  const ahead = paceOf(w, pad, { walk: WALK, run: RUN }, dt);
  const want = pad.y > 0 ? ahead : pad.y * WALK * 0.8;
  w.speed += (want - w.speed) * Math.min(1, dt * 9);
  const left = Math.abs(w.speed) * dt;
  if (left < 1e-4) return;
  const gone = goBy(w, map, w.speed < 0 ? w.yaw + Math.PI : w.yaw, left);
  // Against a wall you stand still, and look it.
  if (gone / dt < Math.abs(w.speed) * 0.5) brokeStride(w);
  w.speed = Math.sign(w.speed) * Math.min(Math.abs(w.speed), gone / dt + 0.5);
}
