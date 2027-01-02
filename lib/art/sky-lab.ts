/**
 * The aliens' Sky Maps lab (docs/specs/drive-sky-lab.md): what is studied in it, where everything stands
 * and where you can walk. Pure, no three.js. Drawn in metres for people of 1.8 m and shown `SIZE` times
 * as big, like the jazz cellar.
 */

import type { Shot } from './bar-shots';
import type { Spot } from './town-walk';

export const SIZE = 1.62;
const TAU = Math.PI * 2;

/* ── What they study ──────────────────────────────────────── */

/** The themes of Sky Maps, each with the two colours of its cards. */
export const THEMES = [
  { id: 'elegance', name: 'Elegance', colours: ['#c9cf86', '#f0c470'] },
  { id: 'art', name: 'Art', colours: ['#c77ee0', '#9b7cec'] },
  { id: 'tech', name: 'Tech', colours: ['#8a9be8', '#7cb8dc'] },
  { id: 'night', name: 'Nightlife', colours: ['#f6c670', '#f2a065'] },
  { id: 'community', name: 'Community', colours: ['#ef9a86', '#e67f9a'] },
  { id: 'fashion', name: 'Fashion', colours: ['#e58bb4', '#d57bd6'] },
  { id: 'body', name: 'Body', colours: ['#f3ab76', '#ee8a72'] },
  { id: 'calm', name: 'Calm', colours: ['#8fd0c4', '#7fb391'] },
] as const;
/** What they are at when you come in. */
export const FIRST_THEME = 1;
export type ThemeId = (typeof THEMES)[number]['id'];

export type BenchId = 'cards' | 'boxes' | 'building' | 'shapes' | 'light' | 'bodies';
export interface Bench {
  id: BenchId;
  name: string;
  /** What they try to find out there, what is known so far, and what comes next: the words of the Sky
   * Maps design book, whose families these are. */
  ask: string;
  know: string;
  next: string;
  ways: readonly [string, string, string];
  /** Which of them it shows when you come in. */
  first: 0 | 1 | 2;
}
export const BENCHES: readonly Bench[] = [
  {
    id: 'cards',
    name: 'The cards',
    ask: 'How do you look through plans without getting tired?',
    know: 'The ring is by far the best way to move cards.',
    next: 'A box becomes a card, in one move.',
    ways: ['One ring', 'Two rings', 'Spiral'],
    first: 0,
  },
  {
    id: 'boxes',
    name: 'The boxes',
    ask: 'How do you choose without thinking too hard?',
    know: 'Boxes are best for a question or a mood.',
    next: 'Squares that turn into a wheel, then a burst.',
    ways: ['Boxes', 'Wheel', 'Burst'],
    first: 0,
  },
  {
    id: 'building',
    name: 'The building',
    ask: 'Can a city show you when it is alive?',
    know: 'The turning corner, and the pillars of squares.',
    next: 'Is a week in pillars easier, or a tower that turns?',
    ways: ['Week', 'Tower', 'District'],
    first: 0,
  },
  {
    id: 'shapes',
    name: 'Melting shapes',
    ask: 'How does a group of people look before they meet?',
    know: 'Fuller shapes say more than just a few dots.',
    next: 'Your own inkblot, on your first card.',
    ways: ['Apart', 'Leaning in', 'One body'],
    first: 1,
  },
  {
    id: 'light',
    name: 'The light',
    ask: 'How does the app feel calm?',
    know: 'Warm gold, and one shape that flows into the next.',
    next: 'From stars to a sphere, when a gathering becomes a plan.',
    ways: ['Wishes', 'Gathering', 'A plan'],
    first: 1,
  },
  {
    id: 'bodies',
    name: 'The bodies',
    ask: 'Can one body live in the app and in the game?',
    know: 'What we find in one place goes back to the other.',
    next: 'Five moves that both need, in light, heat or robot.',
    ways: ['Alone', 'In step', 'Together'],
    first: 1,
  },
];

/* ── The room, as it is drawn ─────────────────────────────── */

export const ROOM = { r: 11, eye: 3.4, high: 8.4 } as const;
export const TABLE = { r: 1.25, y: 1.32 } as const;
/** The benches stand in a ring; the seventh place in it is the way in, toward +z. */
const RING = 7.5;
export const PLINTH = 1.2;
/** How high the middle of what floats over a bench is. */
export const FLOATS = 1.95;

export interface Stand {
  x: number;
  z: number;
  /** Its front looks to the middle of the room. */
  yaw: number;
}
export const STANDS: readonly Stand[] = BENCHES.map((_, i) => {
  const a = ((i + 1) / 7) * TAU;
  return { x: Math.sin(a) * RING, z: Math.cos(a) * RING, yaw: a + Math.PI };
});

/** From a bench's own space (x to your right as you face it from the middle, z toward you) to the room. */
export function inRoom(s: Stand, x: number, z: number): Spot {
  const [c, n] = [Math.cos(s.yaw), Math.sin(s.yaw)];
  return [s.x + x * c + z * n, s.z - x * n + z * c];
}
/** Where the one who works there stands, where you stand to watch, and where the notes hang. */
export const WORKER = { x: 1.72, z: 0.5 } as const;
export const VISITOR = { x: -2.35, z: 1.1 } as const;
export const NOTES = { x: -2.3, y: 2.6, z: -0.6 } as const;

/** The mushrooms along the edge, between two benches each. */
export const MUSHROOMS = STANDS.map((_, i) => {
  const a = ((i + 1.5) / 7) * TAU;
  return { x: Math.sin(a) * 9.3, z: Math.cos(a) * 9.3 };
}).slice(0, 5);

/* ── Walking in it (the game's metres) ────────────────────── */

export const REACH = ROOM.r * SIZE + 2;
export const COMES_IN = { x: 0, z: 8.2 * SIZE, yaw: Math.PI } as const;
const EDGE = ROOM.r - 1.1;

export const closedAt = (gx: number, gz: number) => Math.hypot(gx, gz) / SIZE > EDGE;

/** Everything round that stops you: middle x and z, and how wide. */
export function solids(): [number, number, number][] {
  const out: [number, number, number][] = [[0, 0, TABLE.r + 0.15]];
  for (const s of STANDS) {
    out.push([s.x, s.z, PLINTH]);
    const [x, z] = inRoom(s, WORKER.x, WORKER.z);
    out.push([x, z, 0.3]);
  }
  for (const m of MUSHROOMS) out.push([m.x, m.z, 0.5]);
  return out.map(([x, z, r]) => [x * SIZE, z * SIZE, r * SIZE]);
}

/** How far the camera can go back from here before it is outside. */
export function backFrom(x: number, z: number, dx: number, dz: number, far: number): number {
  for (let d = 0.25; d < far; d += 0.25)
    if (Math.hypot(x + dx * d, z + dz * d) > (ROOM.r - 0.5) * SIZE) return Math.max(0.8, d - 0.25);
  return far;
}
/** How high it may be there: under the ribs. */
export const underRoof = (x: number, z: number) => {
  const u = Math.min(1, Math.hypot(x, z) / SIZE / ROOM.r);
  return (2.6 + (ROOM.high - 3.2) * Math.sqrt(1 - u * u)) * SIZE;
};

/** What you can stop at: a bench by its number, or the table in the middle. */
export type Stop = number | 'table';

export function nearest([gx, gz]: Spot): Stop | null {
  const [x, z] = [gx / SIZE, gz / SIZE];
  if (Math.hypot(x, z) < TABLE.r + 1.5) return 'table';
  let best: number | null = null;
  let off = PLINTH + 1.9;
  STANDS.forEach((s, i) => {
    const d = Math.hypot(x - s.x, z - s.z);
    if (d < off) [best, off] = [i, d];
  });
  return best;
}
/** `?at=` of the page: the id of a bench, or the table. */
export function stopOf(at: string | null): Stop | null {
  if (at === 'table') return at;
  const i = BENCHES.findIndex((b) => b.id === at);
  return i < 0 ? null : i;
}

/** The picture you have of it once you stopped. `wide`: how much wider than high it is; the narrower, the
 * further back you stand, so that the notes stay in. Held upright they cannot. */
export function shotOf(stop: Stop, wide = 1.78): Shot {
  if (stop === 'table')
    return { at: [0, 2.5, 6.6], to: [0, 2.5, 6.4], look: [0, 2.75, 0], fov: 50, time: 40 };
  const s = STANDS[stop];
  const at = (far: number, y: number): [number, number, number] => {
    const [x, z] = inRoom(s, 0, far);
    return [x, y, z];
  };
  const far = wide < 1 ? 4.3 : Math.min(5.5, Math.max(4.3, 7.8 / wide));
  return { at: at(far, 2), to: at(far, 2), look: [s.x, FLOATS - 0.3, s.z], fov: 42, time: 40 };
}
