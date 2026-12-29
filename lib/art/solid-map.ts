/**
 * The city's solids by the square of ground they stand on (docs/specs/drive-space.md, "Round 46: no
 * more freezes"). Mars has thousands, and every ship asked about every one of them many times a
 * frame, so each new building slowed the whole game down. Now a ship only asks about the few on its
 * own square, however many there are elsewhere.
 *
 * Pure: no three.js.
 */

import { insideSolid, type MarsSolid, pushOut } from './mars-city';
import type { Vec3 } from './space';

/** How wide a square is (m), and the most a solid may be grown by when it is asked about. */
const SQUARE = 80;
export const MOST_PAD = 40;

const NONE: readonly number[] = [];
const keyOf = (i: number, j: number) => i * 65536 + j;

export class SolidMap {
  /** Each square's solids, as places in the list, in the list's order. */
  private squares = new Map<number, number[]>();

  constructor(private solids: readonly MarsSolid[]) {
    solids.forEach((s, n) => {
      const [x0, x1, z0, z1] =
        s.kind === 'box'
          ? [s.min[0], s.max[0], s.min[2], s.max[2]]
          : s.kind === 'column'
            ? [s.x - s.r, s.x + s.r, s.z - s.r, s.z + s.r]
            : [s.pos[0] - s.r, s.pos[0] + s.r, s.pos[2] - s.r, s.pos[2] + s.r];
      for (let i = squareOf(x0 - MOST_PAD); i <= squareOf(x1 + MOST_PAD); i++)
        for (let j = squareOf(z0 - MOST_PAD); j <= squareOf(z1 + MOST_PAD); j++) {
          const here = this.squares.get(keyOf(i, j));
          if (here) here.push(n);
          else this.squares.set(keyOf(i, j), [n]);
        }
    });
  }

  private near(p: Vec3): readonly number[] {
    return this.squares.get(keyOf(squareOf(p[0]), squareOf(p[2]))) ?? NONE;
  }

  /** The first solid a point is inside, grown by `pad` (at most MOST_PAD). */
  at(p: Vec3, pad = 0): MarsSolid | null {
    for (const n of this.near(p)) if (insideSolid(this.solids[n], p, pad)) return this.solids[n];
    return null;
  }

  /** The first solid on a straight line ahead from p along unit f, within `ahead` metres. */
  ahead(p: Vec3, f: Vec3, ahead: number, pad: number): MarsSolid | null {
    for (let d = 20; d <= ahead; d += 20) {
      const s = this.at([p[0] + f[0] * d, p[1] + f[1] * d, p[2] + f[2] * d], pad);
      if (s) return s;
    }
    return null;
  }

  /** How high the highest solid over or under a place reaches; endlessly low where none stands. */
  top(x: number, z: number, pad = 0): number {
    let top = Number.NEGATIVE_INFINITY;
    for (const n of this.near([x, 0, z])) {
      const s = this.solids[n];
      if (s.kind === 'box') {
        const [[x0, , z0], [x1, y1, z1]] = [s.min, s.max];
        if (x > x0 - pad && x < x1 + pad && z > z0 - pad && z < z1 + pad) top = Math.max(top, y1);
      } else {
        const [sx, sz, y1] =
          s.kind === 'column' ? [s.x, s.z, s.y1] : [s.pos[0], s.pos[2], s.pos[1] + s.r];
        if (Math.hypot(x - sx, z - sz) < s.r + pad) top = Math.max(top, y1);
      }
    }
    return top;
  }

  /** Every push a point gets, one after another, as if it had asked the whole list in order. */
  *pushes(p: Vec3, pad: number): Generator<Vec3> {
    let here = p;
    let near = this.near(here);
    let last = -1;
    for (let i = 0; i < near.length; i++) {
      if (near[i] <= last) continue;
      const out = pushOut(this.solids[near[i]], here, pad);
      if (!out) continue;
      last = near[i];
      here = out;
      // Pushed on to another square: go on from the same place in the list, with its solids.
      near = this.near(here);
      i = -1;
      yield out;
    }
  }
}

const squareOf = (v: number) => Math.floor(v / SQUARE);

const maps = new WeakMap<readonly MarsSolid[], SolidMap>();

/** A list's map, made once. A list must not change after it is first asked for. */
export function mapOf(solids: readonly MarsSolid[]): SolidMap {
  let m = maps.get(solids);
  if (!m) {
    m = new SolidMap(solids);
    maps.set(solids, m);
  }
  return m;
}
