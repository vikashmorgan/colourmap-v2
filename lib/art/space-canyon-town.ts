/**
 * The town in the canyon (docs/specs/drive-canyon-race.md, "Where people live"): which home stands
 * where in the yards of `TOWN`, how high its terraces are, and who stands on them. Asked 2026-12-28:
 * "dark metal domes with terraces in some part of the canyon, like a zone of inhabitation, and
 * buildings inspired by the images I gave you". The looks are components/space/canyon-town.ts.
 * Heights over the dirt; pure data.
 */

import { COMMUNE, type CommuneSite } from './space-canyon-commune';
import {
  besideCanyon,
  canyonAt,
  canyonEdge,
  canyonProfile,
  onCanyon,
  type Side,
  type Spot,
  type Watcher,
} from './space-canyon-land';

/** A dark stack of terraces with a great flat dome on it and a market under it; a block of old machinery people moved into; a half dome
 * out of the cliff; a thin tower with saucers. */
export type HomeKind = 'terraces' | 'works' | 'cliff' | 'spire';
export interface Home {
  kind: HomeKind;
  s: number;
  side: Side;
  /** Metres from where a racer can still ride to its nearest wall; for a cliff home, how high it
   * hangs over the dirt. */
  out: number;
  /** Half its width. */
  r: number;
  seed: number;
}

export const HOMES: Home[] = [
  // The first yard, across from the communists' headquarters (space-canyon-commune.ts).
  { kind: 'spire', s: 1128, side: 1, out: 16, r: 6, seed: 3 },
  { kind: 'terraces', s: 1160, side: 1, out: 16, r: 24, seed: 11 },
  { kind: 'works', s: 1207, side: 1, out: 8, r: 20, seed: 12 },
  { kind: 'terraces', s: 1254, side: 1, out: 18, r: 20, seed: 13 },
  { kind: 'cliff', s: 1183, side: 1, out: 44, r: 13, seed: 14 },
  { kind: 'cliff', s: 1232, side: 1, out: 58, r: 11, seed: 15 },
  // Past the bridge the workers' own, before their factory and the launch stand.
  { kind: 'terraces', s: 1428, side: 1, out: 17, r: 22, seed: 31 },
  { kind: 'spire', s: 1456, side: 1, out: 22, r: 6, seed: 5 },
  { kind: 'terraces', s: 1490, side: 1, out: 16, r: 28, seed: 32 },
  { kind: 'cliff', s: 1452, side: 1, out: 46, r: 13, seed: 35 },
  { kind: 'cliff', s: 1520, side: 1, out: 60, r: 12, seed: 36 },
];

/** How far from the loop's middle a home on the ground stands. */
export const homeOff = (h: Home) => h.side * (canyonEdge(h.s) + h.out + h.r * 1.12);

/** The ledges of a stacked block, the lowest first: how far the floor there reaches toward the way
 * from the block's middle, half its length along the way, and how high it lies. Under the first is
 * the market. */
export const ledgesOf = (r: number): { out: number; half: number; y: number }[] =>
  [
    [1.02, 1.12, 0.42],
    [0.86, 1.0, 0.72],
    [0.95, 0.84, 1.0],
    [0.7, 0.72, 1.26],
  ].map(([out, half, y]) => ({ out: r * out, half: r * half, y: r * y }));

const hash = (i: number, j: number) => {
  const v = Math.sin(i * 91.7 + j * 47.3) * 43758.5453;
  return v - Math.floor(v);
};

/** A place by a home, as its builder counts: `out` metres toward the way, `ahead` along it. */
function byHome(h: Home, out: number, ahead: number): Spot {
  const [x, z] = besideCanyon(h.s, homeOff(h));
  const { yaw } = canyonAt(h.s);
  const [c, n] = [Math.cos(yaw), Math.sin(yaw)];
  const left = -h.side * out;
  return [x + c * left + n * ahead * h.side, z - n * left + c * ahead * h.side];
}

/** The people of the town, on the ledges and down in the market, without rifles. */
export const TOWNSFOLK: Watcher[] = HOMES.filter((h) => h.kind === 'terraces').flatMap((h) => {
  const ground = canyonProfile(h.s, homeOff(h));
  // Toward the way.
  const face = canyonAt(h.s).yaw - (h.side * Math.PI) / 2;
  const one = (i: number, out: number, ahead: number, up: number | null): Watcher => {
    const [x, z] = byHome(h, out, ahead);
    const { s, off } = onCanyon(x, z);
    const roll = hash(h.seed, i);
    return {
      at: [x, up === null ? canyonProfile(s, off) : ground + up, z],
      yaw: face + (hash(h.seed + 3, i) - 0.5) * 1.6,
      mood: roll < 0.35 ? 'wave' : roll < 0.6 ? 'cheer' : 'lean',
      armed: false,
      look: hash(h.seed, 40 + i),
      beat: hash(h.seed, 60 + i),
    };
  };
  const up = ledgesOf(h.r).flatMap((l, i) =>
    [0, 1].map((k) =>
      one(i * 2 + k, l.out - 1.4, l.half * 0.85 * (hash(h.seed + 5, i * 2 + k) * 2 - 1), l.y),
    ),
  );
  const down = Array.from({ length: 4 }, (_, i) =>
    one(20 + i, h.r * (1.0 + 0.1 * hash(h.seed, 80 + i)), h.r * (0.55 * i - 0.8), null),
  );
  return [...up, ...down];
});

/** What stands on the sand before the stacks: tents, sheds, stalls and old vans, along the way and off its
 * middle. */
export interface Pitch {
  what: 'tent' | 'shed' | 'stall' | 'van';
  s: number;
  side: Side;
  off: number;
  /** Turned a little from square. */
  turn: number;
  seed: number;
}
/** The camp under the headquarters' step, on both sides of its stairs: how far along from them. */
const HQ = COMMUNE.find((c) => c.kind === 'hq') as CommuneSite;
const HQ_CAMP = [-64, -53, -42, -31, -21, 22, 33, 43, 54, 65];
const CAMP_WHAT = [
  'tent',
  'van',
  'tent',
  'tent',
  'stall',
  'stall',
  'tent',
  'shed',
  'tent',
  'van',
] as const;

const homePitches: Pitch[] = HOMES.filter((h) => h.kind === 'terraces').flatMap((h) =>
  Array.from({ length: 7 }, (_, i): Pitch => {
    const s = h.s + h.r * (-1.02 + 0.34 * i);
    const what = (['tent', 'stall', 'van', 'tent', 'shed', 'tent', 'van'] as const)[
      (i + h.seed) % 7
    ];
    // A tent's ropes and a van's awning reach further out than a stall.
    const [clear, more] = what === 'tent' ? [10.5, 4] : what === 'van' ? [9, 5] : [5.5, 8];
    return {
      what,
      s,
      side: h.side,
      off: h.side * (canyonEdge(s) + clear + more * hash(h.seed, 100 + i)),
      turn: 0.7 * (hash(h.seed, 120 + i) - 0.5),
      seed: h.seed * 10 + i,
    };
  }),
);
export const PITCHES: Pitch[] = [
  ...homePitches,
  ...HQ_CAMP.map((ahead, i): Pitch => {
    const what = CAMP_WHAT[i];
    const s = HQ.s + ahead;
    const clear = what === 'tent' ? 10.5 : what === 'van' ? 9.5 : 6.5;
    return {
      what,
      s,
      side: HQ.side,
      off: HQ.side * (canyonEdge(s) + clear + 1.5 * hash(7, i)),
      turn: 0.6 * (hash(8, i) - 0.5),
      seed: 410 + i,
    };
  }),
];
