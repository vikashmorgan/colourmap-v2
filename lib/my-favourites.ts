/**
 * Where your favourite robots and ships are kept (docs/specs/drive-robot-builder.md, "Your favourites"):
 * on this device at once, and in your account too when you are signed in. The two are put together, so
 * nothing you saved on another device is lost.
 */

import { type Favourites, NO_FAVOURITES, toFavourites, together } from '@/lib/art/favourites';
import { account } from '@/lib/my-robot';

/** Its row in the account, and its place on this device: another name, because the account's rows are
 * copied over the device's by lib/sync.ts. */
export const FAVOURITES_ROW = 'drive.favourites';
export const FAVOURITES_KEY = 'robot-builder:favourites';

export function loadFavourites(): Favourites {
  try {
    return toFavourites(JSON.parse(window.localStorage.getItem(FAVOURITES_KEY) ?? 'null'));
  } catch {
    // Storage is closed, or what is in it is not ours.
    return NO_FAVOURITES;
  }
}

function keep(f: Favourites): boolean {
  try {
    window.localStorage.setItem(FAVOURITES_KEY, JSON.stringify(f));
    return true;
  } catch {
    return false;
  }
}

/** Yours from this device and your account together; whichever misses some catches up. */
export async function meetFavourites(): Promise<Favourites> {
  try {
    const prefs = await account();
    if (!prefs) return loadFavourites();
    const { data, error } = await prefs.select('value').eq('key', FAVOURITES_ROW).maybeSingle();
    if (error) return loadFavourites();
    const there = toFavourites(data?.value);
    // Read only now: you may have saved one while the network took its time.
    const all = together(loadFavourites(), there);
    keep(all);
    if (JSON.stringify(all) !== JSON.stringify(there))
      await (await account())?.upsert({
        key: FAVOURITES_ROW,
        value: all,
        updated_at: new Date().toISOString(),
      });
    return all;
  } catch {
    // Offline: they are kept here, and go up the next time the two meet.
    return loadFavourites();
  }
}

/** Keeps them here at once, and in the account behind it. False when this browser keeps nothing. */
export function keepFavourites(f: Favourites): boolean {
  const kept = keep(f);
  if (kept) void meetFavourites();
  return kept;
}
