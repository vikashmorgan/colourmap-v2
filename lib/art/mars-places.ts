/**
 * The places on the map of Mars (docs/specs/drive-mars-map.md), and which of them you have found.
 * A place lights up the first time you come near it and stays lit on this device.
 */

import { HARVEST, MINE } from './deep-mine';
import { DESERT_TOWN } from './desert-town';
import { MARS_ARCH } from './mars-city';
import { OASIS } from './mars-oasis';
import { FALLEN_RING } from './mars-ring';
import { MARS_CLIFF, MARS_CRATER } from './mars-towns';

/** Whose place it is, which gives its name its colour. */
export type MarsSide = 'rebels' | 'rich' | 'open';

export interface MarsPlace {
  id: string;
  name: string;
  /** Its middle (m), and for a long place such as the wall, its other end. */
  x: number;
  z: number;
  end?: [number, number];
  /** How near you must come to find it, and how much of the map it lights (m). */
  reach: number;
  lit: number;
  /** How high its name floats over the map (m), and which spot of it the name stands on. */
  high: number;
  tag?: [number, number];
  side: MarsSide;
  /** What it is, in a few words. */
  line: string;
}

/** Where you are on Mars and the way you face (0 is +z). */
export interface MarsSpot {
  x: number;
  z: number;
  yaw: number;
}

const wallX = MARS_CLIFF.x - MARS_CLIFF.deep / 2;

export const MARS_PLACES: MarsPlace[] = [
  {
    id: 'gate',
    name: 'Space Gate',
    x: -800,
    z: -150,
    reach: 350,
    lit: 800,
    high: 60,
    side: 'open',
    line: 'The way back up to the stars.',
  },
  {
    id: 'dunes',
    name: 'The Dunes',
    x: -300,
    z: 2900,
    reach: 620,
    lit: 1150,
    high: 20,
    side: 'open',
    line: 'Soft sand, robot lizards, and crabs under it.',
  },
  {
    id: 'ring',
    name: 'Fallen Ring',
    x: FALLEN_RING.x,
    z: FALLEN_RING.z,
    reach: 480,
    lit: 900,
    high: 860,
    side: 'open',
    line: 'A copper ring ship, half sunk in the sand.',
  },
  {
    id: 'mounds',
    name: 'The Mounds',
    x: 1350,
    z: 3500,
    reach: 420,
    lit: 700,
    high: 40,
    side: 'open',
    line: 'Hollow hills. Something lives inside.',
  },
  {
    id: 'wall',
    name: 'Capsule Wall',
    x: wallX,
    z: MARS_CLIFF.z0,
    end: [wallX, MARS_CLIFF.z1],
    reach: 520,
    lit: 800,
    high: MARS_CLIFF.high,
    tag: [wallX, -1500],
    side: 'rebels',
    line: 'Homes stacked up a cliff. Rebel ground.',
  },
  {
    id: 'mesas',
    name: 'The Tabletops',
    x: 1850,
    z: -2150,
    reach: 850,
    lit: 1500,
    high: 390,
    side: 'rebels',
    line: 'Towns on flat mountains. Rebel ground.',
  },
  {
    id: 'oasis',
    name: 'Golden Oasis',
    x: OASIS.x,
    z: OASIS.z,
    reach: 700,
    lit: 1150,
    high: 180,
    side: 'rich',
    line: 'Blue water under golden domes.',
  },
  {
    id: 'clay',
    name: 'Clay Town',
    x: DESERT_TOWN.x,
    z: DESERT_TOWN.z,
    reach: 480,
    lit: 750,
    high: 148,
    side: 'open',
    line: 'Clay houses and wind towers behind a wall.',
  },
  {
    id: 'domes',
    name: 'Dome City',
    x: 150,
    z: 1320,
    reach: 560,
    lit: 900,
    high: 220,
    side: 'open',
    line: 'Gardens and streets under glass.',
  },
  {
    id: 'crater',
    name: 'Crater City',
    x: MARS_CRATER.x,
    z: MARS_CRATER.z,
    reach: 720,
    lit: 1050,
    high: 330,
    side: 'open',
    line: 'A city round a green lake, inside a crater.',
  },
  {
    id: 'mine',
    name: 'Deep Mine',
    x: MINE.x,
    z: MINE.z,
    reach: 760,
    lit: 1100,
    high: 0,
    side: 'open',
    line: 'A road winding down to a red lake.',
  },
  {
    id: 'terraces',
    name: 'Red Terraces',
    x: HARVEST.x,
    z: HARVEST.z,
    reach: 540,
    lit: 850,
    high: HARVEST.high,
    side: 'open',
    line: 'Steps of glowing pools.',
  },
  {
    id: 'towers',
    name: 'The Towers',
    x: 1950,
    z: 0,
    reach: 680,
    lit: 1050,
    high: 820,
    side: 'open',
    line: 'The tall city, with the train running through.',
  },
  {
    id: 'factory',
    name: 'Pulse Factory',
    x: MARS_ARCH.x,
    z: MARS_ARCH.z,
    reach: 420,
    lit: 750,
    high: 240,
    side: 'open',
    line: 'Pipes and chimneys that beat like a heart.',
  },
  {
    id: 'race',
    name: 'Mars Rally',
    x: -420,
    z: -2830,
    reach: 950,
    lit: 1600,
    high: 0,
    side: 'open',
    line: 'The race track between the red buttes.',
  },
];

/** Metres over the ground from a spot to a place: to its nearest point, for a long one. */
export function wayTo(p: MarsPlace, at: { x: number; z: number }): number {
  if (!p.end) return Math.hypot(at.x - p.x, at.z - p.z);
  const [ex, ez] = [p.end[0] - p.x, p.end[1] - p.z];
  const u = ((at.x - p.x) * ex + (at.z - p.z) * ez) / (ex * ex + ez * ez);
  const t = Math.max(0, Math.min(1, u));
  return Math.hypot(at.x - p.x - ex * t, at.z - p.z - ez * t);
}

/** How far it is, to read: "80 m", "2.2 km". */
export const sayWay = (m: number) =>
  m < 995 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(1)} km`;

/** The places you have just come to that you had not found before. */
export const newPlaces = (at: { x: number; z: number }, found: readonly string[]): MarsPlace[] =>
  MARS_PLACES.filter((p) => !found.includes(p.id) && wayTo(p, at) <= p.reach);

/** Where the places you have found are kept on this device. */
export const FOUND_KEY = 'drive.space.mars.found';

type Shelf = Pick<Storage, 'getItem' | 'setItem'> | null;

/** The places found on this device (none when nothing is kept, or it is broken). */
export function loadFound(shelf: Shelf): string[] {
  try {
    const x = JSON.parse(shelf?.getItem(FOUND_KEY) ?? '[]');
    return Array.isArray(x) ? MARS_PLACES.filter((p) => x.includes(p.id)).map((p) => p.id) : [];
  } catch {
    return [];
  }
}

export function saveFound(shelf: Shelf, found: readonly string[]) {
  try {
    shelf?.setItem(FOUND_KEY, JSON.stringify(found));
  } catch {
    // Storage full or off: the map keeps them for this visit.
  }
}
