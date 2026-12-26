/**
 * What a far place costs in memory (docs/specs/drive-space.md, "Round 48: room for more"). The page
 * keeps its own copy of every shape after the graphics card has it: on Mars that was more than the
 * card's own. Here a place gives those copies up, and goes altogether when it is left for good.
 */

import * as THREE from 'three';

/** Smaller copies than this stay: thousands of them come to little (bytes). */
export const SPARE_FROM = 32 * 1024;

type Shaped = THREE.Object3D & { geometry: THREE.BufferGeometry };
const isShaped = (o: THREE.Object3D): o is Shaped =>
  (o as Partial<Shaped>).geometry instanceof THREE.BufferGeometry;

/** Marks a shape that is kept from one build of a place to the next: its copy stays. */
export function keepCopy<T extends THREE.BufferGeometry>(g: T): T {
  g.userData.keepCopy = true;
  return g;
}

/** Lets the page's copy of each big, still shape go as soon as the graphics card has it. Such a shape
 * can be drawn, but no longer read or changed. */
export function dropCopies(piece: THREE.Object3D) {
  piece.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || !isShaped(o)) return;
    const g = o.geometry;
    if (g.userData.keepCopy) return;
    const parts = [g.index, ...Object.values(g.attributes)].filter(
      (a): a is THREE.BufferAttribute =>
        a instanceof THREE.BufferAttribute &&
        a.usage === THREE.StaticDrawUsage &&
        a.array.byteLength >= SPARE_FROM,
    );
    if (!parts.length) return;
    // How far it reaches is worked out from the copy, so before it goes.
    if (!g.boundingSphere) g.computeBoundingSphere();
    for (const a of parts)
      a.onUpload(() => {
        a.array = a.array.slice(0, 0);
      });
  });
}

const picturesOf = (m: THREE.Material): THREE.Texture[] => {
  const uniforms = Object.values((m as THREE.ShaderMaterial).uniforms ?? {});
  return [...Object.values(m), ...uniforms.map((u) => u?.value)].filter(
    // What was drawn by the game itself (the mirrors, the shade) has an owner that lets go of it.
    (v): v is THREE.Texture =>
      v instanceof THREE.Texture && !v.isRenderTargetTexture && !(v instanceof THREE.DepthTexture),
  );
};

/** Takes a place off the graphics card. Its shaders stay, so that it comes back without a stop. */
export function dropPlace(group: THREE.Object3D) {
  group.removeFromParent();
  group.traverse((o) => {
    (o.userData.letGo as (() => void) | undefined)?.();
    if (o instanceof THREE.InstancedMesh) o.dispose();
    if (isShaped(o)) o.geometry.dispose();
    const m = (o as Partial<THREE.Mesh>).material;
    for (const one of m ? [m].flat() : []) for (const p of picturesOf(one)) p.dispose();
  });
}
