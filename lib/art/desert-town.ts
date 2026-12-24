/*
 * The desert town by the oasis (docs/specs/drive-space.md, "Mars: the desert town"). Asked
 * 2026-12-24, of the lake and the dark towers behind it: "make it more desert town with an adapted
 * architecture and style".
 *
 * Clay houses with flat roofs packed round a citadel, domes, wind towers that catch the breeze,
 * round granaries, an old wall, and one street from the citadel down to the water. Everything is
 * data, measured from the town's own middle and from the desert floor (y 0), so the view, the
 * collision and the shade on the sand share one plan. Pure: no three.js.
 */

import type { MarsSolid } from './mars-city';
import { OASIS, type Palm } from './mars-oasis';

/** Where its middle is on Mars, and how far out its wall stands. */
export const DESERT_TOWN = { x: 3500, z: 1990, r: 345 } as const;

/** The way from the citadel to the lake: the street runs along it, and the gate stands on it. */
export const TOWN_WAY = Math.atan2(OASIS.z - DESERT_TOWN.z, OASIS.x - DESERT_TOWN.x);
/** Half the street's width. */
export const TOWN_STREET = 17;

export type ClayKind = 'house' | 'steps' | 'dome' | 'wind' | 'granary';
export interface ClayHouse {
  kind: ClayKind;
  x: number;
  z: number;
  /** Half its width along its front's way (x after the turn) and across it, and its height. */
  hx: number;
  hz: number;
  h: number;
  /** Which way its front looks, as a turn about up from +x. */
  turn: number;
  /** Its own number, for small differences. */
  seed: number;
}

function chance(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

/** The citadel in the middle: a stepped clay keep with four corner towers and one golden dome. */
export const CITADEL = { r: 70, h: 96, tower: 148, dome: 47 } as const;
/** The tall slim tower by the gate, seen from all over the lake. */
export const TOWN_TOWER = (() => {
  const a = TOWN_WAY + 0.21;
  const d = DESERT_TOWN.r - 62;
  return { x: Math.cos(a) * d, z: Math.sin(a) * d, r: 13, h: 196 };
})();

/** How far a point is from the middle of the street (Infinity behind the citadel). */
export function offStreet(x: number, z: number): number {
  const [c, s] = [Math.cos(TOWN_WAY), Math.sin(TOWN_WAY)];
  return x * c + z * s > 0 ? Math.abs(z * c - x * s) : Number.POSITIVE_INFINITY;
}

/** The rings of houses: how far out, how many, and how tall they stand there. */
const RINGS: [number, number, number][] = [
  [124, 14, 64],
  [172, 21, 50],
  [218, 27, 39],
  [263, 31, 30],
  [304, 33, 22],
];

export const CLAY_HOUSES: ClayHouse[] = (() => {
  const r = chance(2027);
  const out: ClayHouse[] = [];
  for (const [ring, [d, n, tall]] of RINGS.entries())
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5 * (ring % 2) + 0.3 * (r() - 0.5)) / n) * Math.PI * 2;
      const [open, k, w, l, up, off] = [r(), r(), r(), r(), r(), r()];
      const far = d + (off - 0.5) * 12;
      const [x, z] = [Math.cos(a) * far, Math.sin(a) * far];
      const kind: ClayKind =
        k < 0.42 ? 'house' : k < 0.66 ? 'steps' : k < 0.83 ? 'dome' : k < 0.93 ? 'wind' : 'granary';
      const slim = kind === 'wind' ? 0.62 : kind === 'granary' ? 0.72 : 1;
      const hx = (13 + 6 * w) * slim;
      const hz = kind === 'house' || kind === 'steps' ? 14 + 7 * l : hx;
      const wide = Math.hypot(hx, hz);
      // Small open yards between them; the street and the gate's tower stay clear.
      if (open < 0.1 || offStreet(x, z) < TOWN_STREET + wide) continue;
      if (Math.hypot(x - TOWN_TOWER.x, z - TOWN_TOWER.z) < TOWN_TOWER.r + wide + 5) continue;
      const h = tall * (0.75 + 0.5 * up) * (kind === 'wind' ? 1.9 : kind === 'granary' ? 1.15 : 1);
      // Fronts look down toward the wall, each a little off true.
      out.push({ kind, x, z, hx, hz, h, turn: -a + (l - 0.5) * 0.24, seed: out.length + 1 });
    }
  return out;
})();

/** The old wall: posts along it, with the gate open on the street and two worn breaches. */
export const TOWN_WALL = { high: 21, thick: 7, step: 13 } as const;
export const WALL_POSTS: { x: number; z: number; a: number; tower: boolean }[] = (() => {
  const { r } = DESERT_TOWN;
  const n = Math.round((Math.PI * 2 * r) / TOWN_WALL.step);
  const out: { x: number; z: number; a: number; tower: boolean }[] = [];
  for (let i = 0; i < n; i++) {
    const u = (i / n) * Math.PI * 2;
    const gate = Math.min(u, Math.PI * 2 - u) * r;
    if (gate < 32 || Math.abs(u - 2.1) < 0.24 || Math.abs(u - 4.3) < 0.2) continue;
    const a = TOWN_WAY + u;
    out.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, a, tower: i % 14 === 3 || gate < 46 });
  }
  return out;
})();

/** Palms along the street, out through the gate toward the lake, and in the yards. */
export const TOWN_PALMS: Palm[] = (() => {
  const r = chance(415);
  const out: Palm[] = [];
  const [c, s] = [Math.cos(TOWN_WAY), Math.sin(TOWN_WAY)];
  const add = (x: number, z: number) =>
    out.push({ x, z, h: 17 + 10 * r(), turn: r() * 6.28, shape: r() < 0.6 ? 0 : 1 });
  for (let d = DESERT_TOWN.r + 26; d < 560; d += 24)
    for (const k of [-1, 1]) {
      const [along, side] = [d + 8 * r(), k * (TOWN_STREET + 5 + 16 * r())];
      add(c * along - s * side, s * along + c * side);
    }
  for (let tries = 0; tries < 700 && out.length < 62; tries++) {
    const a = r() * Math.PI * 2;
    const d = 108 + r() * (DESERT_TOWN.r - 128);
    const [x, z] = [Math.cos(a) * d, Math.sin(a) * d];
    if (offStreet(x, z) < TOWN_STREET - 4) continue;
    if (Math.hypot(x - TOWN_TOWER.x, z - TOWN_TOWER.z) < TOWN_TOWER.r + 6) continue;
    if (CLAY_HOUSES.every((b) => Math.hypot(b.x - x, b.z - z) > Math.hypot(b.hx, b.hz) + 2))
      add(x, z);
  }
  return out;
})();

/** Every solid of the town, in Mars's own place, at the floor's height `ground`. Its palms, its
 * awnings and the arch of its gate are left soft. */
export function desertTownSolids(ground: number): MarsSolid[] {
  const { x, z } = DESERT_TOWN;
  const tag = 'desert-town';
  const column = (cx: number, cz: number, r: number, h: number): MarsSolid => ({
    kind: 'column',
    x: x + cx,
    z: z + cz,
    r,
    y0: ground,
    y1: ground + h,
    tag,
  });
  const out = CLAY_HOUSES.map((b) => column(b.x, b.z, (b.hx + b.hz) * 0.56, b.h));
  out.push(column(0, 0, CITADEL.r * 1.08, CITADEL.h));
  for (let i = 0; i < 4; i++) {
    const a = TOWN_WAY + Math.PI / 4 + (i * Math.PI) / 2;
    const d = CITADEL.r * 1.2;
    out.push(column(Math.cos(a) * d, Math.sin(a) * d, 15, CITADEL.tower));
  }
  out.push({ kind: 'ball', pos: [x, ground + CITADEL.h + 14, z], r: CITADEL.dome, tag });
  out.push(column(TOWN_TOWER.x, TOWN_TOWER.z, TOWN_TOWER.r, TOWN_TOWER.h));
  for (const p of WALL_POSTS)
    out.push(
      column(
        p.x,
        p.z,
        p.tower ? 11 : TOWN_WALL.thick,
        p.tower ? TOWN_WALL.high * 1.7 : TOWN_WALL.high,
      ),
    );
  return out;
}
