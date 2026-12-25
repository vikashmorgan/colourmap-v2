/*
 * The oasis on Mars (docs/specs/drive-space.md, "Mars: the golden oasis"). Asked 2026-12-24: "a
 * zone where there's an oasis and palm trees … golden domes and the water is like turquoise and
 * deep, like a blue hole … from deep blue to like super light tropical blue", and "add these zones
 * to the map so they kind of create a larger map".
 *
 * It stands in the empty desert past the dome city. Everything is data, measured from the oasis's
 * own middle and from the desert floor (y 0), so the view, the collision and the ground share one
 * plan. Pure: no three.js.
 */

import type { MarsSolid } from './mars-city';

/** Where its middle is on Mars, and how far its own ground reaches. */
export const OASIS = { x: 2400, z: 2400, r: 800 } as const;
/** The water's level over the desert floor. */
export const OASIS_WATER = 1;
/** The blue hole: a round shaft in the lake's floor, far deeper than the shelf round it. */
export const BLUE_HOLE = { x: -40, z: 10, r: 150, deep: 130 } as const;
/** A sandy islet on the shelf, with a dome of its own. */
export const ISLET = { x: 175, z: -205, r: 58 } as const;

const step = (a: number, b: number, v: number) => {
  const u = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return u * u * (3 - 2 * u);
};

/** How far the lake's shore is from the middle, along an angle. */
export function shoreRadius(a: number): number {
  return (
    385 *
    (1 + 0.11 * Math.sin(2 * a + 0.6) + 0.075 * Math.sin(3 * a + 2.1) + 0.03 * Math.sin(7 * a + 1))
  );
}

/** How far a point is inside the water from the nearest shore; below 0, how far up the beach. */
export function shoreAt(x: number, z: number): number {
  const lake = shoreRadius(Math.atan2(z, x)) - Math.hypot(x, z);
  const a = Math.atan2(z - ISLET.z, x - ISLET.x);
  const islet =
    Math.hypot(x - ISLET.x, z - ISLET.z) -
    ISLET.r * (1 + 0.14 * Math.sin(2 * a) + 0.07 * Math.sin(5 * a));
  return Math.min(lake, islet);
}

/** How deep the water is at a point (0 on land): a pale shelf, a slope, then the hole's sheer wall. */
export function depthAt(x: number, z: number): number {
  const s = shoreAt(x, z);
  if (s <= 0) return 0;
  const a = Math.atan2(z - BLUE_HOLE.z, x - BLUE_HOLE.x);
  const rim = BLUE_HOLE.r * (1 + 0.05 * Math.sin(3 * a + 1) + 0.035 * Math.sin(8 * a));
  const d = Math.hypot(x - BLUE_HOLE.x, z - BLUE_HOLE.z);
  const shelf = 5.5 * (1 - Math.exp(-s / 55));
  const slope = 13 * step(rim + 120, rim, d) ** 1.5;
  const hole = BLUE_HOLE.deep * step(rim + 26, rim - 58, d);
  return (shelf + slope + hole) * step(0, 22, s);
}

/** How high the ground stands at a point: low dunes round the lake, level with the desert at the
 * edge, under the water inside. Never above the flying floor. */
export function landAt(x: number, z: number): number {
  const s = shoreAt(x, z);
  if (s > 0) return OASIS_WATER - Math.min(4, s * 0.09);
  const beach = Math.min(1, -s / 60);
  const dune = 0.5 + 0.5 * Math.sin(x * 0.021 + Math.sin(z * 0.017) * 1.6);
  const out = step(OASIS.r, OASIS.r - 260, Math.hypot(x, z));
  return OASIS_WATER * out + (beach * 1.4 + beach * 2.4 * dune) * out;
}

export type OasisDomeKind =
  | 'great'
  | 'cluster'
  | 'tower'
  | 'eye'
  | 'stack'
  | 'split'
  | 'porthole'
  | 'band';
export interface OasisDome {
  kind: OasisDomeKind;
  x: number;
  z: number;
  r: number;
  /** Which way its front looks, as a turn about up from +x. */
  turn: number;
  /** The deck it stands on over the water (0: it stands on the ground). */
  deck: number;
  /** How high the extra floor of windows under it is (0: it has none). */
  floor: number;
}

/** A turn about up that makes a dome's front (+x) look at a point. */
const facing = (x: number, z: number, tx = 0, tz = 0) => -Math.atan2(tz - z, tx - x);
const on = (
  kind: OasisDomeKind,
  x: number,
  z: number,
  r: number,
  deck = 0,
  floor = 0,
): OasisDome => ({
  kind,
  x,
  z,
  r,
  turn: facing(x, z),
  deck,
  floor,
});

/** The pier's line over the shelf, from the great dome's shore round toward the islet. */
export const PIER: [number, number][] = [
  [300, 262],
  [236, 226],
  [262, 138],
  [286, 48],
  [270, -44],
  [228, -122],
  [206, -164],
];
export const PIER_HIGH = 7;

export const OASIS_DOMES: OasisDome[] = [
  on('great', 408, 356, 104),
  on('cluster', 70, 520, 54),
  on('tower', 548, 60, 40),
  on('eye', -372, 392, 50, 0, 17),
  on('stack', -560, -60, 46, 0, 16),
  on('split', -150, -520, 50, 0, 18),
  on('band', ISLET.x + 6, ISLET.z - 6, 27),
  // Round houses on legs, out over the pale water along the pier.
  on('porthole', 192, 208, 21, PIER_HIGH, 8),
  on('porthole', 306, 134, 18, PIER_HIGH),
  on('porthole', 238, 52, 22, PIER_HIGH, 8),
  on('porthole', 318, -36, 17, PIER_HIGH),
];

/** How wide an extra floor is, against the dome that stands on it. */
export const OASIS_FLOOR_WIDE = 1.05;

/** The tower's shaft: how tall it stands. */
export const OASIS_TOWER_HIGH = 185;

export interface Palm {
  x: number;
  z: number;
  /** Its height, which way it leans, and which of the two shapes it is. */
  h: number;
  turn: number;
  shape: 0 | 1;
}

/** Repeatable chance, so the oasis is the same every time. */
function chance(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

/** Whether a point on the ground is clear of every dome by a gap. */
export function clearOfDomes(x: number, z: number, gap: number): boolean {
  return OASIS_DOMES.every((d) => {
    // A cluster's lobes and a front's steps need more room than the dome itself.
    const wide = d.kind === 'cluster' ? 2 : 1.15;
    return Math.hypot(x - d.x, z - d.z) > d.r * wide + gap;
  });
}

function growPalms(): Palm[] {
  const r = chance(77);
  const out: Palm[] = [];
  const plant = (x: number, z: number, h: number) => {
    const s = shoreAt(x, z);
    if (s > -7 || !clearOfDomes(x, z, 9)) return;
    if (out.some((p) => Math.hypot(p.x - x, p.z - z) < 8)) return;
    // By the water they lean out over it, as palms do; farther up they lean where they like.
    const near = s > -45;
    const turn = near ? facing(x, z) + (r() - 0.5) * 1.4 : r() * Math.PI * 2;
    out.push({ x, z, h, turn, shape: near || r() < 0.4 ? 1 : 0 });
  };
  // Groves: thick near the shore, thinner up the sand.
  for (let g = 0; g < 58; g++) {
    const a = (g / 58) * Math.PI * 2 + (r() - 0.5) * 0.12;
    const up = 16 + 150 * r() ** 2;
    const d = shoreRadius(a) + up;
    const n = 3 + Math.floor(r() * 5);
    for (let i = 0; i < n; i++)
      plant(
        Math.cos(a) * d + (r() - 0.5) * 74,
        Math.sin(a) * d + (r() - 0.5) * 74,
        25 + 21 * r() - up * 0.03,
      );
  }
  for (let i = 0; i < 14; i++) {
    const a = r() * Math.PI * 2;
    const d = ISLET.r * (0.45 + 0.4 * r());
    plant(ISLET.x + Math.cos(a) * d, ISLET.z + Math.sin(a) * d, 20 + 12 * r());
  }
  return out;
}

export const OASIS_PALMS: Palm[] = growPalms();

/** Every solid of the oasis, in Mars's own place, at the floor's height `ground`. Palms and the
 * pier are left soft, so you can fly low through them. */
export function oasisSolids(ground: number): MarsSolid[] {
  const out: MarsSolid[] = [];
  const { x, z } = OASIS;
  for (const d of OASIS_DOMES) {
    const y = ground + (d.deck || landAt(d.x, d.z));
    const tag = 'oasis-dome';
    // The great dome and the split one are full; the rest are flat, so their ball sinks lower.
    const full = d.kind === 'great' || d.kind === 'split';
    const sink = full ? 0 : d.r * 0.3;
    out.push({
      kind: 'ball',
      pos: [x + d.x, y + d.floor - sink, z + d.z],
      r: d.r * (full ? 1.02 : 1.05),
      tag,
    });
    if (d.floor)
      out.push({
        kind: 'column',
        x: x + d.x,
        z: z + d.z,
        r: d.r * OASIS_FLOOR_WIDE * 1.05,
        y0: ground,
        y1: y + d.floor,
        tag: 'oasis-floor',
      });
    if (d.kind === 'tower')
      out.push({
        kind: 'column',
        x: x + d.x,
        z: z + d.z,
        r: d.r * 0.3,
        y0: ground,
        y1: ground + OASIS_TOWER_HIGH + d.r * 0.25,
        tag: 'oasis-tower',
      });
  }
  return out;
}

/* ── The ground picture ───────────────────────────────────── */

/** How many samples across the oasis's ground picture. */
export const OASIS_MAP = 512;
/** How the picture holds the shore: metres either side of it, over 0..255. */
export const SHORE_SPAN = 160;
/** The deepest the picture can hold; stored as a square root, so the shallows stay fine. */
export const DEPTH_SPAN = 160;

/**
 * The oasis's ground picture, four bytes a sample, rows along z: red the depth (as a square root),
 * green the way to the shore (the middle value is the waterline), blue the shade thrown by the
 * domes and palms, alpha how green the ground is.
 * `sun` is the unit way to the light.
 */
export function oasisMap(sun: readonly [number, number, number]): Uint8Array<ArrayBuffer> {
  const n = OASIS_MAP;
  const cell = (OASIS.r * 2) / n;
  const shade = new Float32Array(n * n);
  const green = new Float32Array(n * n);
  const at = (i: number) => (i + 0.5) * cell - OASIS.r;
  /** Adds a soft round spot to a channel, keeping the strongest. */
  const spot = (to: Float32Array, x: number, z: number, r: number, k: number, hard = 0.4) => {
    const lo = (v: number) => Math.max(0, Math.floor((v - r + OASIS.r) / cell));
    const hi = (v: number) => Math.min(n - 1, Math.ceil((v + r + OASIS.r) / cell));
    for (let j = lo(z); j <= hi(z); j++)
      for (let i = lo(x); i <= hi(x); i++) {
        const q = 1 - step(hard, 1, Math.hypot(at(i) - x, at(j) - z) / r);
        const c = j * n + i;
        to[c] = Math.max(to[c], q * k);
      }
  };
  const away = (h: number): [number, number] => [(-sun[0] / sun[1]) * h, (-sun[2] / sun[1]) * h];
  const cast = (x: number, z: number, y0: number, y1: number, r: number, k: number) => {
    const count = Math.max(1, Math.ceil(Math.hypot(...away(y1 - y0)) / Math.max(cell, r * 0.5)));
    for (let i = 0; i <= count; i++) {
      const [dx, dz] = away(y0 + ((y1 - y0) * i) / count);
      spot(shade, x + dx, z + dz, r, k);
    }
  };
  for (const d of OASIS_DOMES) {
    const high = d.r * (d.kind === 'great' || d.kind === 'split' ? 1 : 0.62);
    for (let i = 0; i <= 6; i++) {
      const u = i / 6;
      const [dx, dz] = away(d.deck + high * u);
      spot(shade, d.x + dx, d.z + dz, d.r * Math.sqrt(1 - 0.92 * u * u) * 1.08, 1, 0.86);
    }
    if (d.kind === 'tower') cast(d.x, d.z, 0, OASIS_TOWER_HIGH, d.r * 0.3, 0.9);
  }
  for (const p of OASIS_PALMS) {
    cast(p.x, p.z, 0, p.h, cell * 0.8, 0.5);
    const [dx, dz] = away(p.h * 0.95);
    spot(shade, p.x + dx, p.z + dz, p.h * 0.36, 0.72, 0.2);
    spot(green, p.x, p.z, 34, 0.85, 0.1);
  }
  const out = new Uint8Array(n * n * 4);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const [x, z] = [at(i), at(j)];
      const s = shoreAt(x, z);
      const c = j * n + i;
      const wet = s < 0 ? 0.55 * step(-52, -14, s) * step(-3, -14, s) : 0;
      out[c * 4] = Math.round(255 * Math.sqrt(Math.min(1, depthAt(x, z) / DEPTH_SPAN)));
      out[c * 4 + 1] = Math.round(255 * Math.max(0, Math.min(1, 0.5 + s / (2 * SHORE_SPAN))));
      out[c * 4 + 2] = Math.round(255 * shade[c]);
      out[c * 4 + 3] = Math.round(255 * Math.max(green[c], wet));
    }
  return out;
}
