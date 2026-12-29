/**
 * What every hat is made with (hats.ts, caps.ts): a crown turned from its outline, a brim, a band.
 *
 * A hat is made round 0, 0, 0, the middle of its opening, looking along +z; the opening is RIM wide and
 * deep to each side.
 */

import type * as THREE from 'three';
import { V } from '@/components/dali/solids';
import {
  cord,
  ease,
  mix,
  noise,
  type Piece,
  type Point,
  type Stuff,
  sheet,
  strap,
  through,
  type Wear,
} from '@/components/mothership/tailor';

export const TURN = Math.PI * 2;
/** Half the opening: across, and from front to back. */
export const RIM = [0.118, 0.146] as const;
export const DEEP = RIM[1] / RIM[0];

/** Where a crown or a brim is: `u` round it from the front, `v` from the band outward or up. */
export type On = (u: number, v: number) => THREE.Vector3;
export const around = (u: number) => [Math.sin(u * TURN), Math.cos(u * TURN)] as const;

/** The way a crown faces at a point of it. */
export function facing(on: On, u: number, v: number) {
  const e = 0.004;
  const [a, b] = [
    on(u + e, v).sub(on(u - e, v)),
    on(u, Math.min(1, v + e)).sub(on(u, Math.max(0, v - e))),
  ];
  const n = a.cross(b).normalize();
  const [s, c] = around(u);
  return n.x * s + n.z * c < 0 ? n.negate() : n;
}

/** A crown on its brim, the brim's underside, and its edge. */
export function felt(
  p: Piece,
  wear: Wear,
  crown: On,
  brim: On,
  edge: string,
  stuff: Stuff = 'soft',
) {
  p.add(stuff, sheet(crown, [48, 24], wear, true));
  const rubbed: Wear = { ...wear, edges: [0, 0, 0.1] };
  p.add(stuff, sheet(brim, [72, 14], rubbed, true));
  const under: On = (u, v) => brim(u, v).setY(brim(u, v).y - 0.007 + 0.003 * v);
  p.add(stuff, sheet(under, [72, 8], { ...rubbed, base: wear.deep ?? wear.base }, true));
  const line = Array.from({ length: 72 }, (_, i) =>
    brim(i / 72, 1).setY(brim(i / 72, 1).y - 0.002),
  );
  p.add(stuff, cord(line, 0.005, true, 6, 1), edge);
}

/** Something wound round a crown at the height `v`, `wide` metres of it. */
export function band(
  p: Piece,
  crown: On,
  v: number,
  wide: number,
  wear: Wear,
  stuff: Stuff = 'soft',
) {
  p.add(
    stuff,
    strap(
      (t) => crown(t, v),
      (t) => facing(crown, t % 1, v).setY(0),
      wide,
      0.006,
      56,
      wear,
    ),
  );
}

/** Felt that has been sat on: a little uneven everywhere. */
export const worn = (q: THREE.Vector3, k = 0.004) => k * noise(q.x * 26, q.y * 26, q.z * 26);

/**
 * A crown from its outline [out from the middle, height], as part of the opening; `shape` dents it.
 */
export const crownOf = (
  line: Point[],
  shape: (q: THREE.Vector3, u: number, v: number) => void,
): On => {
  const at = through(line);
  return (u, v) => {
    const { x: r, y } = at(v);
    const [s, c] = around(u);
    const q = V(s * r, y, c * r * DEEP);
    shape(q, u, v);
    q.y += worn(q) * ease(v, 0, 0.3);
    return q;
  };
};

/** A brim: how far it reaches, how it curls (`lift` metres at the sides, `dip` in front and behind). */
export const brimOf =
  (reach: { side: number; front: number }, lift: number, dip: number, sharp = 1.4): On =>
  (u, v) => {
    const [s, c] = around(u);
    const side = s * s;
    const far = 0.008 * noise(s * 1.7 + 4, c * 1.7) * v;
    const [x, z] = [mix(RIM[0] - 0.01, reach.side, v), mix(RIM[1] - 0.012, reach.front, v)];
    return V(
      s * (x + far),
      lift * v ** 2.2 * side ** sharp -
        dip * v ** 1.7 * (1 - side) +
        0.01 * v * noise(s * 1.5, c * 1.5 + 3, 1),
      c * (z + far),
    );
  };
