/**
 * The old mine: a tunnel you can walk into in the wall of the Deep Mine, with carts on rails (docs/specs/
 * drive-space.md, "The old mine"). Asked 2026-12-26: "the mine needs to have like trolleys … those little
 * carts on rails for the mine. And the feeling that you can enter into the mines", and "like you would
 * have in Bolivia and the big mines over there. There's a real feeling around them." Metres, at a
 * fighter's size: the mouth at 0,0,0, the way in along -z, the pit in front along +z. Pure: no three.js.
 */

import { chanceAt, mineAt, soft } from './deep-mine';

export type V3 = [number, number, number];
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = (t: number) => t * t * (3 - 2 * t);
const step = (a: number, b: number, v: number) => ease(clamp((v - a) / (b - a)));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Where the mouth is: at the foot of the pit's wall, on the haul road, this many turns down. */
export const MOUTH = { a: 1.75, turn: 1 };
/** How far in the tunnel runs (m), and the opening both its ends have. */
export const LONG = 96;
export const OPENING = { wide: 3, high: 2.75 };
/** Between the rails (m). */
export const GAUGE = 0.7;
/** The gallery, where the ore was: from, to, half its width, its height. */
export const GALLERY = { from: 41, to: 63, half: 6.4, high: 6.6 };
/** Side cuts that end in the dark: where, how wide (half), how deep, which side. */
export const DRIFTS = [
  { s: 29, half: 1.15, deep: 6, side: -1 },
  { s: 76, half: 1.05, deep: 5, side: 1 },
] as const;
/** Along these stretches the rock is bad and timber holds it. */
export const PROPPED: [number, number][] = [
  [0.5, 23],
  [33, 40.5],
  [64.5, 73],
  [82, 95],
];

/** How far into the open middle of the gallery a place is: 0 in the tunnel, 1 in the gallery. */
export const inGallery = (s: number) =>
  step(GALLERY.from, GALLERY.from + 6, s) * step(GALLERY.to, GALLERY.to - 6, s);

/** The middle of the tunnel's floor, `s` metres in. It wanders after the ore; both ends run straight. */
export function wayAt(s: number): V3 {
  const free = step(0, 16, s) * step(LONG, LONG - 14, s);
  const x = free * (2.1 * Math.sin(s * 0.083 + 0.4) + 1.3 * Math.sin(s * 0.19 + 1.1));
  const y = -0.022 * s - 0.1 * free * Math.sin(s * 0.31);
  return [x, y, -s];
}
/** Which way it runs there (x, z), one metre long, going in. */
export function wayTo(s: number): [number, number] {
  const [a, b] = [wayAt(s - 0.1), wayAt(s + 0.1)];
  const [x, z] = [b[0] - a[0], b[2] - a[2]];
  const l = Math.hypot(x, z);
  return [x / l, z / l];
}
/** A spot `across` metres to the right of the middle (going in), `up` over the floor. */
export function beside(s: number, across: number, up = 0): V3 {
  const [x, y, z] = wayAt(s);
  const [tx, tz] = wayTo(s);
  return [x - tz * across, y + up, z + tx * across];
}

/** Half its width and its height at `s`. */
export function roomAt(s: number): { half: number; high: number } {
  const g = inGallery(s);
  const free = step(0, 3, s) * step(LONG, LONG - 3, s);
  const half = OPENING.wide / 2 + 0.12 + free * 0.38 * (soft(s * 0.21, 4) - 0.25);
  const high = OPENING.high + free * 0.5 * (soft(s * 0.17, 9) - 0.05);
  return { half: mix(half, GALLERY.half, g), high: mix(high, GALLERY.high, g) };
}

/** Cut by hand: flat chips where a pick or a drill broke the rock off, never a smooth pipe. */
function chipped(x: number, y: number, z: number): number {
  const cell = (k: number, seed: number) => {
    const [i, j, l] = [Math.floor(x * k + seed), Math.floor(y * k), Math.floor(z * k)];
    // Every lump of rock breaks along its own tipped plane.
    const [a, b, c] = [chanceAt(i, j, l), chanceAt(j, l, i + 7), chanceAt(l, i, j + 3)];
    const f = [x * k + seed - i - 0.5, y * k - j - 0.5, z * k - l - 0.5];
    return (a - 0.5) * 0.7 + (b - 0.5) * f[0] + (c - 0.5) * f[1] + (a + b - 1) * f[2];
  };
  return cell(1.05, 0.3) * 0.62 + cell(2.6, 5.1) * 0.3;
}

/** A spot on the rock: `s` in, `u` from the left foot (0) over the roof to the right foot (1). */
export function rockAt(s: number, u: number): V3 {
  const { half, high } = roomAt(s);
  const a = u * Math.PI;
  const sq = (v: number) => Math.sign(v) * Math.abs(v) ** 0.72;
  const [cx, cy] = [-sq(Math.cos(a)), sq(Math.sin(a))];
  const p = beside(s, cx * half, cy * high);
  const g = inGallery(s);
  const big = soft(p[0] * 0.42 + 40, p[1] * 0.5 + 9, p[2] * 0.42) - 0.35;
  const chip = chipped(p[0], p[1], p[2]);
  // The rock may bite out into the wall; into the room it never comes further than a hand.
  let out = mix(0.42, 1.7, g) * big + mix(0.3, 0.5, g) * chip;
  if (out < 0) out = Math.max(out * 0.22, -0.12);
  // Trimmed square where the masonry stands.
  out *= mix(0.25, 1, step(0, 1.6, s) * step(LONG, LONG - 1.6, s));
  let across = cx * (half + out);
  let up = cy * (high + out) - 0.25 * (1 - cy);
  for (const d of DRIFTS) {
    const open = step(d.half, d.half - 0.22, Math.abs(s - d.s)) * step(2.05, 1.8, cy * high);
    if (Math.sign(cx) !== d.side || Math.abs(cx) < 0.4) continue;
    across += d.side * open * (d.deep + 0.6 * big);
    up -= open * 0.12;
  }
  up = Math.max(up, -0.4);
  return beside(s, across, up);
}

/** The trodden floor: how high over the middle line it lies. */
export function floorAt(s: number, across: number): number {
  const { half } = roomAt(s);
  const [x, , z] = beside(s, across);
  const side = Math.abs(across) / half;
  const heap = 0.3 * step(0.55, 1.05, side) * soft(x * 0.9, z * 0.9, 3);
  return (
    heap + 0.09 * (soft(x * 0.8, z * 0.8) - 0.5) + 0.035 * (soft(x * 4, z * 4, 2) - 0.5) - 0.03
  );
}

/* ── Rails ─────────────────────────────────────────────────── */

/** One line of rails: from where to where, and how far beside the middle it runs. */
export interface Track {
  from: number;
  to: number;
  across(s: number): number;
}
const SIDING = { from: 43, to: 61, out: 2.7 };
export const TRACKS: Track[] = [
  { from: 0, to: LONG, across: () => 0 },
  // A siding in the gallery, where the full carts wait.
  {
    from: SIDING.from,
    to: SIDING.to,
    across: (s) => SIDING.out * step(SIDING.from, SIDING.from + 9, s),
  },
];
/** Old rails are never true: how far a rail is knocked aside, and down, at `s`. */
export function bent(s: number, side: number): [number, number] {
  const n = s * 0.55 + side * 13;
  const kink = soft(n, 1.7) - 0.5;
  return [0.075 * kink + 0.02 * Math.sin(s * 2.1 + side), 0.05 * (soft(n * 0.9, 8.2) - 0.7)];
}

/* ── What holds the mountain up ────────────────────────────── */

export interface Prop {
  s: number;
  /** Half its width at the foot and at the top, its height. */
  foot: number;
  top: number;
  high: number;
  /** How far its cap sags or tips (m), and how thick its logs are. */
  tip: number;
  thick: number;
  /** The weight has cracked its cap. */
  broken: boolean;
  /** How far a cracked cap hangs in (m): never onto the head of somebody pushing a cart. */
  sag: number;
}
/** The headroom somebody bent to a cart needs (m). */
export const STOOP = 2.27;
export const PROPS: Prop[] = (() => {
  const out: Prop[] = [];
  for (const [from, to] of PROPPED) {
    let s = from;
    while (s <= to) {
      const c = (k: number) => chanceAt(Math.round(s * 10), k);
      const { half, high } = roomAt(s);
      const cap = high - 0.24 - 0.08 * c(3);
      const thick = 0.105 + 0.035 * c(5);
      const broken = s > 5 && c(6) > 0.8;
      out.push({
        s,
        foot: half - 0.02 - 0.08 * c(1),
        top: half - 0.2 - 0.12 * c(2),
        high: cap,
        tip: (c(4) - 0.5) * 0.16,
        thick,
        broken,
        sag: broken ? clamp(cap - 1.1 * thick - STOOP, 0.03, 0.17) : 0,
      });
      s += 1.45 + 1.1 * c(7);
    }
  }
  return out;
})();

/** Lamps on one cable: a few of them have died. */
export interface Lamp {
  s: number;
  across: number;
  up: number;
  on: boolean;
}
export const LAMPS: Lamp[] = [7, 15.5, 24.5, 33, 44, 52.5, 61, 69, 78, 87.5].map((s, i) => {
  const { half, high } = roomAt(s);
  const g = inGallery(s);
  return {
    s,
    across: mix(half - 0.42, 1.4, g),
    up: mix(Math.min(high - 0.55, 2.25), 3.5, g),
    on: i !== 2 && i !== 7,
  };
});

/* ── Carts ─────────────────────────────────────────────────── */

/** One cart (m): long over its ends, wide at the rim, high over the rails. */
export const CART = { long: 1.62, wide: 1.04, high: 1.2, wheel: 0.17 };
/** Carts left standing: which track, where, turned about, how full (0..1). */
export const PARKED = [
  { track: 1, s: 53.4, full: 1 },
  { track: 1, s: 55.3, full: 0.85 },
  { track: 1, s: 57.2, full: 0 },
];
/** The cart that works: pushed out full, tipped, pushed back in empty. */
export const RUN = { from: 70, to: 3.2, out: 0.95, back: 1.25, wait: 5 };

/** Where the working cart is at a time, which way it goes (-1 out, 1 in, 0 standing), its load. */
export function cartAt(t: number): { s: number; way: -1 | 0 | 1; full: number } {
  const far = RUN.from - RUN.to;
  const [a, b] = [far / RUN.out, far / RUN.back];
  const round = a + b + RUN.wait * 2;
  let k = ((t % round) + round) % round;
  if (k < a) return { s: RUN.from - k * RUN.out, way: -1, full: 1 };
  k -= a;
  if (k < RUN.wait) return { s: RUN.to, way: 0, full: 1 - step(1, 3, k) };
  k -= RUN.wait;
  if (k < b) return { s: RUN.to + k * RUN.back, way: 1, full: 0 };
  k -= b;
  return { s: RUN.from, way: 0, full: step(1, RUN.wait - 1, k) };
}

/* ── Walking in it ─────────────────────────────────────────── */

/** Keeps somebody `r` wide inside: the nearest spot of floor to (x, z), and how far in it is. */
export function holdInside([x, z]: [number, number], r = 0.45): { at: V3; s: number } {
  let s = clamp(-z, 0, LONG);
  for (let i = 0; i < 4; i++) {
    const [px, , pz] = wayAt(s);
    const [tx, tz] = wayTo(s);
    s = clamp(s + (x - px) * tx + (z - pz) * tz, 0, LONG);
  }
  const [px, , pz] = wayAt(s);
  const [tx, tz] = wayTo(s);
  const most = roomAt(s).half - r - 0.12;
  const across = clamp(-(x - px) * tz + (z - pz) * tx, -most, most);
  return { at: beside(s, across, floorAt(s, across)), s };
}

/* ── Outside, on the haul road ─────────────────────────────── */

/** The mouth's own frame in the pit: its foot, and the turn that brings +z round to the middle. */
export const MOUTH_AT = {
  // Whole turns are the foot of a wall, with the level road in front of it.
  p: mineAt(MOUTH.a, MOUTH.turn).p as V3,
  yaw: Math.atan2(-Math.cos(MOUTH.a), -Math.sin(MOUTH.a)),
};
/** From the mouth's metres to the pit's. */
export function toPit([x, y, z]: V3): V3 {
  const { p, yaw } = MOUTH_AT;
  const [c, s] = [Math.cos(yaw), Math.sin(yaw)];
  return [p[0] + x * c + z * s, p[1] + y, p[2] - x * s + z * c];
}
/** The angle round the pit of a spot `x` metres along the wall. */
export const alongPit = (x: number) => MOUTH.a + x / Math.hypot(MOUTH_AT.p[0], MOUTH_AT.p[2]);
/** How far the cut-back rock round the mouth reaches (m): beyond it, it is the pit's own wall. */
export const YARD = { wide: 38, high: 28 };
