/**
 * Free roam: all of Mars as something to ride on (docs/specs/drive-free-roam.md). The desert, the
 * rally's hills, the canyon, the mine, the terraces and the oasis are one ground, and everything that stands on it
 * is solid. Pure: no three.js.
 */

import { HARVEST, MINE } from './deep-mine';
import { deepMineFloor, deepMineSolids } from './deep-mine-town';
import type { Post } from './lizard-land';
import type { Vec2 } from './lizard-ride';
import { type MarsSolid, marsCitySolids } from './mars-city';
import { landAt, OASIS } from './mars-oasis';
import { MOUND_FIELD } from './mound-hunt';
import { MARS_DISH, marsDishSpots } from './space';
import { canyonBar, canyonFloor, inCanyon } from './space-canyon-land';
import { rallyCrystalSolids } from './space-rally-crystals';
import { campSolids, rallyFloor, rallySolids } from './space-rally-land';
import { worksSolids } from './space-rally-works';

/** How far out you may ride, round this middle: past it only the far mesas stand (m). */
export const ROAM = { x: 0, z: 300, r: 4300 };
/** A rider and its mount are this high: what floats over that is no bar (m). */
const TALL = 5;

/** A standing block: its two corners on the sand, and its top. */
export interface Block {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  top: number;
}
export type Bar = Post | Block;

/** The ground where it is not the open desert, from the desert's floor up; null on plain sand. */
export function ownFloor(x: number, z: number): number | null {
  const pit = deepMineFloor(x, z);
  if (pit !== null) return pit;
  const [ox, oz] = [x - OASIS.x, z - OASIS.z];
  if (Math.hypot(ox, oz) < OASIS.r - 4) return landAt(ox, oz);
  const deep = canyonFloor(x, z);
  if (deep !== null) return deep;
  const race = rallyFloor(x, z);
  return race > 0 ? race : null;
}

/** Whether a race's ground lies here, over whatever lay loose on the desert: its way is clear. */
export const underRace = (x: number, z: number): boolean =>
  (canyonFloor(x, z) ?? rallyFloor(x, z)) > 3;

/** What stands in a rider's way, out of the solids a ship flies round. Heights from the floor up. */
export function barsOf(solids: MarsSolid[]): Bar[] {
  const out: Bar[] = [];
  for (const s of solids) {
    // The rocks have their true shape instead (lizard-rocks.ts).
    if (s.tag === 'formation') continue;
    if (s.kind === 'ball') {
      const [x, y, z] = s.pos;
      const base = ownFloor(x, z) ?? 0;
      const gap = Math.max(0, y - base - TALL, base - y);
      if (gap < s.r) out.push({ x, z, r: Math.sqrt(s.r ** 2 - gap ** 2), top: y + s.r });
    } else if (s.kind === 'column') {
      const base = ownFloor(s.x, s.z) ?? 0;
      if (s.y0 < base + TALL && s.y1 > base + 0.4) out.push({ x: s.x, z: s.z, r: s.r, top: s.y1 });
    } else {
      const [x0, y0, z0] = s.min;
      const [x1, y1, z1] = s.max;
      const base = ownFloor((x0 + x1) / 2, (z0 + z1) / 2) ?? 0;
      if (y0 < base + TALL && y1 > base + 0.4) out.push({ x0, x1, z0, z1, top: y1 });
    }
  }
  return out;
}

/** Everything that stands on Mars, but its loose rocks and formations. */
export function marsBars(): Bar[] {
  return [
    ...barsOf([
      ...marsCitySolids(0),
      ...rallySolids(0),
      ...campSolids(0),
      ...worksSolids(0),
      ...rallyCrystalSolids(0),
      ...deepMineSolids(0),
    ]),
    ...marsDishSpots().map(([x, , z]) => ({ x, z, r: 3, top: MARS_DISH.hub * MARS_DISH.scale })),
    // The mine and its terraces are cut finer than the ground reads them: a rider would sink in.
    { x: MINE.x, z: MINE.z, r: MINE.out },
    { x: HARVEST.x, z: HARVEST.z, r: HARVEST.out },
    // The mounds are entered from their own game.
    { x: MOUND_FIELD.x, z: MOUND_FIELD.z, r: MOUND_FIELD.r - 20 },
  ];
}

const CELL = 64;

/** Bars by the square of sand they stand on, so a step looks at a handful of the thousands. */
export class Bars {
  private cells = new Map<number, Bar[]>();

  constructor(all: Bar[]) {
    for (const b of all) {
      const [x0, x1, z0, z1] =
        'r' in b ? [b.x - b.r, b.x + b.r, b.z - b.r, b.z + b.r] : [b.x0, b.x1, b.z0, b.z1];
      for (let i = this.of(x0) - 1; i <= this.of(x1) + 1; i++)
        for (let j = this.of(z0) - 1; j <= this.of(z1) + 1; j++) {
          const key = i * 4096 + j;
          const own = this.cells.get(key);
          if (own) own.push(b);
          else this.cells.set(key, [b]);
        }
    }
  }

  private of = (v: number) => Math.floor(v / CELL);

  near(x: number, z: number): Bar[] {
    return this.cells.get(this.of(x) * 4096 + this.of(z)) ?? [];
  }

  /** Out of everything solid, and back inside the land you may ride. `y` is from the floor up. */
  hold([px, pz]: Vec2, r: number, y = Number.NEGATIVE_INFINITY): Vec2 {
    let [x, z] = [px, pz];
    for (const b of this.near(x, z)) {
      if (b.top !== undefined && y > b.top - 0.4) continue;
      if ('r' in b) {
        const [dx, dz] = [x - b.x, z - b.z];
        const min = b.r + r;
        const d = Math.hypot(dx, dz);
        if (d >= min) continue;
        x = d > 0.001 ? b.x + (dx / d) * min : b.x + min;
        z = d > 0.001 ? b.z + (dz / d) * min : b.z;
        continue;
      }
      const out = [x - b.x0 + r, b.x1 + r - x, z - b.z0 + r, b.z1 + r - z];
      const least = Math.min(...out);
      if (least <= 0) continue;
      const side = out.indexOf(least);
      if (side === 0) x = b.x0 - r;
      else if (side === 1) x = b.x1 + r;
      else if (side === 2) z = b.z0 - r;
      else z = b.z1 + r;
    }
    [x, z] = canyonBar(x, z, r);
    const [dx, dz] = [x - ROAM.x, z - ROAM.z];
    const d = Math.hypot(dx, dz);
    // The canyon runs on past it, between its own walls.
    if (d > ROAM.r && !inCanyon(x, z))
      // Back to its edge, but never through the canyon's wall.
      return canyonBar(ROAM.x + (dx / d) * ROAM.r, ROAM.z + (dz / d) * ROAM.r, r);
    return [x, z];
  }
}
