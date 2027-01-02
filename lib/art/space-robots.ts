/** The main menu of the whole game (docs/specs/drive-main-menu.md): its name, and where it leads. */

import type { RoomId } from './communist-insides';
import { TOWNS } from './faction-towns';
import { NEON_PLACE } from './neon-people';

export const GAME = 'Space Robots';
export const MENU_HREF = '/space-robots';
export const ROAM_HREF = '/space-robots/roam';
/** The jazz bar under the Mars city (docs/specs/drive-jazz-bars.md). */
export const CELLAR_HREF = `${MENU_HREF}/jazz-cellar`;
/** Where the aliens work on Sky Maps (docs/specs/drive-sky-lab.md). */
export const SKY_LAB_HREF = `${MENU_HREF}/sky-lab`;
export const SKY_COMPOUND_HREF = `${MENU_HREF}/sky-compound`;
/** Its music room (docs/specs/drive-music-room.md). */
export const MUSIC_ROOM_HREF = `${MENU_HREF}/music-room`;
/** The rooms of the communists (docs/specs/drive-communist-insides.md). */
export const communeHref = (room: RoomId) => `${MENU_HREF}/commune/${room}`;
/** The bikers' bar in the wreck of the Rebel town, and back out of it (docs/specs/drive-biker-bar.md). */
export const BIKER_BAR_HREF = `${MENU_HREF}/biker-bar`;
export const TOWN_FROM_BAR = '/rebel-town?from=bar';
/** Where the Robot Mafia eats (docs/specs/drive-mafia-restaurant.md). */
export const RESTAURANT_HREF = `${MENU_HREF}/mafia-restaurant`;
/** The story's own first page: begin or go on, free roam, sign in. */
export const STORY_HREF = '/story';

/** The two races on Mars, each a tap away (docs/specs/drive-waiting.md, "Straight to Mars"). */
export const RACES_HREF = `${ROAM_HREF}?show=races`;
/** How a menu asks the space game for Mars: one of its races, or the fight over it (`fly`). */
export const MARS_ASK = 'mars';
export const marsHref = (what: 'rally' | 'canyon' | 'fly') => `/space-play?${MARS_ASK}=${what}`;

export interface Place {
  href: string;
  name: string;
  line: string;
  picture: string;
}

const picture = (name: string) => `/space-robots/${name}.webp`;

export const RACES: Place[] = [
  {
    href: marsHref('rally'),
    name: 'Mars Rally',
    line: 'Open desert, hills and dark mines',
    picture: picture('spots/rally'),
  },
  {
    href: marsHref('canyon'),
    name: 'Canyon Race',
    line: 'Between high walls, through the old mine',
    picture: picture('canyon-race'),
  },
];

/** Where you can roam: what you ride, then where you walk, then space. */
export const PLACES: Place[] = [
  {
    href: '/geometry-field/ride',
    name: 'Lizard',
    line: 'Ride the dunes',
    picture: picture('lizard'),
  },
  {
    href: '/hover-bike',
    name: 'Hover bikes',
    line: 'Nine bikes, no wheels',
    picture: '/space-robots/bikes/cruiser.webp',
  },
  {
    href: '/petit-velo',
    name: 'Petit Vélo',
    line: 'Pedal the dunes',
    picture: picture('velo'),
  },
  {
    href: '/geometry-field/megalodon',
    name: 'Megalodon',
    line: 'Swim through space',
    picture: picture('megalodon'),
  },
  {
    href: '/space-play',
    name: 'Space',
    line: 'Fly your ship',
    picture: '/fights/space-combat.webp',
  },
  {
    href: marsHref('fly'),
    name: 'Over Mars',
    line: 'The fight above the desert',
    picture: picture('rides/ship'),
  },
  {
    href: TOWNS.rebel.href,
    name: 'Rebel town',
    line: 'The crashed ship',
    picture: picture('rebel-town'),
  },
  {
    href: TOWNS.pirate.href,
    name: 'Pirate town',
    line: 'Under red smoke',
    picture: picture('pirate-town'),
  },
  {
    href: TOWNS.outpost.href,
    name: 'Outpost',
    line: 'Hidden in the rocks',
    picture: picture('outpost'),
  },
  {
    href: NEON_PLACE.href,
    name: NEON_PLACE.name,
    line: 'Night in the main city',
    picture: picture('neon-street'),
  },
  {
    href: '/geometry-field/mothership',
    name: 'Mothership',
    line: 'Walk its rooms',
    picture: picture('mothership'),
  },
  {
    href: CELLAR_HREF,
    name: 'Jazz cellar',
    line: 'Under the city, a band plays',
    picture: picture('jazz-cellar'),
  },
  {
    href: SKY_COMPOUND_HREF,
    name: 'Sky Maps compound',
    line: 'Six domes that think together',
    picture: picture('sky-compound'),
  },
  {
    href: communeHref('hall'),
    name: "Generals' hall",
    line: 'Two bears keep the door',
    picture: picture('commune-hall'),
  },
  {
    href: communeHref('works'),
    name: 'Rocket factory',
    line: 'The happy workers',
    picture: picture('commune-works'),
  },
  {
    href: communeHref('pit'),
    name: 'Launch station',
    line: 'It never flew to Saturn',
    picture: picture('commune-pit'),
  },
  {
    href: BIKER_BAR_HREF,
    name: 'Bikers’ bar',
    line: 'In the wreck, a jukebox plays',
    picture: picture('biker-bar'),
  },
  {
    href: RESTAURANT_HREF,
    name: 'Mafia restaurant',
    line: 'A plate of pasta across from the Boss',
    picture: picture('mafia-restaurant'),
  },
  {
    href: '/jacks-lake/yoga',
    name: 'Jack’s yoga',
    line: 'Morning on the roof over his lake',
    picture: picture('jack-yoga'),
  },
  {
    href: '/jacks-lake/platform',
    name: 'Jack on the water',
    line: 'His yoga on the lake, his men on guard',
    picture: picture('jack-float'),
  },
];

/**
 * Which door an arrow key leads to, from door `at` of `n` standing in rows of `columns`.
 * Stays where it is at the edges, and starts at the first when none is chosen (-1).
 */
export function doorFrom(at: number, key: string, n: number, columns: number): number | null {
  const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: columns, ArrowUp: -columns }[key];
  if (step === undefined) return null;
  if (at < 0) return 0;
  const to = at + step;
  return to < 0 || to >= n ? at : to;
}
