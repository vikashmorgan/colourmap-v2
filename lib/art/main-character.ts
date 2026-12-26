/**
 * Who you are in the hangar and the light blade fights (docs/specs/drive-mothership.md, "You").
 * Lantern is the main character. Shades is an extra you can swap to, who plays the same (asked
 * 2026-12-25: "Add this guy as main character too", then "don't make that new character be the main
 * character"). The swap lasts one visit.
 */

export type MainCharacter = 'lantern' | 'shades';

export const MAIN_CHARACTER_KEY = 'drive.space.character';

/** The choice of this visit: Lantern unless it was Shades. */
export function parseMainCharacter(raw: unknown): MainCharacter {
  return raw === 'shades' ? 'shades' : 'lantern';
}
