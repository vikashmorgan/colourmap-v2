/**
 * Who you can race as (docs/specs/drive-bike-racers.md): your own robot, or one of the riders, each
 * with the bike they come on. Pure: no three.js. How they look is components/riders.
 */

import { type BikeCoat, type BikeId, loadBike, loadCoat, OWN_COAT } from './bikes';

export const RACER_IDS = ['you', 'skink', 'buzzard', 'ram', 'hound'] as const;
export type RacerId = (typeof RACER_IDS)[number];

export interface RacerKind {
  id: RacerId;
  name: string;
  /** Who that is, in a few words. */
  line: string;
  /** The bike they come on and its paint; your robot comes on the one you chose last. */
  own: { bike: BikeId; coat: BikeCoat } | null;
}

const coat = (main: string, second: string): BikeCoat => ({
  ...OWN_COAT,
  main,
  second,
  finish: 'worn',
});

/** All but your robot. */
export const RIDER_KINDS = {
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
    own: { bike: 'chopper', coat: coat('#a5702a', '#3a2c22') },
  },
} satisfies Record<Exclude<RacerId, 'you'>, Omit<RacerKind, 'id'>>;

export const racerOf = (id: RacerId): RacerKind =>
  id === 'you'
    ? { id, name: 'Your robot', line: 'The one you built', own: null }
    : { id, ...RIDER_KINDS[id] };

/** The bike they stand on when you look at them. */
export const bikeFor = (id: RacerId): BikeId => racerOf(id).own?.bike ?? loadBike();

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
