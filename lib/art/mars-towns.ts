/**
 * The three new cities over Mars (docs/specs/drive-space.md, "Mars: the cliff city, the crater
 * city and the mesa towns"). Asked 2026-12-22: "develop the city and show me the other cities as
 * well", then "merge all the stuff for the cities and the new Mars developments".
 *
 * - The cliff city: a long wall of layered red rock south-west of the fight, split by a canyon that
 *   glows with ore; copper homes cut into its face, flat copper domes out on brackets and on top.
 * - The crater city: an old crater north-west, its rim of rock with one tunnel in, terraces of
 *   towers stepping down to a tower at the centre under a small glass dome.
 * - The mesa towns: three flat-topped mesas south-east, a small town on each, bridges between.
 *
 * Plain data and the solids you bump into; components/space/mars-towns.ts draws them.
 */

import type { MarsSolid } from './mars-city';
import type { Vec3 } from './space';

/** A seeded run of numbers, so the towns stand the same every time. */
function chance(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

/* ── The cliff city ─────────────────────────────────────────── */

/** The wall runs along z, its face at x looking east (+x); it is `deep` thick behind the face. */
export const MARS_CLIFF = { x: -2450, z0: -2500, z1: -300, deep: 280, high: 500 };

/** The canyon through the wall: its middle along z, half its width, and the smelter hung in it. */
export const CLIFF_GAP = { z: -875, half: 65, ball: { r: 32, y: 235, in: 70 } };

/** The two walls either side of it, from z0 to z1. */
export const CLIFF_WALLS: [number, number][] = [
  [MARS_CLIFF.z0, CLIFF_GAP.z - CLIFF_GAP.half],
  [CLIFF_GAP.z + CLIFF_GAP.half, MARS_CLIFF.z1],
];

/** Bridges over the canyon: how high, and how far in from the face. */
export const CLIFF_BRIDGES = [
  { y: 392, in: 60 },
  { y: 120, in: 110 },
];

/** What stands on top of the wall: how far in from the face, where along it, and how big. */
export const CLIFF_TOPS = [
  { kind: 'split', in: 120, z: -1010, r: 62 },
  { kind: 'tower', in: 110, z: -735, r: 26 },
  { kind: 'cluster', in: 135, z: -1420, r: 48 },
  { kind: 'tier', in: 125, z: -470, r: 50 },
  { kind: 'mast', in: 110, z: -1940, r: 22 },
] as const;

export interface CliffHome {
  /** Up the face, and along it. */
  y: number;
  z: number;
  /** Width along the face, height. */
  w: number;
  h: number;
}

export interface CliffSaucer {
  y: number;
  z: number;
  r: number;
}

/** Flat copper domes on brackets out of the face. */
export const CLIFF_SAUCERS: CliffSaucer[] = [
  { y: 300, z: -600, r: 50 },
  { y: 400, z: -1150, r: 66 },
  { y: 230, z: -1700, r: 44 },
  { y: 360, z: -2200, r: 58 },
];

/** Homes cut into the face in short rows, gathered round each dome, the rock between left bare. */
export const CLIFF_HOMES: CliffHome[] = (() => {
  const r = chance(71);
  const out: CliffHome[] = [];
  for (const s of CLIFF_SAUCERS)
    for (let row = 0; row < 5; row++) {
      const y = 95 + row * 72;
      // The dome's own bracket and the rock just round it stay clear.
      const clear = Math.abs(y - s.y) < 70 ? s.r + 24 : 0;
      for (const side of [-1, 1])
        for (let k = 0; k < 2; k++) {
          const w = 34 + Math.round(r() * 2) * 16;
          const z = s.z + side * (clear + 34 + k * 88 + r() * 24);
          if (r() < 0.42 || Math.abs(z - CLIFF_GAP.z) < CLIFF_GAP.half + 60) continue;
          if (z < MARS_CLIFF.z0 + 60 || z > MARS_CLIFF.z1 - 60) continue;
          out.push({ y, z, w, h: 20 });
        }
    }
  return out;
})();

/** How far a saucer stands out from the face. */
export const saucerOut = (s: CliffSaucer) => s.r * 1.4;

/* ── The crater city ────────────────────────────────────────── */

/** The rim's inner edge, its height and thickness; the tunnel in faces the fight (+x, -z). */
export const MARS_CRATER = { x: -1550, z: 1800, rim: 520, high: 170, thick: 130, gate: -0.6 };

export interface CraterTower {
  x: number;
  z: number;
  w: number;
  h: number;
  /** Which terrace it stands on (0 is the top, by the rim), and that terrace's floor. */
  step: number;
  y: number;
}

/** Each terrace: its outer radius and its floor, stepping down toward the middle. */
export const CRATER_TERRACES = [
  { r: 500, y: 0 },
  { r: 380, y: -14 },
  { r: 260, y: -26 },
];

/** The rock blocks round the rim, with a gap for the tunnel. */
export const CRATER_RIM: { a: number; h: number }[] = (() => {
  const r = chance(29);
  const out: { a: number; h: number }[] = [];
  const n = 30;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    if (Math.abs(Math.atan2(Math.sin(a - MARS_CRATER.gate), Math.cos(a - MARS_CRATER.gate))) < 0.12)
      continue;
    out.push({ a, h: MARS_CRATER.high * (0.85 + r() * 0.35) });
  }
  return out;
})();

export const CRATER_TOWERS: CraterTower[] = (() => {
  const r = chance(53);
  const out: CraterTower[] = [];
  CRATER_TERRACES.forEach((t, step) => {
    const ring = t.r - 60;
    const n = 26 - step * 6;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + step;
      // Leave the way in from the tunnel open.
      if (
        Math.abs(Math.atan2(Math.sin(a - MARS_CRATER.gate), Math.cos(a - MARS_CRATER.gate))) < 0.3
      )
        continue;
      out.push({
        x: MARS_CRATER.x + Math.cos(a) * ring,
        z: MARS_CRATER.z + Math.sin(a) * ring,
        w: 22 + r() * 16,
        h: 50 + r() * 80 + step * 30,
        step,
        y: t.y,
      });
    }
  });
  return out;
})();

/** The tower at the centre and the little glass dome round its foot. */
export const CRATER_SPIRE = { r: 40, high: 420, dome: 120 };

/* ── The mesa towns ─────────────────────────────────────────── */

export interface Mesa {
  x: number;
  z: number;
  /** Radius at the top (the foot is wider), and height. */
  r: number;
  h: number;
}

export const MARS_MESAS: Mesa[] = [
  { x: 1350, z: -2150, r: 210, h: 330 },
  { x: 2050, z: -1650, r: 170, h: 390 },
  { x: 2350, z: -2550, r: 150, h: 290 },
];

/** The bridges between mesas, by index. */
export const MESA_BRIDGES: [number, number][] = [
  [0, 1],
  [0, 2],
];

/** How much wider a mesa is at its foot than at its top. */
export const MESA_FLARE = 1.35;

export interface MesaTower {
  mesa: number;
  x: number;
  z: number;
  w: number;
  h: number;
}

export const MESA_TOWERS: MesaTower[] = (() => {
  const r = chance(17);
  const out: MesaTower[] = [];
  MARS_MESAS.forEach((m, mesa) => {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + r() * 0.5;
      const d = m.r * (0.25 + r() * 0.4);
      out.push({
        mesa,
        x: m.x + Math.cos(a) * d,
        z: m.z + Math.sin(a) * d,
        w: 16 + r() * 18,
        h: 40 + r() * 110,
      });
    }
  });
  return out;
})();

/** Where a bridge's deck runs: from the rim of one mesa to the rim of the other. */
export function bridgeEnds(i: number, j: number): [Vec3, Vec3] {
  const a = MARS_MESAS[i];
  const b = MARS_MESAS[j];
  const d = Math.hypot(b.x - a.x, b.z - a.z);
  const ux = (b.x - a.x) / d;
  const uz = (b.z - a.z) / d;
  return [
    [a.x + ux * a.r * 0.9, a.h, a.z + uz * a.r * 0.9],
    [b.x - ux * b.r * 0.9, b.h, b.z - uz * b.r * 0.9],
  ];
}

/* ── What you bump into ─────────────────────────────────────── */

export function marsTownSolids(ground: number): MarsSolid[] {
  const out: MarsSolid[] = [];
  const c = MARS_CLIFF;
  // The cliff: a slab of rock each side of the canyon, the domes out of it and on it.
  for (const [z0, z1] of CLIFF_WALLS)
    out.push({
      kind: 'box',
      min: [c.x - c.deep, ground, z0],
      max: [c.x, ground + c.high * 0.93, z1],
      tag: 'cliff',
    });
  const g = CLIFF_GAP;
  out.push({
    kind: 'ball',
    pos: [c.x - g.ball.in, ground + g.ball.y, g.z],
    r: g.ball.r,
    tag: 'cliff-smelter',
  });
  for (const b of CLIFF_BRIDGES)
    out.push({
      kind: 'box',
      min: [c.x - b.in - 9, ground + b.y - 9, g.z - g.half],
      max: [c.x - b.in + 9, ground + b.y + 9, g.z + g.half],
      tag: 'cliff-bridge',
    });
  for (const t of CLIFF_TOPS)
    out.push({
      kind: 'column',
      x: c.x - t.in,
      z: t.z,
      r: t.r * (t.kind === 'mast' ? 0.3 : 0.9),
      y0: ground + c.high * 0.9,
      y1: ground + c.high * 0.93 + t.r * (t.kind === 'tower' ? 5.4 : t.kind === 'mast' ? 5 : 0.7),
      tag: 'cliff-top',
    });
  for (const s of CLIFF_SAUCERS)
    out.push({
      kind: 'ball',
      pos: [c.x + saucerOut(s), ground + s.y, s.z],
      r: s.r,
      tag: 'cliff-saucer',
    });
  // The crater: its rim blocks, the towers on the terraces, the spire and its dome.
  const k = MARS_CRATER;
  for (const b of CRATER_RIM)
    out.push({
      kind: 'column',
      x: k.x + Math.cos(b.a) * (k.rim + k.thick / 2),
      z: k.z + Math.sin(b.a) * (k.rim + k.thick / 2),
      r: k.thick * 0.62,
      y0: ground,
      y1: ground + b.h,
      tag: 'crater-rim',
    });
  for (const t of CRATER_TOWERS)
    out.push({
      kind: 'box',
      min: [t.x - t.w / 2, ground + t.y, t.z - t.w / 2],
      max: [t.x + t.w / 2, ground + t.y + t.h, t.z + t.w / 2],
      tag: 'crater-tower',
    });
  out.push({
    kind: 'column',
    x: k.x,
    z: k.z,
    r: CRATER_SPIRE.r,
    y0: ground,
    y1: ground + CRATER_SPIRE.high,
    tag: 'crater-spire',
  });
  out.push({
    kind: 'ball',
    pos: [k.x, ground - 30, k.z],
    r: CRATER_SPIRE.dome,
    tag: 'crater-dome',
  });
  // The mesas, as columns as wide as their middle, and the towers on top.
  for (const m of MARS_MESAS)
    out.push({
      kind: 'column',
      x: m.x,
      z: m.z,
      r: m.r * (1 + MESA_FLARE) * 0.5,
      y0: ground,
      y1: ground + m.h,
      tag: 'mesa',
    });
  for (const t of MESA_TOWERS) {
    const top = ground + MARS_MESAS[t.mesa].h;
    out.push({
      kind: 'box',
      min: [t.x - t.w / 2, top, t.z - t.w / 2],
      max: [t.x + t.w / 2, top + t.h, t.z + t.w / 2],
      tag: 'mesa-tower',
    });
  }
  return out;
}
