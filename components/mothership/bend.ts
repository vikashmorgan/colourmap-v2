/**
 * Cloth and leather that bend with the body: one piece, pulled along by more than one bone. For
 * bodies posed by plain groups (cowboy.ts), so no bone is made for it.
 */

import * as THREE from 'three';

/**
 * Sews `g` on `on` and binds it to `bones` as they stand now. `weigh` says how much of a point goes
 * with which bones, [bone, share] (up to four, together 1), in `on`'s own space.
 */
export function bent(
  on: THREE.Object3D,
  g: THREE.BufferGeometry,
  mat: THREE.Material,
  bones: THREE.Object3D[],
  weigh: (p: THREE.Vector3) => [number, number][],
  name: string,
): THREE.SkinnedMesh {
  const at = g.attributes.position;
  const p = new THREE.Vector3();
  const weight = new Float32Array(at.count * 4);
  const index = new Uint16Array(at.count * 4);
  for (let i = 0; i < at.count; i++) {
    weigh(p.fromBufferAttribute(at, i)).forEach(([bone, share], k) => {
      index[i * 4 + k] = bone;
      weight[i * 4 + k] = share;
    });
  }
  g.setAttribute('skinIndex', new THREE.BufferAttribute(index, 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(weight, 4));
  // Its own copy: a material is made ready for cloth that bends, or for what does not.
  const m = new THREE.SkinnedMesh(g, mat.clone());
  m.userData.part = name;
  m.castShadow = true;
  // It is where the body is: never looked for on its own.
  m.frustumCulled = false;
  on.add(m);
  on.updateWorldMatrix(true, true);
  m.bind(new THREE.Skeleton(bones as THREE.Bone[]));
  // Worked out now, with room to move: later the page may have given back its copy of the shape.
  m.computeBoundingSphere();
  if (m.boundingSphere) m.boundingSphere.radius *= 1.5;
  m.computeBoundingBox();
  return m;
}
