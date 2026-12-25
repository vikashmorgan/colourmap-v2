/*
 * The high railway round Mars (docs/specs/drive-space.md, "Round 36: the high railway"). Asked
 * 2026-12-24: "a Mars train … that goes on rails that are high up … this railroad that's up in Mars
 * connecting things", and of the light: "the light effects are the most important thing of it all.
 * They create the atmosphere the best."
 *
 * One closed loop on tall piers, two tracks side by side, a train every minute or so each way, and
 * a stop at each place it joins. Where a train stands is worked out from the clock alone, so the
 * picture and the collision always agree. Heights are over the desert floor (y 0). Pure: no three.js.
 */

import type { MarsSolid } from './mars-city';
import type { Vec3 } from './space';

/** The corners the line bends smoothly through, x, height of the rails, z. */
const CORNERS: Vec3[] = [
  [1080, 185, -1450],
  [1420, 215, -1700],
  // Under the long bridge between the first two mesas.
  [1760, 225, -1960],
  [2160, 220, -2110],
  [2520, 205, -1960],
  [2700, 185, -1500],
  [2690, 165, -800],
  [2660, 160, 0],
  [2640, 155, 700],
  [2520, 145, 1300],
  [2050, 140, 1625],
  [1300, 150, 1830],
  [500, 165, 1960],
  [-350, 180, 2100],
  [-950, 205, 2420],
  [-1560, 225, 2620],
  // The neck of land between the crater's wall and the deep mine.
  [-2080, 225, 2440],
  [-2290, 220, 2020],
  [-2320, 210, 1450],
  [-2520, 200, 900],
  [-2560, 195, 350],
  [-2350, 200, -150],
  // Along the face of the cliff city.
  [-2262, 200, -640],
  [-2200, 195, -1040],
  [-1900, 190, -1270],
  [-1300, 180, -1300],
  [-500, 170, -1180],
  [400, 170, -1230],
];

/** Points a corner is cut into; the table of them is what everything else reads. */
const FINE = 40;
const TABLE = (() => {
  const n = CORNERS.length;
  const pts: Vec3[] = [];
  for (let i = 0; i < n; i++)
    for (let j = 0; j < FINE; j++) {
      const u = j / FINE;
      const [a, b, c, d] = [-1, 0, 1, 2].map((k) => CORNERS[(i + k + n) % n]);
      pts.push(
        [0, 1, 2].map(
          (k) =>
            0.5 *
            (2 * b[k] +
              (c[k] - a[k]) * u +
              (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u * u +
              (3 * b[k] - a[k] - 3 * c[k] + d[k]) * u ** 3),
        ) as Vec3,
      );
    }
  const gone = [0];
  for (let i = 1; i <= pts.length; i++) {
    const [a, b] = [pts[i - 1], pts[i % pts.length]];
    gone.push(gone[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]));
  }
  return { pts, gone };
})();

/** How long the whole loop is (m). */
export const RAIL_LONG = TABLE.gone[TABLE.gone.length - 1];

const wrap = (v: number, all: number) => ((v % all) + all) % all;
/** The last entry of a rising list that is not past `v`. */
function under(list: number[], v: number): number {
  let [lo, hi] = [0, list.length - 1];
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (list[mid] <= v) lo = mid;
    else hi = mid;
  }
  return lo;
}

/** The middle of the line `s` metres round it, at the height of the rails. */
export function railAt(s: number): Vec3 {
  const { pts, gone } = TABLE;
  const at = wrap(s, RAIL_LONG);
  const i = under(gone, at);
  const u = (at - gone[i]) / (gone[i + 1] - gone[i]);
  const [a, b] = [pts[i], pts[(i + 1) % pts.length]];
  return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
}

/** The way the line runs there, as a unit. */
export function railWay(s: number): Vec3 {
  const [a, b] = [railAt(s - 9), railAt(s + 9)];
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const l = Math.hypot(d[0], d[1], d[2]);
  return [d[0] / l, d[1] / l, d[2] / l];
}

/** A place beside the line: `out` metres to its right across the floor, `up` over the rails. */
export function besideRail(s: number, out: number, up: number): Vec3 {
  const p = railAt(s);
  const w = railWay(s);
  const l = Math.hypot(w[0], w[2]);
  return [p[0] - (w[2] / l) * out, p[1] + up, p[2] + (w[0] / l) * out];
}

/** Half the deck's width, and how far each track's middle lies from the line's. */
export const DECK = { half: 14, track: 7 };

/* ── The stops ─────────────────────────────────────────────── */

export interface RailStop {
  id: 'mesas' | 'towers' | 'oasis' | 'domes' | 'crater' | 'mine' | 'cliff';
  /** How far round the line its middle is (m). */
  s: number;
}

/** The point of the line nearest a place on the floor. */
export function nearestOnRail(x: number, z: number): number {
  let best = 0;
  let near = Number.POSITIVE_INFINITY;
  TABLE.pts.forEach((p, i) => {
    const d = Math.hypot(p[0] - x, p[2] - z);
    if (d < near) [best, near] = [i, d];
  });
  return TABLE.gone[best];
}

/** A stop's hall: half its length, its radius, the radius of the tower under it, and how far to each
 * side of the line its lifts ride (m). */
export const HALL = { half: 105, r: 36, tower: 22, lift: 28 };

const STOP_SPOTS: [RailStop['id'], number, number][] = [
  ['mesas', 2230, -2110],
  ['towers', 2660, 0],
  ['oasis', 2050, 1640],
  ['domes', 330, 1990],
  ['crater', -1500, 2620],
  ['mine', -2292, 1880],
  ['cliff', -2300, -480],
];
export const RAIL_STOPS: RailStop[] = STOP_SPOTS.map(([id, x, z]) => ({
  id,
  s: nearestOnRail(x, z),
})).sort((a, b) => a.s - b.s);

/* ── The piers ─────────────────────────────────────────────── */

/** About how far apart the piers stand (m). */
export const PIER_STEP = 130;
/** Piers moved along the line (m) off a river, a pipe or a crystal, by number. */
const MOVED: Record<number, number> = { 70: -30, 71: 25, 90: -15, 92: -50, 125: 35, 128: 35 };

export interface RailPier {
  s: number;
  /** Its foot on the floor, and how high the rails are over it. */
  x: number;
  z: number;
  high: number;
  /** The stop whose tower stands here instead of a plain pier. */
  stop?: RailStop['id'];
}

/** Every pier and tower in order round the line, spread evenly between the stops. */
export const RAIL_PIERS: RailPier[] = (() => {
  const out: RailPier[] = [];
  const add = (s: number, stop?: RailStop['id']) => {
    const at = wrap(s, RAIL_LONG);
    const [x, high, z] = railAt(at);
    out.push({ s: at, x, z, high, stop });
  };
  RAIL_STOPS.forEach((a, i) => {
    const b = RAIL_STOPS[(i + 1) % RAIL_STOPS.length];
    const gap = wrap(b.s - a.s, RAIL_LONG);
    const n = Math.round(gap / PIER_STEP);
    add(a.s, a.id);
    for (let j = 1; j < n; j++) add(a.s + (gap * j) / n + (MOVED[out.length] ?? 0));
  });
  return out;
})();

/* ── The trains ────────────────────────────────────────────── */

/** Each way runs this many trains, spread evenly in time. */
export const TRAINS_EACH_WAY = 4;
/** One car's length and the gap to the next (m), how many cars a train has, its width and height. */
export const CAR = { long: 38, gap: 4, count: 8, wide: 11, high: 12 };
/** Half a whole train's length (m). */
export const TRAIN_HALF = (CAR.count * (CAR.long + CAR.gap) - CAR.gap) / 2;
/** How fast a train runs (m/s), how hard it brakes and pulls away, and how long it waits (s). */
export const RUN = { fast: 84, pull: 8, wait: 7, creep: 3 };

/** The clock's reading at every step round the line, standing at each stop on the way. */
const TIMES = (() => {
  const step = 8;
  const n = Math.round(RAIL_LONG / step);
  const at: number[] = [0];
  const s: number[] = [0];
  const stops = [...RAIL_STOPS];
  for (let i = 1; i <= n; i++) {
    const here = (i * RAIL_LONG) / n;
    const from = s[s.length - 1];
    const go = (to: number) => {
      const mid = (s[s.length - 1] + to) / 2;
      const off = Math.min(
        ...RAIL_STOPS.map((q) => {
          const d = Math.abs(q.s - mid);
          return Math.min(d, RAIL_LONG - d);
        }),
      );
      const fast = Math.min(RUN.fast, RUN.creep + Math.sqrt(2 * RUN.pull * off));
      at.push(at[at.length - 1] + (to - s[s.length - 1]) / fast);
      s.push(to);
    };
    while (stops.length && stops[0].s > from && stops[0].s <= here) {
      go((stops.shift() as RailStop).s);
      // It stands: the clock moves on and the train does not.
      at.push(at[at.length - 1] + RUN.wait);
      s.push(s[s.length - 1]);
    }
    if (here > s[s.length - 1]) go(here);
  }
  return { at, s };
})();

/** How long once round takes (s). */
export const RAIL_ROUND = TIMES.at[TIMES.at.length - 1];

/** How far round a train is that set out `t` seconds ago. */
export function runAt(t: number): number {
  const u = wrap(t, RAIL_ROUND);
  const i = under(TIMES.at, u);
  const [a, b] = [TIMES.at[i], TIMES.at[i + 1]];
  return TIMES.s[i] + ((TIMES.s[i + 1] - TIMES.s[i]) * (u - a)) / Math.max(1e-6, b - a);
}

export interface RailTrain {
  /** 1 runs up the line's own count on the right-hand track, -1 down it on the left. */
  way: 1 | -1;
  /** Which it is of the trains going its way. */
  n: number;
  /** It carries people, or what the mines give. */
  kind: 'people' | 'ore';
}

export const RAIL_TRAINS: RailTrain[] = ([1, -1] as const).flatMap((way) =>
  Array.from({ length: TRAINS_EACH_WAY }, (_, n) => ({
    way,
    n,
    kind: (n + (way > 0 ? 0 : 1)) % 2 ? ('ore' as const) : ('people' as const),
  })),
);

/** Where a train's middle is at a moment, as metres round the line. Down trains run the same
 * timetable backwards, so they stand at the same stops. */
export function trainAt(train: RailTrain, t: number): number {
  return runAt(train.way * t + (train.n * RAIL_ROUND) / TRAINS_EACH_WAY);
}

/** How far a car's middle is ahead of its train's (m); car 0 leads. */
export const carAhead = (i: number) => ((CAR.count - 1) / 2 - i) * (CAR.long + CAR.gap);

/** The cars near a point, as solids: a few balls down each, `ground` the floor's height. */
export function trainSolidsNear(t: number, p: Vec3, ground: number, reach = 60): MarsSolid[] {
  const out: MarsSolid[] = [];
  for (const train of RAIL_TRAINS) {
    const s = trainAt(train, t);
    const mid = railAt(s);
    if (Math.hypot(mid[0] - p[0], mid[2] - p[2]) > TRAIN_HALF + reach) continue;
    for (let i = 0; i < CAR.count; i++)
      for (const k of [-1, 0, 1]) {
        const ahead = carAhead(i) + (k * CAR.long) / 3;
        const [x, y, z] = besideRail(s + train.way * ahead, train.way * DECK.track, CAR.high / 2);
        if (Math.hypot(x - p[0], z - p[2]) < reach)
          out.push({
            kind: 'ball',
            pos: [x, ground + y, z],
            r: CAR.high * 0.56,
            tag: 'rail-train',
          });
      }
  }
  return out;
}

/* ── What you bump into ─────────────────────────────────────── */

/** The deck, the piers and the stops; you may fly between the piers and through the halls. */
export function railSolids(ground: number): MarsSolid[] {
  const out: MarsSolid[] = [];
  const n = Math.round(RAIL_LONG / 42);
  for (let i = 0; i < n; i++) {
    const [a, b] = [railAt((i * RAIL_LONG) / n), railAt(((i + 1) * RAIL_LONG) / n)];
    // As wide as the deck where the line runs straight along x or z, a little less on the slant.
    const w = railWay(((i + 0.5) * RAIL_LONG) / n);
    const pad = (k: number) => DECK.half * Math.abs(w[k]) * 0.9;
    out.push({
      kind: 'box',
      min: [
        Math.min(a[0], b[0]) - pad(2),
        ground + Math.min(a[1], b[1]) - 7,
        Math.min(a[2], b[2]) - pad(0),
      ],
      max: [
        Math.max(a[0], b[0]) + pad(2),
        ground + Math.max(a[1], b[1]),
        Math.max(a[2], b[2]) + pad(0),
      ],
      tag: 'rail',
    });
  }
  for (const p of RAIL_PIERS)
    out.push({
      kind: 'column',
      x: p.x,
      z: p.z,
      r: p.stop ? HALL.tower : 11,
      y0: ground,
      y1: ground + p.high,
      tag: p.stop ? 'rail-stop' : 'rail-pier',
    });
  for (const stop of RAIL_STOPS)
    for (let d = -HALL.half + 9; d <= HALL.half - 9; d += 16)
      for (const side of [-1, 1]) {
        const [x, y, z] = besideRail(stop.s + d, side * (HALL.r - 3), 10);
        out.push({ kind: 'ball', pos: [x, ground + y, z], r: 9, tag: 'rail-stop' });
      }
  return out;
}
