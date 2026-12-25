/** The two ways to fight, each with its own address (docs/specs/drive-fights.md). */

export const FIGHTS_HREF = '/fights';

export interface Fight {
  href: string;
  name: string;
  line: string;
  picture: string;
}

export const FIGHTS: Fight[] = [
  {
    href: '/space-combat',
    name: 'Space Combat',
    line: 'With your squadron, against the pirates',
    picture: '/fights/space-combat.webp',
  },
  {
    href: '/sword-fights',
    name: 'Arena Sword Fights',
    line: 'Light blades in five arenas, up to Eclipse',
    picture: '/fights/sword-fights.webp',
  },
];
