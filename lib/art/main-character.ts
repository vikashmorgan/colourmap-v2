/**
 * Who you are in the hangar, in the towns and on the robot lizard
 * (docs/specs/drive-mothership.md, "You"). The main character is your robot: the one
 * you built, or the yellow one until you do (asked 2026-12-27: "our main guy to be an ochre yellow
 * paint robot instead", then "make ability to play the robot we made"). The detective and
 * Lantern are the others you can swap to. The swap lasts one visit. In the light blade fights you
 * are always Lantern: the other two have not learned to fence yet.
 */

export type MainCharacter = 'yellow' | 'detective' | 'lantern';

export const MAIN_CHARACTERS: MainCharacter[] = ['yellow', 'detective', 'lantern'];

export const CHARACTER_NAMES: Record<MainCharacter, string> = {
  yellow: 'your robot',
  detective: 'the detective',
  lantern: 'Lantern',
};

export const MAIN_CHARACTER_KEY = 'drive.space.character';

/** The choice of this visit: your robot unless you swapped. */
export function parseMainCharacter(raw: unknown): MainCharacter {
  return MAIN_CHARACTERS.find((c) => c === raw) ?? 'yellow';
}

/** Whoever comes after `who`, round and round. */
export function nextCharacter(who: MainCharacter): MainCharacter {
  return MAIN_CHARACTERS[(MAIN_CHARACTERS.indexOf(who) + 1) % MAIN_CHARACTERS.length];
}
