/**
 * Leaving a part of the game (docs/specs/drive-space.md, "Round 43: no more freezes"). A phone keeps
 * only a few 3D pictures alive at once, and a renderer that is only disposed of keeps its own until
 * the browser gets round to it. Walk through enough parts and one still in use is taken instead.
 */

import type { WebGLRenderer } from 'three';

/** Gives the renderer's things back, and its place on the graphics card once its canvas has gone. A
 * canvas still on the page may be drawn on again, so that one keeps it. */
export function letGo(renderer: WebGLRenderer) {
  renderer.dispose();
  setTimeout(() => {
    if (!renderer.domElement.isConnected) renderer.forceContextLoss();
  }, 0);
}
