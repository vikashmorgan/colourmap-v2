/**
 * What you can hang on the front of a bike (docs/specs/drive-bike.md, "Parts you can swap"): a
 * missile, a modern rocket, one from an old picture book, and the fat ones: a shark, two drills, six
 * in a drum and a spearhead.
 */

import * as THREE from 'three';
import { join, mesh } from '@/components/pirates/paint';
import { bolts, hang, pipe, ring, turned } from '@/components/robots/kit';
import type { BikeNose } from '@/lib/art/bikes';
import { nozzle, type Stuff, V } from '../bike-kit';
import { Hull, type Section } from '../plating';
import type { JetAt } from './custom-parts';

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

/** How wide the clamps are that hold each, against its body. */
const CLAMP: Record<Rocket, number> = {
  missile: 0.88,
  modern: 1.02,
  vintage: 1.15,
  shark: 0.98,
  drill: 0.96,
  borer: 0.96,
  six: 1.16,
  spear: 1,
};
/** The ones that are fat, and how much. */
const FAT: Partial<Record<Rocket, number>> = {
  shark: 1.34,
  drill: 1.3,
  borer: 1.95,
  six: 1.36,
  spear: 1.36,
};
/** How many times as wide as a slim one: a bike that carries two sets them that far apart. */
export const girth = (kind: BikeNose) => (kind === 'own' ? 1 : (FAT[kind] ?? 1));

/** A fat round body, its tip at `long`, as a hull whose u runs from the tip back to the tail. */
function torpedo(m: Stuff, o: THREE.Object3D, long: number, rows: [number, number][], square = 2) {
  const hull = new Hull(
    rows.map(([k, w]): Section => [long * (1 - k), 0, w, w]),
    square,
    0,
    m.s.p.fine,
  );
  return {
    hull,
    skin: (u0: number, u1: number, mat: THREE.Material, lift = 0) =>
      mesh(hull.body(u0, u1, 34 * (u1 - u0) + 6, 40, lift), mat, o),
  };
}

/** A grin full of teeth, an eye on each side, and the fins of a fish. */
function shark(m: Stuff, o: THREE.Object3D, long: number, r: number) {
  const { p } = m.s;
  const { hull, skin } = torpedo(m, o, long, [
    [0, r * 0.12],
    [0.05, r * 0.5],
    [0.2, r * 0.93],
    [0.4, r],
    [0.7, r * 0.86],
    [1, r * 0.55],
  ]);
  skin(0, 1, m.paint);
  mesh(hull.cap(0, 0.02), m.paint, o);
  const [gum, bone, black] = [p.worn('#6e1a12'), p.worn('#e9dcc0'), p.worn('#120c09', false, 0.2)];
  // The pale belly.
  mesh(hull.plate([0.02, 0.93], [2.45, PI * 2 - 2.45], 0.008, 30, 16), bone, o);
  // Its mouth runs back from the tip and up at the corner; `k` 0 at the tip, 1 at the corner.
  const lip = (x: number, k: number, up: number, lift: number) =>
    hull.at(0.05 + 0.4 * k, x * (2.05 - 0.42 * k * k + (up ? -1 : 1) * 0.46 * (1 - k ** 3)), lift);
  const n = 14;
  for (const x of [1, -1]) {
    const pts: THREE.Vector3[] = [];
    const index: number[] = [];
    for (let i = 0; i <= n; i++) {
      const [a, b] = [lip(x, i / n, 1, 0.006), lip(x, i / n, 0, 0.006)];
      for (let j = 0; j <= 4; j++) {
        const q = a.clone().lerp(b, j / 4);
        // Out onto the skin again, or it would cut the corner of the round.
        const [, wide] = [0, Math.max(Math.hypot(a.x, a.y), Math.hypot(b.x, b.y))];
        const flat = wide / Math.max(0.001, Math.hypot(q.x, q.y));
        pts.push(V(q.x * flat, q.y * flat, q.z));
        if (i === n || j === 4) continue;
        const c = i * 5 + j;
        index.push(c, c + 1, c + 5, c + 1, c + 6, c + 5);
      }
    }
    const geo = new THREE.BufferGeometry().setFromPoints(pts).setIndex(index);
    geo.computeVertexNormals();
    gum.side = THREE.DoubleSide;
    mesh(geo, gum, o);
    for (const up of [1, 0])
      for (let i = 0; i < 9; i++) {
        const k = (i + 0.6) / 10;
        const [root, other] = [lip(x, k, up, 0.012), lip(x, k, 1 - up, 0.014)];
        const gap = root.distanceTo(other);
        const tall = Math.min(gap * 0.52, r * 0.34);
        const tooth = hang(o, root, other.clone().sub(root));
        const cone = new THREE.ConeGeometry(r * 0.105, tall, 5);
        cone.rotateX(PI / 2).translate(0, 0, tall / 2);
        mesh(cone, bone, tooth);
      }
    pipe(
      m.s,
      o as THREE.Group,
      Array.from({ length: 9 }, (_, i) => lip(x, i / 8, 1, 0.008)),
      r * 0.035,
      black,
    );
    // The eye, angry under its brow, and three gills.
    const at = hull.at(0.27, x * 0.92, 0.004);
    const eye = hang(o, at, V(at.x, at.y, 0.02));
    mesh(new THREE.CircleGeometry(r * 0.2, 24), black, eye);
    mesh(new THREE.CircleGeometry(r * 0.13, 20), p.glow(m.light, 1.6), eye).position.z = 0.004;
    pipe(
      m.s,
      o as THREE.Group,
      [hull.at(0.19, x * 1.02, 0.012), hull.at(0.27, x * 0.7, 0.02), hull.at(0.36, x * 0.56, 0.01)],
      r * 0.06,
      black,
    );
    for (let i = 0; i < 3; i++)
      mesh(
        hull.plate([0.5 + i * 0.045, 0.512 + i * 0.045], [x * 1.0, x * 1.8], 0.01, 3, 8),
        black,
        o,
      );
  }
  const swept: [number, number][] = [
    [0.62 * long, r * 0.8],
    [0.4 * long, r * 1.9],
    [0.33 * long, r * 1.85],
    [0.36 * long, r * 0.8],
  ];
  fins(o, 1, 0, swept, 0.016, m.second);
  fins(o, 2, PI / 2, swept, 0.014, m.second);
  fins(
    o,
    4,
    PI / 4,
    [
      [0.2 * long, r * 0.55],
      [-0.06 * long, r * 1.6],
      [-0.1 * long, r * 1.5],
      [0, r * 0.5],
    ],
    0.014,
    m.second,
  );
}

/** A steel screw as wide as its body; it turns while the jets run. */
function drill(m: Stuff, o: THREE.Object3D, long: number, r: number): THREE.Group {
  const { s } = m;
  const rows = (line: [number, number][], mat: THREE.Material, on = o) =>
    turned(
      s,
      on,
      line.map(([w, k]): [number, number] => [w * r, k * long]),
      mat,
      40,
    );
  rows(
    [
      [0.6, 0],
      [0.88, 0.06],
      [0.92, 0.12],
      [0.92, 0.42],
      [1.06, 0.45],
      [1.06, 0.53],
      [0.8, 0.55],
      [0.2, 0.55],
    ],
    m.paint,
  );
  rows(
    [
      [0.93, 0.22],
      [0.96, 0.22],
      [0.96, 0.32],
      [0.93, 0.32],
    ],
    m.second,
  );
  for (const k of [0.12, 0.42]) ring(s, o, r * 0.93, 0.009, k * long, m.trim);
  bolts(s, o, 16, r * 1.065, 0.49 * long, 0.01, m.trim);
  fins(
    o,
    4,
    PI / 4,
    [
      [0.3 * long, r * 0.85],
      [0.12 * long, r * 1.6],
      [-0.04 * long, r * 1.6],
      [0.02 * long, r * 0.7],
    ],
    0.016,
    m.dark,
  );
  // The bit: a cone with two threads round it, wide at the root, a hard point.
  const bit = new THREE.Group();
  const deep = long * 0.47;
  const cone = (k: number) => r * 0.98 * (1 - k) ** 0.82;
  turned(
    s,
    bit,
    Array.from({ length: 11 }, (_, i): [number, number] => [cone(i / 10) * 0.8, (i / 10) * deep]),
    m.dark,
    36,
  );
  const steps = s.p.fine ? 110 : 60;
  for (const start of [0, PI]) {
    const pts: THREE.Vector3[] = [];
    const index: number[] = [];
    for (let i = 0; i <= steps; i++) {
      const k = (i / steps) * 0.97;
      const a = start + k * PI * 5.4;
      const [c, d] = [Math.cos(a), Math.sin(a)];
      // A ridge: up its steep front, over the edge, down its long back.
      for (const [w, z] of [
        [0.78, 0.045],
        [1.1, 0.0],
        [1.08, -0.02],
        [0.78, -0.085],
      ])
        pts.push(V(c * cone(k) * w, d * cone(k) * w, k * deep + z * (1 - k * 0.6)));
      if (i === steps) continue;
      for (let j = 0; j < 3; j++) {
        const q = i * 4 + j;
        index.push(q, q + 4, q + 1, q + 1, q + 4, q + 5);
      }
    }
    const geo = new THREE.BufferGeometry().setFromPoints(pts).setIndex(index).toNonIndexed();
    geo.computeVertexNormals();
    mesh(geo, m.steel, bit);
  }
  m.steel.side = THREE.DoubleSide;
  const joined = join(bit);
  joined.userData.moving = true;
  return joined;
}

/** Six small rockets in a drum, ready to go. */
function six(m: Stuff, o: THREE.Object3D, long: number, r: number) {
  const { s } = m;
  const w = r * 0.36;
  const red = s.p.worn('#a3301a', false, 0.4);
  for (let i = 0; i < 7; i++) {
    const a = PI / 2 + (i / 6) * PI * 2;
    // The seventh sits in the middle, a little ahead.
    const at =
      i === 6 ? V(0, 0, long * 0.05) : V(Math.cos(a), Math.sin(a), 0).multiplyScalar(r * 0.7);
    const one = hang(o, at);
    turned(
      s,
      one,
      [
        [w * 0.6, long * 0.02],
        [w * 0.92, long * 0.06],
        [w * 0.92, long * 0.7],
      ],
      m.mark,
      24,
    );
    turned(
      s,
      one,
      [
        [w * 0.92, long * 0.7],
        [w, long * 0.71],
        [w * 0.94, long * 0.78],
        [w * 0.62, long * 0.87],
        [w * 0.22, long * 0.935],
        [0, long * 0.95],
      ],
      i === 6 ? m.steel : red,
      24,
    );
    ring(s, one, w * 0.96, 0.006, long * 0.6, m.dark);
  }
  // Two painted drums hold them, belted and bolted.
  for (const [from, to] of [
    [0.06, 0.26],
    [0.36, 0.52],
  ]) {
    turned(
      s,
      o,
      [
        [r * 0.96, from * long],
        [r * 1.12, from * long],
        [r * 1.14, (from + 0.015) * long],
        [r * 1.14, (to - 0.015) * long],
        [r * 1.12, to * long],
        [r * 0.96, to * long],
      ],
      m.paint,
      40,
    );
    for (const k of [from + 0.02, to - 0.02]) ring(s, o, r * 1.145, 0.009, k * long, m.trim);
    bolts(s, o, 12, r * 1.15, ((from + to) / 2) * long, 0.01, m.trim);
  }
}

/** Hammered flat on six sides, light in its seams: more blade than rocket. */
function spear(m: Stuff, o: THREE.Object3D, long: number, r: number) {
  const { s } = m;
  const facet = (from: number, to: number, w0: number, w1: number, mat: THREE.Material) => {
    const geo = new THREE.CylinderGeometry(w1 * r, w0 * r, (to - from) * long, 6, 1, true);
    geo.rotateX(PI / 2).translate(0, 0, ((from + to) / 2) * long);
    const flat = geo.toNonIndexed();
    flat.computeVertexNormals();
    return mesh(flat, mat, o);
  };
  facet(0, 0.1, 0.62, 0.92, m.dark);
  facet(0.1, 0.42, 0.92, 1, m.paint);
  facet(0.42, 0.45, 0.94, 0.94, s.p.glow(m.light, 1.8));
  facet(0.45, 0.5, 1.02, 1.1, m.trim);
  // The head: wide at its shoulders, then one long edge to the point.
  facet(0.5, 0.56, 1.1, 1.18, m.steel);
  facet(0.56, 0.78, 1.18, 0.7, m.steel);
  facet(0.78, 1.04, 0.7, 0.012, m.steel);
  for (const k of [0.16, 0.26]) facet(k, k + 0.035, 0.96 + k * 0.1, 0.965 + k * 0.1, m.second);
  // Two blades stand out from the shoulders, two short ones at the tail.
  const blade: [number, number][] = [
    [0.9 * long, r * 0.35],
    [0.62 * long, r * 1.75],
    [0.42 * long, r * 2.05],
    [0.48 * long, r * 1.3],
    [0.46 * long, r * 0.9],
  ];
  fins(o, 2, PI / 2, blade, 0.016, m.dark);
  fins(
    o,
    2,
    PI / 2,
    blade.map(([z, y]): [number, number] => [z + 0.012 * long, y * 0.92]),
    0.026,
    m.steel,
  );
  fins(
    o,
    3,
    0,
    [
      [0.3 * long, r * 0.85],
      [0.02 * long, r * 1.7],
      [-0.08 * long, r * 1.7],
      [0, r * 0.6],
    ],
    0.016,
    m.paint,
  );
}

/** Builds one with its tip at `tip`, `long` from there to its nozzle; gives back where that is,
 * and what turns on it. */
export function rocket(
  m: Stuff,
  kind: Rocket,
  tip: THREE.Vector3,
  far: number,
  thin: number,
): { jet: JetAt; fan: THREE.Group | null } {
  const { s, g } = m;
  const r = thin * girth(kind);
  const long = kind === 'borer' ? far * 1.18 : far;
  let turns: THREE.Group | null = null;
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
  } else if (kind === 'shark') shark(m, o, long, r);
  else if (kind === 'six') six(m, o, long, r);
  else if (kind === 'spear') spear(m, o, long, r);
  else if (kind === 'drill' || kind === 'borer') {
    turns = drill(m, o, long, r);
    turns.position.copy(tip).add(V(0, 0, -long * 0.47));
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
        const w = r * CLAMP[kind];
        return V(tip.x + Math.cos(a) * w, tip.y + Math.sin(a) * w, tip.z - long * (1 - k));
      }),
      0.011,
      m.steel,
      true,
    );
  return { jet: { at: mouth, r: r * 0.5, long: 1.1 }, fan: turns };
}
