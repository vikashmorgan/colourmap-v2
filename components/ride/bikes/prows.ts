/**
 * The Speeder's noses (docs/specs/drive-bike.md, "Parts you can swap"): all of one family, orange plates and
 * a cream stripe between the two engines, most of them far longer than the short one it first had.
 */

import * as THREE from 'three';
import { mesh } from '@/components/pirates/paint';
import { bar, bolts, hang, pipe, ring } from '@/components/robots/kit';
import type { BikeProw } from '@/lib/art/bikes';
import { type Stuff, V } from '../bike-kit';
import { Hull, type Section } from '../plating';

const { PI } = Math;
/** Where every one of them meets the dash. */
const DASH: Section = [0.68, 0.6, 0.345, 0.26];

const hullOf = (m: Stuff, sections: Section[], square = 3, x = 0) =>
  new Hull(sections, square, x, m.s.p.fine);

/** Its plates from `from` back, split at the `seams`, and the stripe along its top. */
function clad(m: Stuff, hull: Hull, from: number, seams: number[], stripe = 0.14) {
  const { g } = m;
  mesh(hull.body(0, 1, 26, 32, -0.016), m.dark, g);
  for (const u of [0, 1]) mesh(hull.cap(u), m.dark, g);
  const cuts = [from, ...seams, 0.99];
  for (const x of [1, -1]) {
    for (const [i, u] of cuts.slice(0, -1).entries())
      mesh(
        hull.plate([u + (i && 0.006), cuts[i + 1] - 0.006], [x * (stripe + 0.02), x * 1.4], 0.02),
        m.paint,
        g,
      );
    mesh(hull.plate([from, 0.99], [x * 1.43, x * 2.6], 0.016), m.second, g);
  }
  mesh(hull.plate([from, 0.99], [-stripe, stripe], 0.028, 30, 6), m.mark, g);
}

/** Slots in its flanks, `n` a side from u back. */
function slots(m: Stuff, hull: Hull, u: number, n: number) {
  for (const x of [1, -1])
    for (let i = 0; i < n; i++)
      mesh(
        hull.plate([u + i * 0.03, u + 0.015 + i * 0.03], [x * 0.75, x * 1.25], 0.03, 3, 8),
        m.dark,
        m.g,
      );
}

/** A thin line of metal round it. */
function band(m: Stuff, hull: Hull, u: number) {
  const n = m.s.p.fine ? 40 : 20;
  const round = Array.from({ length: n }, (_, i) => hull.at(u, (i / n) * PI * 2, 0.022));
  pipe(m.s, m.g, round, 0.01, m.trim, true);
}

/** Slats in a small mouth at its tip. */
function gill(m: Stuff, hull: Hull) {
  for (let i = 0; i < 4; i++)
    mesh(
      hull.plate([0.015 + i * 0.012, 0.022 + i * 0.012], [1.9, PI * 2 - 1.9], 0.02, 3, 20),
      m.steel,
      m.g,
    );
}

const LONG: Section[] = [
  [2.75, 0.42, 0.1, 0.07],
  [2.55, 0.44, 0.17, 0.12],
  [2.0, 0.5, 0.25, 0.18],
  [1.3, 0.56, 0.31, 0.23],
  DASH,
];

function long(m: Stuff) {
  const hull = hullOf(m, LONG);
  clad(m, hull, 0.07, [0.3, 0.66]);
  gill(m, hull);
  slots(m, hull, 0.5, 4);
  band(m, hull, 0.3);
  return hull;
}

const BUILD: Record<BikeProw, (m: Stuff) => Hull> = {
  own: long,

  short: (m) => {
    const hull = hullOf(m, [
      [1.62, 0.46, 0.12, 0.08],
      [1.45, 0.5, 0.22, 0.15],
      [1.1, 0.55, 0.3, 0.22],
      DASH,
    ]);
    clad(m, hull, 0.09, [0.625]);
    gill(m, hull);
    return hull;
  },

  // Drawn out to a steel point.
  needle: (m) => {
    const hull = hullOf(
      m,
      [
        [3.6, 0.34, 0.012, 0.012],
        [2.95, 0.4, 0.09, 0.075],
        [2.2, 0.48, 0.19, 0.145],
        [1.4, 0.56, 0.29, 0.215],
        DASH,
      ],
      2.5,
    );
    clad(m, hull, 0.2, [0.45, 0.7]);
    for (const x of [0, PI])
      mesh(hull.plate([0.005, 0.19], [x - PI / 2 + 0.01, x + PI / 2 - 0.01], 0.014), m.steel, m.g);
    for (const u of [0.195, 0.45]) band(m, hull, u);
    slots(m, hull, 0.52, 4);
    return hull;
  },

  // An open mouth with bars across it, like the engines beside it.
  mouth: (m) => {
    const { s, g } = m;
    const [wide, high, z, y] = [0.33, 0.23, 2.55, 0.5];
    const hull = hullOf(
      m,
      [
        [z, y, wide, high],
        [2.4, y, 0.36, 0.26],
        [1.9, 0.52, 0.35, 0.265],
        [1.3, 0.56, 0.33, 0.255],
        DASH,
      ],
      2.4,
    );
    clad(m, hull, 0.13, [0.4, 0.7]);
    mesh(hull.plate([0.0, 0.12], [0.02, PI * 2 - 0.02], 0.035, 8, 60), m.dark, g);
    band(m, hull, 0.125);
    const lip = ring(s, hang(g, V(0, y, z + 0.012)), 1, 0.03, 0, m.trim);
    lip.scale.set(wide, high, 0.5);
    for (let i = -3; i <= 3; i++) {
      const up = i * 0.058;
      const slat = mesh(
        new THREE.BoxGeometry(2 * wide * Math.sqrt(1 - (up / high) ** 2) * 0.92, 0.014, 0.05),
        m.steel,
        g,
      );
      slat.position.set(0, y + up, z - 0.005);
      slat.rotation.x = 0.35;
    }
    slots(m, hull, 0.52, 4);
    return hull;
  },

  // Low, flat and wide, down to an edge that cuts the sand.
  blade: (m) => {
    const hull = hullOf(
      m,
      [
        [3.0, 0.29, 0.4, 0.014],
        [2.7, 0.33, 0.42, 0.055],
        [2.0, 0.44, 0.37, 0.14],
        [1.3, 0.55, 0.33, 0.22],
        DASH,
      ],
      3.4,
    );
    clad(m, hull, 0.13, [0.42, 0.68]);
    for (const x of [0, PI])
      mesh(hull.plate([0.005, 0.12], [x - 1.5, x + 1.5], 0.014, 10, 30), m.steel, m.g);
    band(m, hull, 0.42);
    slots(m, hull, 0.52, 4);
    return hull;
  },

  // The long one with a wing across its tip, before the engines.
  wings: (m) => {
    const { s, g } = m;
    const hull = long(m);
    for (const x of [1, -1]) {
      const wing = new THREE.Shape();
      wing.moveTo(0.1, 0.22);
      wing.lineTo(0.98, -0.12);
      wing.lineTo(0.98, -0.34);
      wing.lineTo(0.1, -0.24);
      wing.closePath();
      const flat = new THREE.ExtrudeGeometry(wing, {
        depth: 0.026,
        bevelSize: 0.008,
        bevelThickness: 0.008,
        bevelSegments: 2,
      });
      // Flat on the wind, its outer end a little up.
      flat.rotateX(PI / 2).scale(x, 1, 1);
      const o = hang(g, V(0, 0.43, 2.4));
      o.rotation.z = x * 0.08;
      mesh(flat, m.paint, o);
      const plate = new THREE.Shape();
      plate.moveTo(0.16, -0.05);
      plate.lineTo(0.02, 0.05);
      plate.lineTo(-0.34, 0.15);
      plate.lineTo(-0.4, -0.05);
      plate.closePath();
      const upright = new THREE.ExtrudeGeometry(plate, {
        depth: 0.024,
        bevelSize: 0.008,
        bevelThickness: 0.008,
        bevelSegments: 2,
      });
      mesh(upright.rotateY(-PI / 2), m.second, o).position.set(x * 0.98 + 0.012, 0, -0.1);
      pipe(s, g, [V(x * 0.62, 0.48, 2.2), V(x * 0.24, 0.54, 1.75)], 0.016, m.steel);
      bolts(s, hang(o, V(x * 0.3, 0.008, 0), V(0, 1, 0)), 6, 0.06, 0, 0.008, m.steel);
    }
    return hull;
  },

  // Two long prongs, a gap between them.
  prongs: (m) => {
    const { s, g } = m;
    const body = hullOf(m, [
      [1.62, 0.5, 0.26, 0.1],
      [1.45, 0.52, 0.29, 0.16],
      [1.1, 0.56, 0.32, 0.23],
      DASH,
    ]);
    clad(m, body, 0.09, [0.625]);
    for (const x of [1, -1]) {
      const prong = hullOf(
        m,
        [
          [3.15, 0.36, 0.012, 0.014],
          [2.75, 0.4, 0.08, 0.075],
          [2.1, 0.47, 0.125, 0.125],
          [1.3, 0.53, 0.14, 0.15],
        ],
        2.6,
        x * 0.21,
      );
      clad(m, prong, 0.16, [0.5], 0.3);
      for (const a of [0, PI])
        mesh(prong.plate([0.005, 0.15], [a - 1.5, a + 1.5], 0.012, 12, 16), m.steel, g);
      band(m, prong, 0.155);
      band(m, prong, 0.5);
    }
    for (const z of [2.45, 2.15, 1.85]) {
      const rung = hang(g, V(0, 0.45, z), V(1, 0, 0));
      bar(s, rung, 0.018, -0.18, 0.18, m.steel, 14);
    }
    return body;
  },
};

/** The nose you chose; gives back where its two lamps sit. */
export function prow(m: Stuff): THREE.Vector3[] {
  const hull = BUILD[m.prow](m);
  return [1, -1].map((x) => hull.at(m.prow === 'short' ? 0.42 : 0.4, x * 0.82, 0.015));
}
