'use client';

/**
 * Who you play as (docs/specs/drive-mothership.md, "You"): the yellow robot is the main
 * character; the detective and Lantern are the others. One button goes round them. It holds in the
 * hangar, the towns and the lizard ride for this visit only: the next one starts as the yellow robot.
 */

import type { CSSProperties } from 'react';
import {
  CHARACTER_NAMES,
  MAIN_CHARACTER_KEY,
  type MainCharacter,
  nextCharacter,
  parseMainCharacter,
} from '@/lib/art/main-character';

/** Who you are in this visit. */
export function loadMainCharacter(): MainCharacter {
  try {
    return parseMainCharacter(window.sessionStorage.getItem(MAIN_CHARACTER_KEY));
  } catch {
    // Storage blocked: you start as the yellow robot.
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
}: {
  who: MainCharacter;
  onChange: (who: MainCharacter) => void;
  /** The screen's own button style. */
  pill: CSSProperties;
}) {
  const other = nextCharacter(who);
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
