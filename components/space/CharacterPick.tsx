'use client';

/**
 * Who you play as (docs/specs/drive-mothership.md, "You"): Lantern is the main
 * character, and Shades an extra. One button swaps to Shades and back. It holds in the hangar, the
 * light blade fights and the lizard ride for this visit only: the next one starts as Lantern.
 */

import type { CSSProperties } from 'react';
import {
  MAIN_CHARACTER_KEY,
  type MainCharacter,
  parseMainCharacter,
} from '@/lib/art/main-character';

/** Who you are in this visit. */
export function loadMainCharacter(): MainCharacter {
  try {
    return parseMainCharacter(window.sessionStorage.getItem(MAIN_CHARACTER_KEY));
  } catch {
    // Storage blocked: you start as Lantern.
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
  const other: MainCharacter = who === 'lantern' ? 'shades' : 'lantern';
  return (
    <button
      type="button"
      onClick={() => {
        saveMainCharacter(other);
        onChange(other);
      }}
      style={{ ...pill, justifySelf: 'start' }}
    >
      {other === 'shades' ? 'Play as Shades' : 'Back to Lantern'}
    </button>
  );
}
