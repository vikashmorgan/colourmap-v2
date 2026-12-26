import { useCallback, useRef, useState } from 'react';
import {
  loadFound,
  type MarsPlace,
  type MarsSpot,
  newPlaces,
  saveFound,
} from '@/lib/art/mars-places';

/** This device's storage, or null where it is blocked. */
function shelf() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/**
 * The map of Mars for a game that takes place there (docs/specs/drive-mars-map.md): `look` finds the
 * places near you and keeps them on this device, and tells you which are new; `show` opens the map.
 */
export function useMarsMap() {
  const found = useRef<string[] | null>(null);
  const [map, setMap] = useState<{ you: MarsSpot | null; found: string[] } | null>(null);
  const known = useCallback(() => {
    found.current ??= loadFound(shelf());
    return found.current;
  }, []);
  const look = useCallback(
    (at: { x: number; z: number }): MarsPlace[] => {
      const fresh = newPlaces(at, known());
      if (fresh.length) {
        // Another tab, or the other game, may have found some since: keep those too.
        const all = [...known(), ...loadFound(shelf()), ...fresh.map((p) => p.id)];
        found.current = [...new Set(all)];
        saveFound(shelf(), found.current);
      }
      return fresh;
    },
    [known],
  );
  const show = useCallback(
    (you: MarsSpot | null) => {
      if (you) look(you);
      setMap({ you, found: known() });
    },
    [known, look],
  );
  const hide = useCallback(() => setMap(null), []);
  return { map, look, show, hide };
}
