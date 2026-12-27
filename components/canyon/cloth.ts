/**
 * Cloth of the canyon's people (docs/specs/drive-canyon-crew.md): a hood, a cloth wound round the neck,
 * and cloth that moves in the wind. In metres, on the bones of components/mothership/cowboy.ts.
 */

import * as THREE from 'three';
import type { Mats } from '@/components/mothership/metals';
import {
  cord,
  crease,
  ease,
  mix,
  noise,
  Piece,
  type Point,
  sheet,
  strap,
  type Wear,
} from '@/components/mothership/tailor';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export interface HoodCut {
  wear: Wear;
  /** How far round from straight ahead its rim is (radians): small is deep and shut. */
  open: number;
  /** Half its width, height and depth. */
  size: [number, number, number];
  /** How far it stands up behind the crown (m). */
  peak: number;
  /** Where its two ends stop under the chin, round from the top (radians). */
  chin?: number;
  seed?: number;
  /** A band sewn over the middle, from the rim to the back, and the rolled rim. */
  band?: string;
  rim: string;
}

/** A hood on a head: open in front and under the chin, closed behind. */
export function hood(head: THREE.Object3D, mats: Mats, cut: HoodCut) {
  const { open, size, peak, chin = 2.6, seed = 0 } = cut;
  const at = (u: number, v: number, off = 0) => {
    const f = (u * 2 - 1) * mix(chin, Math.PI, ease(v, 0.2, 0.55));
    const o = mix(open, 3.13, v);
    const top = Math.max(0, Math.cos(f));
    const low = Math.max(0, -Math.cos(f));
    // Folds die out at the rim, and where they all meet behind.
    const loose = ease(v, 1, 0.7) * ease(v, 0.02, 0.3);
    const [s, c] = [Math.sin(o), Math.cos(o)];
    const r =
      1 +
      off / size[0] +
      (peak / size[1]) * top ** 3 * Math.exp(-((o - 2.05) ** 2) / 0.22) +
      loose *
        (0.05 * Math.sin(f * 5 + seed + 2.5 * noise(Math.sin(f) * 1.5 + seed, Math.cos(f) * 1.5)) +
          0.07 * crease(Math.sin(f) * 1.7 + seed, o * 2.4, Math.cos(f) * 1.7));
    return V(
      s * Math.sin(f) * r * size[0] * (1 + 0.1 * low),
      s * Math.cos(f) * r * size[1] - 0.03 * low,
      c * r * size[2] - 0.025 * low,
    );
  };
  const p = new Piece();
  p.add(
    'weave',
    sheet((u, v) => at(u, v), [72, 44], cut.wear),
  );
  const rim = Array.from({ length: 65 }, (_, i) => at(i / 64, 0));
  p.add('soft', cord(rim, 0.007, false, 6, 1), cut.rim);
  if (cut.band)
    p.add(
      'soft',
      strap(
        (t) => at(0.5, t * 0.86, 0.004),
        (t) => at(0.5, t * 0.86),
        0.03,
        0.006,
        34,
        { base: cut.band, worn: '#c99a5c', deep: '#3a2412', edges: [0.2, 0, 0] },
      ),
    );
  p.into(head, mats, 'hood');
}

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
