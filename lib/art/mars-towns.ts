/**
 * The three new cities over Mars (docs/specs/drive-space.md, "Mars: the cliff city, the crater
 * city and the mesa towns"). Asked 2026-12-22: "develop the city and show me the other cities as
 * well", then "merge all the stuff for the cities and the new Mars developments".
 *
 * - The cliff city: a long wall of layered red rock south-west of the fight, split by a canyon that
 *   glows with ore; copper homes cut into its face, flat copper domes out on brackets and on top.
 * - The crater city: an old crater north-west, one tunnel in through its wall of rock, copper
 *   domes and towers round a sulfur lake, and a tower on a rock in the middle of the water.
 * - The mesa towns: three flat-topped mesas south-east, a dome town on each, bridges between.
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

/** Bridges over the canyon: how high, and how far in from the face. Their decks lie level with the
 * fifth and the first street of the wall village (wall-village.ts), and rise between them: no bridge
 * is flat (asked 2026-12-26: "if it's too flat, horizontal, it looks a bit bad"). */
export const CLIFF_BRIDGES = [
  { y: 366.2, in: 92, rise: 15, span: 54 },
  { y: 78.2, in: 110, rise: 12, span: 54 },
];

/** How high a bridge over the canyon is at a place along it: level at its ends, bowed between. */
export function bowAt(b: { y: number; rise: number; span: number }, z: number): number {
  return b.y + b.rise * Math.max(0, 1 - ((z - CLIFF_GAP.z) / b.span) ** 2);
}

/** The solid of a bowed bridge, in a few steps: from `under` its line to `over` it. */
export function bowBoxes(
  b: { y: number; rise: number; span: number },
  half: number,
  under: number,
  over: number,
): { y: [number, number]; z: [number, number] }[] {
  const n = 6;
  return Array.from({ length: n }, (_, i) => {
    const [p, q] = [i, i + 1].map((k) => CLIFF_GAP.z - half + (k / n) * half * 2);
    const at = [bowAt(b, p), bowAt(b, q)];
    return { y: [Math.min(...at) - under, Math.max(...at) + over], z: [p, q] };
  });
}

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

/** What stands in the crater and on the mesas: a copper building, how wide, and how tall. */
export interface Works {
  kind: 'band' | 'port' | 'eye' | 'stack' | 'cluster' | 'tier' | 'split' | 'tower' | 'mast';
  x: number;
  z: number;
  /** Its floor over the ground. */
  y: number;
  r: number;
  h: number;
  /** Which way its front looks (radians about up, from +x). */
  turn: number;
}

/** How tall each kind stands for its width. */
const TALL = { band: 0.7, port: 0.8, eye: 0.85, stack: 0.9, cluster: 0.8, tier: 1, split: 0.85 };

/** One, at an angle and a distance from a middle, its front turned `face` from straight out. */
function works(
  kind: Works['kind'],
  [mx, mz, y]: [number, number, number],
  [a, d]: [number, number],
  r: number,
  { h, face = 0 }: { h?: number; face?: number } = {},
): Works {
  const tall = h ?? (kind === 'tower' || kind === 'mast' ? r * 4 : r * TALL[kind]);
  return {
    kind,
    x: mx + Math.cos(a) * d,
    z: mz + Math.sin(a) * d,
    y,
    r,
    h: tall,
    turn: -a + face,
  };
}

/** The crater: `rim` is the inside of its wall, `gate` the angle its one tunnel comes in at. */
export const MARS_CRATER = { x: -1550, z: 1800, rim: 520, high: 170, thick: 130, gate: -0.6 };

/** Half the angle the wall leaves open for the tunnel. */
export const CRATER_OPEN = 0.12;

const k0 = MARS_CRATER;

/** Round the lake, their fronts to the water: angles are from the tunnel. */
export const CRATER_WORKS: Works[] = (
  [
    ['cluster', 0.72, 398, 48],
    ['tower', 1.24, 385, 42, 190],
    ['stack', 1.68, 408, 58],
    ['band', 2.08, 375, 34],
    ['tower', 2.42, 418, 36, 150],
    ['eye', 3.78, 405, 62],
    ['port', 4.2, 365, 34],
    ['tower', 4.56, 412, 48, 235],
    ['cluster', 5.1, 398, 46],
    ['band', 5.55, 380, 30],
  ] as [Works['kind'], number, number, number, number?][]
).map(([kind, a, d, r, h]) =>
  works(kind, [k0.x, k0.z, 0], [k0.gate + a, d], r, { h, face: Math.PI }),
);

/** On top of the wall, looking out over the sand. */
export const CRATER_TOPS: Works[] = (
  [
    ['mast', 0.36, 16],
    ['port', 1.0, 36],
    ['eye', 2.2, 42],
    ['tier', 3.14, 40],
    ['stack', 4.05, 38],
    ['mast', 4.7, 20],
    ['band', 5.35, 34],
  ] as [Works['kind'], number, number][]
).map(([kind, a, r]) =>
  works(kind, [k0.x, k0.z, k0.high * 0.9], [k0.gate + a, k0.rim + k0.thick * 0.5], r),
);

/** The tower in the middle of the lake, on its rock, and the bridge out to it. */
export const CRATER_SPIRE = { r: 56, high: 330, rock: { r: 78, h: 34 }, bridge: 58 };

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
  [1, 2],
];

/** How much wider a mesa is at its foot than at its top. */
export const MESA_FLARE = 1.35;

/** The height of a mesa's flat top, where its town stands. */
export const mesaTop = (m: Mesa) => m.h * 0.93;

/** The town on each mesa: a big building near the middle, smaller ones round it. */
export const MESA_WORKS: Works[] = (
  [
    [
      ['tower', 0, 0.12, 44, 210],
      ['cluster', 2.4, 0.56, 34],
      ['eye', 3.95, 0.58, 40],
      ['stack', 5.05, 0.58, 34],
      ['band', 1.45, 0.6, 32],
    ],
    [
      ['tier', 0, 0, 48],
      ['tower', 1.05, 0.62, 28, 140],
      ['port', 5.6, 0.62, 27],
      ['band', 2.4, 0.62, 26],
      ['mast', 0.1, 0.66, 13],
    ],
    [
      ['stack', 0, 0, 44],
      ['tower', 4.6, 0.62, 26, 125],
      ['eye', 1.2, 0.62, 27],
      ['mast', 5.9, 0.62, 13],
    ],
  ] as [Works['kind'], number, number, number, number?][][]
).flatMap((town, i) => {
  const m = MARS_MESAS[i];
  return town.map(([kind, a, d, r, h]) =>
    works(kind, [m.x, m.z, mesaTop(m)], [a, m.r * d], r, { h }),
  );
});

/** How far out on a mesa's top a bridge lands (of its radius), and how high over the rock there. */
export const BRIDGE_LAND = { out: 0.6, up: 14 };

/** Where a bridge's deck runs: from well in on the top of one mesa to well in on the other. */
export function bridgeEnds(i: number, j: number): [Vec3, Vec3] {
  const a = MARS_MESAS[i];
  const b = MARS_MESAS[j];
  const { out, up } = BRIDGE_LAND;
  const d = Math.hypot(b.x - a.x, b.z - a.z);
  const ux = (b.x - a.x) / d;
  const uz = (b.z - a.z) / d;
  return [
    [a.x + ux * a.r * out, mesaTop(a) + up, a.z + uz * a.r * out],
    [b.x - ux * b.r * out, mesaTop(b) + up, b.z - uz * b.r * out],
  ];
}

/** A mesa's rock leans in as it climbs: its radius before wear, and how much wider its foot is. */
export const mesaRock = (m: Mesa) => ({ R: m.r + 34, flare: m.r * 0.24 });

/** About how far a mesa's face stands from its middle at a height. */
export function mesaFace(m: Mesa, y: number): number {
  const { R, flare } = mesaRock(m);
  return R - 14 - 26 * (y / m.h) ** 2 + flare * (1 - y / m.h) ** 1.7;
}

/** A place on a bridge's arch, `u` of the way over (0..1). It rises a tenth of its length. */
export function bridgeAt(i: number, j: number, u: number): Vec3 {
  const [a, b] = bridgeEnds(i, j);
  const rise = Math.hypot(b[0] - a[0], b[2] - a[2]) * 0.1;
  const [x, y, z] = a.map((v, k) => v + (b[k] - v) * u);
  return [x, y + Math.sin(u * Math.PI) * rise, z];
}

/** The strut under the end of a bridge that stands on mesa `i`: from inside its cliff to the arch. */
export function bridgeStrut(i: number, j: number): [Vec3, Vec3] {
  const m = MARS_MESAS[i];
  const [a, b] = bridgeEnds(i, j);
  const l = Math.hypot(b[0] - a[0], b[2] - a[2]);
  const y = m.h * 0.66;
  const out = mesaFace(m, y) - 46;
  const [x, up, z] = bridgeAt(i, j, 0.28);
  return [
    [m.x + ((b[0] - a[0]) / l) * out, y, m.z + ((b[2] - a[2]) / l) * out],
    [x, up - 9, z],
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
    for (const { y, z } of bowBoxes(b, g.half, 9, 9))
      out.push({
        kind: 'box',
        min: [c.x - b.in - 9, ground + y[0], z[0]],
        max: [c.x - b.in + 9, ground + y[1], z[1]],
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
  // The crater: its wall as a ring of columns, what stands in it and on it, the tower in the lake.
  const k = MARS_CRATER;
  for (let i = 0; i < 30; i++) {
    const a = k.gate + ((i + 0.5) / 30) * Math.PI * 2;
    // The tunnel, either side of the angle the count starts from.
    if (i === 0 || i === 29) continue;
    out.push({
      kind: 'column',
      x: k.x + Math.cos(a) * (k.rim + k.thick / 2),
      z: k.z + Math.sin(a) * (k.rim + k.thick / 2),
      r: k.thick * 0.6,
      y0: ground,
      y1: ground + k.high * 0.95,
      tag: 'crater-rim',
    });
  }
  const s = CRATER_SPIRE;
  out.push(
    {
      kind: 'column',
      x: k.x,
      z: k.z,
      r: s.rock.r,
      y0: ground,
      y1: ground + s.rock.h,
      tag: 'crater-spire',
    },
    ...worksSolids(
      { kind: 'tower', x: k.x, z: k.z, y: s.rock.h, r: s.r, h: s.high - s.rock.h, turn: 0 },
      ground,
      'crater-spire',
    ),
  );
  for (const w of [...CRATER_WORKS, ...CRATER_TOPS])
    out.push(...worksSolids(w, ground, 'crater-works'));
  // The mesas, as columns as wide as their middle, and the towns on top.
  for (const m of MARS_MESAS)
    out.push({
      kind: 'column',
      x: m.x,
      z: m.z,
      r: m.r * (1 + MESA_FLARE) * 0.5,
      y0: ground,
      y1: ground + m.h * 0.95,
      tag: 'mesa',
    });
  for (const w of MESA_WORKS) out.push(...worksSolids(w, ground, 'mesa-works'));
  return out;
}

/** A building as columns: its dome, and the thin shaft over it if it is a tower. */
function worksSolids(w: Works, ground: number, tag: string): MarsSolid[] {
  const at = { kind: 'column' as const, x: w.x, z: w.z, y0: ground + w.y, tag };
  if (w.kind === 'mast') return [{ ...at, r: w.r * 0.4, y1: ground + w.y + w.h }];
  const dome = { ...at, r: w.r, y1: ground + w.y + (w.kind === 'tower' ? w.r * 0.8 : w.h) };
  if (w.kind !== 'tower') return [dome];
  return [dome, { ...at, r: w.r * 0.34, y1: ground + w.y + w.h + w.r * 0.4 }];
}
