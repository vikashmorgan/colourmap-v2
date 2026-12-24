/**
 * Where crystals grow in the space game (docs/specs/drive-space.md, "Round 26: the crystals"): the
 * places on Mars, colour by colour, and which of them you can fly into. Asked 2026-12-24: "in some
 * areas you get those more yellow crystals, in others there's more red … explosions of crystals …
 * the dark cubes … float above the sky in Mars". Plain data; components/space/crystal-land.ts draws it.
 */

import { type CrystalShape, crystalShards, faceCorners } from './crystals';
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

/** The red field: pyramids and amber on the ground, the dark cubes above it. */
export const CUBE_FIELD = { x: -3400, z: 700, r: 600 };

export type CrystalZone = 'lake' | 'crater' | 'cliffs' | 'mesas' | 'field' | 'ship' | 'oasis';

const COLONIES: Record<CrystalZone, Colony[]> = {
  // Warm yellow round the domes' sulfur lake.
  lake: round(-620, 1150, 285, [1.2, 2.3, 3.5, 4.4, 5.35], (i) => ({
    size: [104, 62, 84, 54, 72][i],
    spread: 92,
    seed: 11 + i,
    shape: 'spray',
    look: 'glow-gold',
    round: ['glow-gold', 'sulfur', 'sand'],
  })),
  // Yellow at the crater's rim, turning amber on the side toward the cliffs.
  crater: round(-1550, 1800, 770, [0.25, 1.1, 1.95, 2.8, 3.5, 4.3], (i) => ({
    size: [92, 66, 104, 78, 96, 70][i],
    spread: 100,
    seed: 31 + i,
    shape: 'spray',
    look: i < 3 ? 'glow-gold' : 'amber',
    round: i < 3 ? ['glow-gold', 'sand', 'amber'] : ['amber', 'glow-ember', 'rust'],
  })),
  // Amber along the foot of the cliffs, with a few red pyramids.
  cliffs: [-1880, -1660, -1430, -1190, -640, -470].map((z, i) => ({
    x: -2345 + (i % 2) * 24,
    z,
    size: [92, 58, 80, 62, 66, 96][i],
    spread: 74,
    seed: 51 + i,
    shape: i % 3 === 1 ? ('octahedra' as const) : ('spray' as const),
    look: i % 3 === 1 ? 'rust' : 'amber',
    round: ['amber', 'amber', 'rust'],
  })),
  // Ember pyramids among the mesas.
  mesas: (
    [
      [1720, -1420, 62],
      [2420, -2000, 74],
      [1560, -2620, 56],
      [2760, -2300, 48],
      [1960, -2860, 44],
    ] as const
  ).map(([x, z, size], i) => ({
    x,
    z,
    size,
    spread: 90,
    seed: 71 + i,
    shape: 'octahedra',
    look: 'glow-ember',
    round: ['glow-ember', 'amber', 'rust'],
  })),
  // The red field: great rust pyramids, amber bursts between them.
  field: [
    ...round(CUBE_FIELD.x, CUBE_FIELD.z, 330, [0.3, 1.5, 2.7, 3.9, 5.1], (i) => ({
      size: [104, 72, 92, 66, 84][i],
      spread: 150,
      seed: 91 + i,
      shape: 'octahedra' as const,
      look: 'rust',
      round: ['rust', 'amber', 'amber'],
      small: 14,
    })),
    ...round(CUBE_FIELD.x, CUBE_FIELD.z, 150, [0.9, 3.0, 5.0], (i) => ({
      size: [96, 74, 86][i],
      spread: 90,
      seed: 101 + i,
      shape: 'spray' as const,
      look: i ? 'amber' : 'glow-ember',
      round: ['amber', 'rust'],
    })),
  ],
  // Sand gold, small and scattered, round the landed ship.
  ship: round(1060, 1120, 470, [1.35, 2.1, 2.85, 3.5], (i) => ({
    size: [40, 28, 46, 33][i],
    spread: 70,
    seed: 121 + i,
    shape: 'spray',
    look: 'sand',
    round: ['sand', 'sand', 'glow-gold'],
    small: 9,
  })),
  // The rare one: deep blue pyramids by the oasis.
  oasis: [
    {
      x: 1900,
      z: 2850,
      size: 52,
      spread: 62,
      seed: 141,
      shape: 'octahedra',
      look: 'deep',
      round: ['deep', 'teal'],
      mid: 4,
      small: 8,
    },
  ],
};

const cube = (
  shape: CrystalShape,
  x: number,
  y: number,
  z: number,
  size: number,
  spin: number,
  up: Vec3 = [0, 1, 0],
): CrystalSpot => ({ shape, look: 'ember', at: [x, y, z], size, up, spin });

/** The dark cubes over the red field: rafts like small cities, two gateways to fly through, and
 * loose ones that thin out toward the cliffs. */
export const FLOATING_CUBES: CrystalSpot[] = (() => {
  const { x, z } = CUBE_FIELD;
  const out = [
    cube('raft', x - 60, 300, z - 40, 190, 0.4, [0.05, 1, 0.03]),
    cube('raft', x + 330, 215, z + 260, 110, 1.3, [-0.06, 1, 0.05]),
    cube('raft', x - 330, 430, z + 250, 120, 2.2, [0.04, 1, -0.08]),
    cube('gateway', x + 300, 210, z - 170, 150, 1.05),
    cube('gateway', x - 220, 190, z - 380, 125, 0.5),
    cube('cubes', x + 60, 470, z + 190, 74, 0.8, [0.3, 1, 0.1]),
  ];
  const r = chance(161);
  for (let i = 0; i < 16; i++) {
    // Out from the field toward the cliffs' south end, smaller and higher as they go.
    const u = (i + r()) / 16;
    const px = x + 380 + u * 560 + (r() - 0.5) * 240;
    const pz = z - 120 - u * 760 + (r() - 0.5) * 260;
    const lean: Vec3 = [(r() - 0.5) * 0.7, 1, (r() - 0.5) * 0.7];
    out.push(
      cube('cubes', px, 230 + u * 300 + r() * 120, pz, 44 * (1 - 0.72 * u) + 6, r() * 6, lean),
    );
  }
  return out;
})();

/** Every crystal of a zone, its heights over the floor. */
export function zoneCrystals(zone: CrystalZone): CrystalSpot[] {
  const ground = COLONIES[zone]
    .flatMap(colony)
    .filter((s) => crystalMayStand(s.at[0], s.at[2], s.size * 0.45));
  return zone === 'field' ? [...ground, ...FLOATING_CUBES] : ground;
}

export const CRYSTAL_ZONES = Object.keys(COLONIES) as CrystalZone[];

/* ── What you can fly into ─────────────────────────────────── */

/** Crystals smaller than this are too slight to stop a ship (m). */
const SOLID_FROM = 30;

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
      : crystalShards(shape).flatMap((shard) => {
          const all = faceCorners(shard).flat();
          const mid = [0, 1, 2].map((k) => all.reduce((t, p) => t + p[k], 0) / all.length) as Vec3;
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
