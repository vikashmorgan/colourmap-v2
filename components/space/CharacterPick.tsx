'use client';

/**
 * Who you play as (docs/specs/drive-mothership.md, "You"): the robot detective is the main
 * character, Lantern and Shades the others. One button goes round them. It holds in the hangar, the
 * light blade fights and the lizard ride for this visit only: the next one starts as the detective.
 */

import type { CSSProperties } from 'react';
import {
  CHARACTER_NAMES,
  MAIN_CHARACTER_KEY,
  MAIN_CHARACTERS,
  type MainCharacter,
  nextCharacter,
  parseMainCharacter,
} from '@/lib/art/main-character';

/** Who you are in this visit. */
export function loadMainCharacter(): MainCharacter {
  try {
    return parseMainCharacter(window.sessionStorage.getItem(MAIN_CHARACTER_KEY));
  } catch {
    // Storage blocked: you start as the detective.
    return parseMainCharacter(null);
  }
}

export function saveMainCharacter(who: MainCharacter) {
  try {
    window.sessionStorage.setItem(MAIN_CHARACTER_KEY, who);
  } catch {
    // Storage blocked: the choice lasts on this screen.
  }
}

export function CharacterPick({
  who,
  onChange,
  pill,
  from = MAIN_CHARACTERS,
}: {
  who: MainCharacter;
  onChange: (who: MainCharacter) => void;
  /** The screen's own button style. */
  pill: CSSProperties;
  /** Who there is to choose from here. */
  from?: MainCharacter[];
}) {
  const other = nextCharacter(who, from);
  return (
    <button
      type="button"
      onClick={() => {
        saveMainCharacter(other);
        onChange(other);
      }}
      style={{ ...pill, justifySelf: 'start' }}
    >
      Play as {CHARACTER_NAMES[other]}
    </button>
  );
}
