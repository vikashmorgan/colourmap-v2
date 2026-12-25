/**
 * The city of hanging rocks on the jungle side of Mars (docs/specs/drive-space.md, "The jungle
 * side"). Asked 2026-12-24: "a jungle on multiple levels … like favelas with jungles on it … almost
 * like it's flying rocks … connected with bridges … all the way across". What was dug out of the mine
 * in the east hangs here in the west: one great rock, six round it, twelve round those, low toward
 * the lake and high behind, the same left and right. In metres, the lake's surface at 0. Pure.
 */

import { CITY, dice } from './jungle-land';
import type { MarsSolid } from './mars-city';
import type { Vec3 } from './space';

const TAU = Math.PI * 2;

export interface Rock {
  x: number;
  z: number;
  /** The height of its flat top, how far it reaches at its widest, and how deep it hangs. */
  top: number;
  r: number;
  deep: number;
  seed: number;
  /** Straight ones are laid out square, as pyrite grows; the others heap up as they like. */
  straight: boolean;
  ring: 0 | 1 | 2;
}

export const ROCKS: Rock[] = (() => {
  const out: Rock[] = [
    { x: CITY.x, z: CITY.z, top: 330, r: 150, deep: 268, seed: 1, straight: true, ring: 0 },
  ];
  // Angles are from the side that faces the lake, so the heights mirror left and right.
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU;
    const back = (1 - Math.cos(a)) / 2;
    const m = Math.min(i, 6 - i);
    out.push({
      x: CITY.x + Math.cos(a) * 318,
      z: CITY.z + Math.sin(a) * 318,
      top: 150 + 290 * back,
      r: 84 + 8 * (m % 2),
      deep: 118 + 100 * back,
      seed: 10 + m,
      straight: m % 2 === 0,
      ring: 1,
    });
  }
  for (let i = 0; i < 12; i++) {
    const a = ((i + 0.5) / 12) * TAU;
    const back = (1 - Math.cos(a)) / 2;
    const m = Math.min(i, 11 - i);
    out.push({
      x: CITY.x + Math.cos(a) * 505,
      z: CITY.z + Math.sin(a) * 505,
      top: 118 + 400 * back + (m % 2 ? 34 : 0),
      r: 44 + 12 * ((m * 5) % 3) * 0.6,
      deep: 74 + 82 * back,
      seed: 30 + m,
      straight: m % 3 === 1,
      ring: 2,
    });
  }
  return out;
})();

/** How far a rock's side is from its middle at an angle, `u` up it: 0 its lowest tip, 1 its top. */
export function rockSide(p: Rock, u: number, a: number): number {
  const s = p.seed * 1.7;
  // Broad above, drawn down to a few hanging teeth.
  const base = u > 0.72 ? 1 - 0.1 * ((u - 0.72) / 0.28) ** 2 : (Math.max(0, u) / 0.72) ** 0.7;
  const flute = 0.09 * Math.sin(a * 3 + s) + 0.07 * Math.sin(a * 7 + s * 2 + u * 2);
  const beds =
    0.035 * Math.sin(u * 23 + s + Math.sin(a * 2 + s) * 1.5) + 0.02 * Math.sin(u * 51 + a * 2);
  return p.r * base * (1 + flute + beds);
}
export const rockY = (p: Rock, u: number) => p.top - p.deep * (1 - u);

export interface House {
  x: number;
  y: number;
  z: number;
  turn: number;
  /** Its size, how stretched it is, which shape, and its own shade (0..1). */
  s: number;
  tall: number;
  kind: number;
  tint: number;
}

/** Picks a shape: mostly cubes, a gold dome only rarely. */
export function shapeFor(chance: number, straight: boolean): number {
  if (straight)
    return chance < 0.42 ? 0 : chance < 0.78 ? 1 : chance < 0.93 ? 2 : chance < 0.985 ? 3 : 5;
  return chance < 0.3
    ? 0
    : chance < 0.48
      ? 1
      : chance < 0.64
        ? 2
        : chance < 0.82
          ? 3
          : chance < 0.975
            ? 4
            : 5;
}

/** The middle of each rock's top is left open: a square, a garden, a temple. */
export const square = (p: Rock) => p.r * (p.ring ? 0.3 : 0.38);

/** Every house: heaped on the tops, higher toward the back, and hung down the sides in steps. */
export const HOUSES: House[] = ROCKS.flatMap((p) => {
  const r = dice(700 + p.seed * 31);
  const out: House[] = [];
  const snap = (a: number) => (p.straight ? Math.round(a / (TAU / 4)) * (TAU / 4) : a);
  const add = (x: number, y: number, z: number, turn: number, s: number) =>
    out.push({
      x,
      y,
      z,
      turn: snap(turn),
      s,
      tall: 0.85 + 0.4 * r(),
      kind: shapeFor(r(), p.straight),
      tint: r(),
    });
  const cell = p.straight ? 13 : 12;
  const n = Math.ceil(p.r / cell);
  for (let i = -n; i <= n; i++)
    for (let j = -n; j <= n; j++) {
      const loose = p.straight ? 0 : 5;
      const [dx, dz] = [i * cell + (r() - 0.5) * loose, j * cell + (r() - 0.5) * loose];
      const d = Math.hypot(dx, dz);
      const a = Math.atan2(dz, dx);
      const edge = rockSide(p, 1, a);
      // Streets are left clear; so are the ends of the bridges.
      if (d < square(p) || d > edge * 0.93 || (p.straight && (i % 4 === 0 || j % 4 === 0)))
        continue;
      if (r() < 0.16) continue;
      const floors = 1 + Math.floor(r() * (1.4 + 2.6 * (1 - Math.abs(d / edge - 0.62) * 2.4)));
      for (let k = 0; k < floors; k++) {
        const s = 0.95 - 0.08 * k + 0.16 * r();
        add(
          p.x + dx + (r() - 0.5) * 3,
          p.top + k * 10.4,
          p.z + dz + (r() - 0.5) * 3,
          Math.PI / 2 - a,
          s,
        );
      }
    }
  for (let y = p.top - 12; y > p.top - p.deep * 0.56; y -= 10.5) {
    const u = 1 - (p.top - y) / p.deep;
    const round = Math.round((TAU * p.r) / 13.5);
    for (let k = 0; k < round; k++) {
      const a = ((k + 0.5 * r()) / round) * TAU;
      // They hang in neighbourhoods, thinning out as they go down.
      const crowd = 0.5 + 0.5 * Math.sin(a * 3 + p.seed * 2.1 + (p.top - y) * 0.02);
      if (r() > crowd * (0.35 + 0.75 * u)) continue;
      const d = rockSide(p, u, a) - 2.5;
      add(p.x + Math.cos(a) * d, y, p.z + Math.sin(a) * d, Math.PI / 2 - a, 0.8 + 0.3 * r());
    }
  }
  return out;
});

export interface Bridge {
  from: Vec3;
  to: Vec3;
  /** Half its width, and how high it arches over the straight line (m). */
  w: number;
  rise: number;
}
/** The bridges: each one starts well inside one rock and ends well inside the next. */
export const BRIDGES: Bridge[] = (() => {
  const out: Bridge[] = [];
  const link = (a: Rock, b: Rock, w: number) => {
    const t = Math.atan2(b.z - a.z, b.x - a.x);
    const foot = (p: Rock, way: number): Vec3 => {
      const d = rockSide(p, 0.96, way) * 0.86;
      return [p.x + Math.cos(way) * d, p.top + 0.6, p.z + Math.sin(way) * d];
    };
    const [from, to] = [foot(a, t), foot(b, t + Math.PI)];
    const flat = Math.hypot(to[0] - from[0], to[2] - from[2]);
    out.push({ from, to, w, rise: flat * 0.09 });
  };
  const [mid, ...rest] = ROCKS;
  const one = rest.filter((p) => p.ring === 1);
  const two = rest.filter((p) => p.ring === 2);
  one.forEach((p, i) => {
    link(mid, p, 6.5);
    link(p, one[(i + 1) % 6], 5);
    link(p, two[i * 2], 4);
    link(p, two[(i * 2 + 11) % 12], 4);
  });
  two.forEach((p, i) => {
    link(p, two[(i + 1) % 12], 3.4);
  });
  return out;
})();
/** A point `t` of the way over a bridge. */
export const onBridge = (b: Bridge, t: number): Vec3 => [
  b.from[0] + (b.to[0] - b.from[0]) * t,
  b.from[1] + (b.to[1] - b.from[1]) * t + b.rise * 4 * t * (1 - t),
  b.from[2] + (b.to[2] - b.from[2]) * t,
];

/** Where the red spills off a rock, and falls to the pool: the great one's four, and the six's one. */
export const SPILLS: { at: Vec3; way: number; w: number }[] = [
  ...[0.5, 1.5, 2.5, 3.5].map((k) => ({ p: ROCKS[0], a: (k / 4) * TAU, w: 11 })),
  ...ROCKS.slice(1, 7).map((p) => ({
    p,
    a: Math.atan2(CITY.z - p.z, CITY.x - p.x) + 0.42,
    w: 7,
  })),
].map(({ p, a, w }) => {
  const d = rockSide(p, 0.99, a) * 0.99;
  return { at: [p.x + Math.cos(a) * d, p.top + 0.4, p.z + Math.sin(a) * d], way: a, w };
});

/** What a ship can hit. */
export function citySolids(ground: number): MarsSolid[] {
  return ROCKS.flatMap((p): MarsSolid[] => [
    {
      kind: 'column',
      tag: 'jungle',
      x: p.x,
      z: p.z,
      r: p.r * 0.98,
      y0: ground + p.top - p.deep * 0.5,
      y1: ground + p.top + (p.ring ? 18 : 26),
    },
    {
      kind: 'column',
      tag: 'jungle',
      x: p.x,
      z: p.z,
      r: p.r * 0.55,
      y0: ground + p.top - p.deep * 0.92,
      y1: ground + p.top - p.deep * 0.5,
    },
  ]);
}
