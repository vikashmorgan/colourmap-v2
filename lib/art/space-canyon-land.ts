/**
 * The Canyon Race's ground (docs/specs/drive-canyon-race.md). Asked 2026-12-27: "a second racetrack
 * that's a canyon race with like bridges above", "behind that wall city … you get the whole canyon
 * race place that turns around, comes back to the center".
 *
 * Then, with pictures of a mine in a great cave and of stone arches: "of course, the part with the
 * cave is important … a few like stone like arcs above, and also bridges", "like abandoned mines
 * vibes". And the order of it all: a friendly start at a mine shack with an orange sign, the canyon,
 * a graveyard of ships with a mothership broken in two, "before the old mine entrance", a row of
 * round gates with round buildings about them, and "once you get into the old mine, you get the
 * tubes with the liquid". Then round to the middle again. In the cave light falls through the dust,
 * crystals come out of the rock and there is still water, "one moment in the cave where you're just
 * flowing". And how it plays: "different options you can take, and pillars in the middle that you
 * have to avoid, and different paths … and jumps", with the sand "a bit curvy" so you tilt in turns.
 *
 * Through the passage in the cliff city's wall lies a loop of deep canyon: out west into the rock,
 * round, and back along the foot of the wall to where it began. Here is the loop, how wide and how
 * deep the canyon is along it, its bridges, and where everybody stands who came to watch. Heights
 * are measured from the desert floor (MARS_GROUND). Pure data, and no import from space.ts, which
 * stands on this.
 */

import type { MarsSolid } from './mars-city';
import { CLIFF_GAP, MARS_CLIFF } from './mars-towns';

export type Spot = [number, number];
export type Spot3 = [number, number, number];
export type Side = 1 | -1;

const smooth = (a: number, b: number, v: number) => {
  const u = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return u * u * (3 - 2 * u);
};
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const TAU = Math.PI * 2;

const hash = (i: number, j: number) => {
  const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
  return v - Math.floor(v);
};
/** Soft noise over the ground, 0 to 1. */
export function drift(x: number, z: number): number {
  const [i, j] = [Math.floor(x), Math.floor(z)];
  const [u, v] = [x - i, z - j].map((t) => t * t * (3 - 2 * t));
  return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v);
}

/* ── The loop ──────────────────────────────────────────────── */

/** The corners it bends through. It starts just inside the passage, going west, away from the sun. */
const BENDS: Spot[] = [
  [-3030, -885],
  [-3300, -845],
  [-3560, -915],
  [-3790, -780],
  [-4070, -690],
  [-4330, -840],
  [-4390, -1130],
  [-4190, -1350],
  [-3880, -1340],
  [-3650, -1510],
  [-3700, -1790],
  [-3950, -2000],
  [-3980, -2300],
  [-3720, -2500],
  [-3380, -2420],
  [-3160, -2160],
  [-2950, -1920],
  [-2960, -1600],
  [-2880, -1330],
  [-2870, -1100],
  [-2905, -960],
];

export const CANYON_STEP = 10;

/** Where the loop was made longer without taking from anywhere else, in points of the loop as the
 * corners give it: between the first and the last it lies `SOUTH` metres farther south, just as it was,
 * and between the two in the middle, where the old mine is, `OUT_WEST` besides. Each stretch is one
 * long bend, `more` points longer; `turn` is how much farther right it sets out and left it ends, so
 * that the tunnel bends enough to swing up its outer wall, and `sway` how far it winds to the left and
 * then to the right on its way (m). Asked 2026-12-28 of the tunnel with the round windows and of the
 * broken ship: "too short … lengthen their segment without taking off from other spots. Lengthen track
 * there." And 2026-12-31: "make track longer and dark part of tunnel longer": the canyon between the
 * graveyard and the round gates, and the dark passage. */
const SOUTH = 306;
const OUT_WEST: Spot = [-370, -SOUTH - 400];
const LONGER: {
  from: number;
  to: number;
  more: number;
  turn: number;
  sway: number;
  by: [Spot, Spot];
}[] = [
  {
    from: 233,
    to: 276,
    more: 30,
    turn: 0,
    sway: 0,
    by: [
      [0, 0],
      [0, -SOUTH],
    ],
  },
  { from: 288, to: 290, more: 56, turn: 0, sway: 45, by: [[0, -SOUTH], OUT_WEST] },
  { from: 439, to: 441, more: 56, turn: 0, sway: 24, by: [OUT_WEST, [0, -SOUTH]] },
  {
    from: 504,
    to: 539,
    more: 32,
    turn: 0.3,
    sway: 0,
    by: [
      [0, -SOUTH],
      [0, 0],
    ],
  },
];

/** The loop as evenly spaced points, closed. */
export const CANYON_COURSE: Spot[] = (() => {
  const fine: Spot[] = [];
  const n = BENDS.length;
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [-1, 0, 1, 2].map((k) => BENDS[(i + k + n) % n]);
    for (let j = 0; j < 60; j++) {
      const t = j / 60;
      const at = (k: 0 | 1) =>
        0.5 *
        (2 * b[k] +
          (c[k] - a[k]) * t +
          (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t +
          (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t);
      fine.push([at(0), at(1)]);
    }
  }
  const long = fine.reduce((l, p, i) => {
    const q = fine[(i + 1) % fine.length];
    return l + Math.hypot(q[0] - p[0], q[1] - p[1]);
  }, 0);
  // Cut into whole steps, so the last point is as far from the first as from the one before it.
  const count = Math.round(long / CANYON_STEP);
  const step = long / count;
  const out: Spot[] = [];
  let [gone, next] = [0, 0];
  for (let i = 0; i < fine.length; i++) {
    const p = fine[i];
    const q = fine[(i + 1) % fine.length];
    const d = Math.hypot(q[0] - p[0], q[1] - p[1]);
    while (next < gone + d && out.length < count) {
      const u = (next - gone) / d;
      out.push([mix(p[0], q[0], u), mix(p[1], q[1], u)]);
      next += step;
    }
    gone += d;
  }
  // Softened, so no corner is tighter than a fast bike can take.
  for (let k = 0; k < 8; k++) {
    const was = out.map((p): Spot => [...p]);
    was.forEach((p, i) => {
      const a = was[(i + count - 1) % count];
      const b = was[(i + 1) % count];
      out[i] = [(a[0] + 2 * p[0] + b[0]) / 4, (a[1] + 2 * p[1] + b[1]) / 4];
    });
  }
  return lengthen(out);
})();

/** The loop with its stretches drawn out. */
function lengthen(loop: Spot[]): Spot[] {
  const out: Spot[] = [];
  const joins: number[] = [];
  let done = 0;
  for (const l of LONGER) {
    const [near, far] = l.by;
    for (; done < l.from; done++) out.push([loop[done][0] + near[0], loop[done][1] + near[1]]);
    joins.push(out.length);
    const [p, q] = [loop[l.from], loop[l.to]];
    const [a, d]: Spot[] = [
      [p[0] + near[0], p[1] + near[1]],
      [q[0] + far[0], q[1] + far[1]],
    ];
    const apart = Math.hypot(d[0] - a[0], d[1] - a[1]);
    // To its left, as it runs from end to end.
    const left: Spot = [(d[1] - a[1]) / apart, (a[0] - d[0]) / apart];
    // A curve that leaves and lands the way the loop runs there, but for its `turn`.
    const long = 0.36 * apart;
    const hand = (i: number, turn: number): Spot => {
      const [u, v] = [loop[i - 1], loop[i + 1]];
      const yaw = Math.atan2(v[0] - u[0], v[1] - u[1]) + turn;
      return [Math.sin(yaw) * long, Math.cos(yaw) * long];
    };
    const [h, g] = [hand(l.from, -l.turn), hand(l.to, l.turn)];
    const fine = Array.from({ length: 2001 }, (_, k): Spot => {
      const u = k / 2000;
      const v = 1 - u;
      const wind = l.sway * Math.sin(u * TAU) * Math.sin(u * Math.PI);
      const at = (i: 0 | 1) =>
        wind * left[i] +
        v * v * v * a[i] +
        3 * v * v * u * (a[i] + h[i]) +
        3 * v * u * u * (d[i] - g[i]) +
        u * u * u * d[i];
      return [at(0), at(1)];
    });
    const gone = [0];
    for (let k = 1; k < fine.length; k++)
      gone.push(gone[k - 1] + Math.hypot(fine[k][0] - fine[k - 1][0], fine[k][1] - fine[k - 1][1]));
    const many = l.to - l.from + l.more;
    for (let j = 0, k = 0; j < many; j++) {
      while (gone[k + 1] <= (j / many) * gone[2000]) k++;
      out.push(fine[k]);
    }
    joins.push(out.length);
    done = l.to;
  }
  for (; done < loop.length; done++) out.push(loop[done]);
  // Softened where they join.
  for (let k = 0; k < 14; k++) {
    const was = [...out];
    for (const j of joins)
      for (let i = j - 5; i <= j + 5; i++)
        out[i] = [
          (was[i - 1][0] + 2 * was[i][0] + was[i + 1][0]) / 4,
          (was[i - 1][1] + 2 * was[i][1] + was[i + 1][1]) / 4,
        ];
  }
  return out;
}

const N = CANYON_COURSE.length;
/** Once round, in metres. */
export const CANYON_LENGTH = N * CANYON_STEP;
export const roundCanyon = (s: number) => ((s % CANYON_LENGTH) + CANYON_LENGTH) % CANYON_LENGTH;

/** The way it runs at each point, so it turns smoothly from one to the next. */
const YAWS = CANYON_COURSE.map((_, i) => {
  const a = CANYON_COURSE[(i + N - 1) % N];
  const b = CANYON_COURSE[(i + 1) % N];
  return Math.atan2(b[0] - a[0], b[1] - a[1]);
});
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** A value kept at every point of the loop, read in between. */
const along = (list: ArrayLike<number>, s: number) => {
  const u = roundCanyon(s) / CANYON_STEP;
  const i = Math.floor(u) % N;
  return mix(list[i], list[(i + 1) % N], u - Math.floor(u));
};

/** The point a distance along the loop (it wraps), and the way it runs there (yaw, 0 = +z). */
export function canyonAt(s: number): { x: number; z: number; yaw: number } {
  const u = roundCanyon(s) / CANYON_STEP;
  const i = Math.floor(u) % N;
  const j = (i + 1) % N;
  const t = u - Math.floor(u);
  const [a, b] = [CANYON_COURSE[i], CANYON_COURSE[j]];
  return {
    x: mix(a[0], b[0], t),
    z: mix(a[1], b[1], t),
    yaw: wrap(YAWS[i] + wrap(YAWS[j] - YAWS[i]) * t),
  };
}

/** The point `off` metres to the side of the loop (+ is its left, as onCanyon counts). */
export function besideCanyon(s: number, off: number): Spot {
  const c = canyonAt(s);
  return [c.x + Math.cos(c.yaw) * off, c.z - Math.sin(c.yaw) * off];
}

const COURSE_X = Float64Array.from(CANYON_COURSE, (p) => p[0]);
const COURSE_Z = Float64Array.from(CANYON_COURSE, (p) => p[1]);
/** How far along the loop a point is (m), and how far to its side. */
export function onCanyon(x: number, z: number): { s: number; off: number } {
  let best = Number.POSITIVE_INFINITY;
  let at = 0;
  // Asked for every corner of the canyon while it is built, so it is written to be quick.
  for (let i = 0; i < N; i += 5) {
    const d = (COURSE_X[i] - x) ** 2 + (COURSE_Z[i] - z) ** 2;
    if (d < best) {
      best = d;
      at = i;
    }
  }
  const mid = at;
  for (let k = mid - 5; k <= mid + 5; k++) {
    const i = (k + N) % N;
    const d = (COURSE_X[i] - x) ** 2 + (COURSE_Z[i] - z) ** 2;
    if (d < best) {
      best = d;
      at = i;
    }
  }
  const yaw = YAWS[at];
  const [dx, dz] = [x - CANYON_COURSE[at][0], z - CANYON_COURSE[at][1]];
  return {
    s: roundCanyon(at * CANYON_STEP + dx * Math.sin(yaw) + dz * Math.cos(yaw)),
    off: dx * Math.cos(yaw) - dz * Math.sin(yaw),
  };
}

/* ── The gates and their bridges ───────────────────────────── */

export const CANYON_GATES = 12;
/** The start stands a little way down the first straight, so the grid lines up behind it. */
export const CANYON_START = 130;

export type BridgeKind = 'rope' | 'stone' | 'scrap';
export interface CanyonBridge {
  /** Which gate of the race it is. */
  gate: number;
  s: number;
  kind: BridgeKind;
  /** How high its deck leaves the right wall and lands on the left one: never level. */
  right: number;
  left: number;
  /** How much farther along the way its left end lands than its right one (m). */
  skew: number;
  /** How far its middle bows up, or hangs down under 0 (m). */
  bow: number;
}

/** How fast everybody goes there, beside the Mars Rally. Asked 2026-12-28: "racing is too fast in
 * canyon race"; between walls everything goes by closer. */
export const CANYON_PACE = 0.65;

/** Where the gates stand along the loop: evenly but for the long stretches. */
const GATE_AT = [CANYON_START, 736, 1342, 1948, 2704, 3362, 4020, 4626, 5232, 5815, 6398, 7324];
export const gateS = (gate: number) => GATE_AT[gate % CANYON_GATES];
/** Two gates are no bridges: the gap in the broken mothership, and the round gates of the mine. */
export const WRECK_GATE = 4;
export const ROUND_GATE = 6;

/** The bridges. None is level or straight across (asked 2026-12-26: "too flat … if it has a bit of
 * curve or diagonals"). */
export const CANYON_BRIDGES: CanyonBridge[] = (
  [
    [1, 'rope', 40, 31, 26, -6],
    [2, 'scrap', 27, 34, -22, 9],
    [3, 'stone', 30, 38, 18, 14],
    [5, 'scrap', 36, 28, 26, 7],
    [7, 'scrap', 25, 20, 20, 5],
    [8, 'rope', 32, 27, -24, -5],
    [9, 'scrap', 24, 29, -20, 6],
    [10, 'scrap', 28, 38, 24, 8],
    [11, 'rope', 34, 44, -28, -6],
  ] as [number, BridgeKind, number, number, number, number][]
).map(([gate, kind, right, left, skew, bow]) => ({
  gate,
  s: gateS(gate),
  kind,
  right,
  left,
  skew,
  bow,
}));

/** Metres along the loop from one place to another, the short way: under 0 is behind. */
const apart = (a: number, b: number) => {
  const d = roundCanyon(b - a);
  return d > CANYON_LENGTH / 2 ? d - CANYON_LENGTH : d;
};

/** The mine shack by the start: beside the way, on the left, where the first straight ends. */
export const SHACK = { s: CANYON_START + 165, side: 1 as Side };
/** Half the length of the flat yard the shack and the shops stand in (lib/art/space-canyon-start.ts). */
const START_YARD = 104;
/** How much farther it goes back toward the grid, for the round houses. */
const BACK_YARD = 56;
/** The pits of the racing teams (lib/art/space-race-stations.ts): flat ground on both sides of the grid,
 * from here to here along the loop. `edge` is how far from the middle a racer may be beside them (m). */
export const PITS = { from: CANYON_START - 98, to: CANYON_START - 4, edge: 48 };
/** A place on the loop as counted there: below 0 where the loop closes just before them. */
const fromStart = (s: number) => CANYON_START + apart(CANYON_START, s);
/** How much of the ground at `s` is theirs: gone before the first shop ahead of the line. */
const pits = (at: number) => {
  const s = fromStart(at);
  return smooth(PITS.from - 24, PITS.from, s) * smooth(PITS.to + 24, PITS.to, s);
};
/** Whether a place lies where they built, so nothing wild may. */
const PITS_WIDE = 90;
export const inPits = (s: number, off: number) =>
  pits(s) > 0.3 && Math.abs(off) > PITS.edge - 6 && Math.abs(off) < PITS_WIDE;
/** How much of the ground at a place is a yard. */
const yard = (s: number, off: number) => Math.max(pits(s), startYard(s, off));
const startYard = (s: number, off: number) => {
  if (off * SHACK.side <= 0) return 0;
  const far = apart(s, SHACK.s);
  const long = START_YARD + (far > 0 ? BACK_YARD : 0);
  return smooth(long + 28, long, Math.abs(far));
};

/* ── The shape of the canyon ───────────────────────────────── */

/** Where the passage from the desert comes in. */
export const MOUTH = { x: MARS_CLIFF.x - MARS_CLIFF.deep, z: CLIFF_GAP.z };
export const MOUTH_S = onCanyon(MOUTH.x, MOUTH.z).s;
const MOUTH_SIDE = Math.sign(onCanyon(MOUTH.x, MOUTH.z).off);

/** The cave: where along the loop the canyon runs under the rock. Its end looks into the low sun. */
export const CAVE = { from: 4095, to: 6060, rise: 47 };
/** How far in from the nearer mouth of the cave a place is (m), under 0 outside. */
export const inCave = (s: number) => {
  const at = roundCanyon(s);
  return Math.min(at - CAVE.from, CAVE.to - at);
};

/** What stands in the way and splits it: rock fins and pillars, each a line along the loop with a
 * thickness round it. Only two are left in the middle since 2026-12-28: "too many pillars in the
 * middle". `high` is how far it stands over the dirt. */
export interface Split {
  from: number;
  to: number;
  /** Metres beside the loop's middle, and half its width. */
  off: number;
  half: number;
  high: number;
}
export const SPLITS: Split[] = [
  // Three red pillars, at the foot of the walls: the way between them is free.
  { from: 1772, to: 1776, off: -45, half: 6, high: 84 },
  { from: 1812, to: 1815, off: 46, half: 7, high: 104 },
  { from: 1862, to: 1865, off: -44, half: 5.5, high: 70 },
  { from: 2065, to: 2225, off: -5, half: 11, high: 40 },
  // In the cave a wall: on its right the tunnel of the bright stream, on its left the miners' dry
  // one, with a ramp.
  { from: 4212, to: 4328, off: 2, half: 7, high: 90 },
];

/** The high road: a shelf of sand along one wall that ends in the air. */
export const SHELVES: { from: number; to: number; side: Side; high: number }[] = [
  { from: 1420, to: 1660, side: -1, high: 13 },
  { from: 2050, to: 2200, side: 1, high: 9 },
  { from: 3520, to: 3690, side: -1, high: 11 },
];

/** The parts of the cave, in the order you race through them. */
export const HALL = { from: 4795, to: 5105 };
/** How high its floor lies, so its still water can lie on it. */
export const WATER = 12;
/** How far a place is in the yellow hall (1) rather than in the dark mine round it (0). */
export const hallAt = (s: number) =>
  smooth(HALL.from - 70, HALL.from + 40, s) * smooth(HALL.to + 70, HALL.to - 40, s);
/** Still water: where along the cave, how far beside the middle, and how wide to each side. */
const POOLS = [
  { from: 4360, to: 4440, off: -30, half: 17 },
  { from: 4620, to: 4710, off: -16, half: 24 },
  { from: HALL.from + 5, to: HALL.to - 5, off: 0, half: 46 },
];
/** Holes in the roof that let the sun in: where, and how wide (m). */
export const SKYLIGHTS = [
  { s: 4445, off: -16, r: 9 },
  { s: 4528, off: 20, r: 12 },
  { s: 4605, off: -6, r: 8 },
  { s: 4682, off: 15, r: 11 },
  { s: 4765, off: -22, r: 8 },
  { s: 4950, off: 6, r: 7 },
  { s: 5150, off: -14, r: 13 },
];

/** Side tunnels of the mine, framed in timber, a lamp in each: where, and in which wall. */
export const PORTALS: { s: number; side: Side }[] = [
  { s: 4505, side: -1 },
  { s: 4655, side: -1 },
  { s: 4750, side: -1 },
  { s: 5128, side: -1 },
];

/** The mothership that lies broken in two over the way: how far its torn ends stand from the middle,
 * how high and how thick it is there, how long each half, and how much its far ends climb. */
export const WRECK = {
  s: gateS(WRECK_GATE),
  gap: 27,
  high: 74,
  radius: 31,
  halves: [
    { side: 1 as Side, long: 215, climb: 20, skew: 46 },
    { side: -1 as Side, long: 190, climb: 9, skew: -30 },
  ],
};
/** The graveyard of ships: a wide basin, with the ribs of one of them standing over the way. */
export const GRAVES = { from: WRECK.s + 60, to: WRECK.s + 500 };
export const RIBS = Array.from({ length: 9 }, (_, i) => ({
  s: GRAVES.from + 66 + i * 33,
  /** Half its width and its height; the last ones have fallen on one side. */
  half: 58 + 5 * Math.sin(i * 1.9),
  rise: 60 + 7 * Math.sin(i * 1.3 + 1),
  /** How much of it is left, from its right foot over to the left (0 to 1). */
  from: [0, 0, 0.42, 0, 0, 0.55, 0, 0, 0][i],
  to: [1, 0.58, 1, 1, 0.38, 1, 1, 0.47, 1][i],
})).concat(
  // Two broken ones lean in over the way where the town begins and where it goes on, dark against it.
  { s: 1092, half: 76, rise: 66, from: 0, to: 0.43 },
  { s: 1382, half: 72, rise: 60, from: 0.6, to: 1 },
);

/** The abandoned passage: a round tunnel of old plaster over the whole way, `lift` its middle over the
 * floor (lib/art/space-canyon-passage.ts). Asked 2026-12-28: "passage like tunnels with round windows
 * and diagonal light coming through. Sandy, abandoned". */
export const PASSAGE = { from: 6532, to: 7072, radius: 40, lift: 4 };
/** How much of a place along the loop is in it. Its sand lies in a round trough, for swinging up its
 * sides (asked 2026-12-28 for the ship: "the floor curving down … not so flat"). */
export const inPassage = (s: number) =>
  smooth(PASSAGE.from - 60, PASSAGE.from - 6, s) * smooth(PASSAGE.to + 60, PASSAGE.to + 6, s);
const TROUGH = 31;
/** How far up its sides you can ride: past it the round wall turns you, which costs nothing. */
export const PASSAGE_FREE = 24;
/** The wall on the outside of its bend, where the sand lies higher and you can ride further up. */
export const PASSAGE_WALL: { side: Side; free: number } = { side: -1, free: 28 };
/** Where something may lie, for whatever wants to be at `off`: not on the sand of that wall. */
export const clearOfWall = (s: number, off: number): number =>
  inPassage(roundCanyon(s)) > 0.5 && off * PASSAGE_WALL.side > 12
    ? PASSAGE_WALL.side * Math.max(PASSAGE_WALL.free + 5, Math.abs(off))
    : off;
const passageFree = (off: number) =>
  off * PASSAGE_WALL.side > 0 ? PASSAGE_WALL.free : PASSAGE_FREE;

/** The round gates before the old mine, sunk a little in the sand: the last stands in the rock. */
export const ROUND = { radius: 43, lift: 15, thick: 9 };
export const ROUNDS = [CAVE.from - 150, gateS(ROUND_GATE), CAVE.from + 2];

/** Half the width of the canyon's floor along the loop: tight under the bridges, wide where they
 * all start. */
const HALF = CANYON_COURSE.map((_, i) => {
  const s = i * CANYON_STEP;
  const [x, z] = CANYON_COURSE[i];
  const pinch = Math.max(...CANYON_BRIDGES.map((b) => smooth(150, 20, Math.abs(apart(s, b.s)))));
  const yard = smooth(420, 160, Math.abs(apart(s, CANYON_START - 40)));
  // Room for a road on both sides of whatever stands in the middle.
  const more = Math.max(
    0,
    ...SPLITS.map((p) => (6 + p.half) * smooth(90, 20, Math.max(p.from - s, s - p.to))),
    ...SHELVES.map((p) => 13 * smooth(90, 10, Math.max(p.from - s, s - p.to))),
  );
  const run = mix(mix(50 + 16 * drift(x * 0.006, z * 0.006), 42, pinch) + more, 64, yard);
  const basin = mix(
    run,
    80,
    smooth(GRAVES.from, GRAVES.from + 90, s) * smooth(GRAVES.to, GRAVES.to - 80, s),
  );
  const tight = mix(basin, 38, smooth(110, 30, Math.abs(s - WRECK.s)));
  const open = mix(
    tight,
    26,
    smooth(ROUNDS[0] - 70, ROUNDS[0] - 8, s) * smooth(CAVE.from + 70, CAVE.from + 5, s),
  );
  const narrow = mix(open, 26, inPassage(s));
  // The cave has tight mouths and a great chamber between them.
  const deep = inCave(s);
  const hall = smooth(HALL.from - 60, HALL.from + 40, s) * smooth(HALL.to + 60, HALL.to - 40, s);
  const inside = 36 + 14 * smooth(50, 210, deep) + 0.6 * more + 10 * hall;
  const way = s < (CAVE.from + CAVE.to) / 2 ? [5, 70] : [-70, 0];
  return mix(narrow, inside, smooth(way[0], way[1], deep));
});
export const canyonHalf = (s: number) => along(HALF, s);

/** Metres the fallen rock at the foot of a wall takes, and the wall itself, seen from above. */
export const SCREE = 26;
export const CLIFF = 24;
/** The first rise over the sand, where a wall starts out of its scree. */
const FOOT = 17;
/** The height of the tableland between two arms of the canyon. */
const TABLE = 104;

const highs = (side: Side) =>
  CANYON_COURSE.map((_, i) => {
    const s = i * CANYON_STEP;
    const [x, z] = besideCanyon(s, side * 90);
    // Over the cave the rock is always thick.
    const roof = 40 * smooth(-60, 20, inCave(s));
    const cut = 92 + 84 * drift(x * 0.0052 + 7, z * 0.0052) + roof;
    // Low rocks hold the broken ship up, and let the light into its graveyard.
    const low = smooth(WRECK.s - 170, WRECK.s - 50, s) * smooth(GRAVES.to + 40, GRAVES.to - 60, s);
    const h = mix(cut, 58, low);
    // The side you come in by is open to the passage.
    const open = Math.abs(apart(s, MOUTH_S));
    return side === MOUTH_SIDE ? h * smooth(95, 210, open) : h;
  });
const HIGH = { 1: highs(1), [-1]: highs(-1) } as Record<Side, number[]>;
/** How high the wall stands on a side. */
export const wallHigh = (s: number, side: Side) => along(HIGH[side], s);

/** Out in the open the rock ends this far from the wall's foot. */
const OUT = 200;
interface Reach {
  /** How far from the loop's middle this stretch's rock goes. */
  far: number[];
  /** 1 where it ends against another arm's tableland, 0 where it falls away to the desert. */
  met: number[];
}
const reaches = (side: Side): Reach => {
  const raw = CANYON_COURSE.map((_, i) => {
    const s = i * CANYON_STEP;
    const most = HALF[i] + SCREE + CLIFF + OUT;
    for (let d = HALF[i]; d < most; d += 6) {
      const [x, z] = besideCanyon(s, side * d);
      // Nearer to some other stretch of the loop than to this one.
      if (Math.abs(onCanyon(x, z).off) < d - 3) return { far: d, met: 1 };
    }
    return { far: most, met: 0 };
  });
  const calm = (pick: (r: { far: number; met: number }) => number) => {
    let list = raw.map(pick);
    for (let k = 0; k < 4; k++)
      list = list.map((v, i) => (list[(i + N - 1) % N] + 2 * v + list[(i + 1) % N]) / 4);
    return list;
  };
  return { far: calm((r) => r.far), met: calm((r) => r.met) };
};
const REACH = { 1: reaches(1), [-1]: reaches(-1) } as Record<Side, Reach>;
export const canyonReach = (s: number, side: Side) => along(REACH[side].far, s);

/** Ramps across the way: take them fast and you fly. How high each is, how long it climbs and falls
 * (m), and, where it is only on one side of the way, which. */
export interface Jump {
  s: number;
  h: number;
  up: number;
  down: number;
  side?: Side;
}
export const CANYON_JUMPS: Jump[] = [
  { s: 1120, h: 7, up: 95, down: 26 },
  { s: 3088, h: 7, up: 95, down: 26 },
  { s: 3480, h: 7, up: 95, down: 26 },
  // The mine's own: down the dry tunnel, and up into the daylight.
  { s: 4288, h: 5, up: 62, down: 20, side: 1 },
  { s: 6056, h: 23, up: 190, down: 9 },
];

/** The gap you jump over where the mine throws you out: how deep the floor falls away under you, and
 * the long slope at its far side, so whoever falls in can ride out again. Asked 2026-12-28: "the exit
 * of the mine u jump out. Over large gap". */
export const GAP = { from: 6058, to: 6282, deep: 11, out: 80 };
/** The round mouth of the mine over it: a tunnel of plates, `lift` its middle over the floor. */
export const EXIT = { from: 5986, radius: 52, lift: 14 };

/** How hard the way bends, evened out (one over metres; + bends to the left). */
const BEND = (() => {
  let list = YAWS.map(
    (_, i) => wrap(YAWS[(i + 4) % N] - YAWS[(i + N - 4) % N]) / (8 * CANYON_STEP),
  );
  for (let k = 0; k < 12; k++)
    list = list.map((v, i) => (list[(i + N - 1) % N] + 2 * v + list[(i + 1) % N]) / 4);
  return list;
})();
export const canyonBend = (s: number) => along(BEND, s);

/** How far into still water a place is: over 0 is under it, 1 is its middle. */
function pooled(s: number, off: number): number {
  let best = -1;
  for (const p of POOLS) {
    const ends = Math.min(s - p.from, p.to - s) / 30;
    if (ends < -1) continue;
    const across = 1 - ((off - p.off) / p.half) ** 2;
    const [x, z] = besideCanyon(s, off);
    best = Math.max(best, Math.min(ends, across, 1) + 0.9 * (drift(x * 0.05, z * 0.05) - 0.55));
  }
  return Math.max(-1, Math.min(1, best));
}
/** How deep the water is at a place (m), 0 on dry ground. */
export function canyonWater(x: number, z: number): number {
  if (!inLand(x, z)) return 0;
  const { s, off } = onCanyon(x, z);
  if (inCave(s) < 60 || Math.abs(off) > canyonHalf(s)) return 0;
  return Math.max(0, WATER - bed(s, off));
}

/** The dirt you race on: a trough of sand, banked up along both walls and higher round the outside
 * of a bend, so you ride up it and tilt. */
function bed(at: number, side: number): number {
  const s = roundCanyon(at);
  const w = canyonHalf(s);
  const off = Math.max(-w, Math.min(w, side));
  const [x, z] = besideCanyon(s, off);
  const u = Math.abs(off) / w;
  let h = 10 + 3.5 * Math.sin((s / CANYON_LENGTH) * Math.PI * 14) + 2.4 * drift(x * 0.03, z * 0.03);
  const deep = inCave(s);
  const flat = smooth(15, 75, deep);
  if (flat > 0) h = mix(h, WATER + 0.12 - 1.2 * Math.max(-0.6, pooled(s, off)), flat);
  // Leaning into the bend, as a racetrack does.
  const lean = Math.max(-0.2, Math.min(0.2, -30 * canyonBend(s)));
  const calm = 1 - 0.94 * smooth(HALL.from - 60, HALL.from, s) * smooth(HALL.to + 60, HALL.to, s);
  h += off * lean * (1 - 0.55 * flat) * calm;
  const round = inPassage(s);
  if (round > 0)
    h +=
      round *
      (TROUGH -
        Math.sqrt(
          TROUGH ** 2 - Math.min(side * PASSAGE_WALL.side > 0 ? 28.5 : 26, Math.abs(side)) ** 2,
        ) +
        2.2 * Math.sin((s - PASSAGE.from) * 0.05));
  h +=
    (1 - round) *
    (1 - yard(s, off)) *
    (8 + 5 * drift(s * 0.012, side < 0 ? 3 : 9)) *
    Math.max(0, (u - 0.42) / 0.58) ** 2;
  for (const p of SHELVES) {
    if (s < p.from || s > p.to + 8) continue;
    h +=
      p.high *
      smooth(p.from, p.from + 110, s) *
      smooth(p.to + 8, p.to, s) *
      smooth(0.26, 0.5, (off * p.side) / w);
  }
  for (const j of CANYON_JUMPS) {
    const d = apart(j.s, s);
    if (d < -j.up || d > j.down) continue;
    const on = j.side ? smooth(2, 9, off * j.side) : 1;
    h += j.h * on * (d < 0 ? ((d + j.up) / j.up) ** 1.6 : 1 - smooth(0, j.down, d));
  }
  h -= GAP.deep * smooth(GAP.from, GAP.from + 10, s) * smooth(GAP.to, GAP.to - GAP.out, s);
  return h;
}

/** Where people live in the canyon, in yards cut into its walls (lib/art/space-canyon-town.ts). Asked
 * 2026-12-28: "dark metal domes with terraces in some part of the canyon, like a zone of
 * inhabitation". Clear of the bridge between its two parts and of the shelf across from the second. */
export const TOWN: { side: Side; from: number; to: number }[] = [
  { side: 1, from: 1125, to: 1285 },
  { side: -1, from: 1125, to: 1285 },
  // Homes, then the communists' factories and launch stand (space-canyon-commune.ts).
  { side: 1, from: 1398, to: 1752 },
  { side: -1, from: 1690, to: 1880 },
];
/** The yard of the furnaces, where the old mine throws you out (space-canyon-pipes.ts). */
export const FURNACES: { side: Side; from: number; to: number } = { side: 1, from: 6230, to: 6362 };
/** Metres a yard of the town goes into the wall. */
const YARD = 46;

/** Room cut into the wall for what stands there (m): the mine's shack, the round houses, the town. */
const nook = (s: number, side: Side) =>
  Math.max(
    ...[...TOWN, FURNACES].map((t) =>
      t.side === side
        ? YARD * smooth(t.from - 25, t.from + 10, s) * smooth(t.to + 25, t.to - 10, s)
        : 0,
    ),
    26 * yard(s, side),
    // Daylight round the abandoned passage, so there is something to see through its windows.
    34 *
      smooth(PASSAGE.from - 40, PASSAGE.from + 10, s) *
      smooth(PASSAGE.to + 40, PASSAGE.to - 10, s),
    24 * smooth(ROUNDS[0] - 80, ROUNDS[0] - 30, s) * smooth(CAVE.from + 4, CAVE.from - 14, s),
  );
/** How far from the middle a wall starts out of its scree, and where its top begins. */
export function wallFoot(at: number, side: Side): [number, number] {
  const s = roundCanyon(at);
  const w = canyonHalf(s);
  // Inside a tight bend there is less room, so the wall stands steeper.
  const room = Math.min(1, (canyonReach(s, side) - w - 8) / (SCREE + CLIFF));
  const more = nook(s, side);
  return [w + SCREE * room + more, w + (SCREE + CLIFF) * room + more];
}

/** Metres the ramp takes from the passage's end up to the canyon's floor, and how high it goes. */
const RAMP = { long: 135, high: 32 };
/** How far a place is off the ramp's sides (0 is on it), or null away from the passage. */
function besideRamp(s: number, off: number, z: number): number | null {
  if (Math.abs(apart(s, MOUTH_S)) > 160 || Math.sign(off) !== MOUTH_SIDE) return null;
  return Math.max(0, Math.abs(z - MOUTH.z) - CLIFF_GAP.half) / 45;
}
/** The most a place may rise where you ride in from the passage; endless anywhere else. */
function wayIn(s: number, off: number, [x, z]: [number, number]): number {
  const beside = besideRamp(s, off, z);
  if (beside === null) return Number.POSITIVE_INFINITY;
  return (RAMP.high * (MOUTH.x - x)) / RAMP.long + 60 * beside ** 2;
}
/** How rough the open ground beside the way may be drawn: not at all on the ramp. */
export const roughAt = (s: number, off: number): number =>
  Math.min(1, besideRamp(s, off, besideCanyon(s, off)[1]) ?? 1);

/** How much higher a yard of the town lies than the bank before it, so that you see its market from
 * the way. */
const townRise = (s: number, side: Side) =>
  12 *
  Math.max(
    0,
    ...TOWN.map((t) =>
      t.side === side ? smooth(t.from - 40, t.from, s) * smooth(t.to + 40, t.to, s) : 0,
    ),
  );

/** The land's height `off` metres to the side of the loop at `s`: dirt, scree, a wall with one
 * ledge along it, and the top. */
export const canyonProfile = (s: number, off: number): number =>
  Math.min(rise(s, off), wayIn(s, off, besideCanyon(s, off)));

function rise(s: number, off: number): number {
  const side: Side = off < 0 ? -1 : 1;
  const d = Math.abs(off);
  const w = canyonHalf(s);
  const far = canyonReach(s, side);
  const H = wallHigh(s, side);
  const rock = smooth(6, 50, H);
  const met = along(REACH[side].met, s);
  const [a, b] = wallFoot(s, side);
  const floor = bed(s, off);
  if (d <= w) return floor;
  const scree =
    FOOT *
    (1 - 0.85 * yard(s, off)) *
    Math.min(1, (d - w) / (a - w)) ** (1.6 + 2.4 * (nook(roundCanyon(s), side) / 26));
  let h = floor + scree * rock + townRise(s, side) * smooth(0, 28, d - w);
  if (d > a) {
    const u = Math.min(1, (d - a) / (b - a));
    // Two leaps, and between them the ledge.
    const up =
      u < 0.36
        ? 0.46 * (u / 0.36)
        : u < 0.62
          ? 0.46 + 0.05 * ((u - 0.36) / 0.26)
          : 0.51 + 0.49 * ((u - 0.62) / 0.38);
    h += Math.max(0, H - FOOT) * up * rock;
  }
  if (d > b) {
    const u = Math.min(1, (d - b) / Math.max(1, far - b));
    const table = mix(h, TABLE, smooth(0.1, 1, u));
    const away = mix(h, -26, u < 0.25 ? 0.12 * (u / 0.25) : 0.12 + 0.88 * smooth(0.25, 1, u));
    h = mix(away, table, met);
  }
  return h;
}

/* ── The cave and the arches ───────────────────────────────── */

/** Half the width of the cave where its vault goes down into the scree. */
export const caveHalf = (s: number) => canyonHalf(s) + SCREE * 0.72;
/** The height of the cave's roof over a place, or of the floor where it comes down. */
export function caveRoof(s: number, off: number): number {
  const u = Math.min(1, Math.abs(off) / caveHalf(s));
  const at = roundCanyon(s);
  const hall = smooth(HALL.from - 60, HALL.from + 60, at) * smooth(HALL.to + 60, HALL.to - 60, at);
  // High enough at its far end for the round mouth.
  const mouth = 26 * smooth(EXIT.from - 50, EXIT.from, at);
  const rise = CAVE.rise + 17 * smooth(60, 220, inCave(s)) + 9 * hall + mouth;
  return bed(s, 0) + rise * Math.sqrt(1 - u ** 2.4);
}
/** The height of the abandoned passage's vault over a place, or null where it does not reach. */
export function passageRoof(at: number, off: number): number | null {
  const s = roundCanyon(at);
  if (s < PASSAGE.from || s > PASSAGE.to || Math.abs(off) >= PASSAGE.radius) return null;
  return bed(s, 0) + PASSAGE.lift + Math.sqrt(PASSAGE.radius ** 2 - off ** 2);
}

/** The land over the cave. */
export const caveTop = (s: number) => bed(s, 0) + Math.min(wallHigh(s, 1), wallHigh(s, -1)) * 0.92;

/** The bright stream that winds through the cave: how far beside the loop's middle it runs. */
export const STREAM = { from: CAVE.from + 24, to: 4605, half: 5.4 };
export const streamAt = (s: number) => {
  const at = roundCanyon(s) - CAVE.from;
  const free = 17 * Math.sin(at * 0.0235) + 5 * Math.sin(at * 0.061 + 1);
  // Down the middle of its own tunnel while the wall stands beside it.
  const wall = smooth(48, 112, at) * smooth(300, 238, at);
  return mix(free, -26 + 4 * Math.sin(at * 0.05), wall);
};
/** Metres from the stream's bank: under 0 is in it. It draws in to nothing at its two ends. */
export function streamShore(s: number, off: number): number {
  const at = roundCanyon(s);
  const ends = Math.min(at - STREAM.from, STREAM.to - at);
  if (ends < 0) return 60;
  return Math.min(60, Math.abs(off - streamAt(at)) - STREAM.half * smooth(0, 50, ends));
}

/** The square of ground it all lies in. */
export const CANYON_LAND = (() => {
  const xs = CANYON_COURSE.map((p) => p[0]);
  const zs = CANYON_COURSE.map((p) => p[1]);
  const m = 62 + SCREE + CLIFF + OUT;
  return {
    x0: Math.min(...xs) - m,
    // Never through the passage, which is the cliff city's own.
    x1: MOUTH.x,
    z0: Math.min(...zs) - m,
    z1: Math.max(...zs) + m,
  };
})();

const inLand = (x: number, z: number) => {
  const l = CANYON_LAND;
  return x > l.x0 && x < l.x1 && z > l.z0 && z < l.z1;
};

/** The land's height at a point, or null where the canyon's rock does not reach. */
export function canyonFloor(x: number, z: number): number | null {
  if (!inLand(x, z)) return null;
  const { s, off } = onCanyon(x, z);
  if (Math.abs(off) > canyonReach(s, off < 0 ? -1 : 1) + 12) return null;
  return Math.max(0, Math.min(rise(s, off), wayIn(s, off, [x, z])));
}

/** A racer may ride this far up the scree. */
export const canyonEdge = (s: number) => mix(canyonHalf(s) + SCREE * 0.5, PITS.edge, besidePits(s));
/** 0 to 1: how much the pits hold you off. They turn you a good way before the first ramp. */
const besidePits = (s: number) => {
  const at = fromStart(s);
  return smooth(PITS.from - 60, PITS.from - 6, at) * smooth(PITS.to + 24, PITS.to + 12, at);
};
/** Higher than this over the ground a ship is over all that stands in the pits (m). */
const PITS_HIGH = 45;
/** Where a ship in the canyon that flies into the pits is turned back to, or null: it goes round the
 * stations as it goes along a wall. Heights from the desert floor. */
export function outOfPits([x, y, z]: Spot3): Spot3 | null {
  if (!inLand(x, z)) return null;
  const { s, off } = onCanyon(x, z);
  const d = Math.abs(off);
  // A little inside it, since the way bends.
  const most = canyonEdge(s) - 1;
  if (besidePits(s) <= 0 || d <= most || d > PITS_WIDE) return null;
  if (y > canyonProfile(s, off) + PITS_HIGH) return null;
  const [px, pz] = besideCanyon(s, Math.sign(off) * most);
  return [px, y, pz];
}

/** Where to be beside the middle to pass everything that stands in it (off, as onCanyon counts),
 * for somebody who would like to be at `off`. */
export function canyonLine(s: number, off: number): number {
  const at = roundCanyon(s);
  let out = off;
  const near = SPLITS.map((p) => ({ p, away: Math.max(p.from - at, at - p.to) }))
    .filter((n) => n.away < 150)
    // The nearest has the last word, or the next one would lead you into it.
    .sort((a, b) => b.away - a.away);
  for (const { p, away } of near) {
    const k = smooth(150, 40, away);
    const side = off >= p.off ? 1 : -1;
    const clear = p.off + side * (p.half + 15);
    // Already wide enough of it: stay there.
    if (side * (out - clear) < 0) out = mix(out, clear, k);
  }
  return out;
}

/** Where the rock lets somebody `r` wide be, and the way it pushes; null when it does not touch. */
export function canyonHold(
  x: number,
  z: number,
  r: number,
): { x: number; z: number; nx: number; nz: number; soft?: boolean } | null {
  const { s, off } = onCanyon(x, z);
  for (const p of SPLITS) {
    const ds = s - Math.max(p.from, Math.min(p.to, s));
    const d = Math.hypot(ds, off - p.off);
    const near = p.half + r;
    if (d >= near) continue;
    const [us, uo] = d > 0.01 ? [ds / d, (off - p.off) / d] : [-1, 0];
    const { yaw } = canyonAt(s);
    const [nx, nz] = [
      us * Math.sin(yaw) + uo * Math.cos(yaw),
      us * Math.cos(yaw) - uo * Math.sin(yaw),
    ];
    return { x: x + nx * (near - d), z: z + nz * (near - d), nx, nz };
  }
  const soft = s > PASSAGE.from && s < PASSAGE.to;
  const most = soft ? passageFree(off) : canyonEdge(s) - r;
  if (Math.abs(off) <= most) return null;
  const side = off < 0 ? -1 : 1;
  const [px, pz] = besideCanyon(s, side * most);
  const { yaw } = canyonAt(s);
  // High on the outside of a bend you are meant to be: the rock only turns you.
  const rideable = -side * canyonBend(s) > 0.0018;
  return {
    x: px,
    z: pz,
    nx: -side * Math.cos(yaw),
    nz: side * Math.sin(yaw),
    soft: soft || rideable,
  };
}

/**
 * The canyon's walls for whoever roams Mars (docs/specs/drive-free-roam.md): closed to any height,
 * from inside and from outside, so the one way in is the passage under the capsule wall, where they
 * run out to nothing. Where somebody `r` wide ends up.
 */
export function canyonBar(x: number, z: number, r: number): [number, number] {
  if (!inLand(x, z)) return [x, z];
  const { s, off } = onCanyon(x, z);
  const side: Side = off < 0 ? -1 : 1;
  const d = Math.abs(off);
  if (d > canyonReach(s, side)) return [x, z];
  const crest = Math.min(canyonReach(s, side), wallFoot(s, side)[1]);
  const mid = (canyonEdge(s) + crest) / 2;
  const k = smooth(8, 40, wallHigh(s, side));
  const inside = d < mid;
  const to = mix(mid, inside ? canyonEdge(s) - r : crest + r, k);
  if (inside ? d > to : d < to) return besideCanyon(s, side * to);
  const pillar = inside && d < canyonEdge(s) - r ? canyonHold(x, z, r) : null;
  return pillar ? [pillar.x, pillar.z] : [x, z];
}

/** Whether a place is down between the canyon's walls. */
export const inCanyon = (x: number, z: number): boolean => {
  if (!inLand(x, z)) return false;
  const { s, off } = onCanyon(x, z);
  return Math.abs(off) <= canyonEdge(s);
};

/** The rock over your head in the cave, from the desert floor up; endless under the open sky. */
export function canyonRoof(x: number, z: number): number {
  if (!inLand(x, z)) return Number.POSITIVE_INFINITY;
  const { s, off } = onCanyon(x, z);
  const passage = passageRoof(s, off);
  if (passage !== null) return passage;
  if (inCave(s) <= 0 || Math.abs(off) > caveHalf(s)) return Number.POSITIVE_INFINITY;
  return caveRoof(s, off);
}

/**
 * Keeps a ship or the camera `clear` metres out of the rock: up off the floor and the tops, but
 * sideways off a wall, so flying into one never lifts you over it. Heights from the desert floor.
 */
export function outOfCanyon([x, y, z]: Spot3, clear: number): Spot3 | null {
  const land = canyonFloor(x, z);
  if (land === null) return null;
  const at = onCanyon(x, z);
  const passage = passageRoof(at.s, at.off);
  if (inCave(at.s) > 0 || passage !== null) {
    const [under, over] =
      passage === null ? [caveRoof(at.s, at.off), caveTop(at.s)] : [passage, passage + 4];
    // In the rock between the cave and the tableland: out by the nearer way.
    if (y > under - clear && y < over + clear && y > land)
      return [x, y > (under + over) / 2 ? over + clear : Math.max(land + clear, under - clear), z];
  }
  if (y >= land + clear) return null;
  if (land + clear - y < 14) return [x, land + clear, z];
  const { s, off } = at;
  const side = off < 0 ? -1 : 1;
  const d = Math.abs(off);
  const w = canyonHalf(s);
  const crest = Math.min(canyonReach(s, side), wallFoot(s, side)[1]);
  // In from outside the ridge, up is the only way that is surely free.
  if (d > crest + 40 || y < canyonProfile(s, side * w) + clear) return [x, land + clear, z];
  let [a, b] = [w, Math.min(d, crest)];
  for (let i = 0; i < 12; i++) {
    const mid = (a + b) / 2;
    if (canyonProfile(s, side * mid) + clear < y) a = mid;
    else b = mid;
  }
  const [px, pz] = besideCanyon(s, side * a);
  return [px, y, pz];
}

/* ── The gates ─────────────────────────────────────────────── */

export interface CanyonGate {
  x: number;
  z: number;
  yaw: number;
  s: number;
  half: number;
}
export const CANYON_GATE_LIST: CanyonGate[] = Array.from({ length: CANYON_GATES }, (_, i) => {
  const s = gateS(i);
  return { ...canyonAt(s), s, half: Math.min(52, canyonEdge(s) + 4) };
});

/* ── The bridges ───────────────────────────────────────────── */

/** How far a wall's face is from the middle at a height over the dirt. */
export function faceAt(s: number, side: Side, y: number): number {
  const w = canyonHalf(s);
  let [a, b] = [w, Math.min(canyonReach(s, side), wallFoot(s, side)[1])];
  const base = canyonProfile(s, 0);
  for (let i = 0; i < 14; i++) {
    const mid = (a + b) / 2;
    if (canyonProfile(s, side * mid) < base + y) a = mid;
    else b = mid;
  }
  return a;
}

/** The two ends of a bridge, in on the rock: right (-1), then left (1). */
export function bridgeFeet(b: CanyonBridge): [Spot3, Spot3] {
  const foot = (side: Side): Spot3 => {
    const s = b.s + (side * b.skew) / 2;
    const y = side < 0 ? b.right : b.left;
    const [x, z] = besideCanyon(s, side * (faceAt(s, side, y) + 7));
    return [x, canyonProfile(s, 0) + y, z];
  };
  return [foot(-1), foot(1)];
}

const FEET = new Map(CANYON_BRIDGES.map((b) => [b, bridgeFeet(b)]));
/** A place on a bridge's deck, `u` of the way over (0 right, 1 left). */
export function deckAt(b: CanyonBridge, u: number): Spot3 {
  const [p, q] = FEET.get(b) as [Spot3, Spot3];
  return [mix(p[0], q[0], u), mix(p[1], q[1], u) + b.bow * 4 * u * (1 - u), mix(p[2], q[2], u)];
}

/** Half the width of a bridge's deck. */
export const DECK: Record<BridgeKind, number> = { rope: 1.7, stone: 4.2, scrap: 2.2 };

/** The bridges as balls along their decks, for the ships that fly there. */
export const canyonSolids = (ground: number): MarsSolid[] =>
  CANYON_BRIDGES.flatMap((b) =>
    Array.from({ length: 13 }, (_, i): MarsSolid => {
      const [x, y, z] = deckAt(b, (i + 0.5) / 13);
      return { kind: 'ball', pos: [x, ground + y, z], r: 4, tag: 'canyon-bridge' };
    }),
  );

/** What stands there, for levelling the desert under it: middles and how wide. */
export const canyonFeet = (): [number, number, number][] =>
  CANYON_COURSE.filter((_, i) => i % 12 === 0).map(([x, z]) => [x, z, 190]);

/* ── Who came to watch ─────────────────────────────────────── */

/** Wooden stands hung on the walls, low enough to see their faces: where along the way, and which
 * wall. */
export interface Stand {
  s: number;
  side: Side;
  /** Its floor over the dirt, and half its length along the wall. */
  y: number;
  half: number;
}
export const STANDS: Stand[] = (
  [
    { s: CANYON_START - 26, side: 1, y: 12, half: 16 },
    { s: CANYON_START - 22, side: -1, y: 13, half: 18 },
    { s: CANYON_START + 40, side: 1, y: 15, half: 9 },
    { s: 454, side: -1, y: 12, half: 7 },
    { s: 818, side: 1, y: 15, half: 8 },
    { s: 1424, side: -1, y: 18, half: 9 },
    { s: 2091, side: -1, y: 15, half: 7 },
    { s: 2966, side: 1, y: 18, half: 8 },
    { s: 3420, side: 1, y: 15, half: 9 },
    { s: 6207, side: -1, y: 15, half: 9 },
    { s: 7436, side: -1, y: 12, half: 7 },
  ] as Stand[]
).filter((s) => wallHigh(s.s, s.side) > 60 && inCave(s.s) < -30);

/** Metres a stand sticks out of the wall's face. */
export const STAND_OUT = 5;

/** Where on a stand: `u` along it (-1 to 1), `out` from the rock (0) to its rail (1). */
export function standAt(p: Stand, u: number, out: number): Spot3 {
  const s = p.s + u * p.half;
  // Straight along the wall: it hangs from its middle's face.
  const c = canyonAt(p.s);
  const off = p.side * (faceAt(p.s, p.side, p.y) + 1 - out * STAND_OUT);
  const run = s - p.s;
  return [
    c.x + Math.cos(c.yaw) * off + Math.sin(c.yaw) * run,
    canyonProfile(p.s, 0) + p.y,
    c.z - Math.sin(c.yaw) * off + Math.cos(c.yaw) * run,
  ];
}

export type Mood = 'guard' | 'cheer' | 'lean' | 'wave' | 'walk' | 'push';
export interface Watcher {
  at: Spot3;
  /** The way they look. */
  yaw: number;
  mood: Mood;
  /** Whether they carry their rifle: nobody does by the friendly start. */
  armed: boolean;
  /** Which of the looks they wear, 0 to 1, and where in their own beat they are. */
  look: number;
  beat: number;
  gate?: number;
}

/** Who has a place of their own here, up close: the people of components/canyon/cast.ts and the three
 * heavy pirates (components/pirates/recruits.ts). */
export interface Post {
  who: string;
  /** What they are: a guard with a rifle, one who starts the race, somebody of the place. */
  part: 'guard' | 'start' | 'folk';
  at: Spot3;
  yaw: number;
  /** Also on a phone, where there is room for few. */
  phone: boolean;
}

/** On the ground beside the way, looking across it and `up` the way racers come from (0 to 1). */
function beSide(who: string, s: number, off: number, phone: boolean, part: Post['part'] = 'folk') {
  const c = canyonAt(s);
  const [x, z] = besideCanyon(s, off);
  const across = c.yaw - (Math.sign(off) * Math.PI) / 2;
  return {
    who,
    part,
    at: [x, canyonProfile(s, off), z] as Spot3,
    yaw: across - Math.sign(off) * (part === 'start' ? 1.2 : 0.55),
    phone,
  };
}

/** The crate the starter stands on, beside the way just past the line (m). */
export const STARTER = { s: CANYON_START + 13, off: 33, high: 4.4, half: 2.2 };

export const POSTS: Post[] = [
  ...(
    [
      [2, 'bragg', false],
      [3, 'fathom', false],
      [7, 'splint', true],
    ] as const
  ).map(([gate, who, phone]): Post => {
    const b = CANYON_BRIDGES.find((q) => q.gate === gate) as CanyonBridge;
    const c = canyonAt(b.s);
    const [x, y, z] = deckAt(b, 0.5);
    const e = DECK[b.kind] * 0.55;
    return {
      who,
      part: 'guard',
      at: [x - Math.sin(c.yaw) * e, y, z - Math.cos(c.yaw) * e],
      yaw: c.yaw + Math.PI,
      phone,
    };
  }),
  (() => {
    const p = beSide('semaphore', STARTER.s, STARTER.off, true, 'start');
    p.at[1] += STARTER.high;
    return p;
  })(),
  beSide('halo', SHACK.s - 26, canyonHalf(SHACK.s) - 14, true),
  beSide('ingot', SHACK.s + 34, canyonHalf(SHACK.s) - 12, false),
  // The old mine: along both walls, clear of the rails.
  ...(
    [
      ['cinder', 34, 1, true],
      ['bucket', 74, -1, false],
      ['hardhat', 112, 1, false],
      ['canary', 156, -1, true],
      ['lamp', 198, 1, false],
      ['candle', 240, -1, false],
      ['box', 282, 1, false],
    ] as const
  ).map(([who, d, side, phone]) => {
    const s = CAVE.from + 22 + d;
    return beSide(who, s, side * (canyonHalf(s) - 3), phone);
  }),
  // The steam robots: further in, each on a beat of his own (lib/art/stoker-beat.ts), where the
  // floor is even for their thin legs.
  ...(
    [
      [245, -1, true],
      [485, -1, false],
      [1065, -1, false],
    ] as const
  ).map(([d, side, phone]) => {
    const s = CAVE.from + d;
    return beSide('stoker', s, side * (canyonHalf(s) - 9), phone);
  }),
];

/** Everybody on the bridges and the stands. On the bridges most stand guard with their rifles; the
 * stands cheer. All look up the way, at whoever comes. */
export const WATCHERS: Watcher[] = (() => {
  const out: Watcher[] = [];
  let k = 0;
  const r = () => hash(++k, 5);
  for (const b of CANYON_BRIDGES) {
    const c = canyonAt(b.s);
    const n = b.kind === 'stone' ? 8 : 7;
    for (let i = 0; i < n; i++) {
      const u = 0.2 + (0.6 * (i + 0.5 + (r() - 0.5) * 0.6)) / n;
      const [x, y, z] = deckAt(b, u);
      const e = DECK[b.kind] * 0.55;
      const guard = i % 2 === 0 || r() < 0.3;
      const at: Spot3 = [x - Math.sin(c.yaw) * e, y, z - Math.cos(c.yaw) * e];
      // One of the three heavy ones has the middle of this bridge to himself.
      const taken = POSTS.some((p) => Math.hypot(p.at[0] - at[0], p.at[2] - at[2]) < 3);
      const one: Watcher = {
        at,
        yaw: c.yaw + Math.PI + (r() - 0.5) * 0.7,
        mood: guard ? 'guard' : r() < 0.6 ? 'cheer' : 'lean',
        armed: true,
        look: r(),
        beat: r(),
        gate: b.gate,
      };
      if (!taken) out.push(one);
    }
  }
  for (const p of STANDS) {
    const c = canyonAt(p.s);
    // To the track, and a little up it.
    const face = c.yaw - (p.side * Math.PI) / 2 - p.side * 0.5;
    const n = Math.round(p.half * 0.95);
    // At the start they are all friends: no rifles there.
    const kind = Math.abs(apart(p.s, CANYON_START + 90)) < 420;
    for (let i = 0; i < n; i++) {
      const u = -0.9 + (1.8 * (i + 0.5 + (r() - 0.5) * 0.5)) / n;
      const row = i % 3 === 1 ? 0.45 : 0.82;
      const roll = r();
      out.push({
        at: standAt(p, u, row),
        yaw: face + (r() - 0.5) * 0.6,
        mood:
          roll < 0.42 ? 'cheer' : roll < 0.66 ? 'wave' : roll < 0.84 && !kind ? 'guard' : 'lean',
        armed: !kind,
        look: r(),
        beat: r(),
      });
    }
  }
  return out;
})();
