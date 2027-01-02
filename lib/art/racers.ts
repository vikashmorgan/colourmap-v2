/**
 * Who you can race as (docs/specs/drive-bike-racers.md): your own robot, or one of the riders, each
 * with the bike they come on. Pure: no three.js. How they look is components/riders.
 */

import { type BikeCoat, type BikeId, bikeOf, loadBike, loadCoat, OWN_COAT } from './bikes';

export const RACER_IDS = [
  'you',
  // The main racers, whom you meet all through the game.
  'comrade',
  'hask',
  'hound',
  'nine',
  'fathom',
  'velvet',
  'skink',
  'buzzard',
  'ram',
] as const;
export type RacerId = (typeof RACER_IDS)[number];

export interface RacerRide {
  bike: BikeId;
  coat: BikeCoat;
  /** What they ride is theirs alone (components/riders/machines): its name. `bike` is then the one in
   * the garage they would sit on. */
  machine?: string;
}

export interface RacerKind {
  id: RacerId;
  name: string;
  /** Who that is, in a few words. */
  line: string;
  /** The bike they come on and its paint; your robot comes on the one you chose last. */
  own: RacerRide | null;
}

const coat = (main: string, second: string, more: Partial<BikeCoat> = {}): BikeCoat => ({
  ...OWN_COAT,
  main,
  second,
  finish: 'worn',
  ...more,
});

/** All but your robot. */
export const RIDER_KINDS = {
  comrade: {
    name: 'The Comrade',
    line: 'Officer’s cap, red star',
    own: {
      bike: 'racer',
      coat: coat('#5f6641', '#3a3a26', { light: 'red', rear: 'triple' }),
      machine: 'the Red Star',
    },
  },
  hask: {
    name: 'Captain Hask',
    line: 'The big boss',
    own: {
      bike: 'bagger',
      coat: coat('#231a16', '#b98a3c', { pipes: 'dragon', finish: 'clean' }),
    },
  },
  skink: {
    name: 'Skink',
    line: 'The lizard',
    own: { bike: 'bobber', coat: coat('#7a3a22', '#c79a5c') },
  },
  buzzard: {
    name: 'Buzzard',
    line: 'The old vulture',
    own: { bike: 'vintage', coat: coat('#8c6b45', '#3d2b20') },
  },
  ram: {
    name: 'Ram',
    line: 'Exhaust pipes for horns',
    own: { bike: 'cruiser', coat: coat('#5d3a26', '#b99a6c') },
  },
  hound: {
    name: 'Hound',
    line: 'From the Dust Riders',
    own: {
      bike: 'chopper',
      coat: coat('#a5702a', '#3a2c22'),
      machine: 'the big Chopper',
    },
  },
  nine: {
    name: 'Number Nine',
    line: 'The mafia’s driver',
    own: {
      bike: 'speeder',
      coat: coat('#a50b08', '#e2d3b0', { finish: 'clean' }),
      machine: 'the red speeder',
    },
  },
  fathom: {
    name: 'Fathom',
    line: 'The miner',
    own: {
      bike: 'nomad',
      coat: coat('#6b3a24', '#4c4038', { nose: 'borer' }),
      machine: 'the two drills',
    },
  },
  velvet: {
    name: 'Velvet',
    line: 'The guitarist',
    own: {
      bike: 'wanderer',
      coat: coat('#6a4796', '#9a7fc4', { finish: 'clean', light: 'warm', lamp: 'slit' }),
      machine: 'the violet Wanderer',
    },
  },
} satisfies Record<Exclude<RacerId, 'you'>, Omit<RacerKind, 'id'>>;

export const racerOf = (id: RacerId): RacerKind =>
  id === 'you'
    ? { id, name: 'Your robot', line: 'The one you built', own: null }
    : { id, ...RIDER_KINDS[id] };

/** The bike they stand on when you look at them. */
export const bikeFor = (id: RacerId): BikeId => racerOf(id).own?.bike ?? loadBike();

/** What moves under them: `ride`, or for a machine of their own the bike it goes like. */
export const goesLike = (id: RacerId, ride: BikeId | 'own'): BikeId =>
  ride === 'own' ? bikeFor(id) : ride;

/** What they race on unless you give them another: the machine of their own, or that bike. */
export const rideOf = (id: RacerId): BikeId | 'own' =>
  racerOf(id).own?.machine ? 'own' : bikeFor(id);

/** What that is called. */
export const rideName = (id: RacerId): string =>
  racerOf(id).own?.machine ?? bikeOf(bikeFor(id)).name;

/** Any of the others but the one you look at, each as likely. */
export function randomRacer(not?: RacerId, chance: () => number = Math.random): RacerId {
  const all = RACER_IDS.filter((id) => id !== 'you' && id !== not);
  return all[Math.floor(chance() * all.length)];
}

const same = (a: BikeCoat, b: BikeCoat) =>
  (Object.keys(b) as (keyof BikeCoat)[]).every((k) => a[k] === b[k]);

/** The paint a bike wears with somebody on it: yours if you painted it, else what they came with. */
export function coatFor(id: RacerId, bike: BikeId, painted = loadCoat(bike)): BikeCoat {
  const { own } = racerOf(id);
  return own?.bike === bike && same(painted, OWN_COAT) ? own.coat : painted;
}

const KEY = 'ride.racer';

/** Who you raced as last. */
export function loadRacer(): RacerId {
  try {
    const id = window.localStorage.getItem(KEY);
    return RACER_IDS.find((r) => r === id) ?? 'you';
  } catch {
    // Storage may be shut off; the choice then lasts as long as the page.
    return 'you';
  }
}

export function keepRacer(id: RacerId) {
  try {
    window.localStorage.setItem(KEY, id);
  } catch {
    // As above.
  }
}
