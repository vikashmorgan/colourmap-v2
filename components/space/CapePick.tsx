'use client';

/**
 * Which cape the yellow robot wears (docs/specs/drive-mothership.md, "His cape"): one button goes round
 * them, next to who you play as. The choice stays on this device.
 */

import type { CSSProperties } from 'react';
import {
  CAPE_NAMES,
  MAIN_CAPE_KEY,
  type MainCape,
  nextCape,
  parseMainCape,
} from '@/lib/art/main-cape';

export function loadMainCape(): MainCape {
  try {
    return parseMainCape(window.localStorage.getItem(MAIN_CAPE_KEY));
  } catch {
    // Storage blocked: he starts without one.
    return 'none';
  }
}

export function CapePick({
  cape,
  onChange,
  pill,
}: {
  cape: MainCape;
  onChange: (cape: MainCape) => void;
  /** The screen's own button style. */
  pill: CSSProperties;
}) {
  return (
    <button
      type="button"
      onClick={() => {
        const next = nextCape(cape);
        try {
          window.localStorage.setItem(MAIN_CAPE_KEY, next);
        } catch {
          // Storage blocked: the choice lasts on this screen.
        }
        onChange(next);
      }}
      style={{ ...pill, justifySelf: 'start' }}
    >
      Cape: {CAPE_NAMES[cape]}
    </button>
  );
}
