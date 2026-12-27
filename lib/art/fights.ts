/** The ways to fight, each with its own address (docs/specs/drive-fights.md). */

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
  {
    href: '/mound-hunt',
    name: 'Mound Hunt',
    line: 'Into the mounds the aliens build, down to their queen',
    picture: '/fights/mound-hunt.webp',
  },
  {
    href: '/radio-tower',
    name: 'Radio Tower',
    line: 'Up the mountain, to take the old dish back from the Robot Mafia',
    picture: '/fights/radio-tower.webp',
  },
  {
    href: '/lizard-rider',
    name: 'Lizard Rider',
    line: 'On a fire-spitting lizard, against crabs and termites',
    picture: '/fights/lizard-rider.webp',
  },
];
