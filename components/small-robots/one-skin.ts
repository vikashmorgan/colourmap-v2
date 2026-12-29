/**
 * A small robot as one drawing (docs/specs/drive-small-robots.md), for places where many of them stand
 * and nobody comes close: its fifty pieces in all their metals become one shape in one metal, each corner in
 * its own paint, bent by the same body, arms and legs.
 *
 *   const r = oneSkin(smallRobot(build, null, false));   // moves by r.show as before
 */

import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { SmallView } from './robot';

/** How bright what shines by itself is, against its own colour. */
const SHINES = 2.2;

export function oneSkin(view: SmallView): SmallView {
  const { group, pieces } = view;
  const bones = [pieces.body, pieces.head, ...pieces.arms.flat(), ...pieces.legs.flat()];
  group.updateMatrixWorld(true);
  const parts: THREE.BufferGeometry[] = [];
  const gone: THREE.Object3D[] = [];
  group.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    let up: THREE.Object3D | null = o;
    while (up && !bones.includes(up as THREE.Group)) up = up.parent;
    gone.push(o);
    const m = o.material;
    if (!up || !(m instanceof THREE.MeshStandardMaterial || m instanceof THREE.MeshBasicMaterial))
      return;
    const bone = bones.indexOf(up as THREE.Group);
    const bare = o.geometry.clone();
    for (const k of Object.keys(bare.attributes))
      if (k !== 'position' && k !== 'normal') bare.deleteAttribute(k);
    if (!bare.attributes.normal) bare.computeVertexNormals();
    // Each corner once: a phone keeps a few of these.
    const g = mergeVertices(bare).applyMatrix4(o.matrixWorld);
    const c = m.color.clone();
    if (m instanceof THREE.MeshBasicMaterial) c.multiplyScalar(SHINES);
    else if (m.emissive.getHex() && m.emissiveIntensity > 0)
      c.add(m.emissive.clone().multiplyScalar(SHINES));
    const n = g.attributes.position.count;
    const four = (at: number) => {
      const a = new Uint8Array(n * 4);
      for (let i = 0; i < n; i++) a[i * 4] = at;
      return a;
    };
    const paint = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) c.toArray(paint, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(paint, 3));
    g.setAttribute('skinIndex', new THREE.BufferAttribute(four(bone), 4));
    g.setAttribute('skinWeight', new THREE.BufferAttribute(four(1), 4));
    parts.push(g);
  });
  const skin = new THREE.SkinnedMesh(
    mergeGeometries(parts),
    new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.3, roughness: 0.6 }),
  );
  skin.name = 'one skin';
  // A skeleton only asks each bone where it is: the pieces themselves will do.
  skin.bind(new THREE.Skeleton(bones as unknown as THREE.Bone[]), new THREE.Matrix4());
  skin.frustumCulled = false;
  // Said once, with its arms up: the page may have let go of its corners when three.js wants to measure it.
  skin.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.45, 0), 0.9);
  for (const o of gone) {
    o.removeFromParent();
    (o as THREE.Mesh).geometry.dispose();
  }
  for (const g of parts) g.dispose();
  group.add(skin);
  return view;
}
