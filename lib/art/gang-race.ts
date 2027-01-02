/**
 * The bikers' own race (docs/specs/drive-story-rebels.md): out of the Rebel town, by the gas station,
 * past the lizard men's fire, once round a crocodile's small lake, and home. Pure: the line, who rides
 * where on it, and who is first. It is a ride among friends: whoever is behind is waited for a little.
 */

import type { BikeId } from './bikes';
import { type BikeFeel, bikeOf } from './bikes';
import type { Vec2 } from './lizard-ride';
import { throughRing } from './race-wrecks';
import type { Tune } from './rebel-shop';

/** The lake: its middle, how wide the water is, and how far out the line goes round it (m). */
export const POND = { x: 75, z: 2925, r: 48, round: 84 } as const;
const roundPond = (deg: number): Vec2 => [
  POND.x + POND.round * Math.sin((deg * Math.PI) / 180),
  POND.z + POND.round * Math.cos((deg * Math.PI) / 180),
];
/** The line, as they would draw it on a table with a wet finger. */
const DRAWN: Vec2[] = [
  [372, 3581],
  [312, 3596],
  [120, 3562],
  [-150, 3480],
  [-430, 3405],
  // On the old road, with the station to the right.
  [-700, 3342],
  [-960, 3272],
  [-1180, 3213],
  [-1322, 3155],
  [-1378, 3040],
  [-1330, 2900],
  [-1190, 2780],
  [-960, 2712],
  // Close by the lizard men's fire.
  [-770, 2700],
  [-630, 2712],
  [-470, 2752],
  [-270, 2806],
  [-80, 2832],
  ...[180, 135, 90, 45, 0, -45, -90, -135, -180, -225, -262].map(roundPond),
  [172, 3060],
  [196, 3180],
  [214, 3330],
  [262, 3470],
  [372, 3581],
];
const EVERY = 4;
export interface Spot {
  at: Vec2;
  /** The way it goes there, and how sharply it bends (radians a metre, + to the left). */
  yaw: number;
  bend: number;
}
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** A smooth line through all of them, a spot every few metres. */
function line(): Spot[] {
  const pts: Vec2[] = [];
  const n = DRAWN.length;
  for (let i = 0; i < n - 1; i++) {
    const p = [DRAWN[Math.max(0, i - 1)], DRAWN[i], DRAWN[i + 1], DRAWN[Math.min(n - 1, i + 2)]];
    for (let k = 0; k < 40; k++) {
      const u = k / 40;
      const w = [
        -0.5 * u ** 3 + u ** 2 - 0.5 * u,
        1.5 * u ** 3 - 2.5 * u ** 2 + 1,
        -1.5 * u ** 3 + 2 * u ** 2 + 0.5 * u,
        0.5 * u ** 3 - 0.5 * u ** 2,
      ];
      pts.push([0, 1].map((c) => w.reduce((s, v, j) => s + v * p[j][c], 0)) as Vec2);
    }
  }
  pts.push(DRAWN[n - 1]);
  // A hand does not turn sharply.
  for (let k = 0; k < 60; k++)
    for (let i = 1; i < pts.length - 1; i++)
      pts[i] = [0, 1].map((c) => (pts[i - 1][c] + 2 * pts[i][c] + pts[i + 1][c]) / 4) as Vec2;
  const at: Vec2[] = [pts[0]];
  let over = 0;
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1], pts[i]];
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    let d = EVERY - over;
    for (; d <= long; d += EVERY)
      at.push([a[0] + ((b[0] - a[0]) * d) / long, a[1] + ((b[1] - a[1]) * d) / long]);
    over = long - (d - EVERY);
  }
  const yaws = at.map((_, i) => {
    const [a, b] = [at[Math.max(0, i - 1)], at[Math.min(at.length - 1, i + 1)]];
    return Math.atan2(b[0] - a[0], b[1] - a[1]);
  });
  return at.map((p, i) => ({
    at: p,
    yaw: yaws[i],
    bend: wrap(yaws[Math.min(at.length - 1, i + 3)] - yaws[Math.max(0, i - 3)]) / (6 * EVERY),
  }));
}
export const LINE = line();
export const LONG = (LINE.length - 1) * EVERY;
/** The line `s` metres along, `off` to the left of it. */
export function onLine(s: number, off = 0): Spot {
  const k = clamp(s / EVERY, 0, LINE.length - 1);
  const i = Math.min(LINE.length - 2, Math.floor(k));
  const [a, b, u] = [LINE[i], LINE[i + 1], k - i];
  const yaw = a.yaw + wrap(b.yaw - a.yaw) * u;
  return {
    at: [
      a.at[0] + (b.at[0] - a.at[0]) * u + Math.cos(yaw) * off,
      a.at[1] + (b.at[1] - a.at[1]) * u - Math.sin(yaw) * off,
    ],
    yaw,
    bend: a.bend + (b.bend - a.bend) * u,
  };
}
/** What they call out as you come by: how far along it is. */
const nearest = ([x, z]: Vec2, to = LONG) => {
  let [best, at] = [Number.POSITIVE_INFINITY, 0];
  LINE.forEach((p, i) => {
    const d = Math.hypot(p.at[0] - x, p.at[1] - z);
    if (i * EVERY <= to && d < best) [best, at] = [d, i * EVERY];
  });
  return at;
};
export const MARKS = [
  { id: 'station', name: 'The Red Lamp Station', s: nearest([-1223, 3202]) },
  { id: 'camp', name: 'The lizard men’s fire', s: nearest([-640, 2711]) },
  { id: 'lake', name: 'The crocodile’s lake', s: nearest(roundPond(180), LONG - 1200) },
  { id: 'home', name: 'Home', s: LONG },
] as const;

/* ── Who rides ─────────────────────────────────────────────── */

export type RivalId = 'hammer' | 'leader' | 'bulldog' | 'bell';
export const RIVALS: {
  id: RivalId;
  name: string;
  bike: BikeId;
  /** How fast on the straight (m/s), and how hard he takes a bend (m/s²). */
  pace: number;
  bends: number;
  /** Where he waits before the start: back from the line and left of the middle (m). */
  grid: [back: number, off: number];
}[] = [
  { id: 'hammer', name: 'Hammer', bike: 'chopper', pace: 47, bends: 19, grid: [5, -3.4] },
  { id: 'leader', name: 'The leader', bike: 'cruiser', pace: 45, bends: 24, grid: [5, 3.4] },
  { id: 'bulldog', name: 'Bulldog', bike: 'bobber', pace: 43, bends: 21, grid: [14, -5.6] },
  { id: 'bell', name: 'Bell', bike: 'bagger', pace: 44, bends: 27, grid: [14, 5.6] },
];
/** Where the front wheels would be, if they had wheels, and where you stand behind it. */
export const START_S = 70;
export const YOUR_GRID: [back: number, off: number] = [10, 0];
export const yourStart = () => {
  const { at, yaw } = onLine(START_S - YOUR_GRID[0], YOUR_GRID[1]);
  return { at, yaw };
};

/** Your bike as the mechanic has left it. */
export function tuned(tune: Tune): BikeFeel {
  const f = bikeOf('vintage').feel;
  return tune === 'fast'
    ? { ...f, cruise: 47, boost: { ...f.boost, speed: 90, time: 3 } }
    : { ...f, cruise: 44, turn: 1.12, grip: 4.8 };
}

export interface Rider {
  id: RivalId | 'you';
  /** How far along the line (m), and left of it. */
  s: number;
  off: number;
  speed: number;
  /** When he came home (s after the start), or not yet. */
  home: number | null;
}
export interface GangRace {
  t: number;
  /** Counts down to the start: 3, 2, 1, and 0 is go. */
  count: number;
  you: Rider;
  rivals: Rider[];
  passed: number;
  place: number;
  over: boolean;
}
export type RaceEvent =
  | { type: 'count'; n: number }
  | { type: 'go' }
  | { type: 'mark'; id: string; name: string }
  | { type: 'place'; place: number }
  /** You rode through one of the broken iron rings: your boost is back. */
  | { type: 'ring' }
  | { type: 'home'; place: number };

/** From the first number to the start (s). */
export const COUNT = 3;
export const newRace = (few = false): GangRace => ({
  t: -COUNT,
  count: COUNT + 1,
  you: { id: 'you', s: START_S - YOUR_GRID[0], off: YOUR_GRID[1], speed: 0, home: null },
  rivals: RIVALS.slice(0, few ? 3 : 4).map(({ id, grid }) => ({
    id,
    s: START_S - grid[0],
    off: grid[1],
    speed: 0,
    home: null,
  })),
  passed: 0,
  place: 3,
  over: false,
});

/** How far off the line you may be and still be on your way (m). */
export const ASTRAY = 90;
/** Looked for only a little ahead of where you were: so nobody cuts a corner, or skips the lake. */
const [BACK, AHEAD] = [40, 60];
export function follow(s: number, [x, z]: Vec2): { s: number; far: number } {
  let [best, at] = [Number.POSITIVE_INFINITY, s];
  for (
    let i = Math.max(0, Math.floor((s - BACK) / EVERY));
    i <= Math.min(LINE.length - 1, Math.ceil((s + AHEAD) / EVERY));
    i++
  ) {
    const d = Math.hypot(LINE[i].at[0] - x, LINE[i].at[1] - z);
    if (d < best) [best, at] = [d, i * EVERY];
  }
  return { s: best < ASTRAY ? at : s, far: best };
}

const swerve = (i: number, s: number) =>
  5.5 * Math.sin(s * 0.0072 + i * 1.9) + 2.4 * Math.sin(s * 0.019 + i * 4.1);

function ride(race: GangRace, r: Rider, i: number, dt: number) {
  const him = RIVALS[i];
  const gap = r.s - race.you.s;
  // Far ahead he looks round for you, far behind he opens it up; at the end each rides his own race.
  const last = clamp((LONG - race.you.s) / 500, 0.5, 1);
  const waits = 1 - clamp((gap - 14 * i) / 210, -0.5, 0.24) * last;
  // A bend is seen before it is there.
  const bend = Math.max(...[10, 30, 50].map((d) => Math.abs(onLine(r.s + d).bend)));
  const want = Math.min(him.pace * waits, Math.sqrt(him.bends / Math.max(1e-4, bend)));
  r.speed += clamp(want - r.speed, -30 * dt, 17 * dt);
  r.s = Math.min(LONG, r.s + r.speed * dt);
  // On the grid they go straight; then each has his own way of riding, and none rides over you.
  const free = clamp((r.s - START_S - 20) / 120, 0, 1);
  let to = him.grid[1] * (1 - free) + swerve(i, r.s) * free;
  const { you } = race;
  if (Math.abs(gap) < 9 && Math.abs(to - you.off) < 3.2)
    to = you.off + 3.2 * (r.off >= you.off ? 1 : -1);
  for (const o of race.rivals)
    if (o !== r && Math.abs(o.s - r.s) < 7 && Math.abs(o.off - r.off) < 2.8)
      to += (r.off >= o.off ? 1 : -1) * 2;
  r.off += clamp(to - r.off, -7 * dt, 7 * dt);
}

/** One step; `at` is where your bike is, which rides by its own rules (bike-ride.ts). */
export function stepRace(race: GangRace, at: Vec2, dt: number): RaceEvent[] {
  if (race.over) return [];
  const out: RaceEvent[] = [];
  race.t += dt;
  const count = Math.max(0, Math.ceil(-race.t));
  if (count !== race.count) {
    race.count = count;
    out.push(count ? { type: 'count', n: count } : { type: 'go' });
  }
  if (race.t <= 0) return out;
  const { you } = race;
  const before = you.s;
  you.s = follow(you.s, at).s;
  you.speed = dt > 0 ? (you.s - before) / dt : 0;
  const mid = onLine(you.s);
  you.off = (at[0] - mid.at[0]) * Math.cos(mid.yaw) - (at[1] - mid.at[1]) * Math.sin(mid.yaw);
  if (throughRing(before, you.s, you.off)) out.push({ type: 'ring' });
  race.rivals.forEach((r, i) => {
    if (r.home !== null) return;
    ride(race, r, i, dt);
    if (r.s >= LONG) r.home = race.t;
  });
  const mark = MARKS[race.passed];
  if (mark && you.s >= mark.s && mark.id !== 'home') {
    race.passed++;
    out.push({ type: 'mark', id: mark.id, name: mark.name });
  }
  const place = 1 + race.rivals.filter((r) => r.home !== null || r.s > you.s).length;
  if (you.s >= LONG - EVERY) {
    you.home = race.t;
    race.over = true;
    race.place = place;
    out.push({ type: 'home', place });
  } else if (place !== race.place) {
    race.place = place;
    out.push({ type: 'place', place });
  }
  return out;
}

/** Where the line goes on from where you are: how far off, and to which side of your nose (radians, +
 * to the right). */
export function wayOn(race: GangRace, at: Vec2, yaw: number): { far: number; side: number } {
  const { at: to } = onLine(race.you.s + 45);
  const far = Math.hypot(to[0] - at[0], to[1] - at[1]);
  return { far, side: wrap(yaw - Math.atan2(to[0] - at[0], to[1] - at[1])) };
}
export const PLACES = ['', '1st', '2nd', '3rd', '4th', '5th'] as const;
