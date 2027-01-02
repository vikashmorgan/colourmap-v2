/**
 * The plan of the aliens' compound (docs/specs/drive-sky-compound.md): six domes and the ways between them.
 * Its shape is how the company thinks: five rooms in a loop, each joined to the next and to the centre.
 * Pure, no three.js. Drawn in metres for people of 1.8 m, shown SIZE times as big.
 */

import type { Shot } from './bar-shots';
import { type Card, MOST, ROOMS, wallOf, ZONES } from './sky-company';
import type { V3 } from './sky-lab-shapes';
import type { Spot } from './town-walk';

export const SIZE = 1.62;
const TAU = Math.PI * 2;
const FAR = 19;
/** How much lower than round a dome is. */
export const FLAT = 0.84;

export interface Dome {
  x: number;
  z: number;
  r: number;
  /** Which way its wall is from its middle: x is the sine, z the cosine. */
  out: number;
}
/** The centre, then the loop, clockwise from the top of the plan. */
export const DOMES: readonly Dome[] = ROOMS.map((_, i) => {
  if (!i) return { x: 0, z: 0, r: 6.2, out: Math.PI };
  const out = Math.PI - ((i - 1) / 5) * TAU;
  return { x: Math.sin(out) * FAR, z: Math.cos(out) * FAR, r: 6.6, out };
});

export const WAY = { half: 1.5, high: 2.9 } as const;
/** The ways, from room to room: round the loop in the order of the work, then from each to the centre. */
export const WAYS: readonly [number, number][] = [
  ...[1, 2, 3, 4, 5].map((i): [number, number] => [i, (i % 5) + 1]),
  ...[1, 2, 3, 4, 5].map((i): [number, number] => [i, 0]),
];

/* ── Walking (the game's metres) ──────────────────────────── */

export const REACH = (FAR + 8) * SIZE;
export const COMES_IN = { x: 0, z: 2.5 * SIZE, yaw: Math.PI } as const;

/** How far you are inside, in metres of the plan: under 0 is outside. */
function within(x: number, z: number): number {
  let best = Number.NEGATIVE_INFINITY;
  for (const d of DOMES) best = Math.max(best, d.r - Math.hypot(x - d.x, z - d.z));
  for (const [a, b] of WAYS) {
    const [p, q] = [DOMES[a], DOMES[b]];
    const long = Math.hypot(q.x - p.x, q.z - p.z);
    const [ux, uz] = [(q.x - p.x) / long, (q.z - p.z) / long];
    const along = (x - p.x) * ux + (z - p.z) * uz;
    if (along > 0 && along < long)
      best = Math.max(best, WAY.half - Math.abs((x - p.x) * uz - (z - p.z) * ux));
  }
  return best;
}
export const closedAt = (x: number, z: number) => within(x / SIZE, z / SIZE) < 0.45;
export function backFrom(x: number, z: number, dx: number, dz: number, far: number): number {
  for (let d = 0.25; d < far; d += 0.25)
    if (within((x + dx * d) / SIZE, (z + dz * d) / SIZE) < 0.35) return Math.max(0.8, d - 0.25);
  return far;
}
export function underRoof(gx: number, gz: number): number {
  const [x, z] = [gx / SIZE, gz / SIZE];
  let high = WAY.high - 0.5;
  for (const d of DOMES) {
    const off = Math.hypot(x - d.x, z - d.z);
    if (off < d.r) high = Math.max(high, Math.sqrt(d.r ** 2 - off ** 2) * FLAT - 0.4);
  }
  return high * SIZE;
}

/** Which room you are in. */
export function roomAt(gx: number, gz: number): number | null {
  const i = DOMES.findIndex((d) => Math.hypot(gx / SIZE - d.x, gz / SIZE - d.z) < d.r);
  return i < 0 ? null : i;
}

/* ── The wall ─────────────────────────────────────────────── */

/** From where you look at the wall of a room: a step back from its middle. */
const BACK = 1.1;
/** Lying down the picture is low, so you look from further back. */
const from = (nr: number, wide: number, upright: number, lying: number): Spot =>
  inFrontOf(nr, 0, -(wide < 1 ? upright : lying));
export const EYE = 1.75;
export const viewFrom = (nr: number): Spot => {
  const d = DOMES[nr];
  return [d.x - Math.sin(d.out) * BACK, d.z - Math.cos(d.out) * BACK];
};
/** A place in front of that spot: `a` round to the right, `far` away. */
export function inFrontOf(nr: number, a: number, far: number): Spot {
  const [x, z] = viewFrom(nr);
  const way = DOMES[nr].out - a;
  return [x + Math.sin(way) * far, z + Math.cos(way) * far];
}

export const CARD = { w: 1.9, h: 1.15 } as const;
const ROW = 1.27;
const TOP = 2.95;
/** From one part of the wall to the next (radians), and how far each hangs: what is next is the nearest. */
export const STEP = 0.54;
const HANGS = [4.5, 4.9, 4.2, 3.7] as const;
export const zoneAngle = (zone: number) => (zone - 1.5) * STEP;

export interface Hung {
  card: Card;
  zone: number;
  row: number;
}
export const hungIn = (nr: number, all: readonly Card[]): Hung[] =>
  wallOf(ROOMS[nr].id, all).flatMap((cards, zone) =>
    cards.map((card, row) => ({ card, zone, row })),
  );

/** Where a card hangs, which way it looks, and how well you see it. `down`: how many rows you scrolled. */
export function placeOf(nr: number, zone: number, row: number, down: number) {
  const a = zoneAngle(zone);
  const [x, z] = inFrontOf(nr, a, HANGS[zone]);
  const y = TOP - (row - down) * ROW;
  const seen = Math.max(0, Math.min(1, (3.75 - y) / 0.5, (y - 0.15) / 0.3));
  return { at: [x, y, z] as V3, yaw: DOMES[nr].out - a + Math.PI, seen };
}
/** How far down a part of the wall goes. */
export const deepest = (cards: number) => Math.max(0, Math.min(MOST, cards) - 2);

/** One light on the roof for each card: the seeds of a sunflower, so that a full room is a full flower. */
export function seed(nr: number, i: number): V3 {
  const d = DOMES[nr];
  const a = i * 2.39996;
  const down = Math.min(1.25, 0.235 * Math.sqrt(i + 0.4));
  const r = (d.r + 0.06) * Math.sin(down);
  return [d.x + Math.sin(a) * r, (d.r + 0.06) * Math.cos(down) * FLAT, d.z + Math.cos(a) * r];
}

/** Where the two of a room stand, and which way they look: at the wall, each at one end of it. */
export type View = 'table' | 'wall' | 'team';
const WORK: Record<View, { a: number; far: number; turn: number }> = {
  // Beside the model, hands on it; out of the way of the wall; or before you, to say what they do.
  table: { a: 0.6, far: 3.5, turn: 1.9 },
  wall: { a: 2.2, far: 3, turn: 0.7 },
  team: { a: 0.19, far: 3.2, turn: 2.75 },
};
export function workAt(nr: number, i: number, view: View = 'table'): { at: Spot; yaw: number } {
  const side = i ? 1 : -1;
  const { a, far, turn } = WORK[view];
  return { at: inFrontOf(nr, side * a, far), yaw: DOMES[nr].out + side * turn };
}
export const solids = (): [number, number, number][] =>
  DOMES.flatMap((_, nr) =>
    [0, 1].map((i): [number, number, number] => {
      const [x, z] = workAt(nr, i).at;
      return [x * SIZE, z * SIZE, 0.35 * SIZE];
    }),
  );

/* ── What you see ─────────────────────────────────────────── */

const LEAN = 0.5;
/** The whole plan, from above, however wide the picture is. */
export function fromAbove(wide: number): Shot {
  const fov = 40;
  const seen = Math.tan(((wide < 1 ? fov * 1.45 : fov) * Math.PI) / 360);
  const far = Math.max(27 / (seen * wide), 29 / seen);
  // Lying down the words are under the plan, upright there is room for both.
  const z = wide < 1 ? -1 : 1.2;
  const at: V3 = [0, far * Math.cos(LEAN), far * Math.sin(LEAN) + z];
  return { at, to: at, look: [0, 0, z], fov, time: 40 };
}
/** The wall of a room, `zone` of it in the middle of the picture. */
export function atWall(nr: number, zone: number, wide: number): Shot {
  const [x, z] = from(nr, wide, 0, 3.2);
  const [lx, lz] = inFrontOf(nr, zoneAngle(zone), 4);
  const at: V3 = [x, EYE, z];
  return { at, to: at, look: [lx, wide < 1 ? 1.35 : 1.55, lz], fov: 50, time: 40 };
}
/** Which part of the wall is in the middle: upright the one you read, otherwise as much as fits round it. */
export const facing = (zone: number, wide: number) => {
  const end = wide < 1 ? 0 : wide < 1.5 ? 0.8 : 1.5;
  return Math.max(end, Math.min(ZONES.length - 1 - end, zone));
};

/* ── The table ────────────────────────────────────────────── */

/** Where the model of a room floats: in front of you, before its wall. */
export const TABLE = { far: 3.3, y: 1.95 } as const;
export const tableAt = (nr: number): Spot => inFrontOf(nr, 0, TABLE.far);
/** The model of a room, near enough to touch. */
export function atTable(nr: number, wide: number): Shot {
  const [x, z] = from(nr, wide, 0.5, 1.6);
  const [lx, lz] = tableAt(nr);
  const at: V3 = [x, EYE + 0.15, z];
  return { at, to: at, look: [lx, wide < 1 ? 1.5 : 1.3, lz], fov: wide < 1 ? 50 : 54, time: 40 };
}
