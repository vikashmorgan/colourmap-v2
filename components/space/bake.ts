/**
 * Many still pieces drawn as a few (docs/specs/drive-space.md, "Mars: the air, the land and the
 * lights"): every plain mesh under a group that shares a material becomes one mesh. What moves, is
 * see-through or is already instanced is left alone. Empty markers keep each piece's userData, so
 * the group can still be asked what stands in it.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** True for a piece that must stay its own: marked `userData.moving` on it or above it. */
function moves(o: THREE.Object3D, top: THREE.Object3D): boolean {
  for (let p: THREE.Object3D | null = o; p && p !== top; p = p.parent)
    if (p.userData.moving) return true;
  return false;
}

function hidden(o: THREE.Object3D, top: THREE.Object3D): boolean {
  for (let p: THREE.Object3D | null = o; p && p !== top; p = p.parent) if (!p.visible) return true;
  return false;
}

export function bakeStill(group: THREE.Group): THREE.Group {
  group.updateMatrixWorld(true);
  const into = group.matrixWorld.clone().invert();
  const lots = new Map<string, { mat: THREE.Material; meshes: THREE.Mesh[] }>();
  group.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || o instanceof THREE.InstancedMesh) return;
    if (Array.isArray(o.material) || o.material.transparent) return;
    if (moves(o, group) || hidden(o, group)) return;
    const key = `${o.material.uuid}|${Object.keys(o.geometry.attributes).sort().join()}`;
    const lot = lots.get(key) ?? { mat: o.material as THREE.Material, meshes: [] as THREE.Mesh[] };
    lot.meshes.push(o as THREE.Mesh);
    lots.set(key, lot);
  });
  const m = new THREE.Matrix4();
  for (const { mat, meshes } of lots.values()) {
    if (meshes.length < 2) continue;
    const parts = meshes.map((x) => {
      const g = x.geometry.index ? x.geometry.toNonIndexed() : x.geometry.clone();
      return g.applyMatrix4(m.multiplyMatrices(into, x.matrixWorld));
    });
    const one = new THREE.Mesh(mergeGeometries(parts) as THREE.BufferGeometry, mat);
    for (const g of parts) g.dispose();
    for (const x of meshes) {
      const mark = new THREE.Object3D();
      Object.assign(mark.userData, x.userData);
      mark.applyMatrix4(x.matrix);
      for (const c of [...x.children]) mark.add(c);
      x.parent?.add(mark);
      x.removeFromParent();
      x.geometry.dispose();
    }
    one.userData.baked = meshes.length;
    group.add(one);
  }
  return group;
}
