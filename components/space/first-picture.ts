/**
 * The first picture of a 3D place (docs/specs/drive-waiting.md). Its shaders are made and its shapes
 * handed to the graphics card while the atom still turns, so that the place moves from the moment it
 * is seen.
 */

import type * as THREE from 'three';
import { inTurns } from './slices';

/** The most to wait for the graphics card before showing the place anyway (ms). */
const PATIENCE = 10000;

interface Opened {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.Camera;
  dispose(): void;
}

/** Null when nobody waits for it any more: it is put away again. */
async function firstPicture<S extends Opened>(
  place: S,
  gone: () => boolean = () => false,
): Promise<S | null> {
  const { renderer, scene, camera } = place;
  // Asking each shader for its errors makes the page wait; that is for us, not for players.
  renderer.debug.checkShaderErrors = process.env.NODE_ENV !== 'production';
  let late: ReturnType<typeof setTimeout> | undefined;
  await Promise.race([
    renderer.compileAsync(scene, camera),
    new Promise((on) => {
      late = setTimeout(on, PATIENCE);
    }),
  ]);
  clearTimeout(late);
  if (gone()) {
    place.dispose();
    return null;
  }
  renderer.render(scene, camera);
  return place;
}

/** Once what is on the page now has been drawn. A page nobody looks at does not draw: it goes on. */
export function painted(): Promise<void> {
  return new Promise((on) => {
    const late = setTimeout(on, 200);
    requestAnimationFrame(() => {
      clearTimeout(late);
      setTimeout(on, 0);
    });
  });
}

/** For a place whose land is made with it. */
export const NO_LAND = () => null;

/**
 * Opens a place behind the atom: its land in turns, then the place on that land, then its first
 * picture. It does not run yet: `start` it once everything listens. Null when you have left.
 */
export async function openPlace<W, S extends Opened>(
  land: () => W,
  make: (land: W) => S,
  gone: () => boolean,
): Promise<S | null> {
  await painted();
  const made = await inTurns(land, gone);
  if (gone()) return null;
  return firstPicture(make(made as W), gone);
}
