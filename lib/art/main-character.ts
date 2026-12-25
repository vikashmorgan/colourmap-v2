/**
 * Who you are in the hangar and the light blade fights (docs/specs/drive-mothership.md, "You").
 * Asked 2026-12-25: "Add this guy as main character too". Both play the same; the choice is kept on
 * this device, like your ship's.
 */

export type MainCharacter = 'lantern' | 'shades';

export const MAIN_CHARACTERS: { id: MainCharacter; name: string }[] = [
  { id: 'lantern', name: 'Lantern' },
  { id: 'shades', name: 'Shades' },
];

export const MAIN_CHARACTER_KEY = 'drive.space.character';

/** A saved choice, or Lantern when there is none that is known. */
export function parseMainCharacter(raw: unknown): MainCharacter {
  return MAIN_CHARACTERS.find((c) => c.id === raw)?.id ?? 'lantern';
}
