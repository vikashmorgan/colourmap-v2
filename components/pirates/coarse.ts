/**
 * Fewer triangles for a phone (docs/specs/drive-pirates.md): corners that lie in the same small cell
 * and face the same way become one of them, and what has no area left is dropped. With a `part` on
 * the corners, only those of one part are joined.
 */

import * as THREE from 'three';

/** The same shape in cells of `size` metres; the one given is given back. */
export function coarsen(geo: THREE.BufferGeometry, size: number): THREE.BufferGeometry {
  const { position: at, normal, part } = geo.attributes;
  const [first, to] = [new Map<string, number>(), new Uint32Array(at.count)];
  const kept: number[] = [];
  for (let i = 0; i < at.count; i++) {
    const cell = [at.getX(i), at.getY(i), at.getZ(i)].map((q) => Math.round(q / size));
    const way = [normal.getX(i), normal.getY(i), normal.getZ(i)].map((q) => Math.round(q * 1.2));
    const key = `${part?.getX(i)} ${cell} ${way}`;
    let n = first.get(key);
    if (n === undefined) {
      n = kept.push(i) - 1;
      first.set(key, n);
    }
    to[i] = n;
  }
  const place = (n: number) => [0, 1, 2].map((k) => at.getComponent(kept[n], k)).join();
  const index: number[] = [];
  const old = geo.index;
  for (let i = 0; i < (old?.count ?? at.count); i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => to[old ? old.getX(i + k) : i + k]);
    if (a === b || b === c || a === c) continue;
    const [p, q, r] = [a, b, c].map(place);
    if (p !== q && q !== r && p !== r) index.push(a, b, c);
  }
  const out = new THREE.BufferGeometry();
  for (const [name, from] of Object.entries(geo.attributes)) {
    if (name === 'part') continue;
    const n = from.itemSize;
    const all = new (from.array.constructor as Float32ArrayConstructor)(kept.length * n);
    kept.forEach((i, j) => {
      for (let k = 0; k < n; k++) all[j * n + k] = from.array[i * n + k];
    });
    out.setAttribute(name, new THREE.BufferAttribute(all, n, from.normalized));
  }
  out.setIndex(index);
  geo.dispose();
  return out;
}
