/**
 * The magma over Mars (docs/specs/drive-space.md, "Round 33"). Asked 2026-12-24: "fire being pumped
 * around the pumps on the factories in some of those cities, and more places with that flow, that
 * magma field to be developed".
 *
 * Pure: where the fields lie, the rivers that run from them, where copper spouts pour it out of
 * the cities' rock, and the wells that throw it up. Measured from the desert floor (y 0). The view
 * (components/space/magma.ts) draws exactly what this says.
 */

import type { MarsSolid } from './mars-city';
import { fbm } from './mars-sulfur';
import type { Vec3 } from './space';

export interface MagmaField {
  id: string;
  x: number;
  z: number;
  /** How far its burnt ground reaches (m). */
  r: number;
  seed: number;
  /** How much of it lies open and molten: higher is more. */
  open: number;
}

export const MAGMA_FIELDS: MagmaField[] = [
  // The great one, on the plain before the pulse factory.
  { id: 'plain', x: 60, z: -650, r: 390, seed: 11, open: 0.56 },
  // Between the great gates and the way in from space.
  { id: 'gates', x: -1215, z: -330, r: 190, seed: 31, open: 0.42 },
  // Between the dome city and its landed ship.
  { id: 'domes', x: 655, z: 720, r: 150, seed: 52, open: 0.38 },
];

/** The molten surface over the floor (m). */
export const MAGMA_LEVEL = 0.9;

export interface MagmaRiver {
  id: string;
  /** Half its molten width (m); its banks reach BANKS times as far. */
  w: number;
  pts: [number, number][];
}
export const BANKS = 2.4;

/** Round the crater's lake, open where the tunnel comes in. */
const moat = (from: number, to: number): [number, number][] =>
  Array.from({ length: 17 }, (_, i) => {
    const a = -0.6 + from + ((to - from) * i) / 16;
    return [-1550 + Math.cos(a) * 296, 1800 + Math.sin(a) * 296];
  });

export const MAGMA_RIVERS: MagmaRiver[] = [
  // From the great field under the reactor's gate and out to the cooling towers.
  {
    id: 'gate',
    w: 12,
    pts: [
      [150, -470],
      [250, -290],
      [400, -190],
      [640, -110],
      [800, -20],
      [950, 0],
      [1130, 6],
    ],
  },
  // From the great field past the pump house, which pours into it.
  {
    id: 'pumps',
    w: 10,
    pts: [
      [270, -520],
      [400, -360],
      [560, -305],
      [700, -284],
      [852, -296],
    ],
  },
  // Along the foot of the cliff city and away through the canyon in its wall.
  {
    id: 'cliff',
    w: 10,
    pts: [
      [-2366, -1784],
      // Out round the crystals that grow at the cliff's foot.
      [-2326, -1720],
      [-2284, -1600],
      [-2284, -1500],
      [-2262, -1400],
      [-2260, -1180],
      [-2292, -1000],
      [-2380, -885],
      [-2500, -875],
      [-2745, -875],
    ],
  },
  // From the cliff city's south end through the open desert to the field by the great gates.
  {
    id: 'desert',
    w: 9,
    pts: [
      [-2368, -400],
      [-2250, -372],
      [-2000, -376],
      [-1780, -300],
      [-1610, -262],
      [-1440, -270],
      [-1290, -330],
    ],
  },
  { id: 'crater', w: 9, pts: moat(0.4, Math.PI * 2 - 0.4) },
  // Down from the first mesa to the long vault of the factory.
  {
    id: 'mesa',
    w: 9,
    pts: [
      [1424, -1838],
      [1400, -1650],
      [1330, -1400],
      [1306, -1180],
      [1312, -900],
      [1290, -700],
      [1250, -548],
    ],
  },
  // Down from the second mesa, and straight through the city of towers as a canal.
  {
    id: 'towers',
    w: 6,
    pts: [
      [2068, -1378],
      [2110, -1200],
      [2070, -1000],
      [2104, -830],
      [2104, -500],
      [2104, 0],
      [2104, 520],
    ],
  },
  // From the field by the ship to the crack that feeds the gate, and round the dome city.
  {
    id: 'ship',
    w: 8,
    pts: [
      [640, 650],
      [585, 540],
      [592, 400],
      [650, 250],
    ],
  },
  {
    id: 'domes',
    w: 8,
    pts: [
      [630, 790],
      [610, 980],
      [604, 1160],
      [560, 1290],
      [420, 1385],
      [300, 1525],
      [180, 1640],
      [70, 1790],
    ],
  },
];

/** A copper spout that pours it from high in the rock into a pool at the head of a river. */
export interface MagmaPour {
  id: string;
  /** The spout's lip. */
  lip: Vec3;
  /** Where it lands, and how wide the pool there is. */
  pool: [number, number];
  r: number;
  /** Half the width of the falling sheet. */
  w: number;
  /** How far the trough runs back into the rock behind the lip. */
  back: number;
}

const rim = (a: number): Pick<MagmaPour, 'lip' | 'pool'> => {
  const [c, s] = [Math.cos(a - 0.6), Math.sin(a - 0.6)];
  return {
    lip: [-1550 + c * 478, 132, 1800 + s * 478],
    pool: [-1550 + c * 442, 1800 + s * 442],
  };
};

export const MAGMA_POURS: MagmaPour[] = [
  { id: 'cliff-far', lip: [-2408, 300, -1784], pool: [-2364, -1784], r: 30, w: 6.5, back: 120 },
  { id: 'cliff-mid', lip: [-2408, 232, -1496], pool: [-2368, -1496], r: 26, w: 5.5, back: 60 },
  { id: 'cliff-near', lip: [-2408, 262, -400], pool: [-2366, -400], r: 30, w: 6.5, back: 60 },
  { id: 'crater-a', ...rim(3.1), r: 24, w: 5, back: 60 },
  { id: 'crater-b', ...rim(5.9), r: 24, w: 5, back: 60 },
  { id: 'mesa-a', lip: [1406, 190, -1888], pool: [1424, -1838], r: 28, w: 6, back: 60 },
  { id: 'mesa-b', lip: [2060, 214, -1432], pool: [2068, -1384], r: 28, w: 6, back: 60 },
  { id: 'pump-a', lip: [748, 40, -318], pool: [748, -296], r: 9, w: 2.6, back: 24 },
  { id: 'pump-b', lip: [772, 40, -318], pool: [772, -296], r: 9, w: 2.6, back: 24 },
];

/** Short runs from a pool to the river it feeds, where the pool is not the river's own head. */
export const MAGMA_FEEDERS: MagmaRiver[] = [
  { id: 'cliff-mid', w: 7, pts: [MAGMA_POURS[1].pool, [-2284, -1500]] },
  ...[3, 4].map((i): MagmaRiver => {
    const { id, pool } = MAGMA_POURS[i];
    const k = 292 / Math.hypot(pool[0] + 1550, pool[1] - 1800);
    return {
      id,
      w: 7,
      pts: [pool, [-1550 + (pool[0] + 1550) * k, 1800 + (pool[1] - 1800) * k]],
    };
  }),
];

/** A copper collar in the ground that throws the magma up with the beat. */
export interface MagmaWell {
  x: number;
  z: number;
  r: number;
  /** How high it throws (m). */
  high: number;
  /** The ground it stands on, where that is not the desert floor. */
  y?: number;
}
export const MAGMA_WELLS: MagmaWell[] = [
  { x: 20, z: -560, r: 17, high: 120 },
  { x: 190, z: -690, r: 14, high: 90 },
  { x: -1180, z: -390, r: 15, high: 100 },
  { x: 700, z: 690, r: 13, high: 80 },
  { x: 560, z: -240, r: 11, high: 64 },
];

export interface MagmaPoint {
  /** Metres from the shore: under 0 is molten, over it is burnt rock, then sand. */
  shore: number;
  /** How high it stands over the floor (m). */
  y: number;
}

/** How high the burnt bank stands `shore` metres from the molten edge, `rough` 0 to 1. */
export const bankAt = (shore: number, rough: number, tall = 6) =>
  MAGMA_LEVEL + tall * (0.35 + rough) * Math.exp(-(((shore - 6) / 5.5) ** 2));

/** A field at a point, given from its middle. */
export function magmaAt(f: MagmaField, dx: number, dz: number): MagmaPoint {
  const far = Math.hypot(dx, dz) / f.r;
  const [u, v] = [dx / 120 + f.seed, dz / 120 - f.seed];
  const lie = fbm(u + fbm(u * 1.3 + 7, v * 1.3) * 1.4, v + fbm(u * 1.3, v * 1.3 + 11) * 1.4);
  const s = (lie - 0.5) * 2.2 + 1.3 * far ** 2.6 - f.open;
  const shore = s * Math.min(110, f.r * 0.5);
  const rough = fbm(dx / 13 + 60, dz / 13 + f.seed);
  const out = Math.max(0, Math.min(1, (far - 0.78) / 0.2));
  const k = out * out * (3 - 2 * out);
  const y = shore < 0 ? MAGMA_LEVEL : bankAt(shore, rough) + 3.5 * rough * Math.min(1, shore / 30);
  return { shore, y: y * (1 - k) + 0.4 * k };
}

/** What the desert is levelled for: rivers and fields lie flat on it. */
export function magmaFeet(): [number, number, number][] {
  return [
    ...MAGMA_FIELDS.map((f): [number, number, number] => [f.x, f.z, f.r]),
    ...MAGMA_POURS.map((p): [number, number, number] => [...p.pool, p.r * 1.8]),
    ...[...MAGMA_RIVERS, ...MAGMA_FEEDERS].flatMap(({ w, pts }) =>
      pts.slice(1).flatMap((b, i) => {
        const a = pts[i];
        const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 70);
        return Array.from({ length: n + 1 }, (_, j): [number, number, number] => [
          a[0] + ((b[0] - a[0]) * j) / n,
          a[1] + ((b[1] - a[1]) * j) / n,
          w * BANKS,
        ]);
      }),
    ),
  ];
}

/** The wells' collars, to bump into. The flow itself is only floor. */
export function magmaSolids(ground: number): MarsSolid[] {
  return MAGMA_WELLS.map((w) => ({
    kind: 'column',
    x: w.x,
    z: w.z,
    r: w.r * 1.3,
    y0: ground,
    y1: ground + w.r * 1.1,
    tag: 'magma-well',
  }));
}
