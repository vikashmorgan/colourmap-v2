/*
 * Page zoom in the games
 * ----------------------
 * A game fills the screen and takes every finger, so a page that got zoomed could not be pinched
 * back: the picture swallowed the pinch (2026-12-25, "two finger pinch doesn't put it back").
 * In a game the browser never zooms; and when a page arrives zoomed anyway, the fingers go back to
 * the browser until it is at its normal size. components/ZoomGuard.tsx sets the two flags on
 * <html>, app/globals.css turns them into touch-action.
 */

import { TOWNS } from './art/faction-towns';
import { FIGHTS } from './art/fights';

const PLAY_PATHS = [
  '/geometry-field',
  '/space-play',
  '/story',
  '/space-robots',
  '/robot-builder',
  '/small-robots',
  ...[...FIGHTS, ...Object.values(TOWNS)].map((p) => p.href),
];

/** Pages that are played full screen, with quick taps and several fingers. */
export function isPlayPath(pathname: string | null | undefined): boolean {
  if (!pathname) return false;
  return PLAY_PATHS.some((base) => pathname === base || pathname.startsWith(`${base}/`));
}

/**
 * True when less than the page's width is on screen. Widths, not `scale`: with the browser's
 * "Desktop site" on, the normal size of a page on a phone is a scale of about 0.4.
 */
export function isPageZoomed(visibleWidth: number, pageWidth: number): boolean {
  return visibleWidth < pageWidth * 0.98;
}
