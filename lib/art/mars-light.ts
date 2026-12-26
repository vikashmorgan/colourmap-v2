/*
 * The light and weather over Mars (docs/specs/drive-space.md, "Mars: the air, the land and the
 * lights"): where the low sun stands, the shade every building throws on the sand and the warm
 * light it spills there (worked out once, from the same plan the collision uses), where the desert
 * is levelled for the city to stand on, and the dust storm that rolls through now and then.
 * Pure: no three.js.
 */

import { CANDLES } from './dali-land';
import { CLAY_HOUSES, DESERT_TOWN } from './desert-town';
import {
  MARS_BLOCKS,
  MARS_BUBBLES,
  MARS_DOMES,
  MARS_HALLS,
  MARS_STREETS,
  type MarsSolid,
  marsCitySolids,
} from './mars-city';
import { FORMATIONS, reachOf } from './mars-formations';
import { magmaFeet } from './mars-magma';
import { OASIS } from './mars-oasis';
import { SHORE_REACH, SULFUR, sulfurAt } from './mars-sulfur';
import { riftFeet } from './pulse-works';
import type { Vec3 } from './space';

const unit = (v: Vec3): Vec3 => {
  const l = Math.hypot(...v);
  return [v[0] / l, v[1] / l, v[2] / l];
};

/** The sun's disc: low and golden behind the towers, so the city stands dark against its glow. */
export const MARS_SUN: Vec3 = unit([0.95, 0.185, -0.2]);
/** The light it throws, a little steeper than the disc so the long shadows stay on the plain. */
export const MARS_LIGHT: Vec3 = unit([0.95, 0.32, -0.2]);
/** The way the wind blows over the floor (x, z): out of the sun, so dunes are lit on their long
 * side and dark on their steep one. */
export const MARS_WIND: [number, number] = [-0.978, 0.206];

/** The square of desert the ground picture covers, and how many samples across and along it. */
export const MARS_MAP = { x0: -3300, x1: 3880, z0: -3000, z1: 4100, w: 836, h: 824 };

/** How far a ray from p along unit d enters a solid, or null when it misses. */
export function rayHits(s: MarsSolid, p: Vec3, d: Vec3): boolean {
  if (s.kind === 'ball') {
    const o = [p[0] - s.pos[0], p[1] - s.pos[1], p[2] - s.pos[2]];
    const b = o[0] * d[0] + o[1] * d[1] + o[2] * d[2];
    const c = o[0] ** 2 + o[1] ** 2 + o[2] ** 2 - s.r ** 2;
    const q = b * b - c;
    return q >= 0 && -b + Math.sqrt(q) > 0;
  }
  if (s.kind === 'column') {
    const ox = p[0] - s.x;
    const oz = p[2] - s.z;
    const a = d[0] ** 2 + d[2] ** 2;
    const b = ox * d[0] + oz * d[2];
    const q = b * b - a * (ox * ox + oz * oz - s.r ** 2);
    if (q < 0) return false;
    const far = (-b + Math.sqrt(q)) / a;
    const near = Math.max(0, (-b - Math.sqrt(q)) / a);
    // The light only climbs, so the shaft blocks it if it comes in under the top.
    return far > 0 && p[1] + d[1] * near < s.y1 && p[1] + d[1] * far > s.y0;
  }
  let t0 = 0;
  let t1 = Number.POSITIVE_INFINITY;
  for (let i = 0; i < 3; i++) {
    const a = (s.min[i] - p[i]) / d[i];
    const b = (s.max[i] - p[i]) / d[i];
    t0 = Math.max(t0, Math.min(a, b));
    t1 = Math.min(t1, Math.max(a, b));
  }
  return t1 >= t0;
}

/** A solid's footprint on the floor and how high it stands. */
function footprint(s: MarsSolid): { x0: number; x1: number; z0: number; z1: number; top: number } {
  if (s.kind === 'box')
    return { x0: s.min[0], x1: s.max[0], z0: s.min[2], z1: s.max[2], top: s.max[1] };
  const [x, z] = s.kind === 'column' ? [s.x, s.z] : [s.pos[0], s.pos[2]];
  const top = s.kind === 'column' ? s.y1 : s.pos[1] + s.r;
  return { x0: x - s.r, x1: x + s.r, z0: z - s.r, z1: z + s.r, top };
}

/** A soft three-by-three blur of one channel. */
function soften(a: Float32Array, w: number, h: number): Float32Array {
  const out = new Float32Array(a.length);
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      let sum = 0;
      let n = 0;
      for (let y = Math.max(0, j - 1); y <= Math.min(h - 1, j + 1); y++) {
        for (let x = Math.max(0, i - 1); x <= Math.min(w - 1, i + 1); x++) {
          sum += a[y * w + x];
          n++;
        }
      }
      out[j * w + i] = sum / n;
    }
  }
  return out;
}

/**
 * How near the water of the sulfur lakes each sample lies: 1 in it, down to 0 at SHORE_REACH from it.
 * `dist` starts at 0 in the water and is swept across the picture and back.
 */
function lakeNear(
  dist: Float32Array,
  w: number,
  h: number,
  sx: number,
  sz: number,
): (k: number) => number {
  const slant = Math.hypot(sx, sz);
  const step = (k: number, i: number, back: -1 | 1) => {
    let d = dist[k];
    if (i > 0) d = Math.min(d, dist[k + back * w - 1] + slant);
    if (i < w - 1) d = Math.min(d, dist[k + back * w + 1] + slant);
    d = Math.min(d, dist[k + back * w] + sz);
    if (back < 0 ? i > 0 : i < w - 1) d = Math.min(d, dist[k + back] + sx);
    dist[k] = d;
  };
  for (let j = 1; j < h; j++) for (let i = 0; i < w; i++) step(j * w + i, i, -1);
  for (let j = h - 2; j >= 0; j--) for (let i = w - 1; i >= 0; i--) step(j * w + i, i, 1);
  return (k) => Math.max(0, 1 - dist[k] / SHORE_REACH);
}

/**
 * The ground picture: red is the shade (0 lit, 255 in shadow), green the warm light spilled on the
 * sand by the domes, the works and the streets, blue how near a sulfur lake's water is. Four bytes a sample, rows along z.
 */
export function marsGroundMap(): Uint8Array<ArrayBuffer> {
  const { x0, x1, z0, z1, w, h } = MARS_MAP;
  const sx = (x1 - x0) / w;
  const sz = (z1 - z0) / h;
  let shade = new Float32Array(w * h);
  let glow = new Float32Array(w * h);
  const solids = marsCitySolids(0);
  const L = MARS_LIGHT;
  const each = (
    b: { x0: number; x1: number; z0: number; z1: number },
    f: (k: number, x: number, z: number) => void,
  ) => {
    const i1 = Math.min(w - 1, Math.ceil((b.x1 - x0) / sx));
    const j1 = Math.min(h - 1, Math.ceil((b.z1 - z0) / sz));
    for (let j = Math.max(0, Math.floor((b.z0 - z0) / sz)); j <= j1; j++) {
      for (let i = Math.max(0, Math.floor((b.x0 - x0) / sx)); i <= i1; i++)
        f(j * w + i, x0 + (i + 0.5) * sx, z0 + (j + 0.5) * sz);
    }
  };
  for (const s of solids) {
    const f = footprint(s);
    // The shade reaches away from the sun as far as the top's own ray takes to come down.
    const dx = (-L[0] / L[1]) * f.top;
    const dz = (-L[2] / L[1]) * f.top;
    const box = {
      x0: Math.min(f.x0, f.x0 + dx),
      x1: Math.max(f.x1, f.x1 + dx),
      z0: Math.min(f.z0, f.z0 + dz),
      z1: Math.max(f.z1, f.z1 + dz),
    };
    each(box, (k, x, z) => {
      if (shade[k] < 1 && rayHits(s, [x, 0, z], L)) shade[k] = 1;
    });
  }
  const pool = (x: number, z: number, r: number, reach: number, k: number) =>
    each(
      { x0: x - r - reach, x1: x + r + reach, z0: z - r - reach, z1: z + r + reach },
      (i, px, pz) => {
        const d = Math.max(0, Math.hypot(px - x, pz - z) - r);
        if (d < reach) glow[i] = Math.max(glow[i], k * (1 - d / reach) ** 2);
      },
    );
  for (const d of MARS_DOMES) pool(d.x, d.z, d.r, d.r * 1.3, 1);
  for (const b of MARS_BUBBLES) pool(b.pos[0], b.pos[2], 0, b.r * 3, 0.4);
  for (const b of MARS_HALLS)
    pool((b.min[0] + b.max[0]) / 2, (b.min[2] + b.max[2]) / 2, (b.max[0] - b.min[0]) / 2, 150, 0.5);
  // The streets glow between the blocks.
  for (const b of MARS_BLOCKS)
    pool(b.x, b.z, Math.max(b.hx, b.hz), MARS_STREETS.street * 1.5, 0.75);
  // Dalí's candles.
  for (const c of CANDLES) pool(c.x, c.z, c.r, 26 + c.r * 3, 0.5);
  // The lanes of the desert town, by its lamps.
  for (const b of CLAY_HOUSES) pool(DESERT_TOWN.x + b.x, DESERT_TOWN.z + b.z, b.hx, 30, 0.34);
  const dry = new Float32Array(w * h).fill(SHORE_REACH);
  for (const f of SULFUR)
    each({ x0: f.x - f.r, x1: f.x + f.r, z0: f.z - f.r, z1: f.z + f.r }, (k, x, z) => {
      if (Math.hypot(x - f.x, z - f.z) < f.r && sulfurAt(f, x - f.x, z - f.z).shore < 0) dry[k] = 0;
    });
  const near = lakeNear(dry, w, h, sx, sz);
  shade = soften(soften(shade, w, h), w, h) as Float32Array<ArrayBuffer>;
  glow = soften(glow, w, h) as Float32Array<ArrayBuffer>;
  const out = new Uint8Array(w * h * 4);
  for (let k = 0; k < w * h; k++) {
    out[k * 4] = Math.round(shade[k] * 255);
    out[k * 4 + 1] = Math.round(glow[k] * 255);
    out[k * 4 + 2] = Math.round(near(k) * 255);
    out[k * 4 + 3] = 255;
  }
  return out;
}

/** Past this far from anything standing, the dunes run free (m). */
const FREE = 350;
/** The plain in squares this wide, each keeping only the feet that can matter in it. */
const SQUARE = 256;
type Feet = [number, number, number][];
const near = new WeakMap<Feet, Map<number, Feet>>();

/** The feet close enough to a point to level it, from a list sorted into squares once. */
function feetNear(x: number, z: number, feet: Feet): Feet {
  let squares = near.get(feet);
  if (!squares) {
    squares = new Map();
    near.set(feet, squares);
  }
  const [i, j] = [Math.floor(x / SQUARE), Math.floor(z / SQUARE)];
  const key = i * 100003 + j;
  let here = squares.get(key);
  if (!here) {
    const [cx, cz] = [(i + 0.5) * SQUARE, (j + 0.5) * SQUARE];
    here = feet.filter(
      ([fx, fz, r]) =>
        Math.abs(cx - fx) <= SQUARE / 2 + FREE + r && Math.abs(cz - fz) <= SQUARE / 2 + FREE + r,
    );
    squares.set(key, here);
  }
  return here;
}

/** How level the desert is at a point: 1 where something stands (at floor height), 0 out in the
 * dunes. `feet` are the middles of what stands there and how wide each is; the list must not
 * change between calls. */
export function levelAt(x: number, z: number, feet: Feet): number {
  let gap = FREE;
  for (const [fx, fz, r] of feetNear(x, z, feet)) {
    // Most feet are too far off to matter: skip them before the square root.
    const dx = Math.abs(x - fx);
    const dz = Math.abs(z - fz);
    if (dx > gap + r || dz > gap + r) continue;
    gap = Math.min(gap, Math.sqrt(dx * dx + dz * dz) - r);
    if (gap <= 90) return 1;
  }
  const u = Math.max(0, Math.min(1, (gap - 90) / 260));
  return 1 - u * u * (3 - 2 * u);
}

/** The feet of the whole city, for levelling the sand under it. */
export function cityFeet(): [number, number, number][] {
  // A formation is one foot, however many lumps it is, level out to the edge of its sand.
  const rocks = FORMATIONS.map((f): [number, number, number] => [f.x, f.z, reachOf(f) - 85]);
  const built = marsCitySolids(0)
    // The railway steps over the dunes on its piers and leaves them as they lie; the eggs float.
    .filter(
      (s) =>
        s.tag !== 'bubble' && s.tag !== 'egg' && s.tag !== 'formation' && !s.tag.startsWith('rail'),
    )
    .map((s) => {
      const f = footprint(s);
      return [(f.x0 + f.x1) / 2, (f.z0 + f.z1) / 2, Math.hypot(f.x1 - f.x0, f.z1 - f.z0) / 2] as [
        number,
        number,
        number,
      ];
    });
  // The whole oasis lies level, so its own ground can lie on the sand.
  return [...built, ...rocks, [OASIS.x, OASIS.z, OASIS.r], ...riftFeet(), ...magmaFeet()];
}

/** A storm comes every STORM_EVERY seconds and takes STORM_LAST to pass. */
export const STORM_EVERY = 120;
export const STORM_LAST = 45;

/** How thick the dust is at a moment: 0 clear, 1 at a storm's height. You arrive in clear air. */
export function marsStorm(t: number): number {
  const u = (t % STORM_EVERY) - (STORM_EVERY - STORM_LAST);
  return u <= 0 ? 0 : Math.sin((Math.PI * u) / STORM_LAST) ** 2;
}

/** How far out the wall of dust starts, and ends (m upwind of the middle, then downwind). */
export const STORM_REACH = 7200;

/** Where the storm's front stands: metres upwind of the middle (below 0: it has passed), and how
 * solid its wall of dust looks (0: there is none). Behind the front the air is thick. */
export function stormFront(t: number): { at: number; wall: number } {
  const u = ((t % STORM_EVERY) - (STORM_EVERY - STORM_LAST)) / STORM_LAST;
  if (u <= 0) return { at: STORM_REACH, wall: 0 };
  const rise = (a: number, b: number) => {
    const k = Math.min(1, Math.max(0, (u - a) / (b - a)));
    return k * k * (3 - 2 * k);
  };
  return { at: STORM_REACH * (1 - 2 * u), wall: rise(0, 0.12) * (1 - rise(0.86, 1)) };
}
