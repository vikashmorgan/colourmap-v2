'use client';

/** The player's own keys, kept on this device and shared by everything on the page that shows them. */

import { useEffect, useState, useSyncExternalStore } from 'react';
import {
  type AllBinds,
  type Binds,
  type GameId,
  hintLine,
  KEYS_STORE,
  keyName,
  keyOfAction,
  keySet,
  type Layout,
  parseBinds,
} from '@/lib/game-keys';

const NONE: Binds = {};
const listeners = new Set<() => void>();
let raw: string | null = null;
let all: AllBinds = {};

function read(): AllBinds {
  let now = raw;
  try {
    now = window.localStorage.getItem(KEYS_STORE);
  } catch {
    // Storage is turned off: the choices last as long as the page.
  }
  if (now !== raw) {
    raw = now;
    all = parseBinds(now);
  }
  return all;
}

export const bindsOf = (game: GameId): Binds => read()[game] ?? NONE;

export function saveBinds(game: GameId, binds: Binds) {
  all = { ...read(), [game]: binds };
  raw = JSON.stringify(all);
  try {
    window.localStorage.setItem(KEYS_STORE, raw);
  } catch {
    // As above.
  }
  for (const l of listeners) l();
}

function subscribe(on: () => void) {
  listeners.add(on);
  return () => listeners.delete(on);
}

export const useBinds = (game: GameId): Binds =>
  useSyncExternalStore(
    subscribe,
    () => bindsOf(game),
    () => NONE,
  );

type Keyboard = { getLayoutMap?: () => Promise<ReadonlyMap<string, string>> };

/** The letters printed on this keyboard; null where the browser does not tell (then: English). */
export function useLayout(): Layout {
  const [layout, setLayout] = useState<Layout>(null);
  useEffect(() => {
    let gone = false;
    (navigator as Navigator & { keyboard?: Keyboard }).keyboard
      ?.getLayoutMap?.()
      .then((map) => {
        if (!gone) setLayout(map);
      })
      .catch(() => {
        // Not allowed here: the English letters stay.
      });
    return () => {
      gone = true;
    };
  }, []);
  return layout;
}

/** The line of keys for the foot of the screen, with the player's own keys in it. */
export const useHintLine = (game: GameId, only?: string[]) =>
  hintLine(game, useBinds(game), useLayout(), only);

/** The name of the key an action has now, by the action's id. */
export function useKeyName(game: GameId) {
  const binds = useBinds(game);
  const layout = useLayout();
  return (id: string) => {
    const a = keySet(game).actions.find((x) => x.id === id);
    return a ? keyName(keyOfAction(a, binds), layout) : '';
  };
}
