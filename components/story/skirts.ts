/**
 * The thin skirts of sand round the great rocks (docs/specs/drive-story.md). They are drawn wider
 * than the lizard ride's ground knows, and a rider high on a lizard never notices; on foot you would
 * stand in them to your knees. Read once off the drawn rocks, for the land the story walks over.
 */

import * as THREE from 'three';

/** The land it is read for: its corner, its size and the grid (m). */
export interface Patch {
  x: number;
  z: number;
  wide: number;
  long: number;
  cell: number;
}
/** Higher over the ground than this it is rock, not a skirt (m). */
const THIN = 3;

/** The ground with the skirts of `rocks` on it. */
export function withSkirts(
  floor: (x: number, z: number) => number,
  rocks: THREE.Object3D,
  { x, z, wide, long, cell }: Patch,
): (x: number, z: number) => number {
  const [n, m] = [Math.ceil(wide / cell) + 1, Math.ceil(long / cell) + 1];
  const high = new Float32Array(n * m).fill(Number.NEGATIVE_INFINITY);
  const box = new THREE.Box3();
  const [a, b, c] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  rocks.updateMatrixWorld(true);
  rocks.traverse((o) => {
    if (!(o instanceof THREE.LOD)) return;
    // The nearest of its shapes is the one you stand on.
    const mesh = o.levels[0]?.object;
    if (!(mesh instanceof THREE.Mesh)) return;
    box.setFromObject(mesh);
    if (box.min.x > x + wide || box.max.x < x || box.min.z > z + long || box.max.z < z) return;
    const { position } = mesh.geometry.attributes;
    const { index } = mesh.geometry;
    const count = index ? index.count : position.count;
    const at = (k: number, out: THREE.Vector3) =>
      out.fromBufferAttribute(position, index ? index.getX(k) : k).applyMatrix4(mesh.matrixWorld);
    for (let k = 0; k < count; k += 3) lay(at(k, a), at(k + 1, b), at(k + 2, c));
  });
  /** One triangle, on every point of the grid under it. */
  function lay(p: THREE.Vector3, q: THREE.Vector3, r: THREE.Vector3) {
    const area = (q.x - p.x) * (r.z - p.z) - (r.x - p.x) * (q.z - p.z);
    if (Math.abs(area) < 1e-6) return;
    const from = (v: number, o: number) => Math.max(0, Math.ceil((v - o) / cell));
    const to = (v: number, o: number, most: number) =>
      Math.min(most - 1, Math.floor((v - o) / cell));
    for (let j = from(Math.min(p.z, q.z, r.z), z); j <= to(Math.max(p.z, q.z, r.z), z, m); j++)
      for (let i = from(Math.min(p.x, q.x, r.x), x); i <= to(Math.max(p.x, q.x, r.x), x, n); i++) {
        const [gx, gz] = [x + i * cell, z + j * cell];
        const u = ((gx - p.x) * (r.z - p.z) - (r.x - p.x) * (gz - p.z)) / area;
        const v = ((q.x - p.x) * (gz - p.z) - (gx - p.x) * (q.z - p.z)) / area;
        if (u < 0 || v < 0 || u + v > 1) continue;
        high[j * n + i] = Math.max(high[j * n + i], p.y + u * (q.y - p.y) + v * (r.y - p.y));
      }
  }
  return (px, pz) => {
    const y = floor(px, pz);
    const [u, v] = [(px - x) / cell, (pz - z) / cell];
    const [i, j] = [Math.floor(u), Math.floor(v)];
    if (i < 0 || j < 0 || i >= n - 1 || j >= m - 1) return y;
    const k = j * n + i;
    const [fu, fv] = [u - i, v - j];
    const top = high[k] + (high[k + 1] - high[k]) * fu;
    const low = high[k + n] + (high[k + n + 1] - high[k + n]) * fu;
    const skirt = top + (low - top) * fv;
    return skirt > y && skirt < y + THIN ? skirt : y;
  };
}
