/** The main menu of the whole game (docs/specs/drive-main-menu.md): its name, and where it leads. */

import { TOWNS } from './faction-towns';

export const GAME = 'Space Robots';
export const MENU_HREF = '/space-robots';
export const ROAM_HREF = '/space-robots/roam';
/** Straight into the story, without its own first page. */
export const STORY_HREF = '/story?play=1';

export interface Place {
  href: string;
  name: string;
  line: string;
  picture: string;
}

const picture = (name: string) => `/space-robots/${name}.webp`;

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
    href: '/geometry-field/mothership',
    name: 'Mothership',
    line: 'Walk its rooms',
    picture: picture('mothership'),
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
