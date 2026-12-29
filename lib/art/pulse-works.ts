/*
 * The pulse factory on Mars (docs/specs/drive-space.md, "Round 32"). Asked 2026-12-24: factories
 * that "harness" the pulse in the land "through webs of tubes, tunnels, cables", that "pump stuff",
 * with "pipelines as an element, a graphical element, pipelines, but also tubes and cables", so that
 * lakes, ore and works are "a whole ecosystem that's coherent and graphically beautiful".
 *
 * Pump stations stand in three of the sulfur lakes. Pipelines carry what they draw over the desert
 * to the works, stepping up into gates you can fly under; cracks in the land glow with the pulse and
 * run to the same place. Measured from the desert floor (y 0). Pure: no three.js.
 */

import type { MarsSolid } from './mars-city';
import type { Vec3 } from './space';

/** The reactor over the gate: a copper ball round the pulse, on top of the arch you fly through. */
export const REACTOR = { x: 950, y: 281, z: 0, r: 46 };

/** The arch's two piers, either side of the way through: across it, and along it. */
export const PIER = { deep: 42, long: 110 };
/** The two giants that stand guard at each end of it, on the piers' feet. */
export const GUARD = { z: 71, out: 11, r: 11, h: 96 };

export interface Tank {
  x: number;
  z: number;
  r: number;
  h: number;
}
/** The tanks south of the gate, and the chimneys behind them. */
export const TANKS: Tank[] = [
  { x: 918, z: 136, r: 33, h: 112 },
  { x: 990, z: 134, r: 30, h: 84 },
  { x: 916, z: 214, r: 31, h: 78 },
  { x: 988, z: 210, r: 34, h: 124 },
];
export const CHIMNEYS: Tank[] = [
  { x: 1050, z: 112, r: 9, h: 250 },
  { x: 1056, z: 208, r: 10, h: 285 },
  { x: 1044, z: 258, r: 9, h: 225 },
];

/** The drum the viaduct to the towers starts from: its deck runs in at 150 m, a dome on top. */
export const VIADUCT_HEAD: Tank = { x: 1006, z: 300, r: 27, h: 160 };

/** The three pumps of the pump house, and how far their pistons ride. */
export const PUMPS = { x: 760, z: [-444, -400, -356], r: 17, y: 46, stroke: 18 };

/** The flare beside the pump house. */
export const FLARE = { x: 666, z: -450, h: 128 };

/** A pump station standing in a lake. */
export interface Intake {
  id: string;
  x: number;
  z: number;
  r: number;
}
export const INTAKES: Intake[] = [
  { id: 'house', x: 712, z: -864, r: 24 },
  { id: 'domes', x: -704, z: 1130, r: 28 },
  { id: 'mesas', x: 1815, z: -2205, r: 28 },
  // This one stands in the great magma field and draws fire (lib/art/mars-magma.ts).
  { id: 'plain', x: 262, z: -600, r: 30 },
];
/** How high a pump station's deck stands over the water. */
export const INTAKE_DECK = 30;

/** Two pipes and a glass conduit side by side, through corners over the desert. */
export interface Pipeline {
  id: string;
  /** Its big pipe's radius (m); the whole run is about five times that wide. */
  r: number;
  pts: Vec3[];
}

/** How wide and how high a pipeline's gate stands: room for a ship and its wingmen. */
export const PORTAL = { wide: 96, high: 84 };

/** A run along the floor at height y, stepping up into a gate at each of `gates` (m along it). */
function line(id: string, r: number, y: number, floor: [number, number][], gates: number[]) {
  const pts: Vec3[] = [];
  let gone = 0;
  floor.forEach(([x, z], i) => {
    pts.push([x, y, z]);
    const to = floor[i + 1];
    if (!to) return;
    const l = Math.hypot(to[0] - x, to[1] - z);
    const at = (d: number, h: number): Vec3 => [
      x + ((to[0] - x) * d) / l,
      h,
      z + ((to[1] - z) * d) / l,
    ];
    for (const g of gates) {
      const [a, b] = [g - gone - PORTAL.wide / 2, g - gone + PORTAL.wide / 2];
      if (a < 20 || b > l - 20) continue;
      pts.push(at(a, y), at(a, PORTAL.high), at(b, PORTAL.high), at(b, y));
    }
    gone += l;
  });
  return { id, r, pts };
}

export const PIPELINES: Pipeline[] = [
  line(
    'house',
    6,
    24,
    [
      [718, -838],
      [742, -700],
      [760, -476],
    ],
    [250],
  ),
  line(
    'domes',
    7,
    24,
    [
      [-676, 1116],
      [-520, 1076],
      [-200, 900],
      [300, 760],
      [640, 420],
      [838, 194],
      [884, 194],
    ],
    [330, 760, 1310],
  ),
  line(
    'mesas',
    7,
    24,
    [
      [1800, -2180],
      [1740, -2060],
      [1640, -1700],
      [1500, -1200],
      [1420, -900],
      [1400, -524],
    ],
    [330, 860, 1420],
  ),
  line(
    'plain',
    8,
    24,
    [
      [292, -590],
      [400, -430],
      [580, -374],
      [700, -374],
    ],
    [110],
  ),
  // The race ground's own pipeline goes into the first mesa; this is it coming out again.
  line(
    'race',
    5,
    14,
    [
      [1612, -2170],
      [1720, -2170],
      [1790, -2198],
    ],
    [],
  ),
];

/** Where the race ground's pipe goes into the rock of the first mesa, and where it comes out. */
export const MESA_MOUTHS: Vec3[] = [
  [1066, 14, -2170],
  [1634, 14, -2170],
];

/** How far a pipeline's bundle reaches to each side of its middle. */
export const bundle = (p: Pipeline) => p.r * 2.5;

export interface Trestle {
  at: Vec3;
  /** The way the pipes run there, as a unit across the floor. */
  along: [number, number];
}

/** The trestles that hold a pipeline up: every 56 m or so where it runs level and low. */
export function trestles(p: Pipeline): Trestle[] {
  const out: Trestle[] = [];
  for (let i = 1; i < p.pts.length; i++) {
    const [a, b] = [p.pts[i - 1], p.pts[i]];
    const l = Math.hypot(b[0] - a[0], b[2] - a[2]);
    if (l < 24 || a[1] !== b[1] || a[1] >= PORTAL.high) continue;
    const n = Math.max(1, Math.round(l / 56));
    for (let j = 0; j < n; j++) {
      const u = (j + 0.5) / n;
      out.push({
        at: [a[0] + (b[0] - a[0]) * u, a[1], a[2] + (b[2] - a[2]) * u],
        along: [(b[0] - a[0]) / l, (b[2] - a[2]) / l],
      });
    }
  }
  return out;
}

/** Cracks in the land that carry the pulse to the works, wide at the start of each point. */
export interface Rift {
  id: string;
  /** Half its width at its widest (m). */
  w: number;
  pts: [number, number][];
}
export const RIFTS: Rift[] = [
  // From the rock house's own ore, past the pumps.
  {
    id: 'house',
    w: 4,
    pts: [
      [925, -800],
      [880, -640],
      [858, -480],
      [850, -300],
      [800, -20],
    ],
  },
  // From the dome city's side.
  {
    id: 'domes',
    w: 4,
    pts: [
      [250, 640],
      [480, 480],
      [650, 250],
      [740, 110],
      [800, -20],
    ],
  },
];

/** What the desert is levelled for: the cracks lie flat on it. */
export function riftFeet(): [number, number, number][] {
  return RIFTS.flatMap(({ pts }) =>
    pts.slice(1).flatMap((b, i) => {
      const a = pts[i];
      const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 80);
      return Array.from({ length: n + 1 }, (_, j): [number, number, number] => [
        a[0] + ((b[0] - a[0]) * j) / n,
        a[1] + ((b[1] - a[1]) * j) / n,
        20,
      ]);
    }),
  );
}

/** Everything of the factory you bump into, beyond the plain halls, coolers and straight pipes. */
export function worksSolid(
  ground: number,
  gate: { z: number; half: number; high: number; deck: number },
) {
  const out: MarsSolid[] = [];
  for (const s of [-1, 1])
    out.push({
      kind: 'box',
      min: [
        REACTOR.x - PIER.long / 2,
        ground,
        gate.z + (s < 0 ? -gate.half - PIER.deep : gate.half),
      ],
      max: [
        REACTOR.x + PIER.long / 2,
        ground + gate.high + gate.deck,
        gate.z + (s < 0 ? -gate.half : gate.half + PIER.deep),
      ],
      tag: 'pier',
    });
  // The corners the round arch fills in, from where it springs to its crown.
  const r = gate.half;
  const spring = ground + gate.high - r;
  const steps = 8;
  for (const s of [-1, 1])
    for (let i = 0; i < steps; i++) {
      const [a, b] = [(r * i) / steps, (r * (i + 1)) / steps];
      out.push({
        kind: 'box',
        min: [
          REACTOR.x - PIER.long / 2,
          spring + Math.sqrt(r * r - a * a),
          gate.z + (s < 0 ? -b : a),
        ],
        max: [REACTOR.x + PIER.long / 2, ground + gate.high, gate.z + (s < 0 ? -a : b)],
        tag: 'arch',
      });
    }
  for (const s of [-1, 1])
    for (const t of [-1, 1])
      out.push({
        kind: 'column',
        x: REACTOR.x + t * (PIER.long / 2 + GUARD.out),
        z: gate.z + s * GUARD.z,
        r: GUARD.r,
        y0: ground,
        y1: ground + GUARD.h,
        tag: 'guard',
      });
  out.push({
    kind: 'ball',
    pos: [REACTOR.x, ground + REACTOR.y, REACTOR.z],
    r: REACTOR.r * 1.06,
    tag: 'reactor',
  });
  for (const [list, tag] of [
    [TANKS, 'tank'],
    [[VIADUCT_HEAD], 'viaduct-head'],
    [CHIMNEYS, 'chimney'],
  ] as const)
    for (const t of list)
      out.push({ kind: 'column', x: t.x, z: t.z, r: t.r, y0: ground, y1: ground + t.h, tag });
  for (const i of INTAKES)
    out.push({
      kind: 'column',
      x: i.x,
      z: i.z,
      r: i.r,
      y0: ground,
      y1: ground + INTAKE_DECK + i.r * 0.8,
      tag: 'intake',
    });
  for (const p of PIPELINES)
    for (let i = 1; i < p.pts.length; i++) {
      const [a, b] = [p.pts[i - 1], p.pts[i]];
      const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2]) / 26));
      for (let j = 0; j < n; j++) {
        const at = (u: number, k: number) => a[k] + (b[k] - a[k]) * u;
        const [u, v] = [j / n, (j + 1) / n];
        const box = (k: number, pad: number): [number, number] => [
          Math.min(at(u, k), at(v, k)) - pad,
          Math.max(at(u, k), at(v, k)) + pad,
        ];
        const [x, y, z] = [box(0, bundle(p) * 0.8), box(1, p.r), box(2, bundle(p) * 0.8)];
        out.push({
          kind: 'box',
          min: [x[0], ground + y[0], z[0]],
          max: [x[1], ground + y[1], z[1]],
          tag: 'pipeline',
        });
      }
    }
  return out;
}
