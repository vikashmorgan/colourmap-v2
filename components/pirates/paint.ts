/**
 * What every pirate is painted with and put together by (docs/specs/drive-pirates.md): metals that
 * are shared between the pieces they cover, solids with lines cut into them, and one join that turns
 * a body of a hundred pieces into a handful to draw.
 */

import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { P3, Solid } from '@/components/dali/solids';

export const C = (c: string) => new THREE.Color(c);

/** One pirate's paints: asked twice for the same metal it gives the same one. */
export interface Paint {
  env: THREE.Texture | null;
  /** False on a phone: bigger cells, far fewer hairs. */
  fine: boolean;
  /** How big a cell of a skin is here, from its size on a computer (m); a face stays finer. */
  cell(h: number, coarse?: number): number;
  metal(color: string, metalness: number, roughness: number): THREE.MeshStandardMaterial;
  glow(color: string, k: number): THREE.MeshBasicMaterial;
  /** Metal whose colour is in the skin itself. */
  plates(): THREE.MeshPhysicalMaterial;
}

const COARSE = 1.75;

export function paints(env: THREE.Texture | null, fine: boolean): Paint {
  const kept = new Map<string, THREE.Material>();
  const once = <T extends THREE.Material>(key: string, make: () => T): T => {
    const m = (kept.get(key) as T | undefined) ?? make();
    kept.set(key, m);
    return m;
  };
  return {
    env,
    fine,
    cell: (h, coarse = COARSE) => (fine ? h : h * coarse),
    metal: (color, metalness, roughness) =>
      once(
        `${color} ${metalness} ${roughness}`,
        () => new THREE.MeshStandardMaterial({ color, metalness, roughness, envMap: env }),
      ),
    glow: (color, k) =>
      once(
        `${color} x${k}`,
        () => new THREE.MeshBasicMaterial({ color: C(color).multiplyScalar(k), toneMapped: false }),
      ),
    plates: () =>
      once(
        'plates',
        () =>
          new THREE.MeshPhysicalMaterial({
            vertexColors: true,
            metalness: 0.9,
            roughness: 0.33,
            envMap: env,
            clearcoat: 0.3,
            clearcoatRoughness: 0.3,
          }),
      ),
  };
}

export function mesh(geo: THREE.BufferGeometry, mat: THREE.Material, to: THREE.Object3D) {
  const m = new THREE.Mesh(geo, mat);
  to.add(m);
  return m;
}

/** A box with round edges `r`: its middle, and half its size. */
export const box =
  (c: P3, h: P3, r: number): Solid =>
  (x, y, z) => {
    const a = Math.abs(x - c[0]) - h[0] + r;
    const b = Math.abs(y - c[1]) - h[1] + r;
    const d = Math.abs(z - c[2]) - h[2] + r;
    const out = Math.hypot(Math.max(a, 0), Math.max(b, 0), Math.max(d, 0));
    return out + Math.min(0, Math.max(a, b, d)) - r;
  };

/** Cuts a line `deep` into a skin at distance d: `g` is under 0 inside the line. */
export const cut = (d: number, g: number, deep: number) => Math.max(d, -Math.max(g, -(d + deep)));

/** Whether a piece, or what it hangs on below `top`, is left to move or is not to be seen. */
function apart(o: THREE.Object3D, top: THREE.Object3D): 'moving' | 'hidden' | null {
  for (let p: THREE.Object3D | null = o; p && p !== top; p = p.parent) {
    if (!p.visible) return 'hidden';
    if (p.userData.moving) return 'moving';
  }
  return null;
}

/**
 * Every still piece in a group that shares a paint becomes one, corners shared as before. What is
 * marked `userData.moving` stays its own; what is hidden goes.
 */
export function join(group: THREE.Group): THREE.Group {
  group.updateMatrixWorld(true);
  const into = group.matrixWorld.clone().invert();
  const lots = new Map<string, THREE.Mesh[]>();
  const gone: THREE.Mesh[] = [];
  group.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const why = apart(o, group);
    if (why === 'hidden') gone.push(o);
    if (why) return;
    const mat = o.material as THREE.Material;
    // Only leather is laid by its own metres.
    if (!('USE_UV' in (mat.defines ?? {}))) o.geometry.deleteAttribute('uv');
    const key = `${mat.uuid} ${Object.keys(o.geometry.attributes).sort().join()}`;
    lots.set(key, [...(lots.get(key) ?? []), o]);
  });
  for (const m of gone) {
    m.geometry.dispose();
    m.removeFromParent();
  }
  const m4 = new THREE.Matrix4();
  for (const all of lots.values()) {
    const parts = all.map((o) => {
      const g = o.geometry.index ? o.geometry.clone() : mergeVertices(o.geometry);
      g.applyMatrix4(m4.multiplyMatrices(into, o.matrixWorld));
      return g;
    });
    const one = new THREE.Mesh(mergeGeometries(parts), all[0].material);
    one.renderOrder = all[0].renderOrder;
    for (const g of parts) g.dispose();
    for (const o of all) {
      o.geometry.dispose();
      o.removeFromParent();
    }
    group.add(one);
  }
  // The empty hangers go too.
  for (const c of [...group.children]) {
    let holds = false;
    c.traverse((o) => {
      if (o instanceof THREE.Mesh || o instanceof THREE.Light || o.userData.moving) holds = true;
    });
    if (!holds) c.removeFromParent();
  }
  return group;
}
