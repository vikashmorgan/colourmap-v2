/**
 * What stands on the way up to the radio tower (docs/specs/drive-radio-tower.md): the rocks you hide
 * behind, and the shacks where the Robot Mafia live. Pure: boxes a shot can hit, and spots somebody
 * can hide at. All in the fight's metres, up from the desert, from the middle of the mountain.
 *
 * Asked 2026-12-26: "you can take cover against rocks, either with your back against the wall … or
 * crouching and you shoot above … But they also hide", and "constructions there, like shacks, where
 * the enemies are hidden and attack you".
 */

import type { Vec2 } from './blade-duel';
import { pathAt } from './radio-tower';
import { GATE, keepAtTower, onTop, PATH_IN, SIZE, towerFloor } from './tower-fight';

export type V3 = [number, number, number];

/** The gangsters who took the mountain, and what you call each of them. Their names live only here. */
export const TRIBE = {
  all: 'the Robot Mafia',
  mask: 'The Mask',
  hat: 'The Hat',
  bell: 'The Floater',
  boxer: 'The Boxer',
  boss: 'The Boss',
  tommy: 'The Gunman',
};

/* ── Along the path ────────────────────────────────────────── */

const N = 400;
const LINE: { at: Vec2; s: number }[] = [];
for (let i = 0; i <= N; i++) {
  const p = pathAt(PATH_IN + (i / N) * (1 - PATH_IN));
  const at: Vec2 = [p.x / SIZE, p.z / SIZE];
  const last = LINE[i - 1];
  LINE.push({ at, s: last ? last.s + Math.hypot(at[0] - last.at[0], at[1] - last.at[1]) : 0 });
}
/** How long the path is, from where you come in to the gate. */
export const PATH_LONG = LINE[N].s;
/** Through the gate it goes on round the yard, to the foot of the stair. */
const STAIR_AT = GATE - 3.3;
(() => {
  const at = (a: number, r: number): Vec2 => [(Math.cos(a) * r) / SIZE, (Math.sin(a) * r) / SIZE];
  let way: Vec2[] = [LINE[N].at, at(GATE, 34), at(GATE - 0.05, 29)];
  for (let i = 1; i <= 20; i++) way.push(at(GATE - 0.05 - (i / 20) * 3.25, 27.5));
  way.push(at(STAIR_AT, 23));
  // Its corners cut round.
  for (let k = 0; k < 3; k++)
    way = way.flatMap((p, i): Vec2[] => {
      const q = way[i + 1];
      if (!q) return [p];
      const on = (u: number): Vec2 => [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u];
      return i === 0 ? [p, on(0.75)] : [on(0.25), on(0.75)];
    });
  for (const p of way.slice(1)) {
    const last = LINE[LINE.length - 1];
    LINE.push({ at: p, s: last.s + Math.hypot(p[0] - last.at[0], p[1] - last.at[1]) });
  }
})();
const LAST = LINE.length - 1;
/** All of it, to where the stair begins. */
export const WAY_LONG = LINE[LAST].s;

/** The way up from here, as a turn: 0 looks along +z, more turns toward +x. */
export function wayAt(s: number): number {
  const i = Math.max(
    1,
    LINE.findIndex((l) => l.s >= Math.min(WAY_LONG, Math.max(0.01, s))),
  );
  const [a, b] = [LINE[Math.max(0, i - 3)].at, LINE[Math.min(LAST, i + 3)].at];
  return Math.atan2(b[0] - a[0], b[1] - a[1]);
}

/** Ahead of a turn, and to the left of it: on the path the left is always the drop,
 * and in the yard the tower. */
export const ahead = (yaw: number): Vec2 => [Math.sin(yaw), Math.cos(yaw)];
export const leftOf = (yaw: number): Vec2 => [Math.cos(yaw), -Math.sin(yaw)];

/** `s` along the path and `out` to its outer side. */
export function onPath(s: number, out = 0): Vec2 {
  const c = Math.min(WAY_LONG, Math.max(0, s));
  const i = Math.max(
    1,
    LINE.findIndex((l) => l.s >= c),
  );
  const [a, b] = [LINE[i - 1], LINE[i]];
  const k = (c - a.s) / (b.s - a.s);
  const l = leftOf(wayAt(c));
  return [
    a.at[0] + (b.at[0] - a.at[0]) * k + l[0] * out,
    a.at[1] + (b.at[1] - a.at[1]) * k + l[1] * out,
  ];
}

/** How far up the path a spot is. */
export function alongAt(p: Vec2): number {
  let best = 0;
  let off = Number.POSITIVE_INFINITY;
  for (const l of LINE) {
    const d = (l.at[0] - p[0]) ** 2 + (l.at[1] - p[1]) ** 2;
    if (d < off) {
      off = d;
      best = l.s;
    }
  }
  return best;
}

export const floorAt = (p: Vec2): number => towerFloor(p) / SIZE;

/* ── Boxes and spots ───────────────────────────────────────── */

/** Something no shot goes through: `half` wide to each side, `deep` before and behind, from y to top. */
export interface Box {
  at: Vec2;
  yaw: number;
  half: number;
  deep: number;
  y: number;
  top: number;
}

/** Somewhere to hide, with the box before it. */
export interface Spot {
  id: number;
  kind: 'low' | 'wall' | 'window' | 'door' | 'roof';
  at: Vec2;
  /** Uphill. */
  yaw: number;
  half: number;
  deep: number;
  /** The ground there. */
  y: number;
  /** The edges one can lean round: 1 the outer, -1 the inner, 0 over the top. */
  sides: (-1 | 0 | 1)[];
  /** Whether you can use it, or only they. */
  yours: boolean;
}

export interface Shack {
  s: number;
  out: number;
  at: Vec2;
  yaw: number;
  y: number;
  /** What it was, before they lived in it. */
  was: 'cabin' | 'tank' | 'relay';
}
/** A shack's front, toward the path's side of it: from, to, foot, top. Its window is over the second. */
export const FRONT: [number, number, number, number][] = [
  [-1.8, -1.4, -1, 2.95],
  [-1.4, -0.1, -1, 1.2],
  [-1.4, -0.1, 2.5, 2.95],
  [-0.1, 0.75, -1, 2.95],
  [0.75, 1.8, 2.5, 2.95],
];
/** The plates along the edge of its roof. */
export const PARAPET: [number, number] = [-1.3, 0.9];
export const SHACK = { half: 1.8, long: 3.2, high: 2.95, roof: 0.14, rail: 1.3 };

export interface Rock {
  at: Vec2;
  yaw: number;
  y: number;
  half: number;
  deep: number;
  high: number;
  /** Boulders, what the Robot Mafia nailed together, or in the yard a reel of the tower's cable. */
  was: 'rock' | 'scrap' | 'reel';
}

/** How high what you crouch behind is, and what they do: they are taller. */
export const LOW = 1.05;
export const LOW_FOR_THEM = 1.45;
export const WALL = 2.45;

export interface Ground {
  boxes: Box[];
  /** Behind the shacks, against the mountain: shots pass, but nobody walks into a dead end. */
  nooks: Box[];
  spots: Spot[];
  rocks: Rock[];
  shacks: Shack[];
}

type Cover = [s: number, out: number, half: number, high: number, yours: boolean, was: Rock['was']];
/** Boulders only where a boulder would lie: whatever stands high or square, somebody built. */
const COVERS: Cover[] = [
  [9, 0.7, 1.15, LOW, true, 'rock'],
  [15.5, -1.5, 1.2, LOW, true, 'rock'],
  [21, 1.5, 1.0, WALL, true, 'scrap'],
  [35, 1.7, 1.1, LOW_FOR_THEM, false, 'scrap'],
  [46, -1.4, 1.1, WALL, true, 'scrap'],
  [52, 1.3, 1.25, LOW, true, 'scrap'],
  [58.5, -1.1, 1.15, LOW, true, 'rock'],
  [71, -1.7, 1.15, LOW_FOR_THEM, false, 'rock'],
  [77, 0.9, 1.1, LOW_FOR_THEM, false, 'scrap'],
  [92, 1.5, 1.05, WALL, true, 'scrap'],
  [98, -1.2, 1.2, LOW, true, 'rock'],
  [104, 1.1, 1.2, LOW, true, 'scrap'],
  [115.5, -1.8, 1.15, LOW_FOR_THEM, false, 'rock'],
  [120, 3.4, 1.2, LOW_FOR_THEM, false, 'scrap'],
];
/** The reels, counted from the gate. */
const REELS: [s: number, out: number, half: number, high: number, yours: boolean][] = [
  [11, -1.2, 1.2, LOW, true],
  [16, 1.6, 1.2, LOW, true],
  [21, -1.4, 1.2, LOW, true],
  [33.5, 1.2, 1.25, LOW_FOR_THEM, false],
  [36, -2.6, 1.2, LOW_FOR_THEM, false],
  [40, 2.6, 1.2, LOW_FOR_THEM, false],
  [43, -0.6, 1.2, LOW_FOR_THEM, false],
  [47, 2.2, 1.2, LOW_FOR_THEM, false],
  [48.5, -2.4, 1.2, LOW_FOR_THEM, false],
];
const SHACKS: [s: number, out: number, was: Shack['was']][] = [
  [38.5, -1.9, 'cabin'],
  [79, 2.5, 'relay'],
  [126, -1.4, 'tank'],
];

function build(): Ground {
  const g: Ground = { boxes: [], nooks: [], spots: [], rocks: [], shacks: [] };
  const spot = (o: Omit<Spot, 'id'>) => g.spots.push({ ...o, id: g.spots.length });
  const reels = REELS.map(([s, ...o]): Cover => [PATH_LONG + s, ...o, 'reel']);
  for (const [s, out, half, high, yours, was] of [...COVERS, ...reels]) {
    const [at, yaw] = [onPath(s, out), wayAt(s)];
    const y = floorAt(at);
    const deep = was === 'reel' ? high / 2 : high === WALL ? 0.55 : 0.48;
    g.rocks.push({ at, yaw, y, half, deep, high, was });
    g.boxes.push({ at, yaw, half, deep, y: y - 1, top: y + high });
    const low = high < WALL;
    spot({
      kind: low ? 'low' : 'wall',
      at,
      yaw,
      half,
      deep,
      y,
      sides: low ? [-1, 0, 1] : [-1, 1],
      yours,
    });
  }
  for (const [s, out, was] of SHACKS) {
    const [at, yaw] = [onPath(s, out), wayAt(s)];
    const y = floorAt(onPath(s, Math.sign(out) * 1.2));
    g.shacks.push({ s, out, at, yaw, y, was });
    const [f, l] = [ahead(yaw), leftOf(yaw)];
    /** `u` toward the path, `v` back from the front wall. */
    const inner = -Math.sign(out);
    const place = (u: number, v: number): Vec2 => [
      at[0] + l[0] * u * inner + f[0] * v,
      at[1] + l[1] * u * inner + f[1] * v,
    ];
    const wall = (u0: number, u1: number, y0: number, y1: number) =>
      g.boxes.push({
        at: place((u0 + u1) / 2, 0),
        yaw,
        half: (u1 - u0) / 2,
        deep: 0.07,
        y: y + y0,
        top: y + y1,
      });
    const { half, long, high, roof, rail } = SHACK;
    // The front, looking down the path: a window, and the door on the path's side of it.
    for (const [u0, u1, y0, y1] of FRONT) wall(u0, u1, y0, y1);
    // Its far side, its roof, and the plates along the roof's edge.
    g.boxes.push(
      {
        at: place(-half, long / 2),
        yaw,
        half: 0.07,
        deep: long / 2,
        y: y - 1,
        top: y + high,
      },
      { at: place(0, long / 2), yaw, half, deep: long / 2, y: y + high, top: y + high + roof },
    );
    g.nooks.push({
      at: place(-half - 1, long / 2),
      yaw,
      half: 1,
      deep: long / 2,
      y: y - 1,
      top: y + high,
    });
    wall(...PARAPET, high + roof, high + roof + rail);
    const at0 = { yaw, deep: 0.07, y, yours: false };
    spot({ ...at0, kind: 'window', at: place(-0.75, 0), half: 0.65, sides: [0] });
    spot({ ...at0, kind: 'door', at: place(0.33, 0), half: 0.42, sides: [inner as 1 | -1] });
    spot({
      ...at0,
      kind: 'roof',
      at: place(-0.2, 0),
      half: 1.1,
      y: y + high + roof,
      sides: [0, inner as 1 | -1],
    });
  }
  return g;
}
export const GROUND: Ground = build();

/** Where a body stands that hides here: `face` -1 below it on the path, 1 above it. */
export function hideAt(s: Spot, face: 1 | -1, along = 0): Vec2 {
  const [f, l] = [ahead(s.yaw), leftOf(s.yaw)];
  // They stand a step further back: a long rifle, and longer feet.
  const d = (s.deep + (s.yours ? 0.32 : 0.66)) * face;
  return [s.at[0] + f[0] * d + l[0] * along, s.at[1] + f[1] * d + l[1] * along];
}

/** Whether you can hide here: behind any stone, theirs too, but not in their windows. */
export const hidesYou = (s: Spot) => s.kind === 'low' || s.kind === 'wall';
/** Where you are when you hide here: closer to the stone than they are. */
export function youAt(s: Spot, face: 1 | -1, along = 0): Vec2 {
  const [f, l] = [ahead(s.yaw), leftOf(s.yaw)];
  const d = (s.deep + 0.32) * face;
  return [s.at[0] + f[0] * d + l[0] * along, s.at[1] + f[1] * d + l[1] * along];
}

/* ── What a shot meets ─────────────────────────────────────── */

/** How far along from `a` a line meets a box, or null: `far` is as far as it is looked for. */
export function meets(b: Box, a: V3, dir: V3, far: number): number | null {
  const [f, l] = [ahead(b.yaw), leftOf(b.yaw)];
  const [dx, dz] = [a[0] - b.at[0], a[2] - b.at[1]];
  const p = [dx * l[0] + dz * l[1], a[1], dx * f[0] + dz * f[1]];
  const d = [dir[0] * l[0] + dir[2] * l[1], dir[1], dir[0] * f[0] + dir[2] * f[1]];
  const lo = [-b.half, b.y, -b.deep];
  const hi = [b.half, b.top, b.deep];
  let [t0, t1] = [0, far];
  for (let i = 0; i < 3; i++) {
    if (Math.abs(d[i]) < 1e-9) {
      if (p[i] < lo[i] || p[i] > hi[i]) return null;
      continue;
    }
    const [u, v] = [(lo[i] - p[i]) / d[i], (hi[i] - p[i]) / d[i]];
    t0 = Math.max(t0, Math.min(u, v));
    t1 = Math.min(t1, Math.max(u, v));
    if (t0 > t1) return null;
  }
  return t0;
}

/** Where a line first meets a ball, or null. */
export function meetsBall(at: V3, r: number, a: V3, dir: V3): number | null {
  const o = [a[0] - at[0], a[1] - at[1], a[2] - at[2]];
  const b = o[0] * dir[0] + o[1] * dir[1] + o[2] * dir[2];
  const c = o[0] ** 2 + o[1] ** 2 + o[2] ** 2 - r * r;
  const h = b * b - c;
  if (h < 0) return null;
  const t = -b - Math.sqrt(h);
  return t > 0 ? t : null;
}

/** How far a line goes before stone or wall stops it. */
export function reachOf(a: V3, dir: V3, far: number): number {
  let best = far;
  for (const b of GROUND.boxes) {
    const t = meets(b, a, dir, best);
    if (t !== null && t < best) best = t;
  }
  // The mountain itself, looked for in steps.
  for (let t = 2; t < best; t += 2)
    if (a[1] + dir[1] * t < floorAt([a[0] + dir[0] * t, a[2] + dir[2] * t])) return t - 1;
  return best;
}

/** Whether nothing stands between two points. */
export function clear(a: V3, b: V3): boolean {
  const d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const far = Math.hypot(...d) || 1e-6;
  return reachOf(a, [d[0] / far, d[1] / far, d[2] / far], far) >= far - 1e-6;
}

/** What stops feet. */
const FEET = [...GROUND.boxes, ...GROUND.nooks];

/** Holds a body of width `r` on the path and out of what stands on it. */
export function keepOnWay(p: Vec2, r = 0.34): Vec2 {
  if (onTop(p)) return keepAtTower(p, 5);
  let q = keepAtTower(p, 1);
  for (const b of FEET) {
    // What starts over your head does not stop you.
    const y = floorAt(q);
    if (b.y > y + 1.9 || b.top < y + 0.2) continue;
    const [f, l] = [ahead(b.yaw), leftOf(b.yaw)];
    const [dx, dz] = [q[0] - b.at[0], q[1] - b.at[1]];
    const [u, v] = [dx * l[0] + dz * l[1], dx * f[0] + dz * f[1]];
    const [w, h] = [b.half + r, b.deep + r];
    if (Math.abs(u) >= w || Math.abs(v) >= h) continue;
    const [a, c] =
      w - Math.abs(u) < h - Math.abs(v) ? [Math.sign(u || 1) * w, v] : [u, Math.sign(v || -1) * h];
    q = [b.at[0] + l[0] * a + f[0] * c, b.at[1] + l[1] * a + f[1] * c];
  }
  return q;
}

/* ── Finding a way round ───────────────────────────────────── */

/** How wide somebody who walks is taken to be here, and how far off a corner they pass. */
const WIDE = 0.29;
const OFF = 0.44;
/** What stands in the way of feet, and not only of shots. */
const IN_THE_WAY = FEET.filter((b) => {
  const y = floorAt(b.at);
  return b.y < y + 1 && b.top > y + 0.4;
});

/** Where a spot is to a box: to its left, and ahead. */
function side(b: Box, p: Vec2): Vec2 {
  const [f, l] = [ahead(b.yaw), leftOf(b.yaw)];
  const [dx, dz] = [p[0] - b.at[0], p[1] - b.at[1]];
  return [dx * l[0] + dz * l[1], dx * f[0] + dz * f[1]];
}
const within = (b: Box, p: Vec2) => {
  const [u, v] = side(b, p);
  return Math.abs(u) < b.half + WIDE && Math.abs(v) < b.deep + WIDE;
};
const onWay = (p: Vec2) => {
  const k = keepAtTower(p, 1);
  return Math.hypot(k[0] - p[0], k[1] - p[1]) < 0.05;
};

/** Whether one can walk straight from here to there. */
function straight(a: Vec2, b: Vec2): boolean {
  const far = Math.hypot(b[0] - a[0], b[1] - a[1]);
  if (far < 1e-6) return true;
  const dir: V3 = [(b[0] - a[0]) / far, 0, (b[1] - a[1]) / far];
  for (const o of IN_THE_WAY) {
    if (Math.hypot(o.at[0] - a[0], o.at[1] - a[1]) > far + 4) continue;
    // Whoever hides right behind it is let out of it.
    if (within(o, a) || within(o, b)) continue;
    const wide = { ...o, half: o.half + WIDE, deep: o.deep + WIDE, y: -1, top: 1 };
    if (meets(wide, [a[0], 0, a[1]], dir, far) !== null) return false;
  }
  return true;
}

/** The corners one can go round, and which of them see each other. */
const CORNERS: Vec2[] = IN_THE_WAY.flatMap((b) => {
  const [f, l] = [ahead(b.yaw), leftOf(b.yaw)];
  return [
    [-1, -1],
    [-1, 1],
    [1, -1],
    [1, 1],
  ].map(([u, v]): Vec2 => {
    const [w, h] = [u * (b.half + OFF), v * (b.deep + OFF)];
    return [b.at[0] + l[0] * w + f[0] * h, b.at[1] + l[1] * w + f[1] * h];
  });
}).filter((c) => onWay(c) && !IN_THE_WAY.some((b) => within(b, c)));
const gap = (a: Vec2, b: Vec2) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const NEXT: [number, number][][] = CORNERS.map((a, i) =>
  CORNERS.flatMap((b, j): [number, number][] => {
    const d = gap(a, b);
    return i !== j && d < 14 && straight(a, b) ? [[j, d]] : [];
  }),
);

/** Which spot to make for on the way from `p` to `to`, going round what stands between: a corner of
 * something in the way, or `to` itself. */
export function roundTo(p: Vec2, to: Vec2): Vec2 {
  if (straight(p, to)) return to;
  // The shortest way over the corners, looked for from its end.
  const long = CORNERS.map((c) => (gap(c, to) < 14 && straight(c, to) ? gap(c, to) : Infinity));
  const done = CORNERS.map(() => false);
  for (;;) {
    let i = -1;
    for (let j = 0; j < long.length; j++)
      if (!done[j] && long[j] < Infinity && (i < 0 || long[j] < long[i])) i = j;
    if (i < 0) break;
    done[i] = true;
    for (const [j, d] of NEXT[i]) long[j] = Math.min(long[j], long[i] + d);
  }
  let best = to;
  let least = Number.POSITIVE_INFINITY;
  CORNERS.forEach((c, i) => {
    const d = gap(p, c);
    if (d < 0.02 || d > 14 || d + long[i] >= least || !straight(p, c)) return;
    least = d + long[i];
    best = c;
  });
  return best;
}

/** Which way your steps go when your thumb says `dir` (a direction, one long): that way, or round the
 * stone that stands in it. */
export function stepRound(p: Vec2, dir: Vec2): Vec2 {
  const at = (far: number): Vec2 => [p[0] + dir[0] * far, p[1] + dir[1] * far];
  const near = IN_THE_WAY.filter((b) => gap(b.at, p) < b.half + b.deep + 2);
  const into = [0.15, 0.4, 0.7, 1, 1.3].some((far) => near.some((b) => within(b, at(far))));
  if (!into && straight(p, at(1.3))) return dir;
  for (const far of [2, 3, 4.2]) {
    const to = keepAtTower(at(far), 1);
    if (IN_THE_WAY.some((b) => within(b, to))) continue;
    const by = roundTo(p, to);
    const l = gap(by, p);
    if (l < 0.02) continue;
    const way: Vec2 = [(by[0] - p[0]) / l, (by[1] - p[1]) / l];
    // Never back the way you came.
    if (way[0] * dir[0] + way[1] * dir[1] > -0.35) return way;
  }
  return dir;
}
