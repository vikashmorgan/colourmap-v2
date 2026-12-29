/*
 * The three great bridges of the city on Mars (docs/specs/drive-space.md, "Round 53"). Asked
 * 2026-12-29: "The big bridges between buildings can be more original, more interesting."
 *
 * Each has a shape of its own you know from far off. The Lyre: the viaduct from the works to the
 * Twist, its deck running through lyres that grow toward the tower. The Eye: between the Twist and
 * the Setback, an eye of two long bows with a ring in the middle you can fly through. The Crescent:
 * the highest, a new moon of copper with a street of little domes hung under it.
 *
 * Measured from the desert floor (y 0), so the view and the collision share one plan. Pure.
 */

import type { MarsSolid } from './mars-city';
import type { Vec3 } from './space';

export type MarsBridgeKind = 'lyre' | 'eye' | 'crescent';

/** A bridge: a deck between two points at a height, to fly under and over. */
export interface MarsBridge {
  kind: MarsBridgeKind;
  from: [number, number];
  to: [number, number];
  y: number;
  /** Half its width, its thickness. */
  half: number;
  thick: number;
  /** Pillars every this many metres (0: none, it hangs between towers). */
  every: number;
  /** Where along it (m) it leaves the wall of one tower and meets the next. */
  free: [number, number];
}

export const MARS_BRIDGES: MarsBridge[] = [
  // From its own drum at the works (VIADUCT_HEAD) into the Twist: fly under it, or over.
  {
    kind: 'lyre',
    from: [1006, 300],
    to: [1650, 300],
    y: 150,
    half: 16,
    thick: 10,
    every: 140,
    free: [27, 604],
  },
  // Hung between the Twist and the Setback.
  {
    kind: 'eye',
    from: [1650, 320],
    to: [1820, 40],
    y: 330,
    half: 13,
    thick: 8,
    every: 0,
    free: [46, 266],
  },
  // And between the Setback and the Diagrid, higher still.
  {
    kind: 'crescent',
    from: [1820, 40],
    to: [1980, -260],
    y: 470,
    half: 14,
    thick: 9,
    every: 0,
    free: [46, 282],
  },
];

export const longOf = (b: MarsBridge) => Math.hypot(b.to[0] - b.from[0], b.to[1] - b.from[1]);

/** The point `s` metres along a bridge, `up` over its deck's middle and `side` metres beside it. */
export function onBridge(b: MarsBridge, s: number, up = 0, side = 0): Vec3 {
  const l = longOf(b);
  const [dx, dz] = [(b.to[0] - b.from[0]) / l, (b.to[1] - b.from[1]) / l];
  return [b.from[0] + dx * s - dz * side, b.y + up, b.from[1] + dz * s + dx * side];
}

/* ── The Lyre ──────────────────────────────────────────────── */

export interface Lyre {
  /** Where along the bridge it stands (m), how high over the deck, and its width at the widest. */
  s: number;
  h: number;
  w: number;
}
/** One over each pillar but the last, growing toward the tower. */
export const LYRES: Lyre[] = [
  { s: 140, h: 96, w: 32 },
  { s: 280, h: 132, w: 40 },
  { s: 420, h: 172, w: 48 },
];

/** A lyre's arm, `u` from the deck (0) to its tip (1): how far out to the side, and how high. */
export function lyreArm(l: Lyre, u: number): [side: number, up: number] {
  // Out in a belly, in again at the neck, and out at the tips.
  const out = 19 + (l.w - 19) * Math.sin(Math.PI * Math.min(1, u * 1.32)) ** 1.0;
  const tip = Math.max(0, u - 0.76) / 0.24;
  return [out + 13 * tip * tip, l.h * u];
}
/** How far up its arms the bar with the strings lies. */
export const LYRE_BAR = 0.74;

/* ── The Eye ───────────────────────────────────────────────── */

/** The ring: its opening, how thick it is, and how far the lids stand off the deck. */
export const EYE = { r: 34, thick: 7, lid: 58 };
export const eyeMiddle = (b: MarsBridge) => (b.free[0] + b.free[1]) / 2;
/** How far a lid stands off the deck `s` metres along. */
export function eyeLid(b: MarsBridge, s: number): number {
  const u = (s - b.free[0]) / (b.free[1] - b.free[0]);
  return EYE.lid * Math.max(0, Math.sin(Math.PI * Math.max(0, Math.min(1, u)))) ** 1.15;
}

/* ── The Crescent ──────────────────────────────────────────── */

/** How high the new moon rises over the deck, along its upper edge and its lower. */
export const MOON = { over: 104, under: 74 };
export function moonAt(b: MarsBridge, s: number, high: number): number {
  const u = (s - b.free[0]) / (b.free[1] - b.free[0]);
  return high * Math.sin(Math.PI * Math.max(0, Math.min(1, u)));
}
/** The little domes on its deck: where along it (m), and how wide. The lanterns hang under it. */
export const MOON_HOMES: { s: number; r: number }[] = [
  { s: 74, r: 9 },
  { s: 98, r: 11 },
  { s: 126, r: 12.5 },
  { s: 164, r: 14 },
  { s: 202, r: 12.5 },
  { s: 230, r: 11 },
  { s: 254, r: 9 },
];
export const MOON_LANTERNS: { s: number; r: number; drop: number }[] = [
  { s: 100, r: 8, drop: 22 },
  { s: 132, r: 10, drop: 34 },
  { s: 164, r: 13, drop: 50 },
  { s: 196, r: 10, drop: 34 },
  { s: 228, r: 8, drop: 22 },
];

/* ── What you bump into ────────────────────────────────────── */

export function bridgeSolids(b: MarsBridge, ground: number): MarsSolid[] {
  const out: MarsSolid[] = [];
  const l = longOf(b);
  const ball = (s: number, up: number, side: number, r: number, tag = 'span') => {
    const [x, y, z] = onBridge(b, s, up, side);
    out.push({ kind: 'ball', pos: [x, ground + y, z], r, tag });
  };
  // A slanted deck is held as short boxes along it, so the gaps round it stay open.
  const n = Math.max(1, Math.ceil(l / 30));
  const gap = EYE.r + EYE.thick;
  const mid = eyeMiddle(b);
  for (let i = 0; i < n; i++) {
    let [a, c] = [(l * i) / n, (l * (i + 1)) / n];
    if (b.kind === 'eye') {
      // The deck stops at the ring, and goes on behind it.
      if (a > mid - gap && c < mid + gap) continue;
      if (a < mid - gap) c = Math.min(c, mid - gap);
      if (c > mid + gap) a = Math.max(a, mid + gap);
    }
    const [p, q] = [onBridge(b, a), onBridge(b, c)];
    // Across a slant, the box needs only a share of the half width along each axis.
    const pad = (k: 0 | 1) =>
      (b.half * Math.abs(k ? b.to[0] - b.from[0] : b.to[1] - b.from[1])) / l;
    out.push({
      kind: 'box',
      min: [
        Math.min(p[0], q[0]) - pad(0),
        ground + b.y - b.thick / 2,
        Math.min(p[2], q[2]) - pad(1),
      ],
      max: [
        Math.max(p[0], q[0]) + pad(0),
        ground + b.y + b.thick / 2,
        Math.max(p[2], q[2]) + pad(1),
      ],
      tag: 'bridge',
    });
  }
  if (b.every > 0)
    for (let d = b.every; d < l - 1; d += b.every) {
      const [x, , z] = onBridge(b, d);
      out.push({ kind: 'column', x, z, r: 8, y0: ground, y1: ground + b.y, tag: 'pillar' });
    }
  if (b.kind === 'lyre')
    for (const y of LYRES)
      for (const side of [-1, 1])
        for (let i = 1; i <= 14; i++) {
          const [w, up] = lyreArm(y, i / 14);
          ball(y.s, up, side * w, 6);
        }
  if (b.kind === 'eye') {
    const R = EYE.r + EYE.thick / 2;
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      ball(mid + Math.cos(a) * R, Math.sin(a) * R, 0, EYE.thick * 0.7, 'eye');
    }
    for (let s = b.free[0]; s <= b.free[1]; s += 9)
      for (const k of [-1, 1]) ball(s, k * eyeLid(b, s), 0, 5);
  }
  if (b.kind === 'crescent') {
    for (let s = b.free[0]; s <= b.free[1]; s += 10) {
      const [lo, hi] = [moonAt(b, s, MOON.under), moonAt(b, s, MOON.over)];
      ball(s, (lo + hi) / 2, 0, Math.max(4, (hi - lo) / 2));
    }
    for (const h of MOON_HOMES) ball(h.s, 6, 0, h.r);
    for (const h of MOON_LANTERNS) ball(h.s, -h.drop, 0, h.r);
  }
  return out;
}
