/**
 * The wall village (docs/specs/drive-space.md, "Round 58: the wall village"). Asked 2026-12-26 of the
 * cliff city's wall with the capsules people live in: "make that wall more alive so it feels like a
 * little town … stairs … a lift, that goes up that looks cool and futuristic in glass … or chrome …
 * cables running through it … a cool view from the top, something happens on top … bridges from the
 * left to the right. Because there's like a passage through that."
 *
 * The part of the wall either side of its canyon: walkways joining the homes, stairs between them, an
 * old ore hoist made into a glass lift, bridges over the canyon, a square on top. Plain data and what
 * you bump into; components/space/wall-village.ts draws it.
 */

import type { MarsSolid } from './mars-city';
import { bowBoxes, CLIFF_GAP, CLIFF_HOMES, MARS_CLIFF } from './mars-towns';
import type { Vec3 } from './space';

/** The five streets: how high each stands over the floor. A home's middle is 7 m over its street. */
export const STREETS = [88, 160, 232, 304, 376] as const;
export const HOME_UP = 7;
/** The square on top. */
export const TOP = 472;

/**
 * Three faces the streets run along. On each, `out` is metres out from the face and `along` metres
 * along it. The two canyon faces look across the passage at each other.
 */
export type Face = 'front' | 'south' | 'north';
/** How far from the canyon's middle its two faces are taken to stand (m). */
export const WALL_HALF = 80;

/** A place on a face, in the cliff city's own metres. */
export function onFace(face: Face, out: number, y: number, along: number): Vec3 {
  if (face === 'front') return [MARS_CLIFF.x + out, y, along];
  return face === 'south'
    ? [along, y, CLIFF_GAP.z + WALL_HALF - out]
    : [along, y, CLIFF_GAP.z - WALL_HALF + out];
}

/** How far out a street's edge runs, and how far back into the rock its deck goes. */
export const EDGE = { front: 20, south: 26, north: 26 } as const;
export const ROOTS = 62;

export interface Street {
  face: Face;
  /** Which of STREETS it is on. */
  level: number;
  /** Along the face, low to high. */
  a: number;
  b: number;
}

const corner = { south: CLIFF_GAP.z + WALL_HALF - 26, north: CLIFF_GAP.z - WALL_HALF + 26 };
const deepIn = MARS_CLIFF.x - 132;
const canyon = (['south', 'north'] as const).flatMap((face) =>
  STREETS.flatMap((_, level): Street[] =>
    // The smelter hangs at the third street's height, so that one stops short of it.
    [{ face, level, a: level === 2 ? MARS_CLIFF.x - 24 : deepIn, b: MARS_CLIFF.x + 20 }],
  ),
);
export const VILLAGE_STREETS: Street[] = [
  { face: 'front', level: 0, a: corner.south, b: -600 },
  { face: 'front', level: 1, a: corner.south, b: -515 },
  { face: 'front', level: 2, a: corner.south, b: -452 },
  { face: 'front', level: 3, a: corner.south, b: -626 },
  { face: 'front', level: 4, a: corner.south, b: -512 },
  { face: 'front', level: 0, a: -1236, b: corner.north },
  { face: 'front', level: 1, a: -1330, b: corner.north },
  { face: 'front', level: 2, a: -1136, b: corner.north },
  { face: 'front', level: 3, a: -1136, b: corner.north },
  { face: 'front', level: 4, a: -1080, b: corner.north },
  ...canyon,
];

export interface VillageHome {
  face: Face;
  level: number;
  along: number;
  w: number;
  /** A copper pod, or one with a glass front you can see into. */
  kind: 'pod' | 'glass';
}

/** New homes, close by the canyon where the wall was bare. */
export const VILLAGE_HOMES: VillageHome[] = (
  [
    ['front', 0, -1010, 50, 'pod'],
    ['front', 0, -1096, 50, 'pod'],
    ['front', 2, -1022, 50, 'pod'],
    ['front', 3, -1024, 42, 'glass'],
    ['front', 4, -1034, 50, 'pod'],
    ['front', 2, -642, 42, 'pod'],
    ['front', 3, -738, 50, 'glass'],
    ['front', 2, -570, 50, 'pod'],
    ['south', 0, -2520, 50, 'pod'],
    ['south', 1, -2530, 42, 'glass'],
    ['south', 3, -2520, 50, 'pod'],
    ['south', 4, -2536, 34, 'pod'],
    ['north', 0, -2524, 34, 'pod'],
    ['north', 1, -2522, 50, 'pod'],
    ['north', 3, -2534, 42, 'glass'],
    ['north', 4, -2520, 50, 'pod'],
  ] as [Face, number, number, number, 'pod' | 'glass'][]
).map(([face, level, along, w, kind]) => ({ face, level, along, w, kind }));

/** Every third of the wall's older homes is a flat dome on a round shelf (cliff-city.ts). */
export const shelfOf = (i: number) => {
  if (i % 3 !== 1) return null;
  const r = 14 + CLIFF_HOMES[i].w * 0.12;
  return { out: r * 0.35, r: r * 1.16 };
};

/** The older homes a street passes. */
export function homesOn(s: Street): { i: number; z: number; w: number }[] {
  if (s.face !== 'front') return [];
  return CLIFF_HOMES.flatMap((h, i) =>
    h.y - HOME_UP === STREETS[s.level] && h.z > s.a && h.z < s.b ? [{ i, z: h.z, w: h.w }] : [],
  );
}

/** How far out a street's edge stands at a place along it: it swells into a balcony round a dome. */
export function edgeAt(s: Street, along: number): number {
  let out: number = EDGE[s.face];
  for (const h of homesOn(s)) {
    const shelf = shelfOf(h.i);
    if (!shelf) continue;
    const r = shelf.r + 10;
    const d = Math.abs(along - h.z);
    if (d < r) out = Math.max(out, shelf.out + Math.sqrt(r * r - d * d));
  }
  return out;
}

/* ── Stairs ─────────────────────────────────────────────────── */

export interface Stairs {
  /** From one height up to another, starting and ending over the same place along the front. */
  y0: number;
  y1: number;
  z: number;
  /** Which way the first flight goes. */
  way: 1 | -1;
}

/** How far a flight runs along the wall, and how far out from the face its middle is. */
export const FLIGHT = { run: 42, out: 24.5, wide: 7 };
export const VILLAGE_STAIRS: Stairs[] = [
  { y0: STREETS[0], y1: STREETS[1], z: -690, way: 1 },
  { y0: STREETS[1], y1: STREETS[2], z: -640, way: 1 },
  { y0: STREETS[2], y1: STREETS[3], z: -700, way: 1 },
  { y0: STREETS[3], y1: STREETS[4], z: -704, way: -1 },
  { y0: STREETS[4], y1: TOP, z: -716, way: 1 },
  { y0: STREETS[0], y1: STREETS[1], z: -1086, way: 1 },
  { y0: STREETS[1], y1: STREETS[2], z: -1068, way: -1 },
  { y0: STREETS[2], y1: STREETS[3], z: -996, way: -1 },
  { y0: STREETS[3], y1: STREETS[4], z: -988, way: -1 },
  { y0: STREETS[4], y1: TOP, z: -1046, way: 1 },
];

/* ── The lift ───────────────────────────────────────────────── */

/** Two glass tubes side by side in the frame of the old ore hoist, at the canyon's south corner. */
export const LIFT = {
  out: 36,
  z: [-801, -824] as [number, number],
  r: 8.5,
  foot: 14,
  /** The hoist's frame stands this far over the square, its wheels in it. */
  head: 54,
};
/** Where a cabin stops: the ground, every street, the square. */
export const LIFT_STOPS = [LIFT.foot + 6, ...STREETS, TOP];
const RIDE = { move: 6.5, wait: 3.5 };
/** Seconds from the ground to the square and down again. */
export const LIFT_ROUND = (LIFT_STOPS.length - 1) * 2 * (RIDE.move + RIDE.wait);

/** The height of a cabin's floor at a moment. As one goes up the other comes down. */
export function liftAt(t: number, cabin: 0 | 1): number {
  const n = LIFT_STOPS.length - 1;
  const step = RIDE.move + RIDE.wait;
  const u = (((t + cabin * n * step) % LIFT_ROUND) + LIFT_ROUND) % LIFT_ROUND;
  const i = Math.floor(u / step);
  const k = Math.min(1, (u - i * step) / RIDE.move);
  const ease = k * k * (3 - 2 * k);
  const stop = (j: number) => LIFT_STOPS[j <= n ? j : 2 * n - j];
  return stop(i) + (stop(i + 1) - stop(i)) * ease;
}

/* ── Over the canyon and on top ─────────────────────────────── */

/** Bridges from street to street and from square to square: how high their ends are, how far out
 * from the face, how much they rise between (bowAt) and how far that goes each way. */
export const VILLAGE_BRIDGES = [
  { id: 'cloth', y: STREETS[1], out: -14, rise: 7, span: 54 },
  { id: 'glass', y: STREETS[3], out: -14, rise: 10, span: 54 },
  { id: 'sky', y: TOP, out: -8, rise: 7, span: 36 },
] as const;

/** The two squares on top, the big one with the lift and the small one under the golden dome. */
export const SQUARES = {
  south: { a: -838, b: -706, back: -62, edge: 22 },
  north: { a: -1060, b: -912, back: -40, edge: 22 },
} as const;
/** The lookout: a round deck out over the desert. */
export const LOOKOUT = { z: -752, out: 46, r: 25 };
/** Where the fire burns on the square, and lanterns are let go. */
export const HEARTH: Vec3 = [MARS_CLIFF.x - 16, TOP, -770];

/** The footbridge from the railway's hall at the cliff to the third street. */
export const STATION_WAY = {
  from: [-2316, 201, -520] as Vec3,
  to: [MARS_CLIFF.x + 8, STREETS[2], -520] as Vec3,
  rise: 7,
};
export function stationWayAt(u: number): Vec3 {
  const { from, to, rise } = STATION_WAY;
  const [x, y, z] = from.map((v, i) => v + (to[i] - v) * u);
  return [x, y + Math.sin(u * Math.PI) * rise, z];
}

/** What you bump into. */
export function villageSolids(ground: number): MarsSolid[] {
  const tag = 'wall-village';
  const out: MarsSolid[] = [];
  const box = (p: Vec3, q: Vec3) =>
    out.push({
      kind: 'box',
      min: [Math.min(p[0], q[0]), ground + Math.min(p[1], q[1]), Math.min(p[2], q[2])],
      max: [Math.max(p[0], q[0]), ground + Math.max(p[1], q[1]), Math.max(p[2], q[2])],
      tag,
    });
  // A street, and the homes along it, as one shelf.
  for (const s of VILLAGE_STREETS) {
    const y = STREETS[s.level];
    box(onFace(s.face, -20, y - 3, s.a), onFace(s.face, EDGE[s.face], y + 2, s.b));
  }
  for (const h of VILLAGE_HOMES) {
    const y = STREETS[h.level];
    box(onFace(h.face, -10, y, h.along - h.w / 2), onFace(h.face, 10, y + 19, h.along + h.w / 2));
  }
  const { out: far, z, r, foot, head } = LIFT;
  box(
    [MARS_CLIFF.x + far - r - 3, foot - 10, z[1] - r - 3],
    [MARS_CLIFF.x + far + r + 3, TOP + head, z[0] + r + 3],
  );
  const half = WALL_HALF - 20;
  for (const b of VILLAGE_BRIDGES) {
    const x = MARS_CLIFF.x + b.out;
    for (const { y, z } of bowBoxes(b, half, 5, 10)) box([x - 6, y[0], z[0]], [x + 6, y[1], z[1]]);
  }
  for (const q of Object.values(SQUARES))
    box([MARS_CLIFF.x + q.back, TOP - 5, q.a], [MARS_CLIFF.x + q.edge, TOP + 6, q.b]);
  const l = LOOKOUT;
  out.push({
    kind: 'column',
    x: MARS_CLIFF.x + l.out,
    z: l.z,
    r: l.r,
    y0: ground + TOP - 6,
    y1: ground + TOP + 8,
    tag,
  });
  for (let i = 0; i < 4; i++) {
    const [p, q] = [stationWayAt(i / 4), stationWayAt((i + 1) / 4)];
    box([p[0], Math.min(p[1], q[1]) - 5, p[2] - 5], [q[0], Math.max(p[1], q[1]) + 6, p[2] + 5]);
  }
  return out;
}
