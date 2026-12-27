/**
 * What you can hang on the front of a road bike in place of its own jet (docs/specs/drive-bike.md,
 * "Parts you can swap"): a missile, a modern rocket, or one from an old picture book.
 */

import * as THREE from 'three';
import { mesh } from '@/components/pirates/paint';
import { bolts, hang, pipe, ring, turned } from '@/components/robots/kit';
import type { BikeNose } from '@/lib/art/bikes';
import { nozzle, type Stuff, V } from '../bike-kit';

const { PI } = Math;
export type Rocket = Exclude<BikeNose, 'own'>;

/** Its fins, `n` round the body: each a flat shape of [along, out] points, along +z from the tail. */
function fins(
  o: THREE.Object3D,
  n: number,
  turn: number,
  shape: [number, number][],
  thick: number,
  mat: THREE.Material,
  round = false,
) {
  const flat = new THREE.Shape();
  if (round) {
    flat.moveTo(...shape[0]);
    flat.splineThru(shape.slice(1).map(([z, y]) => new THREE.Vector2(z, y)));
  } else for (const [i, [z, y]] of shape.entries()) i ? flat.lineTo(z, y) : flat.moveTo(z, y);
  flat.closePath();
  for (let i = 0; i < n; i++) {
    const geo = new THREE.ExtrudeGeometry(flat, {
      depth: thick,
      bevelEnabled: true,
      bevelSize: thick * 0.3,
      bevelThickness: thick * 0.3,
      bevelSegments: 1,
      curveSegments: 10,
    });
    // Drawn along x and up y; laid along z, its blade standing out from the body.
    geo.translate(0, 0, -thick / 2).rotateY(-PI / 2);
    const fin = mesh(geo, mat, o);
    fin.rotation.z = turn + (i / n) * PI * 2;
  }
}

/** Builds one with its tip at `tip`, `long` from there to its nozzle; gives back where that is. */
export function rocket(m: Stuff, kind: Rocket, tip: THREE.Vector3, long: number, r: number) {
  const { s, g } = m;
  // Its foot at the tail, +z the way it flies.
  const o = hang(g, V(tip.x, tip.y, tip.z - long), V(0, 0, 1));
  const skin = (rows: [number, number][], mat: THREE.Material) =>
    turned(
      s,
      o,
      rows.map(([w, k]): [number, number] => [w * r, k * long]),
      mat,
      40,
    );
  const band = (k: number, w: number, thick = 0.009) =>
    ring(s, o, r * w + 0.002, thick, k * long, m.trim);
  if (kind === 'missile') {
    // A bare grey body, a dark needle nose with a glass eye, war stripes, two crosses of fins.
    skin(
      [
        [0.6, 0],
        [0.84, 0.05],
        [0.86, 0.1],
        [0.86, 0.68],
      ],
      m.steel,
    );
    skin(
      [
        [0.86, 0.68],
        [0.82, 0.76],
        [0.66, 0.86],
        [0.4, 0.95],
        [0.2, 0.985],
      ],
      m.dark,
    );
    const eye = mesh(new THREE.SphereGeometry(r * 0.2, 18, 12), s.p.glow(m.light, 1.3), o);
    eye.position.z = long * 0.985;
    for (const [from, to] of [
      [0.6, 0.655],
      [0.53, 0.56],
    ])
      skin(
        [
          [0.86, from],
          [0.885, from],
          [0.885, to],
          [0.86, to],
        ],
        m.paint,
      );
    for (const k of [0.13, 0.42, 0.68]) band(k, 0.87, 0.006);
    const [a, b] = [r * 0.8, long];
    fins(
      o,
      4,
      PI / 4,
      [
        [0.0, a],
        [-0.03 * b, r * 2],
        [0.09 * b, r * 2],
        [0.24 * b, a],
      ],
      0.01,
      m.dark,
    );
    fins(
      o,
      4,
      PI / 4,
      [
        [0.44 * b, a],
        [0.45 * b, r * 1.55],
        [0.49 * b, r * 1.55],
        [0.6 * b, a],
      ],
      0.009,
      m.paint,
    );
  } else if (kind === 'modern') {
    // Smooth and pale, a round shoulder, one dark band, a cage of four grid fins.
    skin(
      [
        [0.66, 0],
        [0.98, 0.07],
        [1, 0.12],
        [1, 0.6],
      ],
      m.mark,
    );
    skin(
      [
        [1, 0.6],
        [1.06, 0.63],
        [1.06, 0.76],
        [0.96, 0.86],
        [0.7, 0.95],
        [0.34, 0.99],
        [0, 1],
      ],
      m.paint,
    );
    skin(
      [
        [1, 0.46],
        [1.02, 0.46],
        [1.02, 0.56],
        [1, 0.56],
      ],
      m.dark,
    );
    // Checks, to read its spin by.
    for (const [row, from] of [0.14, 0.2].entries())
      for (let i = 0; i < 8; i++) {
        const check = new THREE.CylinderGeometry(
          r * 1.012,
          r * 1.012,
          long * 0.06,
          6,
          1,
          true,
          ((i + (row % 2) / 2) / 8) * PI * 2,
          PI / 8,
        );
        check.rotateX(PI / 2).translate(0, 0, (from + 0.03) * long);
        mesh(check, m.dark, o);
      }
    for (let i = 0; i < 4; i++) {
      const a = PI / 4 + (i / 4) * PI * 2;
      const arm = hang(o, V(Math.cos(a) * r, Math.sin(a) * r, long * 0.51));
      arm.rotation.z = a;
      const [w, h] = [r * 0.72, r * 0.95];
      for (let k = 0; k < 4; k++) {
        const up = mesh(new THREE.BoxGeometry(w, 0.007, 0.03), m.steel, arm);
        up.position.set(w / 2, (k / 3 - 0.5) * h, 0);
        const over = mesh(new THREE.BoxGeometry(0.007, h, 0.03), m.steel, arm);
        over.position.set((k / 3) * w, 0, 0);
      }
    }
    band(0.62, 1.05, 0.006);
  } else {
    // Fat in the middle and riveted, a brass needle, three curved fins to stand on.
    skin(
      [
        [0.5, 0],
        [0.8, 0.12],
        [1.08, 0.3],
        [1.16, 0.46],
        [1.08, 0.62],
        [0.86, 0.76],
      ],
      m.paint,
    );
    skin(
      [
        [0.86, 0.76],
        [0.6, 0.86],
        [0.28, 0.94],
        [0.1, 0.97],
        [0.05, 1.06],
        [0, 1.07],
      ],
      m.trim,
    );
    for (const [k, w] of [
      [0.12, 0.8],
      [0.3, 1.08],
      [0.62, 1.08],
      [0.76, 0.86],
    ]) {
      band(k, w, 0.008);
      bolts(s, o, 14, r * w + 0.004, (k + 0.03) * long, 0.006, m.trim);
    }
    // A lit porthole on each side.
    for (const x of [1, -1]) {
      const port = hang(o, V(x * r * 1.13, 0, long * 0.46), V(x, 0, 0));
      ring(s, port, r * 0.36, 0.012, 0, m.trim);
      const pane = mesh(new THREE.CircleGeometry(r * 0.34, 24), s.p.glow(m.light, 1.2), port);
      pane.position.z = 0.004;
    }
    fins(
      o,
      3,
      0,
      [
        [0.34 * long, r * 0.98],
        [0.14 * long, r * 1.75],
        [-0.12 * long, r * 2.15],
        [-0.17 * long, r * 2.05],
        [-0.04 * long, r * 1.4],
        [0.04 * long, r * 0.6],
      ],
      0.018,
      m.second,
      true,
    );
  }
  const mouth = V(tip.x, tip.y, tip.z - long - 0.1);
  if (kind === 'modern') {
    for (let i = 0; i < 3; i++) {
      const a = PI / 2 + (i / 3) * PI * 2;
      nozzle(
        m,
        hang(g, mouth.clone().add(V(Math.cos(a), Math.sin(a), 0).multiplyScalar(r * 0.4))),
        r * 0.34,
      );
    }
  } else nozzle(m, hang(g, mouth), r * 0.6);
  // The two clamps the forks hold it by.
  for (const k of [0.32, 0.4])
    pipe(
      s,
      g,
      Array.from({ length: 28 }, (_, i) => {
        const a = (i / 28) * PI * 2;
        const w = r * (kind === 'vintage' ? 1.15 : kind === 'modern' ? 1.02 : 0.88);
        return V(tip.x + Math.cos(a) * w, tip.y + Math.sin(a) * w, tip.z - long * (1 - k));
      }),
      0.011,
      m.steel,
      true,
    );
  return { at: mouth, r: r * 0.5, long: 1.1 };
}
