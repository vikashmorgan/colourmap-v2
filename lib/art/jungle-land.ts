/*
 * The ground of the jungle side of Mars (docs/specs/drive-space.md, "The jungle side"): its shores
 * and hills, the rock of its great mine, and the two doors. A lake of red liquid lies in the middle.
 * In metres from the lake's middle, the lake's surface at 0. The rest of the plan (jungle.ts) is
 * heavy and loads with the picture; this part is light, so the battle always has it.
 * Pure: no three.js.
 */

import type { MarsSolid } from './mars-city';
import type { Portal, Vec3 } from './space';

const unit = (v: Vec3): Vec3 => {
  const l = Math.hypot(...v);
  return [v[0] / l, v[1] / l, v[2] / l];
};

/** Repeatable chance, so the valley is the same every time. */
export function dice(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

export const smooth = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** The sun's disc, low over the hills left of the temple, and the light it throws. */
export const JUNGLE_SUN: Vec3 = unit([-0.92, 0.3, -0.12]);
export const JUNGLE_LIGHT: Vec3 = unit([-0.86, 0.5, 0.2]);

/** How far the land reaches, and how far out single trees stand on it. */
export const LAND_R = 6400;
export const WOOD_R = 2100;

const hash = (x: number, z: number) => {
  const h = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return h - Math.floor(h);
};
export function noise(x: number, z: number): number {
  const [i, j] = [Math.floor(x), Math.floor(z)];
  const [u, v] = [x - i, z - j].map((t) => t * t * (3 - 2 * t));
  const a = hash(i, j) + (hash(i + 1, j) - hash(i, j)) * u;
  const b = hash(i, j + 1) + (hash(i + 1, j + 1) - hash(i, j + 1)) * u;
  return a + (b - a) * v;
}

/** The lake's edge, that many metres from its middle at an angle round it: six wide petals. */
export const lakeEdge = (a: number) =>
  342 * (1 - 0.06 * Math.cos(6 * a) + 0.012 * Math.sin(5 * a + 1) + 0.01 * Math.sin(11 * a));

/** The great mine in the east: a round mouth in the forest floor. */
export const MINE = { x: 1060, z: 0, r: 300, y: 14 } as const;
/** In the mine: its lip's height, how wide the cavern under it opens, and how far down the lake is. */
export const CAVE_LIP = MINE.y - 6;
export const CAVE_WIDE = 590;
export const CAVE_DEEP = 600;
/** The city of hanging rocks in the west, over its own pool. */
export const CITY = { x: -1060, z: 0, r: 330, y: 9 } as const;
const poolEdge = (a: number) => 205 * (1 - 0.1 * Math.cos(6 * a));

/** The red river, along the valley's own line: down from the city's pool to the lake, and out of the
 * lake to the lip of the mine. */
export const RIVERS: [number, number][][] = [
  [
    [-300, 0],
    [-470, -16],
    [-640, 18],
    [-900, 0],
  ],
  [
    [300, 0],
    [450, 18],
    [610, -16],
    [790, 0],
  ],
];
export const RIVER_W = 34;

/** How far a point is from a line through points. */
export function lineTo(pts: readonly (readonly [number, number])[], x: number, z: number): number {
  let best = 1e9;
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1];
    const [dx, dz] = [pts[i][0] - ax, pts[i][1] - az];
    const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return best;
}

/** How far a point is from the red (m): under 0 is in the lake, its rivers, or the city's pool. */
export function shoreAt(x: number, z: number): number {
  const lip = Math.hypot(x - MINE.x, z - MINE.z) - (MINE.r - 8);
  if (lip < 0) return 40 - lip;
  const lake = Math.hypot(x, z) - lakeEdge(Math.atan2(z, x));
  const pool = Math.hypot(x - CITY.x, z - CITY.z) - poolEdge(Math.atan2(z - CITY.z, x - CITY.x));
  const river =
    Math.min(...RIVERS.map((l) => lineTo(l, x, z))) +
    14 * (noise(x * 0.012, z * 0.012) - 0.5) -
    RIVER_W;
  return Math.min(lake, pool, river);
}

/** Level ground cut into the hills, for things to stand on: middle, radius, height. */
export const PADS = [
  { x: 0, z: -1240, r: 215, y: 290 },
  { x: 0, z: 710, r: 120, y: 20 },
  { x: -600, z: 340, r: 120, y: 8 },
  { x: 600, z: 340, r: 150, y: 9 },
  { x: 640, z: -1108, r: 135, y: 92 },
  { x: -640, z: -1108, r: 135, y: 92 },
  { x: MINE.x, z: MINE.z, r: 372, y: MINE.y },
  { x: CITY.x, z: CITY.z, r: CITY.r, y: CITY.y },
] as const;
/** (The temple of blades stands twice, left and right of the great one.) */
export const [TEMPLE, DOOR, PUMPS, GASWORKS, BLADES] = PADS;

/** The way each one faces: its front, as an angle about up (0 looks along +z). */
export const facing = (p: { x: number; z: number }, x = 0, z = 0) => Math.atan2(x - p.x, z - p.z);
export const TEMPLE_YAW = facing(TEMPLE);
export const DOOR_YAW = facing(DOOR);
export const BLADES_YAW = facing(BLADES);

/** The great stair north of the lake, that the clock temple stands on: how far out each level's
 * front lies, how high it is, and half its width there. The last is the temple's own court. */
export const LEVELS = Array.from({ length: 7 }, (_, i) => ({
  y: 26 + 44 * i,
  front: -391 - 114 * i,
  half: 300 - 12.5 * i,
}));
/** How far back the court goes. */
export const COURT_BACK = -1400;

/** The forested hill the levels are cut into: how high at a point, and how much of it (0..1). */
function templeHill(x: number, z: number): [number, number] {
  const u = Math.min(6, Math.max(0, (LEVELS[0].front - z) / 114));
  const high = u < 1 ? 4 + 16 * u : u < 6 ? 20 + 44 * (u - 1) : 240 + 44 * smooth(1075, 1095, -z);
  const k =
    (1 - smooth(-12, 210, Math.abs(x) - (300 - 12.5 * u))) *
    smooth(345, 391, -z) *
    (1 - smooth(-COURT_BACK, -COURT_BACK + 330, -z));
  return [high, k];
}

/** The ground's height at a point. */
export function jungleLand(x: number, z: number): number {
  const s = shoreAt(x, z);
  if (s < 0) return -Math.min(16, 1 - s * 0.35);
  const d = Math.hypot(x, z);
  const bank = 5 * (1 - Math.exp(-s / 16)) - 1;
  const roll = noise(x * 0.0042 + 3, z * 0.0042) * 0.62 + noise(x * 0.012, z * 0.012 + 9) * 0.38;
  const hills = smooth(60, 520, s) * (10 + 120 * roll * smooth(420, 1500, d));
  const far = smooth(1300, 2600, d) * smooth(80, 700, s) * 330 * noise(x * 0.0011 + 8, z * 0.0011);
  let y = bank + hills + far;
  const [hill, on] = templeHill(x, z);
  y += (hill - y) * on;
  for (const p of PADS) {
    if (p === TEMPLE) continue;
    const k = 1 - smooth(p.r, p.r * 1.7, Math.hypot(x - p.x, z - p.z));
    y += (p.y - y) * k * smooth(0, 14, s);
  }
  return y;
}

/* ── The two doors ───────────────────────────────────────── */

/** How wide a door's way through is, and how high its middle stands over its floor. */
export const DOOR_R = 56;
export const DOOR_UP = 78;
/** The door in the desert, a little way behind the gate to space, looking at the fight. */
export const DESERT_DOOR = { x: -700, z: 400 } as const;
/** Both doors as ways through, over a desert floor (or a lake) at `ground`. */
export const doorAt = (place: 'mars' | 'jungle', ground: number): Portal =>
  place === 'mars'
    ? { pos: [DESERT_DOOR.x, ground + DOOR_UP, DESERT_DOOR.z], yaw: facing(DESERT_DOOR) }
    : { pos: [DOOR.x, ground + DOOR.y + DOOR_UP, DOOR.z], yaw: DOOR_YAW };

/** The stone round a door that a ship can hit: its ring, and a shoulder either side. */
export function doorSolids(place: 'mars' | 'jungle', ground: number): MarsSolid[] {
  const { pos, yaw } = doorAt(place, ground);
  const [c, s] = [Math.cos(yaw), -Math.sin(yaw)];
  const foot = pos[1] - DOOR_UP;
  const out: MarsSolid[] = [];
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const r = 86;
    out.push({
      kind: 'ball',
      tag: 'door',
      pos: [pos[0] + Math.cos(a) * r * c, pos[1] + Math.sin(a) * r, pos[2] + Math.cos(a) * r * s],
      r: 17,
    });
  }
  for (const e of [-1, 1])
    out.push({
      kind: 'column',
      tag: 'door',
      x: pos[0] + e * 100 * c,
      z: pos[2] + e * 100 * s,
      r: 20,
      y0: foot,
      y1: foot + 118,
    });
  return out;
}

/* ── The great mine's rock ───────────────────────────────── */

/** Past this far from its middle nothing belongs to the mine: room for the fastest ship's overshoot. */
const CAVE_OUT = CAVE_WIDE + 50;

/** The four ledges the mine town stands on: height, how far out the rock begins, how far in it goes. */
export const LEDGES = [
  { y: -214, wall: 480, edge: 436 },
  { y: -300, wall: 528, edge: 480 },
  { y: -386, wall: 544, edge: 492 },
  { y: -472, wall: 528, edge: 470 },
] as const;
/** The lake at the bottom: its radius. Its surface lies CAVE_DEEP below the lip. */
export const DEEP_LAKE = 250;

/** The cavern's side from the lip down to under the lake: how far out, and how high. */
export const CAVE_SIDE: [number, number][] = [
  [304, 4],
  [290, -14],
  [286, -40],
  [292, -74],
  [322, -104],
  [388, -136],
  [446, -172],
  [474, -200],
  [LEDGES[0].wall, LEDGES[0].y],
  [LEDGES[0].edge, LEDGES[0].y - 1],
  [LEDGES[0].edge - 2, LEDGES[0].y - 15],
  [488, LEDGES[0].y - 26],
  [520, -270],
  [LEDGES[1].wall, LEDGES[1].y],
  [LEDGES[1].edge, LEDGES[1].y - 1],
  [LEDGES[1].edge - 2, LEDGES[1].y - 16],
  [530, LEDGES[1].y - 28],
  [546, -356],
  [LEDGES[2].wall, LEDGES[2].y],
  [LEDGES[2].edge, LEDGES[2].y - 1],
  [LEDGES[2].edge - 2, LEDGES[2].y - 17],
  [534, LEDGES[2].y - 28],
  [538, -442],
  [LEDGES[3].wall, LEDGES[3].y],
  [LEDGES[3].edge, LEDGES[3].y - 1],
  [LEDGES[3].edge - 3, LEDGES[3].y - 20],
  [500, LEDGES[3].y - 34],
  [492, -548],
  [446, -566],
  [380, -574],
  [310, -582],
  [268, -592],
  [246, -601],
  [214, -616],
  [0, -624],
];

/** How far out the open air goes at a height under the lip. */
export function caveWide(y: number): number {
  let wide = 1e9;
  for (let i = 1; i < CAVE_SIDE.length; i++) {
    const [[r0, y0], [r1, y1]] = [CAVE_SIDE[i - 1], CAVE_SIDE[i]];
    if (y > Math.max(y0, y1) || y < Math.min(y0, y1)) continue;
    const t = y0 === y1 ? 0 : (y - y0) / (y1 - y0);
    wide = Math.min(wide, r0 + (r1 - r0) * t);
  }
  return wide > 1e8 ? (y > 0 ? 304 : 0) : wide;
}
/** The cavern floor's height at a distance from the middle: the lake, then a bank up to the walls. */
export function caveFloor(r: number): number {
  if (r < DEEP_LAKE) return -CAVE_DEEP;
  for (let i = CAVE_SIDE.length - 1; i > 0; i--) {
    const [[r1, y1], [r0, y0]] = [CAVE_SIDE[i - 1], CAVE_SIDE[i]];
    if (y1 > -540) break;
    if (r >= r0 && r <= r1) return Math.max(-CAVE_DEEP, y0 + ((r - r0) / (r1 - r0)) * (y1 - y0));
  }
  return -548;
}

/** Whether a point is in the mine's open air, or in the rock round it. World metres, `ground` the lake
 * up in the valley. Gives how far in it is (over 0: in the open), or null when it is above ground. */
export function mineRoom(p: Vec3, ground: number): number | null {
  const y = p[1] - ground - CAVE_LIP;
  const r = Math.hypot(p[0] - MINE.x, p[2] - MINE.z);
  if (y > 0 || r > CAVE_OUT) return null;
  return Math.min(caveWide(y) - r, y - caveFloor(r));
}

/** How far under the forest floor still counts as skimming it, not as being in the mine. */
const SKIN = 25;
const mineAt = (p: Vec3, ground: number) => ({
  r: Math.hypot(p[0] - MINE.x, p[2] - MINE.z),
  y: p[1] - ground - CAVE_LIP,
});
/** The top of the forest floor or the lake (the mine's mouth left out). */
const landTop = (p: Vec3, ground: number) => ground + Math.max(0, jungleLand(p[0], p[2]));

/** Whether a point is under the ground, or in the rock round the mine. */
export function inJungleGround(p: Vec3, ground: number): boolean {
  const room = mineRoom(p, ground);
  if (room !== null) return room < 0;
  return mineAt(p, ground).r > MINE.r && p[1] < landTop(p, ground);
}

/** Where a thing that needs `clear` metres of air ends up: over the forest, or in the mine's open air. */
export function jungleHold(p: Vec3, ground: number, clear: number): Vec3 {
  const { r, y } = mineAt(p, ground);
  if (r >= MINE.r && (y > -SKIN || r > CAVE_OUT)) {
    const top = landTop(p, ground) + clear;
    return p[1] < top ? [p[0], top, p[2]] : p;
  }
  if (y >= 0) return p;
  const floor = caveFloor(r) + clear;
  const up = Math.max(y, floor);
  const wide = caveWide(up) - clear;
  if (r <= wide && up === y) return p;
  const k = Math.min(1, wide / Math.max(r, 1e-6));
  return [MINE.x + (p[0] - MINE.x) * k, ground + CAVE_LIP + up, MINE.z + (p[2] - MINE.z) * k];
}
