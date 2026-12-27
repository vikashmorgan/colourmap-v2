/**
 * Who is out in the towns (docs/specs/drive-towns.md, "People"). Pure: where everybody stands or
 * walks, found on the town's own map, so nobody ever stands in a wall however the houses change.
 */

import { MARKET, PIT, POSTS, type Post, type TownSide } from './faction-towns';
import { HEARTH, laneAt } from './outpost';
import type { Spot, TownMap } from './town-walk';

export interface Soul {
  /** They walk from `a` to `b` and back; standing, the two are one. */
  a: Spot;
  b: Spot;
  yaw: number;
  /** Where in their walk they start, and how fast they go (m/s; 0 stands). */
  lag: number;
  pace: number;
  /** How tall, about 1. */
  tall: number;
  /** Which cloth they wear, from 0 to 1. */
  cloth: number;
}

/** What somebody standing about looks at, and how far off they stand. */
const ROUND: Record<TownSide, { at: Spot; r: number; n: number }[]> = {
  rebel: [
    { at: [MARKET.x, MARKET.z], r: 21, n: 9 },
    { at: [-66, 5.4], r: 2.6, n: 3 },
    { at: [36, -5], r: 2.6, n: 3 },
    { at: [-46, 13], r: 5, n: 3 },
  ],
  pirate: [
    { at: [PIT.x, PIT.z], r: 11.5, n: 8 },
    { at: [-54, 8], r: 4, n: 3 },
    { at: [24, 0], r: 6, n: 4 },
  ],
  outpost: [
    { at: [HEARTH.x, HEARTH.z], r: 4.8, n: 5 },
    { at: [31, -14], r: 3, n: 2 },
  ],
};
/** Ways people walk: along the street, out to the edge of town, across the square. */
const WAYS: Record<TownSide, [Spot, Spot][]> = {
  rebel: [
    [
      [-92, -4],
      [70, -3],
    ],
    [
      [-80, 3],
      [60, 4],
    ],
    [
      [-100, 0],
      [10, 1],
    ],
    [
      [76, 4],
      [118, 8],
    ],
    [
      [95, -14],
      [98, 26],
    ],
  ],
  pirate: [
    [
      [-92, -3],
      [-48, -2],
    ],
    [
      [-90, 3],
      [-50, 3],
    ],
    [
      [-12, 19],
      [30, 16],
    ],
    [
      [-12, -19],
      [30, -17],
    ],
  ],
  outpost: [
    [
      [-24, laneAt(-24).mid],
      [4, laneAt(4).mid + 8],
    ],
    [
      [2, laneAt(2).mid - 9],
      [30, laneAt(30).mid - 3],
    ],
  ],
};

const chance = (seed: number) => {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
};

/** The longest clear stretch from one place toward another. */
function stretch(map: TownMap, from: Spot, to: Spot): [Spot, Spot] | null {
  const long = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const at = (d: number): Spot => [
    from[0] + ((to[0] - from[0]) * d) / long,
    from[1] + ((to[1] - from[1]) * d) / long,
  ];
  let best: [number, number] = [0, 0];
  let start = -1;
  for (let d = 0; d <= long + 0.5; d += 0.5) {
    const ok = d <= long && map.free(...at(d), 0.8);
    if (ok && start < 0) start = d;
    if (!ok && start >= 0) {
      if (d - 0.5 - start > best[1] - best[0]) best = [start, d - 0.5];
      start = -1;
    }
  }
  return best[1] - best[0] < 4 ? null : [at(best[0]), at(best[1])];
}

/** The spots kept for those who have a name. */
const kept = (side: TownSide, [x, z]: Spot) =>
  POSTS[side].some((k) => Math.hypot(x - k.x, z - k.z) < 2.5);

/** Everybody out this evening. The first few are the ones built in full. */
export function townsfolk(side: TownSide, map: TownMap): Soul[] {
  const r = chance({ rebel: 411, pirate: 877, outpost: 233 }[side]);
  const look = () => ({ lag: r(), tall: 0.93 + 0.14 * r(), cloth: r() });
  const out: Soul[] = [];
  const stands = ROUND[side].flatMap(({ at, r: far, n }) =>
    Array.from({ length: n }, (_, i): Soul | null => {
      const a = ((i + 0.6 * r()) / n) * Math.PI * 2;
      const d = far * (0.9 + 0.2 * r());
      const spot = map.nearest(at[0] + Math.cos(a) * d, at[1] + Math.sin(a) * d, 4);
      if (!spot || kept(side, spot)) return null;
      const yaw = Math.atan2(at[0] - spot[0], at[1] - spot[1]) + 0.7 * (r() - 0.5);
      return { a: spot, b: spot, yaw, pace: 0, ...look() };
    }).filter((s) => s !== null),
  );
  const walks = WAYS[side].flatMap(([from, to], i) =>
    Array.from({ length: 3 }, (_, k): Soul | null => {
      const off = (k - 1) * 1.7;
      const way = stretch(map, [from[0], from[1] + off], [to[0], to[1] + off]);
      if (!way) return null;
      return { a: way[0], b: way[1], yaw: 0, pace: 2.6 + 1.2 * r() + 0.1 * i, ...look() };
    }).filter((s) => s !== null),
  );
  // Those built in full are spread over the town: one walking, one standing, and so on.
  for (let i = 0; i < Math.max(stands.length, walks.length); i++) {
    const [w, s] = [walks[(i * 4) % walks.length], stands[(i * 5) % stands.length]];
    for (const one of [w, s]) if (one && !out.includes(one)) out.push(one);
  }
  for (const one of [...walks, ...stands]) if (!out.includes(one)) out.push(one);
  return out;
}

/** Where somebody is at a moment, and which way they face. */
export function soulAt(s: Soul, t: number): { at: Spot; yaw: number } {
  const long = Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]);
  if (!s.pace || long < 0.1) return { at: s.a, yaw: s.yaw };
  const u = (t * s.pace + s.lag * long * 2) % (long * 2);
  const out = u < long;
  const k = (out ? u : long * 2 - u) / long;
  const yaw = Math.atan2(s.b[0] - s.a[0], s.b[1] - s.a[1]) + (out ? 0 : Math.PI);
  return { at: [s.a[0] + (s.b[0] - s.a[0]) * k, s.a[1] + (s.b[1] - s.a[1]) * k], yaw };
}

/** How somebody walks their round: how fast (m/s), how long they stand at each end, and how long they
 * take to turn about (s). */
const ROUNDS = { pace: 2.1, rest: 6, turn: 1.4 };

/** Where somebody with a name is at a moment: at their post, or on their round. */
export function postAt({ x, z, yaw, to }: Post, t: number): { at: Spot; yaw: number } {
  if (!to) return { at: [x, z], yaw };
  const [dx, dz] = [to[0] - x, to[1] - z];
  const { pace, rest, turn } = ROUNDS;
  const walk = Math.hypot(dx, dz) / pace;
  const half = walk + rest;
  const u = t % (half * 2);
  const back = u >= half;
  const s = back ? u - half : u;
  const k = Math.min(1, s / walk);
  const q = back ? 1 - k : k;
  // They stand a while first, and turn about just before they set off again.
  const about = Math.max(0, (s - half + turn) / turn);
  const way = Math.atan2(dx, dz) + (back ? Math.PI : 0);
  return { at: [x + dx * q, z + dz * q], yaw: way + Math.PI * about * about * (3 - 2 * about) };
}
