/**
 * A town as it is seen from the dunes (docs/specs/drive-trails.md): the very town you will walk
 * through, without the small things nobody can make out from two hundred metres. So it never needs
 * building twice, and never looks like anything else.
 */

import * as THREE from 'three';

/** A triangle whose longest side is shorter than this is left out (m). */
export const FINE = 1.1;

/** Leaves out a shape's small triangles, and the points nothing uses any more. */
export function thin(geo: THREE.BufferGeometry, fine = FINE) {
  const p = geo.attributes.position;
  const index = geo.index?.array ?? Array.from({ length: p.count }, (_, i) => i);
  const far = (a: number, b: number) =>
    (p.getX(a) - p.getX(b)) ** 2 + (p.getY(a) - p.getY(b)) ** 2 + (p.getZ(a) - p.getZ(b)) ** 2;
  const place = new Int32Array(p.count).fill(-1);
  const kept: number[] = [];
  const idx: number[] = [];
  for (let k = 0; k < index.length; k += 3) {
    const three = [index[k], index[k + 1], index[k + 2]];
    const [a, b, c] = three;
    if (Math.max(far(a, b), far(b, c), far(c, a)) < fine * fine) continue;
    for (const i of three) {
      if (place[i] < 0) place[i] = kept.push(i) - 1;
      idx.push(place[i]);
    }
  }
  for (const [name, a] of Object.entries(geo.attributes) as [string, THREE.BufferAttribute][]) {
    const array = new (a.array.constructor as Float32ArrayConstructor)(kept.length * a.itemSize);
    kept.forEach((from, to) => {
      for (let q = 0; q < a.itemSize; q++)
        array[to * a.itemSize + q] = a.array[from * a.itemSize + q];
    });
    geo.setAttribute(name, new THREE.BufferAttribute(array, a.itemSize, a.normalized));
  }
  geo.setIndex(idx);
}

/** Thins everything big in a town, in place. What is instanced (smoke, halos, fires) stays. */
export function fromAfar(town: THREE.Group): THREE.Group {
  town.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    o.castShadow = o.receiveShadow = false;
    const g = o.geometry as THREE.BufferGeometry;
    if (g instanceof THREE.InstancedBufferGeometry || o instanceof THREE.InstancedMesh) return;
    if ((g.index?.count ?? g.attributes.position.count) > 3000) thin(g);
  });
  return town;
}
