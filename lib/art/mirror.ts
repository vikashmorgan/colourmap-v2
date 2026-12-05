/**
 * Drive: the rear-view mirror (docs/specs/drive-game.md, "Camera and feel"). Asked 2026-12-05:
 * "add ability to add a small retrovisor somewhere on screen with a button … so u see behind".
 * R or the Mirror button turns it on and off; it sits top centre, small, over the road ahead.
 * Pure: where it goes and where its camera looks.
 */

/** Its width as a share of the screen's (at most MAX px), its shape, how far from the top (px),
 * its camera's view (degrees), and where that camera sits: back from the car's middle and up (m),
 * looking this far behind (m). */
export const MIRROR = { SHARE: 0.26, MAX: 420, ASPECT: 3.4, TOP: 14, FOV: 42, UP: 1.5, BACK: 40 };

/** The mirror's box on a w × h screen: left and top (from the top-left), width and height, px. */
export function mirrorRect(w: number, h: number) {
  const width = Math.round(Math.min(MIRROR.MAX, w * MIRROR.SHARE));
  const height = Math.round(width / MIRROR.ASPECT);
  return { left: Math.round((w - width) / 2), top: Math.min(MIRROR.TOP, h), width, height };
}
