/**
 * Who you are in the hangar, in the towns and on the robot lizard
 * (docs/specs/drive-mothership.md, "You"). The yellow robot is the main character (asked
 * 2026-12-27: "our main guy to be an ochre yellow paint robot instead"). The detective and
 * Lantern are the others you can swap to. The swap lasts one visit. In the light blade fights you
 * are always Lantern: the other two have not learned to fence yet.
 */

export type MainCharacter = 'yellow' | 'detective' | 'lantern';

export const MAIN_CHARACTERS: MainCharacter[] = ['yellow', 'detective', 'lantern'];

export const CHARACTER_NAMES: Record<MainCharacter, string> = {
  yellow: 'the yellow robot',
  detective: 'the detective',
  lantern: 'Lantern',
};

export const MAIN_CHARACTER_KEY = 'drive.space.character';

/** The choice of this visit: the yellow robot unless you swapped. */
export function parseMainCharacter(raw: unknown): MainCharacter {
  return MAIN_CHARACTERS.find((c) => c === raw) ?? 'yellow';
}

/** Whoever comes after `who`, round and round. */
export function nextCharacter(who: MainCharacter): MainCharacter {
  return MAIN_CHARACTERS[(MAIN_CHARACTERS.indexOf(who) + 1) % MAIN_CHARACTERS.length];
}
