/**
 * Makes the space game playable offline (docs/specs/drive-space.md, "Offline"): registers the
 * service worker public/space-sw.js for the /space-play page only.
 */

export const SPACE_SW = '/space-sw.js';
export const SPACE_SCOPE = '/space-play';

interface Registrar {
  serviceWorker?: { register(url: string, opts: { scope: string }): Promise<unknown> };
}

/** Registers the offline worker where the browser has one; true when it was asked. */
export function keepOffline(
  nav: Registrar | undefined = typeof navigator === 'undefined' ? undefined : navigator,
): boolean {
  const sw = nav?.serviceWorker;
  if (!sw) return false;
  // A refused registration (private mode, an old browser) only means no offline play.
  sw.register(SPACE_SW, { scope: SPACE_SCOPE }).catch(() => {});
  return true;
}
