/**
 * Leaving a part of the game (docs/specs/drive-space.md, "Round 46: no more freezes"). A phone keeps
 * only a few 3D pictures alive at once, and a renderer that is only disposed of keeps its own until
 * the browser gets round to it. Walk through enough parts and one still in use is taken instead.
 */

import {
  type BufferAttribute,
  DynamicDrawUsage,
  type Mesh,
  type Object3D,
  type WebGLRenderer,
} from 'three';

/** Gives the renderer's things back, and its place on the graphics card once its canvas has gone. A
 * canvas still on the page may be drawn on again, so that one keeps it. */
export function letGo(renderer: WebGLRenderer) {
  renderer.dispose();
  setTimeout(() => {
    if (!renderer.domElement.isConnected) renderer.forceContextLoss();
  }, 0);
}

/** Once the graphics card has these shapes, the page keeps no copy of its own. Only for things that
 * never change, and that nobody measures again; what is marked as changing (DynamicDrawUsage) stays. */
export function onlyOnCard(root: Object3D) {
  root.traverse((o) => {
    const { geometry } = o as Mesh;
    if (!geometry) return;
    geometry.computeBoundingSphere();
    geometry.computeBoundingBox();
    const all = [
      ...Object.values(geometry.attributes),
      geometry.index,
    ] as (BufferAttribute | null)[];
    for (const a of all) {
      if (a?.usage === DynamicDrawUsage) continue;
      a?.onUpload?.(function (this: BufferAttribute) {
        this.array = this.array.slice(0, 0);
      });
    }
  });
}
