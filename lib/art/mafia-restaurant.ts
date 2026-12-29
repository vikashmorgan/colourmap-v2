/**
 * The mafia's restaurant in the main city (docs/specs/drive-mafia-restaurant.md): where everything stands.
 * Pure, no three.js. Drawn in metres for robots of 1.8 m; +z is the street, -z the wall the Boss has his
 * back to.
 */

import type { Spot } from './town-walk';

export const HALL = { half: 4.1, high: 3.55, from: -7.4, to: 6.8 } as const;
/** The recess in the back wall, with the bench of the Boss in it. */
export const NICHE = { half: 1.95, high: 2.75, deep: 1.0 } as const;
export const WAINSCOT = 1.22;

export interface Table {
  x: number;
  z: number;
  /** Half its width, or how round it is. */
  r: number;
  round: boolean;
  /** Who sits where: angles, 0 toward the street. */
  chairs: number[];
}
/** The Boss's table; the chair nearest to the door is yours. */
export const HIS: Table = { x: 0, z: -5.75, r: 0.86, round: true, chairs: [0, 1.62, -1.62] };
/** At his table, on the left as you see it, sits the bookkeeper. */
export const BOOKS = HIS.chairs[2];
/** His book, this far before him; the page he writes on lies to his right. */
export const LEDGER = { ahead: 0.42, page: [-0.045, -0.165], first: 0.02, last: -0.085 } as const;
export const TABLES: Table[] = [
  { x: -2.95, z: -2.75, r: 0.44, round: false, chairs: [0, Math.PI] },
  { x: -2.75, z: 0.35, r: 0.44, round: false, chairs: [0.05, Math.PI] },
  { x: -1.8, z: 3.75, r: 0.44, round: false, chairs: [Math.PI, Math.PI / 2] },
  { x: 1.2, z: -2.0, r: 0.52, round: true, chairs: [0.5, 2.5, -1.75] },
];
export const TABLE_HIGH = 0.76;
/** From the middle of a table to the middle of a chair. */
export const away = (t: Table) => t.r + 0.24;
export const COUNTER = { x: 3.05, from: -1.6, to: 3.4, high: 1.1, deep: 0.55 } as const;
export const STOOLS = [-0.6, 0.6, 1.9];
/** The window and the door to the street: from, to, sill, top. */
export const WINDOW = { from: -3.5, to: -0.35, sill: 0.85, top: 2.85 } as const;
export const DOOR = { x: 1.35, half: 0.52, high: 2.35 } as const;
/** The kitchen's swing door, in the wall on the right. */
export const KITCHEN = { z: -4.3, half: 0.5, high: 2.2 } as const;
/** The waltz from the radio in the kitchen: a tune of our own that goes round. */
export const WALTZ = {
  file: '/sounds/bars/kitchen-waltz.mp3',
  lead: 0.5,
  loop: 94.3735,
  loud: 0.34,
} as const;
/** How well you hear the kitchen from here: 1 at its door, 0 at the far end of the room. */
export function radioAt(gx: number, gz: number): number {
  const far = Math.hypot(gx / SIZE - HALL.half, gz / SIZE - KITCHEN.z);
  return Math.min(1, Math.max(0, 1 - (far - 1) / 12));
}

/** Low lamps: over the Boss, over the card players, over the two who whisper. */
export const LAMPS = [
  { x: HIS.x, y: 2.05, z: HIS.z, r: 0.3 },
  { x: TABLES[3].x, y: 1.95, z: TABLES[3].z, r: 0.24 },
  { x: TABLES[0].x, y: 1.95, z: TABLES[0].z, r: 0.2 },
  { x: TABLES[1].x, y: 1.95, z: TABLES[1].z, r: 0.2 },
] as const;

/* ── Walking in it (the game's metres) ────────────────────── */

/** Everybody in the game is about 3 m tall: the room stands this much bigger than it is drawn. */
export const SIZE = 1.62;
export const REACH = Math.hypot(HALL.half, HALL.from) * SIZE + 2;
/** Just inside the door, looking down the room to the Boss. */
export const COMES_IN = { x: 0.75 * SIZE, z: 5.3 * SIZE, yaw: Math.PI + 0.06 } as const;

/** Outside the walls, behind the counter, in the recess, or where the coats hang. */
export function closedAt(gx: number, gz: number): boolean {
  const [x, z] = [gx / SIZE, gz / SIZE];
  const edge = 0.34;
  if (Math.abs(x) > HALL.half - edge || z > HALL.to - edge || z < HALL.from + edge) return true;
  if (x > COUNTER.x - COUNTER.deep / 2 - 0.2 && z > COUNTER.from - 0.25 && z < COUNTER.to + 0.25)
    return true;
  return x > HALL.half - 0.95 && z > HALL.to - 1.05;
}

/** People who stand about: where, in the room's own metres. The last watches who comes in. */
export const STANDING: Spot[] = [
  [2.35, -3.75],
  [2.62, HALL.from + 0.55],
  [-2.72, HALL.from + 0.62],
  [3.0, 4.75],
];

/** Everything round that stops you: middle x and z, and how wide. */
export function solids(): [number, number, number][] {
  const out: [number, number, number][] = [];
  for (const t of [HIS, ...TABLES]) {
    out.push([t.x, t.z, t.r + (t.round ? 0.04 : 0.1)]);
    for (const a of t.chairs)
      out.push([t.x + Math.sin(a) * away(t), t.z + Math.cos(a) * away(t), 0.28]);
  }
  for (const [x, z] of STANDING) out.push([x, z, 0.3]);
  for (const z of STOOLS) out.push([COUNTER.x - COUNTER.deep / 2 - 0.36, z, 0.2]);
  return out.map(([x, z, r]) => [x * SIZE, z * SIZE, r * SIZE]);
}

/** How far the camera can go back from here before it is in a wall. */
export function backFrom(x: number, z: number, dx: number, dz: number, far: number): number {
  const [w, n, s] = [(HALL.half - 0.35) * SIZE, (HALL.from + 0.35) * SIZE, (HALL.to - 0.3) * SIZE];
  for (let d = 0.25; d < far; d += 0.25) {
    const [cx, cz] = [x + dx * d, z + dz * d];
    if (Math.abs(cx) > w || cz < n || cz > s) return Math.max(0.8, d - 0.25);
  }
  return far;
}

/** Near enough to the door to go out. */
export const atDoor = ([x, z]: Spot) => Math.hypot(x / SIZE - DOOR.x, z / SIZE - HALL.to) < 1.35;

/* ── At his table ─────────────────────────────────────────── */

/** Your eyes when you sit, and what you look at: your plate, and over it the Boss. */
export const SEAT = {
  at: [0.03, 1.5, HIS.z + 1.5],
  look: [0, 0.95, HIS.z - 0.1],
} as const satisfies Record<string, [number, number, number]>;
/** Where your plate stands. */
export const PLATE: [number, number, number] = [HIS.x, TABLE_HIGH, HIS.z + HIS.r - 0.2];
/** Mouthfuls on a plate. */
export const BITES = 5;
/** A mouthful: the fork goes down, winds, comes up (s); then you look up, and see a photograph. */
export const BITE = { down: 0.55, wind: 0.8, up: 0.75, look: 4.6 } as const;
export const FORKED = BITE.down + BITE.wind + BITE.up;

/** The bookkeeper never stops for long: seven lines, then he looks at you, and goes on at the top. */
const NOTES = { line: 3, lines: 7, look: 3.6 } as const;
/** `along` a line (0 to 1), which `line` (0 to 1 down the page), pencil `off` the page, eyes `up` to you. */
export function noteAt(t: number): { along: number; line: number; off: number; up: number } {
  const soft = (k: number) => k * k * (3 - 2 * k);
  const written = NOTES.line * NOTES.lines;
  const u = t % (written + NOTES.look);
  if (u >= written) {
    const k = (u - written) / NOTES.look;
    const bump = Math.sin(k * Math.PI);
    return { along: 1 - soft(k), line: 1 - soft(k), off: bump, up: Math.min(1, bump * 1.6) };
  }
  const nr = Math.floor(u / NOTES.line);
  const v = (u / NOTES.line - nr) / 0.82;
  const at = (n: number) => n / (NOTES.lines - 1);
  if (v < 1 || nr === NOTES.lines - 1)
    return { along: Math.min(1, v), line: at(nr), off: 0, up: 0 };
  const k = (v - 1) / (1 / 0.82 - 1);
  return {
    along: 1 - soft(k),
    line: at(nr + soft(k)),
    off: 0.4 * Math.sin(k * Math.PI),
    up: 0,
  };
}

export interface Shot {
  at: [number, number, number];
  /** Where it has drifted to at its end. */
  to: [number, number, number];
  look: [number, number, number];
  fov: number;
}
/** What you see between two mouthfuls, one after the other. */
export const SHOTS: Shot[] = [
  { at: [-0.1, 1.32, -5.0], to: [-0.18, 1.3, -5.06], look: [-1.0, 1.1, -5.85], fov: 50 },
  { at: [0.5, 1.25, -4.9], to: [0.42, 1.25, -5.0], look: [0, 1.3, -6.9], fov: 38 },
  { at: [-0.7, 1.25, -2.6], to: [-0.85, 1.25, -2.62], look: [-3.2, 1.2, -2.75], fov: 42 },
  { at: [-3.45, 1.3, 5.3], to: [-3.3, 1.3, 5.1], look: [-1.55, 1.12, 3.2], fov: 46 },
  { at: [-0.4, 1.45, -0.3], to: [-0.25, 1.42, -0.42], look: [1.25, 1.0, -2.1], fov: 42 },
  { at: [-1.0, 1.3, -3.9], to: [-0.8, 1.3, -3.9], look: [3.3, 1.3, -3.9], fov: 42 },
];

/** Where the fork is, `t` seconds into a mouthful: 0 before you, 1 on the plate, 2 at your mouth. */
export function forkAt(t: number): { from: number; to: number; k: number; wound: number } {
  const soft = (v: number) => {
    const k = Math.min(1, Math.max(0, v));
    return k * k * (3 - 2 * k);
  };
  const { down, wind, up } = BITE;
  if (t < down) return { from: 0, to: 1, k: soft(t / down), wound: 0 };
  if (t < down + wind) return { from: 1, to: 1, k: 0, wound: (t - down) / wind };
  return { from: 1, to: 2, k: soft((t - down - wind) / up), wound: 1 };
}
