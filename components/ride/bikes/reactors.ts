/**
 * The reactors at the back of a bike (docs/specs/drive-bike.md, "Parts you can swap"): what you look at
 * while you ride. Big mouths with light deep inside them, one or many, some with wings.
 */

import * as THREE from 'three';
import { mesh } from '@/components/pirates/paint';
import { bolts, hang, pipe, turned } from '@/components/robots/kit';
import type { BikeRear } from '@/lib/art/bikes';
import { RED, type Stuff, V } from '../bike-kit';
import type { JetAt } from './custom-parts';
import { hoop } from './pipes';

const { PI } = Math;

/** Where a bike carries it: the middle of its mouth, how wide one alone is, and how far it reaches in. */
export interface Stern {
  at: THREE.Vector3;
  r: number;
  long: number;
}

/** One round engine, its lip at z 0 and open toward +z of `o`; `long` of it lies before that. */
function engine(m: Stuff, o: THREE.Object3D, r: number, long: number, skin = m.paint) {
  const { s } = m;
  // A small one is a hand wide on the screen: half the cells, and one rib and one light less.
  const small = r < 0.09;
  const round = small ? 18 : 32;
  const rows = (line: [number, number][], mat: THREE.Material) =>
    turned(
      s,
      o,
      line.map(([w, z]): [number, number] => [w * r, z]),
      mat,
      small ? 20 : 40,
    );
  // A painted can, a ribbed waist, a steel collar and its lip.
  const waist = -r * 1.15;
  rows(
    [
      [0, -long],
      [0.5, -long],
      [0.88, -long + r * 0.5],
      [1, Math.min(waist - r * 0.3, -long + r * 1.1)],
      [1, waist],
      [0.9, waist],
    ],
    skin,
  );
  rows(
    [
      [0.9, waist],
      [0.9, -r * 0.62],
      [1.04, -r * 0.56],
      [1.12, -r * 0.1],
      [1.1, 0],
      [0.95, 0],
    ],
    m.steel,
  );
  for (const k of small ? [0.9] : [0.98, 0.82])
    hoop(m, o, r * 0.94, r * 0.05, -r * k, m.dark, round);
  hoop(m, o, r * 1.02, r * 0.045, waist, m.trim, round);
  hoop(m, o, r * 1.03, r * 0.05, 0.004, m.trim, round);
  // Its light is put in last (cores.ts); this is the one with a metal wheel before the fire.
  if (m.core === 'wheel') wheel(m, o, r, small);
}

/** A dark throat with hoops of light, and blades before the fire. */
function wheel(m: Stuff, o: THREE.Object3D, r: number, small: boolean) {
  const { s } = m;
  const round = small ? 18 : 32;
  const rows = (line: [number, number][], mat: THREE.Material) =>
    turned(
      s,
      o,
      line.map(([w, z]): [number, number] => [w * r, z * r]),
      mat,
      small ? 20 : 40,
    );
  rows(
    [
      [0.95, 0],
      [0.84, -0.5],
      [0.62, -1.05],
      [0, -1.1],
    ],
    m.dark,
  );
  hoop(m, o, r * 0.89, r * 0.028, -r * 0.24, s.p.glow('#ff6a24', 2), round);
  if (!small) hoop(m, o, r * 0.8, r * 0.028, -r * 0.55, s.p.glow('#ff9a4a', 1.6), round);
  const n = r > 0.13 ? 10 : 6;
  for (let i = 0; i < n; i++) {
    const vane = new THREE.BoxGeometry(r * 0.09, r * 0.6, r * 0.2);
    vane
      .rotateY(0.5)
      .translate(0, r * 0.54, -r * 0.4)
      .rotateZ((i / n) * PI * 2);
    mesh(vane, m.steel, o);
  }
  rows(
    [
      [0.3, -0.55],
      [0.28, -0.3],
      [0.14, -0.02],
      [0, 0.08],
    ],
    m.trim,
  );
}

/** Petals round a lip, long ones, open by `wide`. */
function petals(m: Stuff, o: THREE.Object3D, r: number, n: number, long: number, wide: number) {
  for (let i = 0; i < n; i++) {
    const petal = new THREE.BoxGeometry(((r * PI * 2) / n) * 0.82, r * 0.07, long);
    petal
      .translate(0, 0, long / 2 - r * 0.35)
      .rotateX(-wide)
      .translate(0, r * 1.13, -r * 0.15)
      .rotateZ(((i + 0.5) / n) * PI * 2);
    mesh(petal, i % 2 ? m.steel : m.second, o);
  }
}

/** A flat blade through [out, back] points, lying level at the side `x`, a line of red light on its end. */
function wing(
  m: Stuff,
  o: THREE.Object3D,
  x: number,
  shape: [number, number][],
  thick: number,
  tilt: number,
  mat: THREE.Material,
) {
  const flat = new THREE.Shape();
  for (const [i, [w, z]] of shape.entries()) i ? flat.lineTo(w, z) : flat.moveTo(w, z);
  flat.closePath();
  const geo = new THREE.ExtrudeGeometry(flat, {
    depth: thick,
    bevelSize: thick * 0.35,
    bevelThickness: thick * 0.35,
    bevelSegments: 1,
  });
  // Drawn out along x and back along y; laid down flat.
  geo.translate(0, 0, -thick / 2).rotateX(PI / 2);
  const g = hang(o, V(0, 0, 0));
  g.rotation.z = x > 0 ? tilt : PI - tilt;
  mesh(geo, mat, g);
  const [a, b] = [shape[2], shape[1]];
  pipe(
    m.s,
    g,
    [V(a[0] + thick * 0.5, 0, a[1]), V(b[0] + thick * 0.5, 0, b[1])],
    thick * 0.5,
    m.s.p.glow(RED, 2.4),
  );
}

type Mouth = { x?: number; y?: number; z?: number; r: number; long?: number };

/** Builds each on `o` (its +z looks back, up is up), with one alone `r` wide; says where it burns. */
const BUILD: Record<
  Exclude<BikeRear, 'own'>,
  (m: Stuff, o: THREE.Group, r: number, long: number) => Mouth[]
> = {
  // One huge mouth in two rings of petals.
  giant(m, o, r0, long) {
    const r = r0 * 1.42;
    engine(m, o, r, long);
    petals(m, o, r, 14, r * 0.95, 0.12);
    bolts(m.s, o, 16, r * 1.02, -r * 1.3, 0.011, m.trim);
    return [{ r: r * 0.84, long: 2.3 }];
  },
  // A round one between two swept wings and two short tail fins.
  wings(m, o, r0, long) {
    const r = r0 * 1.12;
    engine(m, o, r, long);
    petals(m, o, r, 12, r * 0.7, 0.05);
    for (const x of [1, -1]) {
      wing(
        m,
        o,
        x,
        [
          [r * 0.8, -r * 3.1],
          [r * 3.5, -r * 0.35],
          [r * 3.6, r * 0.75],
          [r * 2.0, -r * 0.15],
          [r * 0.8, -r * 0.4],
        ],
        r * 0.15,
        0.2,
        m.paint,
      );
      wing(
        m,
        o,
        x,
        [
          [r * 0.8, -r * 2.0],
          [r * 1.9, -r * 0.2],
          [r * 1.95, r * 0.35],
          [r * 0.8, -r * 0.5],
        ],
        r * 0.12,
        -0.7,
        m.second,
      );
    }
    return [{ r: r * 0.84, long: 1.9 }];
  },
  // Three in a triangle, tied by one plate.
  triple(m, o, r0, long) {
    const r = r0 * 0.86;
    const all = [
      { x: 0, y: r * 1.02, z: -r * 0.5 },
      { x: r * 1.12, y: -r * 0.72, z: 0 },
      { x: -r * 1.12, y: -r * 0.72, z: 0 },
    ];
    for (const { x, y, z } of all) engine(m, hang(o, V(x, y, z)), r, long + z);
    for (const [i, a] of all.entries()) {
      const b = all[(i + 1) % 3];
      pipe(m.s, o, [V(a.x, a.y, a.z - r * 1.5), V(b.x, b.y, b.z - r * 1.5)], r * 0.42, m.second);
    }
    turned(
      m.s,
      hang(o, V(0, -r * 0.12, 0)),
      [
        [r * 0.62, -r * 1.7],
        [r * 0.34, -r * 0.7],
        [r * 0.12, -r * 0.1],
        [0, 0],
      ],
      m.trim,
      24,
    );
    return all.map((a) => ({ ...a, r: r * 0.84, long: 1.6 }));
  },
  // Two side by side, a blade standing between them.
  twin(m, o, r0, long) {
    const r = r0 * 1.04;
    const all = [1, -1].map((x) => ({ x: x * r * 1.16, r: r * 0.84, long: 1.8 }));
    for (const { x } of all) {
      const g = hang(o, V(x, 0, 0));
      engine(m, g, r, long);
      petals(m, g, r, 12, r * 0.62, 0.02);
    }
    const flat = new THREE.Shape();
    flat.moveTo(-r * 2.6, r * 0.5);
    flat.lineTo(-r * 0.6, r * 2.1);
    flat.lineTo(r * 0.35, r * 2.2);
    flat.lineTo(-r * 0.1, r * 0.4);
    flat.lineTo(-r * 0.1, -r * 0.6);
    flat.lineTo(-r * 2.6, -r * 0.6);
    flat.closePath();
    const fin = new THREE.ExtrudeGeometry(flat, {
      depth: r * 0.14,
      bevelSize: r * 0.05,
      bevelThickness: r * 0.05,
      bevelSegments: 1,
    });
    fin.translate(0, 0, -r * 0.07).rotateY(-PI / 2);
    mesh(fin, m.second, o);
    return all;
  },
  // Four in a row under one wing, a fin at each end: wide and low.
  row(m, o, r0, long) {
    const r = r0 * 0.68;
    const all = [-1.5, -0.5, 0.5, 1.5].map((k) => ({
      x: k * r * 2.2,
      z: -Math.abs(k) * r * 0.5,
      r: r * 0.84,
      long: 1.5,
    }));
    for (const { x, z } of all) engine(m, hang(o, V(x, 0, z)), r, Math.min(long, r * 4), m.second);
    for (const x of [1, -1]) {
      wing(
        m,
        hang(o, V(0, r * 1.2, 0)),
        x,
        [
          [0, -r * 3.6],
          [r * 5.0, -r * 1.2],
          [r * 5.1, r * 0.5],
          [r * 2.4, r * 0.3],
          [0, r * 0.8],
        ],
        r * 0.22,
        0,
        m.paint,
      );
      const end = hang(o, V(x * r * 4.7, r * 1.2, 0));
      wing(
        m,
        end,
        x,
        [
          [0, -r * 1.8],
          [r * 1.7, -r * 0.2],
          [r * 1.75, r * 0.9],
          [0, r * 0.3],
        ],
        r * 0.16,
        1.15,
        m.second,
      );
    }
    return all;
  },
};

/** The reactor you chose here, or the bike's `own`; gives back the mouths it burns out of. */
export function reactor(m: Stuff, { at, r, long }: Stern, own?: () => JetAt[]): JetAt[] {
  if (m.rear === 'own') {
    if (own) return own();
    const o = hang(m.g, at, V(0, 0, -1));
    engine(m, o, r, long, m.second);
    petals(m, o, r, 12, r * 0.6, 0.02);
    return [{ at, r: r * 0.84, long: 1.7, core: r * 0.94 }];
  }
  const o = hang(m.g, at, V(0, 0, -1));
  return BUILD[m.rear](m, o, r, long).map(({ x = 0, y = 0, z = 0, r: wide, long: far }) => ({
    // Its left is our right: it looks the other way.
    at: V(at.x - x, at.y + y, at.z - z),
    r: wide,
    long: far,
    core: wide * 1.12,
  }));
}
