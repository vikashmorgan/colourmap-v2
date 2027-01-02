/**
 * The race round the Rebel camp (docs/specs/drive-camp-race.md): twice round the town, over a green river
 * and its lake, through glowing mushrooms and a field of magnetic sand. Pure: the line, who rides where
 * on it, and who is first. It is a ride among friends, as the bikers' own race is (gang-race.ts).
 */

import type { BikeFeel } from './bikes';
import { bikeOf } from './bikes';
import { type GangRace, type RaceEvent, RIVALS, type Rider } from './gang-race';
import type { Vec2 } from './lizard-ride';

export const LAPS = 2;
/** The line round the camp, as they would draw it on a table with a wet finger: closed. */
const DRAWN: Vec2[] = [
  [300, 3598],
  [215, 3592],
  [130, 3545],
  [80, 3460],
  // On the river.
  [55, 3350],
  [40, 3230],
  [60, 3110],
  [110, 3000],
  // Across the lake.
  [200, 2915],
  [310, 2880],
  // Among the mushrooms.
  [430, 2900],
  [540, 2945],
  // Over the magnetic sand.
  [640, 3010],
  [730, 3090],
  [800, 3185],
  [842, 3300],
  // Round behind the town.
  [858, 3430],
  [845, 3560],
  [805, 3670],
  [720, 3755],
  [600, 3790],
  [495, 3768],
  [428, 3712],
  [380, 3645],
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
const round = (i: number, n: number) => ((i % n) + n) % n;

/** A smooth closed line through all of them, a spot about every four metres. */
function line(): { spots: Spot[]; loop: number } {
  let pts: Vec2[] = [];
  const n = DRAWN.length;
  for (let i = 0; i < n; i++) {
    const p = [-1, 0, 1, 2].map((k) => DRAWN[round(i + k, n)]);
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
  // A hand does not turn sharply.
  for (let k = 0; k < 120; k++)
    pts = pts.map((p, i) => {
      const [a, b] = [pts[round(i - 1, pts.length)], pts[round(i + 1, pts.length)]];
      return [(a[0] + 2 * p[0] + b[0]) / 4, (a[1] + 2 * p[1] + b[1]) / 4];
    });
  const far = [0];
  for (let i = 1; i <= pts.length; i++) {
    const [a, b] = [pts[i - 1], pts[i % pts.length]];
    far.push(far[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  const loop = far[pts.length];
  const count = Math.round(loop / EVERY);
  const at: Vec2[] = [];
  let j = 0;
  for (let i = 0; i < count; i++) {
    const d = (i / count) * loop;
    while (far[j + 1] < d) j++;
    const u = (d - far[j]) / (far[j + 1] - far[j]);
    const [a, b] = [pts[j], pts[(j + 1) % pts.length]];
    at.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]);
  }
  const yaws = at.map((_, i) => {
    const [a, b] = [at[round(i - 1, count)], at[round(i + 1, count)]];
    return Math.atan2(b[0] - a[0], b[1] - a[1]);
  });
  const step = loop / count;
  return {
    loop,
    spots: at.map((p, i) => ({
      at: p,
      yaw: yaws[i],
      bend: wrap(yaws[round(i + 3, count)] - yaws[round(i - 3, count)]) / (6 * step),
    })),
  };
}
const MADE = line();
export const LINE = MADE.spots;
/** Once round (m). */
export const LOOP = MADE.loop;
const STEP = LOOP / LINE.length;
/** The arch: where it begins and where it ends. */
export const START_S = 40;
export const LONG = START_S + LAPS * LOOP;

/** The line `s` metres along, as often round as you like, `off` to the left of it. */
export function onLine(s: number, off = 0): Spot {
  const k = s / STEP;
  const i = Math.floor(k);
  const [a, b, u] = [LINE[round(i, LINE.length)], LINE[round(i + 1, LINE.length)], k - i];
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
/** Where on the loop a place is (m from its beginning). */
export function nearest([x, z]: Vec2): number {
  let [best, at] = [Number.POSITIVE_INFINITY, 0];
  LINE.forEach((p, i) => {
    const d = Math.hypot(p.at[0] - x, p.at[1] - z);
    if (d < best) [best, at] = [d, i * STEP];
  });
  return at;
}
/** The stretches of it. */
export const RIVER = { from: nearest([72, 3430]), to: nearest([165, 2942]) } as const;
export const GROVE = { from: nearest([410, 2893]), to: nearest([625, 2998]) } as const;
export const SANDS = { from: nearest([655, 3021]), to: nearest([822, 3236]) } as const;
/** What they call out as you come by, the first time round. */
export const MARKS = [
  { id: 'river', name: 'The green river', s: RIVER.from },
  { id: 'grove', name: 'The glowing mushrooms', s: GROVE.from },
  { id: 'sands', name: 'The magnetic sand', s: SANDS.from - 40 },
  { id: 'lap', name: 'Once more round', s: START_S + LOOP },
] as const;

/* ── Who rides ─────────────────────────────────────────────── */

export const YOUR_GRID: [back: number, off: number] = [10, 0];
export const yourStart = () => {
  const { at, yaw } = onLine(START_S - YOUR_GRID[0], YOUR_GRID[1]);
  return { at, yaw };
};
/** Your bike here. */
export function campBike(): BikeFeel {
  const f = bikeOf('vintage').feel;
  return { ...f, cruise: 46, turn: 1.12, grip: 4.8, boost: { ...f.boost, speed: 84, time: 2.6 } };
}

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
/** Looked for only a little ahead of where you were: so nobody cuts a corner. */
const [BACK, AHEAD] = [40, 60];
export function follow(s: number, [x, z]: Vec2): { s: number; far: number } {
  let [best, at] = [Number.POSITIVE_INFINITY, s];
  for (let i = Math.floor((s - BACK) / STEP); i <= Math.ceil((s + AHEAD) / STEP); i++) {
    const p = LINE[round(i, LINE.length)].at;
    const d = Math.hypot(p[0] - x, p[1] - z);
    if (d < best) [best, at] = [d, i * STEP];
  }
  return { s: best < ASTRAY ? at : s, far: best };
}

/** Between walls they keep to the middle. */
const narrow = (s: number) => {
  const d = round(s, LOOP);
  return d > SANDS.from - 50 && d < SANDS.to + 20 ? 0.6 : 1;
};
const swerve = (i: number, s: number) =>
  narrow(s) * (5 * Math.sin(s * 0.0072 + i * 1.9) + 2.2 * Math.sin(s * 0.019 + i * 4.1));

function ride(race: GangRace, r: Rider, i: number, dt: number) {
  const him = RIVALS[i];
  const gap = r.s - race.you.s;
  // Far ahead he looks round for you, far behind he opens it up; at the end each rides his own race.
  const last = clamp((LONG - race.you.s) / 500, 0.25, 1);
  const waits = 1 - clamp((gap - 14 * i) / 210, -0.26, 0.24) * last;
  // A bend is seen before it is there.
  const bend = Math.max(...[10, 30, 50].map((d) => Math.abs(onLine(r.s + d).bend)));
  const want = Math.min(him.pace * waits, Math.sqrt(him.bends / Math.max(1e-4, bend)));
  r.speed += clamp(want - r.speed, -30 * dt, 17 * dt);
  r.s = Math.min(LONG + 6 + 5 * i, r.s + r.speed * dt);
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
  race.rivals.forEach((r, i) => {
    ride(race, r, i, dt);
    if (r.home === null && r.s >= LONG) r.home = race.t;
  });
  const mark = MARKS[race.passed];
  if (mark && you.s >= mark.s) {
    race.passed++;
    out.push({ type: 'mark', id: mark.id, name: mark.name });
  }
  const place = 1 + race.rivals.filter((r) => r.home !== null || r.s > you.s).length;
  if (you.s >= LONG) {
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
