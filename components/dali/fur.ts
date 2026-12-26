/**
 * Fur (docs/specs/drive-dali.md): tapered hairs rooted all over a skin. On a phone there are far
 * fewer of them, each wider and with fewer bends, over a skin already the fur's colour.
 */

import * as THREE from 'three';
import { V } from './solids';

export interface Coat {
  /** How many hairs, on a computer. */
  count: number;
  /** How long a hair is at its root p; `r` is its own chance (0 to 1). */
  long: (p: THREE.Vector3, r: number) => number;
  /** Its colour `u` of the way to its tip. */
  tint: (p: THREE.Vector3, u: number, r: number) => THREE.Color;
  /** The way it lies; the skin there faces `n`. */
  lay: (p: THREE.Vector3, n: THREE.Vector3) => THREE.Vector3;
  wide: number;
  /** How far it stands off the skin before it lies down. */
  lift: number;
  seed: number;
}

/** A phone's share of the hairs, and how much wider each is so the fur still closes. */
const THIN = { share: 0.15, wide: 2.5, bends: 2 };
const BENDS = 4;

/** Triangles in a coat of fur. */
export const hairTriangles = (count: number, fine: boolean) =>
  fine ? count * (BENDS * 2 - 1) : Math.round(count * THIN.share) * (THIN.bends * 2 - 1);

export function furOn(skin: THREE.BufferGeometry, coat: Coat, fine = true): THREE.BufferGeometry {
  const at = skin.attributes.position;
  const nor = skin.attributes.normal;
  const tri = skin.index as THREE.BufferAttribute;
  const total = tri.count / 3;
  const bends = fine ? BENDS : THIN.bends;
  const count = fine ? coat.count : Math.round(coat.count * THIN.share);
  const width = coat.wide * (fine ? 1 : THIN.wide);

  // Hairs are spread by area: a running sum over the skin's triangles.
  const sum = new Float32Array(total);
  const [a, b, c, x] = [V(0, 0, 0), V(0, 0, 0), V(0, 0, 0), V(0, 0, 0)];
  let area = 0;
  for (let i = 0; i < total; i++) {
    a.fromBufferAttribute(at, tri.getX(i * 3));
    b.fromBufferAttribute(at, tri.getX(i * 3 + 1)).sub(a);
    c.fromBufferAttribute(at, tri.getX(i * 3 + 2)).sub(a);
    area += x.crossVectors(b, c).length() / 2;
    sum[i] = area;
  }
  let s = coat.seed;
  const some = () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
  const find = (w: number) => {
    let [lo, hi] = [0, total - 1];
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (sum[mid] < w) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  };

  const pos: number[] = [];
  const out: number[] = [];
  const col: number[] = [];
  const index: number[] = [];
  const n = V(0, 0, 0);
  for (let k = 0; k < count; k++) {
    const t = find(some() * area) * 3;
    let [u, v] = [some(), some()];
    if (u + v > 1) [u, v] = [1 - u, 1 - v];
    const root = V(0, 0, 0);
    n.set(0, 0, 0);
    for (const [i, w] of [
      [0, 1 - u - v],
      [1, u],
      [2, v],
    ]) {
      root.addScaledVector(a.fromBufferAttribute(at, tri.getX(t + i)), w);
      n.addScaledVector(b.fromBufferAttribute(nor, tri.getX(t + i)), w);
    }
    n.normalize();
    const r = some();
    const long = coat.long(root, r);
    if (long < 0.003) continue;
    const lay = coat.lay(root, n).clone();
    lay
      .addScaledVector(n, -Math.min(0, lay.dot(n)))
      .add(V(some() - 0.5, some() - 0.5, some() - 0.5).multiplyScalar(0.45))
      .normalize();
    const way = n.clone().multiplyScalar(coat.lift).addScaledVector(lay, 0.7).normalize();
    const turn = some() * Math.PI;
    const side = V(0, 0, 0)
      .crossVectors(way, V(Math.sin(turn), 0.2, Math.cos(turn)))
      .normalize();
    const w = width * (0.7 + 0.6 * some());
    const p = root.clone().addScaledVector(n, -0.004);
    const first = pos.length / 3;
    for (let q = 0; q <= bends; q++) {
      const f = q / bends;
      const tone = coat.tint(root, f, r);
      for (const e of q === bends ? [0] : [-1, 1]) {
        const half = w * (1 - f * f) * e;
        pos.push(p.x + side.x * half, p.y + side.y * half, p.z + side.z * half);
        // It takes the light of the skin it grows on, a little rounded across.
        a.copy(n)
          .multiplyScalar(0.8)
          .addScaledVector(way, -0.15)
          .addScaledVector(side, e * 0.35)
          .normalize();
        out.push(a.x, a.y, a.z);
        col.push(tone.r, tone.g, tone.b);
      }
      p.addScaledVector(way, long / bends);
      way.addScaledVector(lay, (0.33 * BENDS) / bends).normalize();
    }
    for (let q = 0; q < bends - 1; q++) {
      const z = first + q * 2;
      index.push(z, z + 1, z + 2, z + 1, z + 3, z + 2);
    }
    const z = first + (bends - 1) * 2;
    index.push(z, z + 1, z + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(out, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(index);
  return g;
}

/** Hair is lit the same from both sides. */
export function furMaterial(env: THREE.Texture | null): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.72,
    envMap: env,
    side: THREE.DoubleSide,
  });
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      `float faceDirection = 1.0;
      vec3 normal = normalize(vNormal);
      vec3 nonPerturbedNormal = normal;`,
    );
  };
  m.customProgramCacheKey = () => 'dali-fur';
  return m;
}
