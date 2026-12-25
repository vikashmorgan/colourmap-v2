'use client';

/**
 * Who you play as (docs/specs/drive-mothership.md, "You"): one button per main character. The
 * choice is a setting of this device, shared by the hangar and the light blade fights.
 */

import type { CSSProperties } from 'react';
import {
  MAIN_CHARACTER_KEY,
  MAIN_CHARACTERS,
  type MainCharacter,
  parseMainCharacter,
} from '@/lib/art/main-character';

/** Who you were last on this device. */
export function loadMainCharacter(): MainCharacter {
  try {
    return parseMainCharacter(window.localStorage.getItem(MAIN_CHARACTER_KEY));
  } catch {
    // Storage blocked: you start as Lantern.
    return parseMainCharacter(null);
  }
}

export function saveMainCharacter(who: MainCharacter) {
  try {
    window.localStorage.setItem(MAIN_CHARACTER_KEY, who);
  } catch {
    // Storage blocked: the choice lasts this visit.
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
  return (
    <fieldset
      aria-label="Play as"
      style={{ display: 'flex', gap: 8, margin: 0, padding: 0, border: 0, minWidth: 0 }}
    >
      {MAIN_CHARACTERS.map((c) => (
        <button
          key={c.id}
          type="button"
          aria-pressed={who === c.id}
          onClick={() => {
            saveMainCharacter(c.id);
            onChange(c.id);
          }}
          style={who === c.id ? { ...pill, border: '1px solid rgba(255,140,60,0.8)' } : pill}
        >
          {c.name}
        </button>
      ))}
    </fieldset>
  );
}
