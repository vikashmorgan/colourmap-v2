/**
 * Free roam (docs/specs/drive-free-roam.md): what you ride and where on Mars you start are two
 * choices, and every ride goes to every place. Asked 2026-12-27: "you can choose different rides to
 * travel across the landscapes. You can choose different starting spots". Pure: no three.js.
 */

import type { Begin } from './lizard-land';
import { LONE, onLone } from './lone-buildings';

const picture = (kind: 'rides' | 'spots', name: string) => `/space-robots/${kind}/${name}.webp`;

export const ROAM_RIDES = [
  {
    id: 'bike',
    name: 'Hover bikes',
    line: 'Nine bikes, no wheels',
    picture: '/space-robots/bikes/cruiser.webp',
  },
  {
    id: 'velo',
    name: 'Petit Vélo',
    line: 'Pedal, hop, ring the bell',
    picture: picture('rides', 'velo'),
  },
  {
    id: 'lizard',
    name: 'Lizard',
    line: 'Climbs rocks, breathes fire',
    picture: picture('rides', 'lizard'),
  },
  {
    id: 'megalodon',
    name: 'Megalodon',
    line: 'Golden, swims over the sand',
    picture: picture('rides', 'megalodon'),
  },
  {
    id: 'snail',
    name: 'Space snail',
    line: 'Rolls off like a comet',
    picture: picture('rides', 'snail'),
  },
  {
    id: 'seahorse',
    name: 'Seahorse',
    line: 'Floats on glass fins',
    picture: picture('rides', 'seahorse'),
  },
  {
    id: 'ship',
    name: 'Your ship',
    line: 'Endless boost, over all of Mars',
    picture: picture('rides', 'ship'),
  },
  { id: 'foot', name: 'On foot', line: 'Just your robot', picture: picture('rides', 'foot') },
] as const;
export type RoamRide = (typeof ROAM_RIDES)[number]['id'];

const facing = (at: [number, number], to: [number, number]): Begin => ({
  at,
  yaw: Math.atan2(to[0] - at[0], to[1] - at[1]),
});

/** Where you may start. You are not kept there: all of Mars is open from each. */
export const ROAM_SPOTS = [
  {
    id: 'dunes',
    name: 'The Dunes',
    line: 'Soft sand under the fallen ring',
    begin: facing([-640, 2590], [-300, 3900]),
  },
  {
    id: 'oasis',
    name: 'Golden Oasis',
    line: 'Blue water, palms, gold domes',
    begin: facing([2010, 1870], [2400, 2500]),
  },
  {
    id: 'towers',
    name: 'The Towers',
    line: 'The tall city, down in its streets',
    begin: facing([1240, 560], [2000, 0]),
  },
  {
    id: 'domes',
    name: 'Dome City',
    line: 'Gardens under golden glass',
    begin: facing([-420, 820], [100, 1320]),
  },
  {
    id: 'wall',
    name: 'Capsule Wall',
    line: 'Homes stacked up a cliff',
    begin: facing([-1500, -1100], [-2310, -1400]),
  },
  {
    id: 'mesas',
    name: 'The Tabletops',
    line: 'Towns on flat mountains',
    begin: facing([1750, -1350], [2050, -1650]),
  },
  {
    id: 'rally',
    name: 'Race Track',
    line: 'The rally plain, all yours',
    begin: facing([-1500, -3230], [-900, -3330]),
  },
  {
    id: 'clay',
    name: 'Clay Town',
    line: 'Wind towers behind a wall',
    begin: facing([2980, 1750], [3500, 1990]),
  },
  {
    id: 'post',
    name: 'Sky Post',
    line: 'Tin birds bring the letters',
    begin: facing(onLone(LONE.post, -46, 104), onLone(LONE.post, 0, 0)),
  },
  {
    id: 'station',
    name: 'Red Lamp Station',
    line: 'An old pump, still turning',
    begin: facing(onLone(LONE.station, -52, 96), onLone(LONE.station, 0, 0)),
  },
  {
    id: 'scrap',
    name: 'Scrap Tower',
    line: 'A village up a broken wall',
    begin: facing(onLone(LONE.scrap, -36, 170), onLone(LONE.scrap, 12, 0)),
  },
].map((s) => ({ ...s, picture: picture('spots', s.id) }));
export type RoamSpot = (typeof ROAM_SPOTS)[number];

export const roamHref = (ride: RoamRide, spot: string) =>
  `/space-robots/ride?on=${ride}&from=${spot}`;

/** A free ride, as the address of its page says it: what you ride, and where you begin. */
export interface Roaming {
  on: RoamRide;
  begin: Begin;
}

/** Reads the address; what it does not know becomes the first of its kind. */
export function roamingOf(on: unknown, from: unknown): Roaming {
  return {
    on: ROAM_RIDES.find((r) => r.id === on)?.id ?? ROAM_RIDES[0].id,
    begin: (ROAM_SPOTS.find((s) => s.id === from) ?? ROAM_SPOTS[0]).begin,
  };
}
