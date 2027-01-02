/**
 * The channel the bikers race in (docs/specs/drive-story-rebels.md): the wind and a hundred years of
 * races have cut it down between the dunes. Its bed goes up and down with the land, its sides curve
 * up like a half pipe to a sharp crest, higher outside a bend, and behind the crest the sand runs out
 * into the desert. Pure: no three.js. Heights are over the desert's floor, as in ground.ts.
 */

import { LINE, LONG, MARKS, onLine, type Spot, START_S } from './gang-race';
import type { Vec2 } from './lizard-ride';
import type { Cactus } from './mars-cacti';

/** Metres between two spots of the line. */
const EVERY = LONG / (LINE.length - 1);
/** Half as wide as the flat of its bed, how far out its crest stands, and where it is all desert again. */
export const BED = 6;
export const CREST = 23.5;
export const REACH = 78;
/** How hollow its sides are: 1 would be a straight slope. */
const HOLLOW = 1.65;
/** How high the sides stand, and how much more outside a bend (m). */
const HIGH = { least: 6.8, more: 4, bend: 320, most: 12.5 };
/** The bed is never nearer to the desert's own floor than this, which is drawn under it (m). */
const OVER = 0.5;
/** Rolls across the bed, to fly off on the boost: where (m along), and how high. */
export const ROLLS: [s: number, high: number][] = [
  [1010, 2.2],
  [1335, 2.4],
  [1500, 1.8],
  [2640, 2],
  [3010, 2],
  [4560, 2.2],
];
const ROLL_LONG = 11;

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const smooth = (a: number, b: number, v: number) => {
  const k = clamp((v - a) / (b - a), 0, 1);
  return k * k * (3 - 2 * k);
};

/** Where the sides lie down: at the town, and on the side where people live. 0 is open, 1 is not.
 * `side` is 1 on the left of the way, -1 on the right. */
export function walled(s: number, side: number): number {
  const town = smooth(START_S + 60, START_S + 210, s) * smooth(LONG - 130, LONG - 300, s);
  const by = (at: number, half: number) => smooth(half, half + 60, Math.abs(s - at));
  const [station, camp, lake] = MARKS;
  // The station stands to the left of the road.
  if (side > 0) return town * by(station.s, 62);
  // To the right the lizard men have their fire, and round the lake the water is always there.
  return town * by(camp.s, 62) * smooth(0, 60, Math.max(lake.s - 70 - s, s - (LONG - 690)));
}

/** How high a side stands over the bed. */
export function sideHigh(s: number, side: number): number {
  const { bend } = LINE[clamp(Math.round(s / EVERY), 0, LINE.length - 1)];
  const wave =
    0.5 + 0.3 * Math.sin(s * 0.021 + side * 1.3) + 0.2 * Math.sin(s * 0.057 + side * 2.9);
  // The line bends to the left where it is above 0: the right side carries you round.
  const out = Math.max(0, -side * bend) * HIGH.bend;
  return Math.min(HIGH.most, HIGH.least + HIGH.more * wave + out) * walled(s, side);
}

/** How far out the crest stands: it winds a little. */
const crestAt = (s: number, side: number) =>
  CREST + 2.6 * Math.sin(s * 0.031 + side * 2) + 1.2 * Math.sin(s * 0.083 + side);

/** A side cut across: 0 on the bed, 1 on the crest and after it. */
export function sideShape(far: number, crest = CREST): number {
  return clamp((far - BED) / (crest - BED), 0, 1) ** HOLLOW;
}

interface Near {
  s: number;
  /** Metres from the line, and on which side of it. */
  far: number;
  side: number;
}

const CELL = 32;
/** For each square of the land, the spots of the line that reach into it. */
function squares(line: Spot[]): Map<string, number[]> {
  const out = new Map<string, number[]>();
  const n = Math.ceil(REACH / CELL);
  line.forEach(({ at: [x, z] }, k) => {
    const [i, j] = [Math.floor(x / CELL), Math.floor(z / CELL)];
    for (let b = -n; b <= n; b++)
      for (let a = -n; a <= n; a++) {
        const key = `${i + a},${j + b}`;
        const all = out.get(key);
        if (all) all.push(k);
        else out.set(key, [k]);
      }
  });
  return out;
}
let map: Map<string, number[]> | null = null;
/** Spots further apart than this along the line are two different ways past a place. */
const APART = 15;

/** Every way the line comes past a place, each at its nearest. */
export function passes(x: number, z: number): Near[] {
  map ??= squares(LINE);
  const all = map.get(`${Math.floor(x / CELL)},${Math.floor(z / CELL)}`);
  if (!all) return [];
  const out: Near[] = [];
  let best = -1;
  let d2 = Number.POSITIVE_INFINITY;
  const close = () => {
    if (best < 0 || d2 > (REACH + EVERY) ** 2) return;
    const { at, yaw } = LINE[best];
    const [dx, dz] = [x - at[0], z - at[1]];
    const along = clamp(dx * Math.sin(yaw) + dz * Math.cos(yaw), -EVERY, EVERY);
    const far = Math.sqrt(Math.max(0, d2 - along * along));
    if (far >= REACH) return;
    out.push({
      s: clamp(best * EVERY + along, 0, LONG),
      far,
      side: dx * Math.cos(yaw) - dz * Math.sin(yaw) >= 0 ? 1 : -1,
    });
  };
  for (let i = 0; i < all.length; i++) {
    const k = all[i];
    if (i > 0 && k - all[i - 1] > APART) {
      close();
      best = -1;
      d2 = Number.POSITIVE_INFINITY;
    }
    const { at } = LINE[k];
    const d = (x - at[0]) ** 2 + (z - at[1]) ** 2;
    if (d < d2) [best, d2] = [k, d];
  }
  close();
  return out;
}

/** Whether a place lies in the channel or on the dunes along it. */
export const inChannel = (x: number, z: number): boolean => passes(x, z).length > 0;

/** Old cactuses that stand over the track: how far along, how far out (+ is left), which, how high. */
const CACTI: [s: number, off: number, kind: Cactus['kind'], high: number][] = [
  [300, 27, 'classic', 6],
  [590, -29, 'great', 8],
  [690, 30, 'classic', 5],
  [960, -27, 'great', 7],
  [1090, 28, 'classic', 7],
  [1380, -28, 'classic', 6],
  [1880, 30, 'great', 8],
  [2090, -29, 'classic', 6],
  [2120, 31, 'classic', 5],
  [2580, 29, 'great', 9],
  [2610, -30, 'classic', 6],
  [3060, 28, 'classic', 7],
  [3250, -30, 'great', 7],
  [4260, 29, 'classic', 6],
  [4440, -28, 'great', 8],
  [4480, 30, 'classic', 5],
];
export const TRACK_CACTI: Cactus[] = CACTI.map(([s, off, kind, high]) => {
  const { at } = onLine(s, off);
  return { kind, x: at[0], z: at[1], high, turn: s };
});

export interface Channel {
  /** The sand's height where the open desert has `sand`. */
  high(x: number, z: number, sand: number): number;
  /** No moss grows in it. */
  bare(x: number, z: number): boolean;
  /** How high the bed lies, `s` metres along. */
  bed(s: number): number;
  /** The top of a side: where it is, and how high. */
  crest(s: number, side: number): { at: Vec2; y: number };
}

/** `sand` is the height of the land as it was, with its rocks; `floor` the desert's own under it. */
export function channel(
  sand: (x: number, z: number) => number,
  floor: (x: number, z: number) => number,
): Channel {
  const was = LINE.map(({ at }) => sand(...at));
  // As a heavy thing dragged along would leave it: the small rises worn down, the long ones kept.
  const worn = was.map((_, i) => {
    let [sum, n] = [0, 0];
    for (let k = -12; k <= 12; k++) {
      const w = 1 + Math.cos((k / 13) * Math.PI);
      sum += was[clamp(i + k, 0, was.length - 1)] * w;
      n += w;
    }
    return sum / n;
  });
  const beds = worn.map((y, i) => {
    const s = i * EVERY;
    const rolls = ROLLS.reduce(
      (sum, [at, high]) => sum + high * Math.exp(-(((s - at) / ROLL_LONG) ** 2)),
      0,
    );
    return Math.max(y + rolls, floor(...LINE[i].at) + OVER);
  });
  const bed = (s: number) => {
    const k = clamp(s / EVERY, 0, beds.length - 1);
    const i = Math.min(beds.length - 2, Math.floor(k));
    return beds[i] + (beds[i + 1] - beds[i]) * (k - i);
  };
  const high = (x: number, z: number, out: number) => {
    const ways = passes(x, z);
    if (ways.length === 0) return out;
    let [low, sum, near, side] = [0, 0, REACH, Number.POSITIVE_INFINITY];
    for (const w of ways) {
      const much = ((REACH - w.far) / (4 + w.far)) ** 2;
      low += bed(w.s) * much;
      sum += much;
      const crest = crestAt(w.s, w.side);
      const top = sideHigh(w.s, w.side);
      // Another way past cuts through this one's side; further out it has no say any more.
      const grow = Math.max(0, w.far - CREST - 22);
      side = Math.min(side, top * sideShape(w.far, crest) + 0.03 * grow * grow);
      near = Math.min(near, w.far);
    }
    const y = low / sum + side;
    // On the bed it is all channel; behind the crest the dune runs out into the land.
    const k = 1 - smooth(CREST, REACH - 2, near);
    return Math.max(
      out + (y - out) * k,
      (floor(x, z) + OVER / 2) * k + Math.min(out, floor(x, z)) * (1 - k),
    );
  };
  return {
    high,
    bare: inChannel,
    bed,
    crest(s, side) {
      const spot = LINE[clamp(Math.round(s / EVERY), 0, LINE.length - 1)];
      const off = crestAt(s, side) * side;
      const at: Vec2 = [
        spot.at[0] + Math.cos(spot.yaw) * off,
        spot.at[1] - Math.sin(spot.yaw) * off,
      ];
      return { at, y: high(...at, sand(...at)) };
    },
  };
}
