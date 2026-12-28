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
  type Texture,
  type WebGLRenderer,
} from 'three';

/**
 * Drops the pictures the materials of `scene` are drawn with, before those are thrown away. Some
 * pictures outlive a place: ones kept for the next visit, and the small table every shiny material
 * shares (three.js makes a single one for the page). Each renderer that ever drew with one leaves a
 * listener on it, and through that listener the page kept every place you had been in, canvas,
 * buttons and all: the longer you played, the slower it got. A place that still draws with one takes
 * it up again by itself.
 */
export function dropPictures(renderer: WebGLRenderer, scene: Object3D) {
  const pictures = new Set<Texture>();
  const keep = (value: unknown) => {
    if ((value as Texture | null)?.isTexture) pictures.add(value as Texture);
  };
  scene.traverse((o) => {
    const { material } = o as Mesh;
    if (!material) return;
    for (const m of Array.isArray(material) ? material : [material]) {
      const known = renderer.properties?.get(m) as
        | { uniforms?: Record<string, { value: unknown }> }
        | undefined;
      for (const { value } of Object.values(known?.uniforms ?? {}))
        if (Array.isArray(value)) value.forEach(keep);
        else keep(value);
    }
  });
  for (const p of pictures) p.dispose();
}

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
