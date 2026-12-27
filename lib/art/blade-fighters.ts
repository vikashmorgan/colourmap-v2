/**
 * Who you fight as with the light blade (docs/specs/drive-blade.md, "Who fights"). Asked 2026-12-27:
 * "make it that we can choose a robot for the lightsaber fights". Kept on this device.
 */

export const FIGHTERS = [
  { id: 'mine', name: 'Your robot', about: 'The one you built' },
  { id: 'lantern', name: 'Lantern', about: 'Dark suit, two bottles' },
  { id: 'coat', name: 'The long coat', about: 'Yellow paint, red leather' },
  { id: 'leader', name: 'The leader', about: 'Red crest, great shield' },
  { id: 'sandCaptain', name: 'The sand captain', about: 'Sand crest, long coat' },
  { id: 'pilot', name: 'The pilot', about: 'Sheepskin, brown crest' },
  { id: 'scout', name: 'The scout', about: 'One long antenna' },
  { id: 'iron', name: 'The iron pirate', about: 'One red line for eyes' },
] as const;

export type FighterId = (typeof FIGHTERS)[number]['id'];
export const FIGHTER_KEY = 'drive.blade.fighter';

export const fighterOf = (id: string | null): FighterId =>
  FIGHTERS.find((f) => f.id === id)?.id ?? 'mine';

/** The one you chose last; your own until you choose. */
export function loadFighter(): FighterId {
  try {
    return fighterOf(window.localStorage.getItem(FIGHTER_KEY));
  } catch {
    // Storage is closed: it is only remembered for this visit.
    return 'mine';
  }
}

/** False when this browser keeps nothing. */
export function keepFighter(id: FighterId): boolean {
  try {
    window.localStorage.setItem(FIGHTER_KEY, id);
    return true;
  } catch {
    return false;
  }
}
