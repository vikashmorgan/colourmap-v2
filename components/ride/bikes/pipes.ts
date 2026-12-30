/**
 * The exhausts you can put on a bike (docs/specs/drive-bike.md, "Parts you can swap"): seven kinds, the
 * same on both sides. Each bike says where they leave its engine and where they may end (`Rack`).
 */

import * as THREE from 'three';
import { mesh } from '@/components/pirates/paint';
import { bolts, hang, pipe, turned } from '@/components/robots/kit';
import type { BikePipes, BikeRear } from '@/lib/art/bikes';
import { type Stuff, V } from '../bike-kit';
import { Hull } from '../plating';
import type { JetAt } from './custom-parts';

const { PI } = Math;

/** Where they go, on the left side; the right one is across x 0. */
export interface Rack {
  /** Where they come out of the engine. */
  from: THREE.Vector3;
  /** Where a long one ends, low behind. */
  end: THREE.Vector3;
  /** Where a tall one stands, behind the rider. */
  foot: THREE.Vector3;
  /** Over 1 for a bigger bike. */
  size?: number;
}

/** A thin hoop, of fewer cells than the robots' own: there are many, and they are small. */
export function hoop(
  { s: { p } }: Stuff,
  on: THREE.Object3D,
  r: number,
  thick: number,
  z: number,
  mat: THREE.Material,
  round = 32,
) {
  const geo = new THREE.TorusGeometry(r, thick, p.fine ? 8 : 4, p.n(round));
  mesh(geo, mat, on).position.z = z;
}

/** A pipe's open end round `at`, looking along `way`: it flares, and is black inside. */
function mouth(m: Stuff, at: THREE.Vector3, way: THREE.Vector3, r: number, mat: THREE.Material) {
  const o = hang(m.g, at, way);
  turned(
    m.s,
    o,
    [
      [r * 0.86, -r * 1.6],
      [r * 1.02, -r * 0.5],
      [r * 1.24, 0],
      [r * 1.14, 0.004],
      [r * 0.9, -r * 0.5],
      [r * 0.8, -r * 1.5],
    ],
    mat,
    28,
  );
  const soot = mesh(new THREE.CircleGeometry(r * 0.84, 20), m.dark, o);
  soot.position.z = -r * 1.1;
  return o;
}

/** The road a long pipe takes on side `x`: out of the engine, round, and straight back to `end`. */
function road(from: THREE.Vector3, end: THREE.Vector3, x: number, dy = 0, back = 0.5) {
  const wide = Math.max(from.x, end.x);
  const y = end.y + dy;
  return [
    V(x * from.x * 0.7, from.y, from.z),
    V(x * (from.x + (wide - from.x) * 0.85), from.y - (from.y - y) * 0.12, from.z + 0.05),
    V(x * wide, from.y - (from.y - y) * 0.6, from.z - 0.03),
    V(x * wide, y + (from.y - y) * 0.06, from.z - 0.2),
    V(x * end.x, y, end.z + back),
    V(x * end.x, y, end.z),
  ];
}

/** Four short ones a side, bent up and out, a flame in each. */
function dragster(m: Stuff, { from, size = 1 }: Rack, x: number): JetAt[] {
  const r = 0.043 * size;
  return [0, 1, 2, 3].map((i) => {
    const z = from.z + (0.12 - i * 0.14) * size;
    const out = (k: number) => x * (from.x + k * size);
    const way = V(x * 0.46, 0.36, -0.82).normalize();
    const lip = V(out(0.27), from.y + (0.1 + 0.02 * i) * size, z - 0.24 * size);
    pipe(
      m.s,
      m.g,
      [
        V(out(-0.06), from.y, z),
        V(out(0.06), from.y - 0.04 * size, z),
        V(out(0.16), from.y - 0.02 * size, z - 0.08 * size),
        lip,
      ],
      r,
      m.steel,
    );
    hoop(m, hang(m.g, V(out(0.02), from.y - 0.02, z), V(x, 0, 0)), r * 1.25, 0.011, 0, m.trim);
    mouth(m, lip.clone().addScaledVector(way, 0.06), way, r, m.steel);
    return { at: lip.clone().addScaledVector(way, 0.05), r: r * 1.05, long: 0.95, way };
  });
}

/** Two fat straight barrels, one over the other, under one slotted shield. */
function barrels(m: Stuff, { from, end, size = 1 }: Rack, x: number): JetAt[] {
  const r = 0.056 * size;
  const back = V(0, 0, -1);
  return [1, -1].map((k) => {
    const stop = end.clone().add(V(0, 0, k > 0 ? 0.16 : 0));
    const line = road(from.clone().add(V(0, 0, k * 0.09)), stop, x, k * r * 1.12, 0.75);
    pipe(m.s, m.g, line, r * 0.8, m.steel);
    const far = Math.min(1.05, from.z - end.z - 0.3);
    const o = hang(m.g, line[5].clone().add(V(0, 0, far)), back);
    turned(
      m.s,
      o,
      [
        [r * 0.7, -0.05],
        [r, 0],
        [r, far - 0.08],
      ],
      m.steel,
      28,
    );
    // The shield on its outside, with a row of slots.
    const shield = new Hull(
      [
        [line[5].z + far - 0.06, line[5].y, r * 1.1, r * 1.1],
        [line[5].z + 0.2, line[5].y, r * 1.1, r * 1.1],
      ],
      2,
      line[5].x,
      m.s.p.fine,
    );
    mesh(shield.plate([0, 1], [x * 0.35, x * 2.7], 0.008, 10, 14), m.paint, m.g);
    const n = m.s.p.fine ? 8 : 5;
    for (let i = 0; i < n; i++) {
      const u = (i + 0.7) / (n + 0.6);
      mesh(shield.plate([u, u + 0.32 / n], [x * 1.05, x * 2.05], 0.011, 3, 8), m.dark, m.g);
    }
    for (const z of [0.02, far - 0.14]) hoop(m, o, r * 1.12, 0.008, z, m.trim);
    mouth(m, line[5].clone().add(V(0, 0, -0.02)), back, r, m.dark);
    return { at: line[5], r: r * 0.95, long: 1 };
  });
}

/** One long pipe that swells, then opens into a tall tail like a fish's. */
function fishtail(m: Stuff, { from, end, size = 1 }: Rack, x: number): JetAt[] {
  const r = 0.05 * size;
  const line = road(from, end.clone().add(V(0, 0.02, 0.3)), x);
  pipe(m.s, m.g, line, r, m.steel);
  const at = line[5];
  // From round to thin and tall, its two points swept back.
  const rows = 12;
  const round = m.s.p.fine ? 28 : 18;
  const skin = (grow: number) => {
    const pts: THREE.Vector3[] = [];
    const index: number[] = [];
    for (let i = 0; i <= rows; i++) {
      const k = i / rows;
      const swell = Math.sin(Math.min(1, k * 2.2) * PI) * 0.5;
      const wide = r * (1.05 + swell - 0.62 * k * k) * grow;
      const high = r * (1.05 + swell + 1.9 * k ** 2.4) * grow;
      for (let j = 0; j <= round; j++) {
        const a = (j / round) * PI * 2;
        const [c, d] = [Math.cos(a), Math.sin(a)];
        const tip = 0.17 * size * k ** 4 * Math.abs(c) ** 1.6;
        pts.push(
          V(at.x + d * wide, at.y + c * high + 0.05 * k * k, at.z + 0.24 - 0.62 * k * size - tip),
        );
        if (i === rows || j === round) continue;
        const q = i * (round + 1) + j;
        index.push(q, q + 1, q + round + 1, q + 1, q + round + 2, q + round + 1);
      }
    }
    const geo = new THREE.BufferGeometry().setFromPoints(pts).setIndex(index);
    geo.computeVertexNormals();
    return geo;
  };
  m.steel.side = THREE.DoubleSide;
  mesh(skin(1), m.steel, m.g);
  mesh(skin(0.9), m.dark, m.g);
  m.dark.side = THREE.DoubleSide;
  hoop(m, hang(m.g, at.clone().add(V(0, 0, 0.25)), V(0, 0, -1)), r * 1.12, 0.012, 0, m.trim);
  const lip = V(at.x, at.y + 0.05, at.z + 0.24 - 0.6 * size);
  return [1, -1].map((k) => ({
    at: lip.clone().add(V(0, k * r * 1.7, -0.08)),
    r: r * 0.75,
    long: 0.8,
    way: V(0, k * 0.16, -1),
  }));
}

/** One that stands up behind you like a truck's, in a shield full of holes. */
function stacks(m: Stuff, { from, foot, size = 1 }: Rack, x: number): JetAt[] {
  const r = 0.058 * size;
  const tall = 0.95 * size;
  const at = V(x * foot.x, foot.y, foot.z);
  const lean = V(x * 0.1, 1, -0.2).normalize();
  const on = (k: number) => at.clone().addScaledVector(lean, k * tall);
  pipe(
    m.s,
    m.g,
    [
      V(x * from.x * 0.7, from.y, from.z),
      V(x * foot.x, from.y - 0.06, from.z - 0.12),
      V(x * foot.x, foot.y - 0.06, foot.z + 0.22),
      V(x * foot.x, foot.y - 0.02, foot.z + 0.06),
      on(0.12),
    ],
    r * 0.85,
    m.steel,
  );
  const o = hang(m.g, at, lean);
  turned(
    m.s,
    o,
    [
      [r * 0.8, 0.02],
      [r, 0.1 * tall],
      [r, 0.8 * tall],
    ],
    m.steel,
    28,
  );
  // The shield: painted, dark holes in rows.
  turned(
    m.s,
    o,
    [
      [r * 1.02, 0.2 * tall],
      [r * 1.36, 0.22 * tall],
      [r * 1.36, 0.68 * tall],
      [r * 1.02, 0.7 * tall],
    ],
    m.paint,
    32,
  );
  for (let row = 0; row < 5; row++)
    for (let i = 0; i < 8; i++) {
      const a = ((i + (row % 2) / 2) / 8) * PI * 2;
      const hole = hang(
        o,
        V(Math.cos(a) * r * 1.375, Math.sin(a) * r * 1.375, (0.28 + row * 0.085) * tall),
        V(Math.cos(a), Math.sin(a), 0),
      );
      mesh(new THREE.CircleGeometry(r * 0.27, 10), m.dark, hole);
    }
  for (const k of [0.21, 0.69]) hoop(m, o, r * 1.37, 0.009, k * tall, m.trim);
  // Its end bends back, cut off at a slant.
  const way = V(x * 0.12, 0.62, -0.78).normalize();
  const lip = on(1).add(V(x * 0.01, 0.02, -0.1));
  pipe(m.s, m.g, [on(0.78), on(0.92), lip], r, m.steel);
  mouth(m, lip.clone().addScaledVector(way, 0.05), way, r, m.steel);
  return [{ at: lip.clone().addScaledVector(way, 0.04), r, long: 0.75, way }];
}

/** Three brass horns a side, each longer than the last, fanned upward. */
function trumpets(m: Stuff, { from, end, size = 1 }: Rack, x: number): JetAt[] {
  const r = 0.034 * size;
  const brass = m.s.p.worn('#b98a43', false, 0.26);
  brass.side = THREE.DoubleSide;
  return [0, 1, 2].map((i) => {
    const way = V(x * (0.1 + 0.05 * i), 0.1 + 0.2 * i, -1).normalize();
    const bend = V(end.x, end.y + i * 0.09 * size, end.z + (0.62 + i * 0.12) * size);
    const line = road(from.clone().add(V(0, 0, 0.1 - i * 0.1)), bend, x, 0, 0.2);
    const lip = line[5].clone().addScaledVector(way, (0.66 - i * 0.07) * size);
    pipe(m.s, m.g, [...line, line[5].clone().addScaledVector(way, 0.2)], r, brass);
    const o = hang(m.g, lip, way);
    turned(
      m.s,
      o,
      [
        [r, -0.5 * size],
        [r * 1.12, -0.34 * size],
        [r * 1.5, -0.18 * size],
        [r * 2.1, -0.07 * size],
        [r * 3, 0],
        [r * 2.86, 0.006],
        [r * 1.9, -0.075 * size],
        [r * 1.3, -0.19 * size],
        [r * 0.9, -0.3 * size],
      ],
      brass,
      28,
    );
    hoop(m, o, r * 2.96, 0.008, 0.002, m.trim);
    for (const z of [-0.46, -0.36]) hoop(m, o, r * 1.16, 0.009, z * size, m.steel);
    return { at: lip.clone().addScaledVector(way, -0.05), r: r * 1.5, long: 0.8, way };
  });
}

/** A fat turbine can a side: ribs, a glowing throat, and petals that close on the fire. */
function burner(m: Stuff, { from, end, size = 1 }: Rack, x: number): JetAt[] {
  const r = 0.112 * size;
  const at = V(x * (end.x + 0.03), end.y + 0.03, end.z + 0.1);
  const start = at.clone().add(V(0, 0, 0.78 * size));
  pipe(
    m.s,
    m.g,
    [
      V(x * from.x * 0.7, from.y, from.z),
      V(x * (from.x + at.x * x) * 0.55, from.y - 0.03, from.z - 0.04),
      start.clone().add(V(0, 0, 0.2)),
      start,
    ],
    r * 0.58,
    m.steel,
  );
  const o = hang(m.g, start, V(0, 0, -1));
  const L = 0.78 * size;
  const rows = (line: [number, number][], mat: THREE.Material) =>
    turned(
      m.s,
      o,
      line.map(([w, k]): [number, number] => [w * r, k * L]),
      mat,
      40,
    );
  rows(
    [
      [0.5, -0.12],
      [0.92, 0],
      [1, 0.06],
      [1, 0.34],
    ],
    m.paint,
  );
  rows(
    [
      [0.94, 0.34],
      [0.94, 0.62],
      [1.06, 0.64],
      [1.06, 0.7],
      [0.96, 0.72],
    ],
    m.steel,
  );
  for (let i = 0; i < 6; i++) hoop(m, o, r * 0.97, 0.009, (0.37 + i * 0.043) * L, m.dark);
  for (const k of [0.05, 0.33]) hoop(m, o, r * 1.01, 0.009, k * L, m.trim);
  bolts(m.s, o, 14, r * 1.065, 0.67 * L, 0.009, m.trim);
  // Its throat, hot inside.
  rows(
    [
      [0.9, 0.72],
      [0.74, 0.98],
      [0.7, 0.98],
      [0.6, 0.74],
      [0, 0.72],
    ],
    m.dark,
  );
  for (const [k, w] of [
    [0.8, 0.62],
    [0.92, 0.69],
  ])
    hoop(m, o, r * w, 0.008, k * L, m.s.p.glow('#ff6a24', 1.8));
  for (let i = 0; i < 12; i++) {
    const petal = new THREE.BoxGeometry(r * 0.46, 0.014, 0.32 * L);
    petal
      .rotateX(0.2)
      .translate(0, r * 0.9, 0.86 * L)
      .rotateZ(((i + 0.5) / 12) * PI * 2);
    mesh(petal, i % 2 ? m.steel : m.trim, o);
  }
  // Two arms hold it to the frame.
  for (const k of [0.12, 0.56])
    pipe(
      m.s,
      m.g,
      [
        start.clone().add(V(-x * r * 0.8, 0.02, -k * L)),
        start.clone().add(V(-x * (r + 0.13), 0.09, -k * L)),
      ],
      0.018,
      m.dark,
    );
  return [{ at: start.clone().add(V(0, 0, -0.94 * L)), r: r * 0.72, long: 1.5 }];
}

/** A long pipe with scales on its neck, and a beast's head at its end that spits the fire. */
function dragon(m: Stuff, { from, end, size = 1 }: Rack, x: number): JetAt[] {
  const r = 0.052 * size;
  const neck = V(end.x, end.y + 0.08 * size, end.z + 0.4 * size);
  const line = road(from, neck, x, -0.05 * size, 0.55);
  const way = V(x * 0.1, 0.12, -1).normalize();
  pipe(m.s, m.g, line, r, m.steel);
  const o = hang(m.g, line[5], way);
  // Up of the head is up, whatever way `hang` rolled it.
  o.up.set(0, 1, 0);
  o.lookAt(o.position.clone().add(way));
  const k = size * 1.4;
  const bone = m.s.p.worn('#e3d3b0');
  // Scales: collars that open backward, smaller toward the engine.
  for (let i = 0; i < 6; i++)
    turned(
      m.s,
      o,
      [
        [r * 0.95, (-0.4 + i * 0.07) * k],
        [r * (1.2 + i * 0.05), (-0.33 + i * 0.07) * k],
        [r * 1.02, (-0.325 + i * 0.07) * k],
      ],
      i % 2 ? m.trim : m.steel,
      20,
    );
  // Skull: broad behind the eyes, a long muzzle; and a jaw that hangs open under it.
  const head = (rows: [number, number, number, number][], tip: number) => {
    const hull = new Hull(
      rows.map(([z, y, w, h]) => [z * k, y * k, w * k, h * k]),
      2.7,
      0,
      m.s.p.fine,
    );
    const g = hang(o, V(0, 0, 0));
    g.rotation.x = tip;
    mesh(hull.body(0, 1, 26, 26), m.paint, g);
    for (const u of [0, 1]) mesh(hull.cap(u, 0.01, 26), m.paint, g);
    return { hull, g };
  };
  const top = head(
    [
      [-0.05, 0.01, 0.055, 0.055],
      [0.04, 0.035, 0.092, 0.066],
      [0.14, 0.042, 0.074, 0.046],
      [0.26, 0.036, 0.052, 0.03],
      [0.33, 0.034, 0.046, 0.028],
    ],
    -0.1,
  );
  const jaw = head(
    [
      [0.0, -0.03, 0.06, 0.03],
      [0.1, -0.045, 0.06, 0.022],
      [0.22, -0.045, 0.044, 0.016],
      [0.29, -0.04, 0.034, 0.014],
    ],
    0.36,
  );
  const teeth = (g: THREE.Object3D, z0: number, z1: number, y: number, w: number, up: number) => {
    for (const q of [1, -1])
      for (let i = 0; i < 5; i++) {
        const long = (i === 4 ? 0.055 : 0.032) * k;
        const cone = new THREE.ConeGeometry(0.0095 * k, long, 6);
        if (up < 0) cone.rotateX(PI);
        const tooth = mesh(cone, bone, g);
        const f = i / 4;
        tooth.position.set(
          q * w * (1 - 0.3 * f) * k,
          y * k + (up * long) / 2,
          (z0 + (z1 - z0) * f) * k,
        );
      }
  };
  teeth(top.g, 0.13, 0.31, 0.012, 0.058, -1);
  teeth(jaw.g, 0.12, 0.265, -0.032, 0.046, 1);
  const glow = m.s.p.glow(m.light, 2.2);
  for (const q of [1, -1]) {
    // Horns swept back, a burning eye under each brow, nostrils.
    const horn = [
      V(q * 0.05, 0.085, 0.02),
      V(q * 0.09, 0.15, -0.05),
      V(q * 0.105, 0.19, -0.15),
      V(q * 0.09, 0.235, -0.25),
    ].map((v) => v.multiplyScalar(k));
    for (let i = 0; i < 3; i++) {
      const seg = horn[i + 1].clone().sub(horn[i]);
      const long = seg.length() * 1.08;
      const cone = new THREE.CylinderGeometry(
        0.024 * k * (1 - (i + 1) / 3.05),
        0.024 * k * (1 - i / 3.05),
        long,
        10,
      );
      cone.rotateX(PI / 2).translate(0, 0, long / 2);
      mesh(cone, bone, hang(top.g, horn[i], seg));
    }
    const eye = mesh(new THREE.SphereGeometry(0.016 * k, 12, 8), glow, top.g);
    eye.position.copy(top.hull.at(0.42, q * 1.0, 0));
    pipe(
      m.s,
      top.g,
      [0.24, 0.42, 0.58].map((u, i) => top.hull.at(u, q * (0.98 - i * 0.12), 0.012 * k)),
      0.011 * k,
      m.second,
    );
    const nose = mesh(new THREE.SphereGeometry(0.009 * k, 8, 6), m.dark, top.g);
    nose.position.copy(top.hull.at(0.94, q * 0.6, 0));
  }
  // A crest down the back of its neck.
  for (let i = 0; i < 5; i++) {
    const spike = new THREE.ConeGeometry(0.018 * k, (0.075 - i * 0.008) * k, 4);
    spike.scale(0.45, 1, 1).rotateX(-0.6);
    mesh(spike, m.second, o).position.set(0, (0.1 - i * 0.006) * k, (0.0 - i * 0.075) * k);
  }
  const throat = mesh(new THREE.SphereGeometry(0.034 * k, 14, 10), m.s.p.glow('#ff6a24', 1.8), o);
  throat.position.set(0, -0.006 * k, 0.1 * k);
  const at = line[5].clone().addScaledVector(way, 0.16 * k);
  return [{ at, r: 0.044 * k, long: 1.15, way }];
}

const BUILD: Record<Exclude<BikePipes, 'own'>, (m: Stuff, rack: Rack, side: number) => JetAt[]> = {
  dragster,
  barrels,
  fishtail,
  stacks,
  trumpets,
  burner,
  dragon,
};

/** These reactors are as wide as the bike: long pipes end before them, further out. */
const WIDE: BikeRear[] = ['giant', 'triple', 'twin', 'row'];

/** The exhausts you chose on this rack, or the bike's `own` with each end put through `to`; gives back the
 * mouths they burn out of. */
export function exhausts(
  m: Stuff,
  rack: Rack,
  own: (to: (end: THREE.Vector3) => THREE.Vector3) => JetAt[] = () => [],
): JetAt[] {
  const { pipes } = m;
  const to = (end: THREE.Vector3) =>
    WIDE.includes(m.rear) ? V(end.x + Math.sign(end.x) * 0.1, end.y, end.z + 0.34) : end;
  if (pipes === 'own') return own(to);
  return [1, -1].flatMap((x) => BUILD[pipes](m, { ...rack, end: to(rack.end) }, x));
}
