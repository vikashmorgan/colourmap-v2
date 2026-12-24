/**
 * The copper outposts of the asteroid field (docs/specs/drive-space.md, "Round 21: copper domes and
 * mining stations"): where each stands, which way is up on it, and the balls you bump into. Plain
 * data; components/space/outposts.ts draws them.
 */

import type { Rock, Vec3 } from './space';

export type OutpostKind = 'town' | 'drill' | 'ring' | 'split' | 'flats' | 'ship';
export const OUTPOST_KINDS: OutpostKind[] = ['town', 'drill', 'ring', 'split', 'flats', 'ship'];
/** What the design space offers: every station, one kind alone, or none. */
export type OutpostChoice = 'all' | OutpostKind | 'none';

export interface OutpostPlan {
  kind: OutpostKind;
  pos: Vec3;
  /** Which way its own "up" points, and its turn about that. */
  up: Vec3;
  turn: number;
  /** All of it fits in a ball this big. */
  reach: number;
  /** What is solid, as balls in its own space: middle, then radius. */
  balls: [number, number, number, number][];
}

/** The town: a flat-topped rock, its ground at y = 0. */
export const TOWN = { r: 212, main: 58 };
/** The drill's rock: its ground at y = 0, the tower's height and the bore's radius. */
export const DRILL = { r: 150, tower: 150, bore: 25 };
/** The ring mine: the rock in the middle, and the ring round it. */
export const RING = { rock: 92, r: 178, w: 13 };
/** The split rock: each half's radius, how far its middle is out, and half the gap between them. */
export const SPLIT = { r: 165, out: 112, gap: 40, core: 21 };

const round = (n: number, r: number, y: number, ball: number): [number, number, number, number][] =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return [Math.cos(a) * r, y, Math.sin(a) * r, ball];
  });

export const OUTPOSTS: OutpostPlan[] = [
  {
    kind: 'town',
    pos: [840, -330, -1080],
    up: [-0.34, 0.93, -0.14],
    turn: 0,
    reach: 330,
    balls: [
      [0, -165, 0, 150],
      ...round(8, 130, -72, 70),
      [0, 8, 0, TOWN.main],
      [-96, 4, 52, 38],
      [84, 2, 84, 32],
      [104, 20, -62, 22],
      [104, 62, -62, 16],
    ],
  },
  {
    kind: 'drill',
    pos: [-1350, -260, -420],
    up: [-0.2, 0.97, -0.12],
    turn: 0.5,
    reach: 270,
    balls: [
      [0, -102, 0, 98],
      ...round(6, 86, -56, 52),
      [0, 30, 0, 34],
      [0, 80, 0, 22],
      [0, 122, 0, 14],
      [-80, 0, 34, 27],
    ],
  },
  {
    kind: 'ring',
    pos: [-640, 210, -860],
    up: [0.42, 0.62, -0.66],
    turn: 0.3,
    reach: 215,
    balls: [[0, 0, 0, RING.rock], ...round(36, RING.r, 0, 17)],
  },
  {
    kind: 'split',
    pos: [860, 470, 320],
    up: [0.16, 0.98, 0.1],
    turn: 0,
    reach: 330,
    balls: [
      ...[-1, 1].flatMap((s): [number, number, number, number][] => [
        [s * 165, -20, 0, 112],
        [s * 108, 22, 62, 66],
        [s * 140, 26, -62, 60],
        [s * 108, -62, 62, 66],
        [s * 140, -62, -62, 60],
        [s * 144, 92, 0, 40],
      ]),
      [0, 0, 0, SPLIT.core + 4],
    ],
  },
  {
    kind: 'flats',
    pos: [-260, -400, 330],
    up: [-0.24, 0.95, -0.2],
    turn: 0,
    reach: 270,
    balls: [
      [0, -140, 0, 125],
      ...round(7, 108, -66, 62),
      [0, -8, 0, 46],
      [0, 60, 0, 15],
      [0, 80, 0, 26],
      [0, 108, 0, 15],
      [-92, -8, -20, 36],
      [66, -10, -56, 38],
      [80, -8, 36, 37],
      [-40, -6, 80, 33],
    ],
  },
  {
    kind: 'ship',
    pos: [1480, 160, -480],
    up: [-0.12, 0.98, -0.16],
    turn: 0.5,
    reach: 180,
    balls: [
      ...[-124, -96, -68, -40, -12, 16, 44, 72, 96].map((x): [number, number, number, number] => [
        x,
        0,
        0,
        24,
      ]),
      [-34, 26, 0, 38],
      [32, 28, 0, 24],
      [78, 26, 0, 16],
      [-8, -28, 0, 28],
    ],
  },
];

/** The plans a choice puts in the field. */
export function outpostsFor(choice: OutpostChoice): OutpostPlan[] {
  return OUTPOSTS.filter((o) => choice === 'all' || o.kind === choice);
}

/** The outpost's own x, y and z directions, out in the field. */
export function outpostAxes(o: OutpostPlan): [Vec3, Vec3, Vec3] {
  const l = Math.hypot(...o.up);
  const y: Vec3 = [o.up[0] / l, o.up[1] / l, o.up[2] / l];
  // Turned zero, its x runs along the field's x as near as its tilt lets it.
  const k = Math.hypot(y[1], y[0]);
  const x0: Vec3 = [y[1] / k, -y[0] / k, 0];
  const cross = (a: Vec3, b: Vec3): Vec3 => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
  const z0 = cross(x0, y);
  const c = Math.cos(o.turn);
  const s = Math.sin(o.turn);
  const x = x0.map((v, i) => v * c - z0[i] * s) as Vec3;
  return [x, y, cross(x, y)];
}

/** A point of the outpost's own space, out in the field. */
export function outpostPoint(o: OutpostPlan, p: Vec3): Vec3 {
  const [x, y, z] = outpostAxes(o);
  return o.pos.map((v, i) => v + x[i] * p[0] + y[i] * p[1] + z[i] * p[2]) as Vec3;
}

/** Every solid ball of the chosen outposts, as still rocks. */
export function outpostSolids(choice: OutpostChoice): Rock[] {
  return outpostsFor(choice).flatMap((o) =>
    o.balls.map(([x, y, z, r]) => ({
      pos: outpostPoint(o, [x, y, z]),
      r,
      shape: 0,
      spin: [0, 0] as [number, number],
    })),
  );
}

/** Whether a rock of radius r at p would drift into an outpost's space. */
export const clearOfOutposts = (choice: OutpostChoice, p: Vec3, r: number) =>
  outpostsFor(choice).every(
    (o) => Math.hypot(p[0] - o.pos[0], p[1] - o.pos[1], p[2] - o.pos[2]) > o.reach + r + 30,
  );
