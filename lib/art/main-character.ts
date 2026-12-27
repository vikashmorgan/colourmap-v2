/**
 * Who you are in the hangar, in the towns, on the robot lizard and in the light blade fights
 * (docs/specs/drive-mothership.md, "You"). The yellow robot is the main character (asked
 * 2026-12-27: "our main guy to be an ochre yellow paint robot instead"). The detective, Lantern and
 * Shades are the others you can swap to. The swap lasts one visit.
 */

export type MainCharacter = 'yellow' | 'detective' | 'lantern' | 'shades';

export const MAIN_CHARACTERS: MainCharacter[] = ['yellow', 'detective', 'lantern', 'shades'];

/** Who can fight with a light blade: the yellow robot and the detective have not learned to yet. */
export const FENCERS: MainCharacter[] = ['lantern', 'shades'];

/** Who takes the blade: Lantern stands in for those who cannot. */
export const fencer = (who: MainCharacter): MainCharacter =>
  FENCERS.includes(who) ? who : 'lantern';

export const CHARACTER_NAMES: Record<MainCharacter, string> = {
  yellow: 'the yellow robot',
  detective: 'the detective',
  lantern: 'Lantern',
  shades: 'Shades',
};

export const MAIN_CHARACTER_KEY = 'drive.space.character';

/** The choice of this visit: the yellow robot unless you swapped. */
export function parseMainCharacter(raw: unknown): MainCharacter {
  return MAIN_CHARACTERS.find((c) => c === raw) ?? 'yellow';
}

/** Whoever comes after `who` among `from`, round and round. */
export function nextCharacter(who: MainCharacter, from = MAIN_CHARACTERS): MainCharacter {
  return from[(from.indexOf(who) + 1) % from.length];
}
