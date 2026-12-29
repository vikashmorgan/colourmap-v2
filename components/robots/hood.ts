/**
 * A hood over a robot's head (docs/specs/drive-robot-builder.md): the one Cinder of the old mine wears
 * (docs/specs/drive-canyon-crew.md), and cut to fit any head for everybody else.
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

/** A hood that fits whatever head is on `head`, its face free to the temples. */
export function robotHood(head: THREE.Object3D, mats: Mats, wear: Wear, seed = 0) {
  const box = new THREE.Box3();
  const v = V(0, 0, 0);
  head.updateWorldMatrix(true, true);
  const into = head.matrixWorld.clone().invert();
  head.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const at = o.geometry.attributes.position;
    for (let i = 0; i < at.count; i += 3) {
      v.fromBufferAttribute(at, i).applyMatrix4(o.matrixWorld).applyMatrix4(into);
      // The neck is not in it.
      if (v.y > -0.09) box.expandByPoint(v);
    }
  });
  const wide = Math.max(box.max.x, -box.min.x) + 0.026;
  hood(head, mats, {
    wear: { ...wear, folds: 1.2 },
    open: 1.2,
    size: [wide, Math.max(0.19, box.max.y + 0.024), Math.max(0.17, -box.min.z + 0.03)],
    peak: 0.045,
    seed,
    rim: wear.deep ?? wear.base,
  });
}
