/**
 * Where crystals grow in the space game (docs/specs/drive-space.md, "Round 27: the crystals"): the
 * places on Mars, and which of them you can fly into. Asked 2026-12-24: only the
 * copper ones belong on Mars and on rocks; the other colours only as whole meteorites, "entire
 * meteorites of one crystal. Big" (space-meteors.ts). Plain data; components/space/crystal-land.ts
 * draws it.
 */

import { type CrystalShape, crystalShards, faceCorners, type Shard } from './crystals';
import type { MarsSolid } from './mars-city';
import type { Vec3 } from './space';

/** One crystal: which, where its root is, how big (m), which way is up for it, and its turn. */
export interface CrystalSpot {
  shape: CrystalShape;
  /** The id of a look in CRYSTAL_LOOKS. */
  look: string;
  at: Vec3;
  size: number;
  up: Vec3;
  spin: number;
}

/** A seeded run of numbers, so the crystals stand the same every time. */
function chance(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

/** How high a shape's middle sits over the ground it grows from, as a share of its size. The other
 * shapes float. */
export const CRYSTAL_FOOT: Partial<Record<CrystalShape, number>> = {
  octahedra: 0.34,
  spray: -0.02,
  // The fallen meteorite, a third of it under the sand.
  meteor: 0.33,
  sprig: -0.02,
};

export interface Colony {
  x: number;
  z: number;
  /** The big one in the middle (m), and how far the small ones spread. */
  size: number;
  spread: number;
  seed: number;
  shape: CrystalShape;
  look: string;
  /** Looks for the ones round it; the further out, the more of the last. */
  round: string[];
  /** How many round it: middling ones, then small. */
  mid?: number;
  small?: number;
}

/** One great crystal with smaller ones round it, all leaning away from it: an explosion, stopped. */
export function colony(c: Colony): CrystalSpot[] {
  const r = chance(c.seed);
  const one = (shape: CrystalShape, look: string, x: number, z: number, size: number, out: Vec3) =>
    ({
      shape,
      look,
      at: [x, (CRYSTAL_FOOT[shape] ?? 0) * size, z] as Vec3,
      size,
      up: out,
      spin: r() * Math.PI * 2,
    }) satisfies CrystalSpot;
  const spots = [one(c.shape, c.look, c.x, c.z, c.size, [(r() - 0.5) * 0.2, 1, (r() - 0.5) * 0.2])];
  const ring = (n: number, from: number, to: number, big: number, shape: CrystalShape) => {
    const turn = r() * Math.PI * 2;
    for (let i = 0; i < n; i++) {
      const a = turn + ((i + (r() - 0.5) * 0.7) / n) * Math.PI * 2;
      const u = r() ** 1.6;
      const far = c.spread * (from + (to - from) * u);
      const look =
        c.round[Math.min(c.round.length - 1, Math.floor((far / c.spread) * c.round.length))];
      const lean = 0.35 * (0.5 + r());
      spots.push(
        one(
          shape,
          look,
          c.x + Math.cos(a) * far,
          c.z + Math.sin(a) * far,
          big * (0.6 + 0.8 * r()),
          [Math.cos(a) * lean, 1, Math.sin(a) * lean],
        ),
      );
    }
  };
  ring(c.mid ?? 6, 0.28, 0.66, c.size * 0.42, c.shape === 'octahedra' ? 'octahedra' : 'spray');
  ring(c.small ?? 20, 0.36, 1, c.size * 0.17, 'sprig');
  return spots;
}

/* ── Mars, colour by colour ────────────────────────────────── */

/** Places that stay clear: flight lanes, lakes, towns and other people's ground. */
export const CRYSTAL_CLEAR = {
  /** Lakes, the landed ship and the crater city: centre x, z and radius. */
  rounds: [
    [-2010, -640, 215],
    [-1550, 1800, 655],
    [-620, 1150, 195],
    [760, -860, 185],
    [1830, -2170, 180],
    [1060, 1120, 380],
  ] as [number, number, number][],
  /** The canyon, the gate row, the race ground and the pulse factory: x0, x1, z0, z1. */
  boxes: [
    [-2730, -2230, -970, -780],
    [-1700, -1400, -1400, 700],
    [-2230, 1240, -4060, -1220],
    [640, 1480, -620, 480],
  ] as [number, number, number, number][],
  /** The way into the crater, the pipelines and the mesa bridges: from, to, half width. */
  lanes: [
    [-1550, 1800, -725, 1235, 80],
    [1060, -70, 760, -860, 30],
    [1060, -70, -620, 1150, 30],
    [1350, -2150, 2050, -1650, 60],
    [1350, -2150, 2350, -2550, 60],
  ] as [number, number, number, number, number][],
};

/** Whether a circle on the ground stays out of every clear place. */
export function crystalMayStand(x: number, z: number, r: number): boolean {
  const { rounds, boxes, lanes } = CRYSTAL_CLEAR;
  if (rounds.some(([cx, cz, cr]) => Math.hypot(x - cx, z - cz) < cr + r)) return false;
  if (boxes.some(([x0, x1, z0, z1]) => x > x0 - r && x < x1 + r && z > z0 - r && z < z1 + r))
    return false;
  return !lanes.some(([ax, az, bx, bz, w]) => {
    const dx = bx - ax;
    const dz = bz - az;
    const u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    return Math.hypot(x - ax - dx * u, z - az - dz * u) < w + r;
  });
}

/** Colonies round a ring: centre, radius, and the angles (radians, from +x toward +z). */
function round(
  x: number,
  z: number,
  r: number,
  angles: number[],
  make: (i: number) => Omit<Colony, 'x' | 'z'>,
): Colony[] {
  return angles.map((a, i) => ({ ...make(i), x: x + Math.cos(a) * r, z: z + Math.sin(a) * r }));
}

/** The field in the west: the fallen meteorite, copper round it. */
export const FALLEN_AT = { x: -3400, z: 700 };

export type CrystalZone = 'crater' | 'cliffs' | 'field';

/** Copper on the ground, one colour everywhere, close to the rock it grew from. */
const copper = (size: number, seed: number, more: Partial<Colony> = {}) => ({
  size,
  spread: size * 0.95,
  seed,
  shape: 'spray' as const,
  look: 'copper-stone',
  round: ['copper-stone'],
  ...more,
});

const COLONIES: Record<CrystalZone, Colony[]> = {
  crater: round(-1550, 1800, 740, [0.3, 1.9, 2.8, 4.2], (i) => copper([84, 62, 92, 70][i], 31 + i)),
  cliffs: [-1880, -1430, -1190, -640].map((z, i) => ({
    ...copper([92, 66, 80, 96][i], 51 + i),
    x: -2345 + (i % 2) * 24,
    z,
  })),
  field: round(FALLEN_AT.x, FALLEN_AT.z, 210, [0.4, 2.3, 3.6, 5.2], (i) =>
    copper([62, 48, 70, 42][i], 91 + i),
  ),
};

/** The one that fell: a whole crystal standing out of the sand where it struck. */
export const FALLEN: CrystalSpot = {
  shape: 'meteor',
  look: 'whole-amber',
  at: [FALLEN_AT.x, 0.33 * 250, FALLEN_AT.z],
  size: 250,
  up: [0.42, 1, -0.24],
  spin: 0.7,
};

/** Every crystal of a zone, its heights over the floor. */
export function zoneCrystals(zone: CrystalZone): CrystalSpot[] {
  const ground = COLONIES[zone]
    .flatMap(colony)
    .filter((s) => crystalMayStand(s.at[0], s.at[2], s.size * 0.45));
  return zone === 'field' ? [FALLEN, ...ground] : ground;
}

export const CRYSTAL_ZONES = Object.keys(COLONIES) as CrystalZone[];

/* ── What you can fly into ─────────────────────────────────── */

/** Crystals smaller than this are too slight to stop a ship (m). */
const SOLID_FROM = 30;

/** Balls strung up a long crystal's own axis, each as wide as the crystal is there. */
function alongAxis(shard: Shard): [Vec3, number][] {
  const out: [Vec3, number][] = [];
  for (let y = -0.8; y <= 0.81; y += 0.2) {
    const r = Math.min(...shard.map((f) => f[3] - f[1] * y));
    if (r > 0.12) out.push([[0, y, 0], r * 1.45]);
  }
  return out;
}

/** A shape's solid balls, at size 1: each shard big enough to matter, filled by one ball. */
const BALLS = new Map<CrystalShape, [Vec3, number][]>();
function balls(shape: CrystalShape): [Vec3, number][] {
  const had = BALLS.get(shape);
  if (had) return had;
  const out: [Vec3, number][] =
    shape === 'spray' || shape === 'cluster'
      ? [
          [[0, 0.22, 0], 0.36],
          [[0, 0.62, 0], 0.2],
        ]
      : shape === 'meteor' || shape === 'boulder'
        ? alongAxis(crystalShards(shape)[0])
        : crystalShards(shape).flatMap((shard) => {
            const all = faceCorners(shard).flat();
            const mid = [0, 1, 2].map(
              (k) => all.reduce((t, p) => t + p[k], 0) / all.length,
            ) as Vec3;
            const inner = Math.min(
              ...shard.map((f) => f[3] - f[0] * mid[0] - f[1] * mid[1] - f[2] * mid[2]),
            );
            return inner > (shape === 'octahedra' ? 0.25 : 0.11)
              ? [[mid, inner * 1.2] as [Vec3, number]]
              : [];
          });
  BALLS.set(shape, out);
  return out;
}

/** The two directions square to a crystal's up, turned by its spin: its own x and z. */
export function crystalAxes(s: Pick<CrystalSpot, 'up' | 'spin'>): [Vec3, Vec3, Vec3] {
  const l = Math.hypot(...s.up);
  const y: Vec3 = [s.up[0] / l, s.up[1] / l, s.up[2] / l];
  const cross = (a: Vec3, b: Vec3): Vec3 => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
  const w = cross(y, Math.abs(y[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0]);
  const k = Math.hypot(...w);
  const x0: Vec3 = [w[0] / k, w[1] / k, w[2] / k];
  const z0 = cross(x0, y);
  const c = Math.cos(s.spin);
  const n = Math.sin(s.spin);
  const x: Vec3 = [x0[0] * c + z0[0] * n, x0[1] * c + z0[1] * n, x0[2] * c + z0[2] * n];
  return [x, y, cross(x, y)];
}

/** The solids of some crystals, their heights taken over `ground`. */
export function crystalSolids(spots: CrystalSpot[], ground: number): MarsSolid[] {
  return spots.flatMap((s) => {
    if (s.size < SOLID_FROM) return [];
    const [x, y, z] = crystalAxes(s);
    return balls(s.shape)
      .filter(([, r]) => r * s.size >= 9)
      .map(
        ([p, r]): MarsSolid => ({
          kind: 'ball',
          pos: [0, 1, 2].map(
            (k) =>
              s.at[k] + (k === 1 ? ground : 0) + (x[k] * p[0] + y[k] * p[1] + z[k] * p[2]) * s.size,
          ) as Vec3,
          r: r * s.size,
          tag: 'crystal',
        }),
      );
  });
}

/** Every solid crystal over Mars. */
export const marsCrystalSolids = (ground: number): MarsSolid[] =>
  CRYSTAL_ZONES.flatMap((zone) => crystalSolids(zoneCrystals(zone), ground));
