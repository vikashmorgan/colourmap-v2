/**
 * Crocodiles without boots or gloves (docs/specs/drive-jack-yoga.md): bare clawed feet and open hands
 * for Jack at his yoga and for his two men, and the small tools to set a part anywhere on them.
 */

import * as THREE from 'three';
import { body, egg, type P3, rod, type Solid, smooth } from '@/components/dali/solids';
import { type Smith, V } from '@/components/tower/smith';
import { hide } from './head';
import { JACK } from './skin';

const C = (c: string) => new THREE.Color(c);
export const [BACK, GREEN, PALE] = [C('#26350f'), C('#4c6220'), C('#8a8a48')];

export const p3 = (v: THREE.Vector3): P3 => [v.x, v.y, v.z];
/** A solid given in a space of its own, `m` being where that space lies. */
export const moved = (f: Solid, m: THREE.Matrix4): Solid => {
  const e = m.clone().invert().elements;
  return (x, y, z) =>
    f(
      e[0] * x + e[4] * y + e[8] * z + e[12],
      e[1] * x + e[5] * y + e[9] * z + e[13],
      e[2] * x + e[6] * y + e[10] * z + e[14],
    );
};
/** What `build` makes in the space of `m`. */
export function within(s: Smith, m: THREE.Matrix4, build: () => void) {
  const at = new THREE.Vector3().setFromMatrixPosition(m);
  const e = new THREE.Euler().setFromRotationMatrix(m, 'YXZ');
  s.at(at, [e.x, e.y, e.z], build);
}
/** A space at `at` with its z along `way` and its y as near `up` as can be. */
export function facing(at: THREE.Vector3, way: THREE.Vector3, up: THREE.Vector3): THREE.Matrix4 {
  const z = way.clone().normalize();
  const y = up.clone().addScaledVector(z, -up.dot(z)).normalize();
  return new THREE.Matrix4().makeBasis(y.clone().cross(z), y, z).setPosition(at);
}
/** A box round some points, `more` wide. */
export function round(pts: THREE.Vector3[], more: number): [P3, P3] {
  const b = new THREE.Box3().setFromPoints(pts).expandByScalar(more);
  return [p3(b.min), p3(b.max)];
}

function claw(m: Smith, a: THREE.Vector3, b: THREE.Vector3, r: number, long: number) {
  const way = b.clone().sub(a).normalize();
  m.bar(
    b.clone().addScaledVector(way, r * 0.2),
    b.clone().addScaledVector(way, long),
    r,
    r * 0.2,
    JACK.shade,
    9,
  );
}
/** Fingers or toes: lines of points, each thinner to its end. */
function digits(lines: P3[][], r: number): [Solid, number][] {
  return lines.flatMap((l) =>
    l
      .slice(1)
      .map((q, k): [Solid, number] => [
        rod(l[k], q, r * (1 - 0.09 * k), r * (0.92 - 0.09 * k)),
        k ? 0.008 : 0.02,
      ]),
  );
}
const ends = (l: P3[]) => [V(...l[l.length - 2]), V(...l[l.length - 1])] as const;

/** A bare broad foot: its ankle at 0, the sole at y -0.1, toes along +z; `curl` bends them down. */
export function foot(m: Smith, s: number, h: number, curl = 0) {
  const toes = [-0.085, -0.03, 0.028, 0.08].map((x, i): P3[] => {
    const l = [0.26, 0.31, 0.305, 0.25][i];
    return [
      [x * 0.6, -0.05, 0.12],
      [x * 1.05, -0.048 - curl * 0.02, l - 0.06],
      [x * 1.25, -0.07 - curl * 0.09, l + 0.02],
    ];
  });
  const f = body([
    [rod([0, 0.12, -0.02], [0, 0, 0], 0.085, 0.08), 0],
    [egg([0, -0.045, -0.02], [0.08, 0.055, 0.1]), 0.06],
    [egg([s * 0.004, -0.04, 0.09], [0.098, 0.058, 0.12]), 0.06],
    ...digits(toes, 0.036),
  ]);
  hide(
    m,
    curl ? f : (x, y, z) => Math.max(f(x, y, z), -0.098 - y),
    [-0.17, -0.22, -0.17],
    [0.17, 0.18, 0.4],
    h * 0.75,
    (_, y, z) => GREEN.clone().lerp(BACK, 0.5 * smooth(-0.04, 0.05, y) * smooth(0.25, 0, z)),
    (_, y, z) => 0.28 * smooth(0.3, 0.1, z) + 0.06 + (y < -0.07 ? 0.05 : 0),
  );
  for (const t of toes) {
    const [a, b] = ends(t);
    claw(m, a, b, 0.02, 0.075);
  }
}

/** His palm at 0, fingers along +y, looking along +z; `s` the side his thumb is on (x). */
const palm = (): [Solid, number][] => [
  [rod([0, -0.07, 0], [0, 0.0, 0], 0.056, 0.06), 0],
  [egg([0, 0.05, 0], [0.075, 0.078, 0.042]), 0.05],
];
export function hand(m: Smith, s: number, kind: 'ring' | 'hold', h: number) {
  const x = (i: number) => s * (0.052 - i * 0.036);
  const lines: P3[][] = [0, 1, 2, 3].map((i): P3[] => {
    const l = [0.95, 1.06, 1, 0.84][i];
    if (kind === 'hold')
      return [
        [x(i), 0.1, 0.005],
        [x(i), 0.165 * l, 0.035],
        [x(i), 0.17 * l, 0.095],
        [x(i), 0.12 * l, 0.125],
      ];
    // The first finger comes round to the thumb; the others stand open like a fan.
    if (i === 0)
      return [
        [x(0), 0.1, 0.005],
        [s * 0.085, 0.185, 0.03],
        [s * 0.125, 0.195, 0.085],
        [s * 0.14, 0.145, 0.12],
      ];
    const open = s * -0.022 * (i - 1.2);
    return [
      [x(i), 0.1, 0.004],
      [x(i) + open * 0.6, 0.185 * l, 0.008],
      [x(i) + open * 1.4, 0.25 * l, 0.022],
      [x(i) + open * 2, 0.295 * l, 0.045],
    ];
  });
  lines.push(
    kind === 'hold'
      ? [
          [s * 0.05, 0.0, 0.02],
          [s * 0.09, 0.05, 0.07],
          [s * 0.07, 0.1, 0.115],
        ]
      : [
          [s * 0.05, 0.0, 0.02],
          [s * 0.115, 0.045, 0.06],
          [s * 0.142, 0.118, 0.105],
        ],
  );
  hide(
    m,
    body([...palm(), ...digits(lines, 0.0245)]),
    [-0.22, -0.15, -0.08],
    [0.22, 0.37, 0.2],
    h * 0.6,
    (_, __, z) => GREEN.clone().lerp(z > 0 ? PALE : BACK, Math.min(0.7, Math.abs(z) * 14)),
    () => 0.05,
  );
  for (const l of lines) {
    const [a, b] = ends(l);
    claw(m, a, b, 0.0135, 0.036);
  }
}
