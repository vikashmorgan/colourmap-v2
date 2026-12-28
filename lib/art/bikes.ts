/**
 * The hover bikes (docs/specs/drive-bike.md, "The bikes"): their names, and what each one is
 * good at. Pure: no three.js. How they look is components/ride/bikes.
 */

export const BIKE_IDS = [
  'racer',
  'cruiser',
  'chopper',
  'bobber',
  'bagger',
  'vintage',
  'nomad',
  'wanderer',
  'speeder',
] as const;
export type BikeId = (typeof BIKE_IDS)[number];

/** How one goes: metres a second, seconds, and how readily it turns and holds its line. */
export interface BikeFeel {
  cruise: number;
  pickUp: number;
  boost: { speed: number; time: number; rest: number };
  leap: number;
  /** Against the Racer's 1. */
  turn: number;
  /** How fast its way comes round to where it points: lower slides more. */
  grip: number;
  /** How high its engine sings, against the Racer's 1. */
  voice: number;
}

export interface BikeKind {
  id: BikeId;
  name: string;
  /** What it is best at, in a word or three. */
  best: string;
  /** What it is, and what it does best. */
  line: string;
  picture: string;
  /** The paint it came in. The Racer wears your robot's in place of it. */
  own: string;
  feel: BikeFeel;
}

const kind = (
  id: BikeId,
  name: string,
  best: string,
  line: string,
  own: string,
  feel: BikeFeel,
): BikeKind => ({
  id,
  name,
  best,
  line,
  picture: `/space-robots/bikes/${id}.webp`,
  own,
  feel,
});

export const BIKES: BikeKind[] = [
  kind('racer', 'The Racer', 'Fastest', 'In your robot’s own paint. The fastest.', '#ab7426', {
    cruise: 48,
    pickUp: 22,
    boost: { speed: 90, time: 3.2, rest: 4 },
    leap: 11,
    turn: 1,
    grip: 3.4,
    voice: 1,
  }),
  kind(
    'cruiser',
    'The Cruiser',
    'Widest slides',
    'Old sandy chrome, high bars. Slow, wide slides.',
    '#b9a98a',
    {
      cruise: 38,
      pickUp: 15,
      boost: { speed: 70, time: 4, rest: 4.5 },
      leap: 9,
      turn: 0.95,
      grip: 2.2,
      voice: 0.7,
    },
  ),
  kind(
    'chopper',
    'The Chopper',
    'Fast in a line',
    'Forks as long as the rest of it. Fast in a line, slow to turn.',
    '#1c1815',
    {
      cruise: 46,
      pickUp: 16,
      boost: { speed: 80, time: 4.4, rest: 4 },
      leap: 8,
      turn: 0.78,
      grip: 2.8,
      voice: 0.66,
    },
  ),
  kind(
    'bobber',
    'The Bobber',
    'Quick start',
    'Short, low, nothing it does not need. Quick off the line.',
    '#b3a17c',
    {
      cruise: 40,
      pickUp: 28,
      boost: { speed: 74, time: 2.8, rest: 4 },
      leap: 10,
      turn: 1.15,
      grip: 3.2,
      voice: 0.76,
    },
  ),
  kind(
    'bagger',
    'The Bagger',
    'Heavy and steady',
    'The leader’s ride: a winged shield and two hard cases.',
    '#5a1411',
    {
      cruise: 42,
      pickUp: 17,
      boost: { speed: 76, time: 4.6, rest: 4 },
      leap: 7,
      turn: 0.86,
      grip: 3.8,
      voice: 0.62,
    },
  ),
  kind(
    'vintage',
    'The Vintage',
    'Strongest start',
    'One bare engine: you ride it standing. Pulls away hardest.',
    '#3a3f36',
    {
      cruise: 42,
      pickUp: 32,
      boost: { speed: 82, time: 2.6, rest: 3.4 },
      leap: 10,
      turn: 0.9,
      grip: 3,
      voice: 0.84,
    },
  ),
  kind(
    'nomad',
    'The Nomad',
    'Tightest turns',
    'Scrap and blankets. Turns tightest, leaps highest.',
    '#8d8674',
    {
      cruise: 36,
      pickUp: 24,
      boost: { speed: 64, time: 3, rest: 3.4 },
      leap: 15,
      turn: 1.3,
      grip: 4.4,
      voice: 1.25,
    },
  ),
  kind(
    'wanderer',
    'The Wanderer',
    'Longest boost',
    'A sharp nose, a blade of light. Its boost burns longest.',
    '#621b18',
    {
      cruise: 44,
      pickUp: 18,
      boost: { speed: 76, time: 6, rest: 5 },
      leap: 10,
      turn: 0.95,
      grip: 3.6,
      voice: 0.95,
    },
  ),
  kind(
    'speeder',
    'The Speeder',
    'Steady at speed',
    'Half bike, half ship: two big engines. Steady at speed.',
    '#cd6a1c',
    {
      cruise: 46,
      pickUp: 20,
      boost: { speed: 84, time: 3.6, rest: 4 },
      leap: 8,
      turn: 0.85,
      grip: 5,
      voice: 0.9,
    },
  ),
];

/**
 * The paint you gave a bike (docs/specs/drive-bike.md, "The garage"). Null and 'own' are what it came
 * with. The colours to choose from are the robot's own paints (robot-build.ts), or one you mix.
 */
export interface BikeCoat {
  main: string | null;
  second: string | null;
  finish: BikeFinish;
  lamp: BikeLamp;
  light: BikeLight;
  tank: BikeTank;
  nose: BikeNose;
}
export const BIKE_FINISHES = [
  { id: 'own', name: 'As it came' },
  { id: 'worn', name: 'Old and chipped' },
  { id: 'clean', name: 'Fresh paint' },
  { id: 'chrome', name: 'Old chrome' },
] as const;
export type BikeFinish = (typeof BIKE_FINISHES)[number]['id'];
/** The shapes of a lamp, and the colours of all its lights: the neon of the towns. */
export const BIKE_LAMPS = [
  { id: 'ring', name: 'Ring' },
  { id: 'slit', name: 'Blade' },
  { id: 'bars', name: 'Three bars' },
  { id: 'gate', name: 'Triangle' },
  { id: 'bulb', name: 'Bulb' },
] as const;
export type BikeLamp = (typeof BIKE_LAMPS)[number]['id'];
export const BIKE_LIGHTS = [
  { id: 'amber', name: 'Orange neon', hex: '#ff7426' },
  { id: 'red', name: 'Red neon', hex: '#ff3a20' },
  { id: 'warm', name: 'Warm white', hex: '#ffc27a' },
] as const;
export type BikeLight = (typeof BIKE_LIGHTS)[number]['id'];
/** Parts you can swap: the tank, and the rocket on the forks. */
export const BIKE_TANKS = [
  { id: 'own', name: 'As it came' },
  { id: 'slim', name: 'Slim' },
  { id: 'full', name: 'Big and round' },
  { id: 'drum', name: 'Old drum' },
] as const;
export type BikeTank = (typeof BIKE_TANKS)[number]['id'];
export const BIKE_NOSES = [
  { id: 'own', name: 'As it came' },
  { id: 'missile', name: 'Missile' },
  { id: 'modern', name: 'Modern rocket' },
  { id: 'vintage', name: 'Vintage rocket' },
] as const;
export type BikeNose = (typeof BIKE_NOSES)[number]['id'];
/** What can be swapped on which: the road bikes, for now. */
export const swaps = (id: BikeId): { tank: boolean; nose: boolean } => ({
  tank: ['cruiser', 'chopper', 'bobber', 'bagger'].includes(id),
  nose: ['cruiser', 'chopper', 'bobber', 'bagger', 'nomad'].includes(id),
});
export const OWN_COAT: BikeCoat = {
  main: null,
  second: null,
  finish: 'own',
  lamp: 'ring',
  light: 'amber',
  tank: 'own',
  nose: 'own',
};

export const bikeOf = (id: BikeId): BikeKind => BIKES.find((b) => b.id === id) ?? BIKES[0];

/** The one you chose last, kept on the device. */
const KEY = 'ride.bike';

export function loadBike(): BikeId {
  try {
    const id = window.localStorage.getItem(KEY);
    return BIKE_IDS.find((b) => b === id) ?? 'racer';
  } catch {
    // Storage may be shut off; the choice then lasts as long as the page.
    return 'racer';
  }
}

export function keepBike(id: BikeId) {
  try {
    window.localStorage.setItem(KEY, id);
  } catch {
    // As above.
  }
}

const COATS = 'ride.bike.paint';
const isHex = (v: unknown): v is string => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);

function coats(): Partial<Record<BikeId, Partial<BikeCoat>>> {
  try {
    const all = JSON.parse(window.localStorage.getItem(COATS) ?? '{}');
    return all && typeof all === 'object' ? all : {};
  } catch {
    // Shut off, or not ours: every bike as it came.
    return {};
  }
}

/** The coat you last gave this bike. */
export function loadCoat(id: BikeId): BikeCoat {
  const { main, second, finish, lamp, light, tank, nose } = coats()[id] ?? {};
  return {
    main: isHex(main) ? main : null,
    second: isHex(second) ? second : null,
    finish: BIKE_FINISHES.find((f) => f.id === finish)?.id ?? 'own',
    lamp: BIKE_LAMPS.find((l) => l.id === lamp)?.id ?? OWN_COAT.lamp,
    light: BIKE_LIGHTS.find((l) => l.id === light)?.id ?? OWN_COAT.light,
    tank: BIKE_TANKS.find((t) => t.id === tank)?.id ?? 'own',
    nose: BIKE_NOSES.find((n) => n.id === nose)?.id ?? 'own',
  };
}

export function keepCoat(id: BikeId, coat: BikeCoat) {
  try {
    window.localStorage.setItem(COATS, JSON.stringify({ ...coats(), [id]: coat }));
  } catch {
    // As above.
  }
}
