/** Where you can fight with a light blade (docs/specs/drive-blade.md), for the choice on screen. */

import { ARENA_IDS, ARENAS, type ArenaId, FORCE } from './duel-arenas';

export type PlaceId = 'ball' | ArenaId;

export interface PlaceChoice {
  id: PlaceId;
  name: string;
  /** What a full Force does there, in a few words. */
  power: string;
  picture: string;
}

const DOES: Record<ArenaId, string> = {
  temple: 'closes round your rival',
  mesa: 'hides you from them',
  dome: 'sends a wave over the floor',
  mine: 'shoots up through the ring',
  ring: 'falls through the great ring',
  throne: 'melts time round your rival',
  halo: 'dark, and they lose you',
  fire: 'runs along the ground to your rival',
};

const picture = (id: PlaceId) => `/blade-places/${id}.webp`;

export const PLACES: PlaceChoice[] = [
  {
    id: 'ball',
    name: 'The Ball Room',
    power: 'Weightless: everyone near floats',
    picture: picture('ball'),
  },
  ...ARENA_IDS.map((id) => ({
    id,
    name: ARENAS[id].name,
    power: `${FORCE[id].name}: ${DOES[id]}`,
    picture: picture(id),
  })),
];

/** The place an address names, or null to ask. */
export const placeOf = (name: string | null): PlaceId | null =>
  PLACES.find((p) => p.id === name)?.id ?? null;
