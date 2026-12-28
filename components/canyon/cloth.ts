/**
 * Cloth of the canyon's people (docs/specs/drive-canyon-crew.md): a hood, a cloth wound round the neck,
 * and cloth that moves in the wind. In metres, on the bones of components/mothership/cowboy.ts.
 */

import * as THREE from 'three';
import type { Mats } from '@/components/mothership/metals';
import { noise, Piece, type Point, sheet, type Wear } from '@/components/mothership/tailor';

export { type HoodCut, hood } from '@/components/robots/hood';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** One turn of cloth round the neck: how high, how wide, how thick, how far it hangs in front (m). */
export type Turn = [y: number, r: number, fat: number, dip: number];

/** A cloth wound round the neck, on the chest; or round the waist, on the hips. */
export function wound(chest: THREE.Object3D, mats: Mats, turns: Turn[], wear: Wear, seed = 0) {
  const p = new Piece();
  for (const [y, r, fat, dip] of turns)
    p.add(
      'weave',
      sheet(
        (u, v) => {
          const a = v * Math.PI * 2;
          const b = u * Math.PI * 2;
          const [s, c] = [Math.sin(a), Math.cos(a)];
          const front = Math.max(0, c) ** 2;
          const f =
            fat *
            (1 + 0.32 * noise(b * 1.3 + s * 1.4 + seed, c * 1.4, y * 40)) *
            (1 - 0.14 * Math.sin(b * 5 + 4 * noise(s * 1.4 + seed, c * 1.4, y * 9)));
          const w = r + Math.cos(b) * f * 0.85 + front * dip * 0.22;
          return V(s * w, y + Math.sin(b) * f - front * dip, c * w * 0.95 + front * 0.012);
        },
        [14, 66],
        { ...wear, folds: 1.6 },
        true,
      ),
    );
  p.into(chest, mats, 'cowl');
}

/** Cloth in the wind: `at(u, v, t)` says where each point of it is at second `t`. */
export function blowing(
  on: THREE.Object3D,
  mats: Mats,
  name: string,
  at: (u: number, v: number, t: number, w: number) => THREE.Vector3,
  [nu, nv]: Point,
  wear: Wear,
) {
  const geo = sheet((u, v) => at(u, v, 0, 0), [nu, nv], wear);
  const m = new THREE.Mesh(geo, mats.weave);
  m.userData.part = name;
  m.userData.moving = true;
  m.castShadow = true;
  // It moves out of the bounds it was made in.
  m.frustumCulled = false;
  on.add(m);
  const p = geo.attributes.position;
  return (t: number, w: number) => {
    for (let j = 0, k = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++, k++) {
        const q = at(i / nu, j / nv, t, w);
        p.setXYZ(k, q.x, q.y, q.z);
      }
    p.needsUpdate = true;
    geo.computeVertexNormals();
  };
}
