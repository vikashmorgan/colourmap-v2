/**
 * The eight places where the lightsaber fights happen (docs/specs/drive-space.md, "The duel arenas").
 * Asked 2026-12-24: "one fights above one of the pyramid temples with the rings above you … another
 * fighting arena in the sand … above one of the stones … on a station in the sky in a copper golden
 * dome. And it could be in a mine as well", and "some elements of the arena will be used by the
 * force". Every arena is a real place in the game, with the same floor, so the fight plays by one
 * set of rules everywhere. Two more since 2026-12-26: "we have this view in the background", the
 * fallen ring with the moon in it, and "Salvador Dali's room is also an arena". The mine's was made
 * again the same day: "more sober", a market with gradins round the ring. And since 2026-12-27 the place in the main menu's picture:
 * "New menu is also an arena. Great for lightsaber fights"; and
 * "one ring surrounded by fire. As an arena that's surrounded by fire". Inside an arena: metres, the floor at y 0, its middle at 0,0, the best
 * view toward -z. Pure: no three.js.
 */

import { FALLEN_RING, MARS_MOON } from './mars-ring';
import { MARS_GROUND } from './space';

export const ARENA_IDS = [
  'temple',
  'mesa',
  'dome',
  'mine',
  'ring',
  'throne',
  'halo',
  'fire',
] as const;
export type ArenaId = (typeof ARENA_IDS)[number];
type V2 = [number, number];
type V3 = [number, number, number];

/** The floor you fight on (m): a flat round, the same in all of them. */
export const FLOOR_R = 13;
/** Nothing solid hangs lower than this over the floor. */
export const HEADROOM = 12;
/** The camera may go this far out and this high: only things lower than KERB stand there. */
export const CAMERA_ROOM = { r: 22, y: 9 };
export const KERB = 0.8;
/** Where the two fighters start. */
export const STARTS: { you: V2; rival: V2 } = { you: [0, 7], rival: [0, -7] };

export interface ArenaPlan {
  name: string;
  /** Which part of the game it stands in. */
  world: 'jungle' | 'mars' | 'space' | 'throne' | 'shaft' | 'halo' | 'field';
  /** Where its middle is in that world, and how far it is turned about up. */
  at: V3;
  yaw: number;
}

/** The turn that brings an arena's -z round to look along (x, z). */
export const lookingAlong = (x: number, z: number) => Math.atan2(-x, -z);

/** Where the piece that broke off the fallen ring lies: from here the moon hangs inside the ring. */
const PIECE = { x: -200, up: 46, z: 2060 };
/** From there, the way that has the ring and its moon side by side in the middle of the view. */
const RING_VIEW = (() => {
  const way = (x: number, z: number) => Math.atan2(x - PIECE.x, z - PIECE.z);
  const a = 0.6 * way(FALLEN_RING.x, FALLEN_RING.z) + 0.4 * way(MARS_MOON.at[0], MARS_MOON.at[2]);
  return lookingAlong(Math.sin(a), Math.cos(a));
})();

export const ARENAS: Record<ArenaId, ArenaPlan> = {
  // The roof of the stepped temple on the sixth level, under the clock temple.
  temple: {
    name: 'The Ring Temple',
    world: 'jungle',
    at: [139.5, MARS_GROUND + 307.2, -1021],
    yaw: 0,
  },
  // A stone standing alone in the sand, the oasis and the low sun before it.
  mesa: {
    name: 'The Lone Stone',
    world: 'mars',
    at: [1250, MARS_GROUND + 150, 2600],
    yaw: lookingAlong(0.95, -0.2),
  },
  // A station by itself above the asteroid field, open toward the planet.
  dome: {
    name: 'The Golden Dome',
    world: 'space',
    at: [260, 900, -420],
    yaw: lookingAlong(0.38, 1),
  },
  // At the bottom of a dead mine's own shaft (its own metres): lib/art/miners-pit.ts.
  mine: { name: 'The Miners’ Market', world: 'shaft', at: [0, 0, 0], yaw: 0 },
  // On the piece that broke off the fallen ring, facing the ring and the moon inside it.
  ring: {
    name: 'The Broken Ring',
    world: 'mars',
    at: [PIECE.x, MARS_GROUND + PIECE.up, PIECE.z],
    yaw: RING_VIEW,
  },
  // In Dalí's throne room, on the still water before the emperor (its own metres).
  throne: { name: 'Dalí’s Throne Room', world: 'throne', at: [0, 0, 25], yaw: 0 },
  // On the night dunes before the great ring of red light (its own metres).
  halo: { name: 'The Red Halo', world: 'halo', at: [0, 0, 0], yaw: 0 },
  // In a dry field at night that burns all round (its own metres).
  fire: { name: 'The Ring of Fire', world: 'field', at: [0, 0, 0], yaw: 0 },
};

/** The ways worth looking from each floor (radians, 0 along +z), the best of them first. */
export const VISTAS: Record<ArenaId, number[]> = {
  // The low sun over the valley; the great rock in the jungle.
  temple: [4.56, 2.46],
  // The sun through the stone arch.
  mesa: [2.99],
  // The ringed planet.
  dome: [3.05],
  // The slot with the last red in it, the market on both sides.
  mine: [Math.PI],
  // The ring with the moon in it.
  ring: [Math.PI],
  // The emperor on his throne.
  throne: [Math.PI],
  // The dark planet in its ring of light.
  halo: [Math.PI],
  // The old ship burning.
  fire: [Math.PI],
};

/** Keeps a fighter of radius r on the floor. */
export function holdOnFloor([x, z]: V2, r = 0.5): V2 {
  const d = Math.hypot(x, z);
  const most = FLOOR_R - r;
  return d <= most ? [x, z] : [(x / d) * most, (z / d) * most];
}

/* ── The Force ─────────────────────────────────────────────── */

export interface ForcePlan {
  name: string;
  /** Seconds from the button until it lands (the floor warns all through), until it stops being
   * dangerous or in the way, and until everything is back in its place. */
  wind: number;
  land: number;
  over: number;
  /** How wide it is (m): the ring, half the wall's length, the wave's thickness, the jet. */
  r: number;
}

/** What the Force moves in each arena. */
export const FORCE: Record<ArenaId, ForcePlan> = {
  temple: { name: 'Ring fall', wind: 0.9, land: 1.15, over: 3.4, r: 2.4 },
  mesa: { name: 'Sand wall', wind: 0.55, land: 4.2, over: 5.2, r: 5 },
  dome: { name: 'Bell', wind: 0.5, land: 2.3, over: 3.2, r: 0.8 },
  mine: { name: 'Red jet', wind: 0.75, land: 2, over: 3, r: 1.5 },
  ring: { name: 'Moonbeam', wind: 0.85, land: 1.9, over: 3, r: 1.6 },
  throne: { name: 'Soft clock', wind: 0.8, land: 1.4, over: 3.6, r: 2.4 },
  halo: { name: 'Nightfall', wind: 0.8, land: 3.6, over: 5, r: FLOOR_R },
  fire: { name: 'Wildfire', wind: 0.85, land: 1.5, over: 2.9, r: 1.2 },
};
/** The bell's wave: how fast it runs (m/s), and how high you must be to be clear of it. */
export const BELL_WAVE = { speed: 14, high: 1.1 };
/** The sand wall is bent round the middle it hides, this far from it (m), and this high. */
export const SAND_WALL = { bend: 7, high: 4.2, thick: 0.7, before: 2.2 };

/** How far the bell's wave has run (m) at an age, or -1 before it starts. */
export const waveAt = (age: number) =>
  age < FORCE.dome.wind ? -1 : (age - FORCE.dome.wind) * BELL_WAVE.speed;

/**
 * Whether the Force is on a spot at an age (s since the button). `at` is where it was called to (the
 * bell: from whom), `from` the one who called it. The wall only stands in the way: it hurts nobody.
 */
export function forceTouches(
  id: ArenaId,
  at: V2,
  age: number,
  p: V2,
  { from = [0, 0] as V2, y = 0 } = {},
): boolean {
  const f = FORCE[id];
  if (age < f.wind || age > f.land) return false;
  // With the halo out it is dark everywhere.
  if (id === 'halo') return true;
  if (id === 'fire') return offLine(from, at, p) < f.r;
  const d = Math.hypot(p[0] - at[0], p[1] - at[1]);
  if (id === 'dome') return y < BELL_WAVE.high && Math.abs(d - waveAt(age)) < f.r;
  if (id === 'mesa') {
    const { x, z } = intoWall(at, from, p);
    return Math.abs(x) < f.r && Math.abs(z) < SAND_WALL.thick;
  }
  return d < f.r;
}

/** The way a wall called up at `at` faces: its hollow side toward whoever called it. */
export const wallYaw = (at: V2, from: V2) => {
  const [x, z] = [from[0] - at[0], from[1] - at[1]];
  return Math.hypot(x, z) < 0.01 ? 0 : Math.atan2(x, z);
};
/** Where it stands: just before the one it is called to, on the caller's side, or halfway if they
 * are close. So the rival is behind it and loses sight of you. */
export function wallSpot(at: V2, from: V2): V2 {
  const [x, z] = [from[0] - at[0], from[1] - at[1]];
  const d = Math.hypot(x, z);
  const k = d < 0.01 ? 0 : Math.min(SAND_WALL.before, d / 2) / d;
  return [at[0] + x * k, at[1] + z * k];
}
/** A spot measured along the wall (x) and through it (z, toward the caller). */
export function intoWall(at: V2, from: V2, p: V2): { x: number; z: number } {
  const a = wallYaw(at, from);
  const [wx, wz] = wallSpot(at, from);
  const [dx, dz] = [p[0] - wx, p[1] - wz];
  const x = dx * Math.cos(a) - dz * Math.sin(a);
  const z = dx * Math.sin(a) + dz * Math.cos(a);
  // Bent: its ends come forward, round the one it hides.
  const b = SAND_WALL.bend;
  const out = Math.hypot(x, b - z);
  return { x: Math.atan2(x, b - z) * b, z: b - out };
}

/* ── The halo ──────────────────────────────────────────────── */

/**
 * How the great ring stands in the sky, seen from the floor (radians): how far up its middle is, its
 * half width, its line's half thickness; the planet inside, as a part of the ring; and how far a
 * shadow runs for each metre of height. Small enough to stand whole in a phone's upright picture.
 */
export const HALO = { up: 0.08, r: 0.177, tube: 0.0038, planet: 0.77, shadow: 3 };

/* ── The ring of fire ──────────────────────────────────────── */

/** The wall of fire outside the camera's room, how high it burns, and behind the rival at its highest;
 * and the low line of flames where the fight ends (m). */
export const FIRE_RING = { r: 24, high: 2.6, peak: 8, edge: FLOOR_R + 0.6 };
/** How high the wall burns in direction `a` (radians, 0 along +z): never the same twice. */
export function fireHigh(a: number): number {
  const { high, peak } = FIRE_RING;
  const t = Math.PI * 2;
  const u = ((a % t) + t) % t;
  const uneven = 0.9 + 0.25 * Math.sin(u * 3 + 0.8) + 0.18 * Math.sin(u * 7 + 2.1);
  return high * uneven + (peak - high) * Math.exp(-(((u - Math.PI) / 0.34) ** 2));
}
/** Wildfire at an age: how much of its line has caught (0..1), and how high it stands (0..1). */
export function wildfire(age: number): { got: number; up: number } {
  const { wind, land, over } = FORCE.fire;
  if (age < 0 || age >= over) return { got: 0, up: 0 };
  const got = Math.min(1, age / wind);
  // Low while it runs; all of it stands up at once; then it burns down.
  const low = 0.2 * Math.min(1, age / 0.12);
  if (age < wind) return { got, up: low };
  const rise = Math.min(1, (age - wind) / 0.16);
  const sink = Math.max(0, (age - land) / (over - land));
  return { got, up: (low + 0.8 * rise) * (1 - sink) ** 1.6 };
}
/** How far a spot is from the line between two others (m). */
function offLine(a: V2, b: V2, p: V2): number {
  const [x, z] = [b[0] - a[0], b[1] - a[1]];
  const l = x * x + z * z;
  const u = l < 1e-6 ? 1 : Math.max(0, Math.min(1, ((p[0] - a[0]) * x + (p[1] - a[1]) * z) / l));
  return Math.hypot(p[0] - a[0] - x * u, p[1] - a[1] - z * u);
}

/* ── The rings over the temple ─────────────────────────────── */

/** The middle of the rings over the floor, and each ring's radius, outermost first (m). */
export const RINGS_UP = 33;
export const RINGS = [20, 17.2, 14.6, 12.2, 9.9, 7.8, 5.9] as const;
/** The planet's own rhythm: the inner ring turns once in nine breaths, each outer one in twice as
 * long as the one inside it, and all lie flat together on the hour. */
export const INNER_TURN = 56.25;
export const ringTurn = (i: number, now: number) => {
  const all = INNER_TURN * 2 ** (RINGS.length - 1 - i);
  return ((now % all) / all) * Math.PI * 2;
};
/** Which way ring i's own axle lies, about up. */
export const ringAxle = (i: number) => (i * Math.PI) / 3 + 0.4;
/**
 * The small sun hangs in the very middle of the rings, so each one's shadow on the floor is a
 * straight line: a clock hand. How far from the middle of the floor it lies (m), square to its axle.
 */
export const ringShadow = (i: number, now: number) => {
  const a = ringTurn(i, now) * (i % 2 ? -1 : 1);
  return RINGS_UP / Math.tan(Math.abs(Math.sin(a)) < 1e-4 ? 1e-4 : a);
};
