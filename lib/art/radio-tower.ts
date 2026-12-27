/**
 * The radio mountain (docs/specs/drive-radio-tower.md): the mountain in the empty land between the
 * crash and the oasis, the path up it, and the plan of the old tower on top. Once it listened for
 * ships; then nobody answered; now robots have made a fort of it. Pure: no three.js.
 */

import { MARS_GROUND } from './space';

/** Where it stands, how far its foot reaches, and how high its flat top lies (m). */
export const PEAK = { x: 1450, z: 2650, r: 520, high: 296, top: 46 };

const TAU = Math.PI * 2;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const chance = (i: number, j: number) => {
  let h = Math.imul(i, 374761393) + Math.imul(j, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
export function noise(x: number, z: number): number {
  const [i, j] = [Math.floor(x), Math.floor(z)];
  const [u, v] = [x - i, z - j].map((f) => f * f * (3 - 2 * f));
  return mix(
    mix(chance(i, j), chance(i + 1, j), u),
    mix(chance(i, j + 1), chance(i + 1, j + 1), u),
    v,
  );
}

/** Which way the path starts at the foot, and how far round it climbs: from the crash's side, the
 * long way, to the tower's gate. Angles are atan2(z, x). */
export const PATH = { from: 2.75, turns: 1.42, wide: 8 };

/** The mountain's own slope: how high it is `r` from its middle, before the weather. */
const rise = (r: number, reach: number) =>
  PEAK.high * (1 - clamp((r - PEAK.top) / (reach - PEAK.top))) ** 1.62;
/** The same the other way round. */
const spread = (h: number, reach: number) =>
  PEAK.top + (reach - PEAK.top) * (1 - clamp(h / PEAK.high) ** (1 / 1.62));

/** It is longer one way than the other, with four great spurs. */
export function reachAt(a: number): number {
  const spur = 0.5 + 0.5 * Math.cos(a * 4 + 0.9 + 0.7 * Math.sin(a * 2));
  return PEAK.r * (0.74 + 0.13 * Math.cos(a - 2.2) + 0.13 * spur);
}

/** The path at `u` (0 at the foot, 1 at the gate), from the middle: x, height, z. */
export function pathAt(u: number): { x: number; y: number; z: number; a: number } {
  const a = PATH.from + u * PATH.turns * TAU;
  const y = PEAK.high * u ** 0.94;
  const r = spread(y, reachAt(a)) - 1;
  return { x: Math.cos(a) * r, y, z: Math.sin(a) * r, a };
}

/** The ledge on the way up where the climbers wait: how far along the path, and how wide (m). */
export const LEDGE = { u: 0.905, r: 12 };

/** The mountain's height at x, z from its middle, over the desert; below 0 past its foot. `on` says
 * how much of it is path. */
export function peakHeight(x: number, z: number): { y: number; on: number; flat: number } {
  const r = Math.hypot(x, z);
  const a = Math.atan2(z, x);
  const reach = reachAt(a);
  if (r > reach + 40) return { y: -6, on: 0, flat: 0 };
  // Gullies run down between ribs of rock, deeper lower down.
  const down = clamp((r - PEAK.top) / (reach - PEAK.top));
  const w = 26 * noise(x * 0.011, z * 0.011);
  const rib = Math.abs(noise(a * 5.2 + 40 + w * 0.02, r * 0.0035) * 2 - 1);
  const fine = Math.abs(noise(a * 17 + 9, r * 0.011 + 3) * 2 - 1);
  let y = rise(r, reach);
  const steep = ease(0.0, 0.1, down) * ease(1, 0.72, down);
  y += steep * ((rib - 0.42) * 46 + (fine - 0.4) * 17 + (noise(x * 0.045, z * 0.045) - 0.5) * 13);
  // Beds of hard and soft stone, tipped toward the sun: a stair of ledges and faces.
  const tip = x * 0.07 - z * 0.035;
  const bed = 21;
  const v = (y + tip) / bed + 0.8 * noise(x * 0.008 + 7, z * 0.008);
  const k = Math.floor(v);
  const stair =
    (k + ease(0.3, 0.86, v - k)) * bed - tip - 0.8 * bed * noise(x * 0.008 + 7, z * 0.008);
  y = mix(y, stair, 0.72 * steep);
  y += steep * 3.2 * (noise(x * 0.17, z * 0.17) - 0.5);
  // The path: cut into the slope, one ledge winding up.
  let on = 0;
  for (let n = -1; n <= PATH.turns + 1; n++) {
    const u = (a - PATH.from + n * TAU) / (PATH.turns * TAU);
    if (u < -0.01 || u > 1.01) continue;
    const p = pathAt(clamp(u));
    const off = r - Math.hypot(p.x, p.z);
    const half = PATH.wide / 2;
    const here = off < 0 ? ease(-half - 9, -half, off) : ease(half + 15, half, off);
    y = mix(y, p.y - 0.4 * ease(0, half, off), here);
    on = Math.max(on, ease(half + 2, half - 1, Math.abs(off)));
  }
  // The ledge: one level shelf, bitten into the slope and standing a little out of it.
  // It climbs a little with the path, so no step is left where it begins and ends.
  const ledge = pathAt(LEDGE.u);
  const off = Math.hypot(x - ledge.x, z - ledge.z);
  const along = (z - ledge.z) * Math.cos(ledge.a) - (x - ledge.x) * Math.sin(ledge.a);
  y = mix(
    y,
    ledge.y + 0.33 * clamp(along, -LEDGE.r, LEDGE.r),
    ease(LEDGE.r + 13, LEDGE.r - 1, off),
  );
  on = Math.max(on, ease(LEDGE.r + 3, LEDGE.r - 1, Math.hypot(x - ledge.x, z - ledge.z)));
  // The top: level, a little higher at its edge toward the sun.
  const flat = ease(PEAK.top + 5, PEAK.top - 5, r + 7 * (noise(x * 0.05 + 3, z * 0.05) - 0.5));
  // Where the path comes over that edge it has its own way up.
  y = mix(
    y,
    PEAK.high + 0.2 * noise(x * 0.12, z * 0.12),
    r > PEAK.top - 1 ? flat * (1 - on) : flat,
  );
  // Its foot goes under the sand.
  y = mix(y, -5, ease(0.93, 1.03, r / reach));
  return { y, on, flat };
}

/** The ground of the mountain in the world, or -Infinity off it. */
export function peakFloor(x: number, z: number): number {
  const { y } = peakHeight(x - PEAK.x, z - PEAK.z);
  return y > -4 ? MARS_GROUND + y : Number.NEGATIVE_INFINITY;
}

/* ── The tower ────────────────────────────────────────────── */

/** The tower's waist line: how wide it is at each height, and where its middle stands there: it
 * has leaned since the great storm. */
export const TOWER = { foot: 17, high: 78, decks: [27, 53, 78] };
export function towerWide(y: number): number {
  const u = y / TOWER.high;
  // Two stacked hyperboloids, as straight bars crossing make them.
  if (u < 0.6) {
    const v = u / 0.6;
    return Math.sqrt(8.2 ** 2 + 15 ** 2 * (1 - v * 0.93) ** 2);
  }
  const v = (u - 0.6) / 0.4;
  return Math.sqrt(6.6 ** 2 + 5.2 ** 2 * (v * 2.05 - 1.02) ** 2);
}
export const lean = (y: number): [number, number] => {
  const u = y / 100;
  return [3.2 * u + 3.5 * u * u, -2.2 * u - 1.5 * u * u];
};

/** The great dish: its middle over the mountain top, its size, and the way it looks: up, and
 * away from the sun, as it was left. */
export const DISH = {
  at: [7, 97, -5] as [number, number, number],
  r: 34,
  deep: 11.5,
  way: [-0.34, 0.66, 0.67] as [number, number, number],
};
/** The way it turns to when the tower is won back: up to the moon. */
export const DISH_WON: [number, number, number] = [0.1, 0.5, 0.86];

/** The gangway at the top, out over the drop toward the sun: where you see all of Mars. */
export const LOOKOUT = { y: 79, from: 8, long: 34, way: -0.32 };
