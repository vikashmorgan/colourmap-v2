/**
 * What the big road bikes of the robot gangs share (docs/specs/drive-bike.md, "The road bikes"): the
 * twin over its reactor, swept pipes, tufted saddles, tanks, slim jets on the ends of their forks.
 */

import * as THREE from 'three';
import { mesh } from '@/components/pirates/paint';
import { bar, bolts, hang, pipe, ring, turned } from '@/components/robots/kit';
import { cylinder, fan, type Jet, nozzle, type Stuff, V } from '../bike-kit';
import { Hull, type Section } from '../plating';
import { rocket } from './rockets';

const { PI } = Math;
export type JetAt = Jet;

/** The engine: two finned cylinders leaning apart on a small reactor, its light seen on both sides. */
export function twin(m: Stuff, at: THREE.Vector3, r: number) {
  const { s, g } = m;
  const k = r / 0.29;
  for (const x of [1, -1]) {
    const o = hang(g, at, V(x, 0, 0));
    const turn = (line: [number, number][], mat: THREE.Material) =>
      turned(
        s,
        o,
        line.map(([a, b]): [number, number] => [a * k, b * k]),
        mat,
        44,
      );
    turn(
      [
        [0.29, 0],
        [0.29, 0.15],
        [0.26, 0.21],
        [0.19, 0.245],
        [0.175, 0.235],
      ],
      m.second,
    );
    turn(
      [
        [0.178, 0.21],
        [0.178, 0.255],
        [0.15, 0.26],
        [0.14, 0.22],
      ],
      m.trim,
    );
    ring(s, o, 0.292 * k, 0.012, 0.15 * k, m.steel);
    bolts(s, o, 10, 0.225 * k, 0.232 * k, 0.009, m.steel);
    const core = mesh(new THREE.CircleGeometry(0.145 * k, 32), s.p.glow(m.light, 1.5), o);
    core.position.z = 0.205 * k;
    // Swept blades over the light, like a turbine's.
    for (let i = 0; i < 7; i++) {
      const blade = new THREE.BoxGeometry(0.13 * k, 0.05 * k, 0.012);
      blade.rotateZ(0.5).translate(0.08 * k, 0, 0);
      const rib = mesh(blade, m.dark, o);
      rib.position.z = 0.222 * k;
      rib.rotation.z = (i / 7) * PI * 2;
    }
    bar(s, o, 0.045 * k, 0.2 * k, 0.25 * k, m.steel);
  }
  const top = at.y + r * 0.6;
  cylinder(m, g, V(0, top, at.z + 0.12), V(0, 0.92, 0.36), 0.105, 0.29);
  cylinder(m, g, V(0, top, at.z - 0.13), V(0, 0.92, -0.4), 0.105, 0.28);
}

/** One exhaust from the twin at `at` out to `side`, then back to its mouth at `end`. */
export function exhaust(
  m: Stuff,
  at: THREE.Vector3,
  side: number,
  front: boolean,
  end: THREE.Vector3,
  r = 0.034,
): JetAt {
  const { s, g } = m;
  const z = at.z + (front ? 0.24 : -0.22);
  const out = Math.abs(end.x);
  pipe(
    s,
    g,
    [
      V(side * 0.09, at.y + 0.34, z),
      V(side * out * 0.75, at.y + 0.31, z + 0.03),
      V(side * out, at.y + 0.14, z + (front ? 0.1 : -0.05)),
      V(side * out, end.y + 0.07, z - (front ? 0.02 : 0.2)),
      V(side * out, end.y, z - 0.42),
      end.clone().add(V(0, 0, 0.42)),
    ],
    r,
    m.steel,
  );
  const muffler = hang(g, end.clone().add(V(0, 0, 0.45)), V(0, 0, -1));
  const k = r / 0.034;
  turned(
    s,
    muffler,
    [
      [0.034 * k, -0.03],
      [0.056 * k, 0.04],
      [0.06 * k, 0.36],
      [0.072 * k, 0.45],
      [0.06 * k, 0.45],
      [0.05 * k, 0.3],
    ],
    m.steel,
    28,
  );
  for (const q of [0.06, 0.36]) ring(s, muffler, 0.061 * k, 0.006, q, m.trim);
  return { at: end, r: 0.048 * k, long: 0.8 };
}

/** Leather in tufts, piped round its edge. */
export function saddle(m: Stuff, parts: Section[], tufts: number) {
  const { s, g } = m;
  const pad = new Hull(parts, 3, 0, s.p.fine);
  mesh(pad.body(0, 1, 30, 36), m.pad, g);
  mesh(pad.cap(0, -0.04), m.pad, g);
  mesh(pad.cap(1, 0.04), m.pad, g);
  pipe(
    s,
    g,
    Array.from({ length: 25 }, (_, i) => {
      const v = i / 24;
      return v <= 0.5 ? pad.at(v * 2, 1.4, 0.004) : pad.at(2 - v * 2, -1.4, 0.004);
    }),
    0.007,
    m.trim,
  );
  for (let i = 1; i < tufts; i++) {
    mesh(pad.plate([i / tufts - 0.006, i / tufts + 0.006], [-1.15, 1.15], 0.006, 3, 16), m.dark, g);
    for (const a of [-0.55, 0, 0.55]) {
      const b = mesh(new THREE.SphereGeometry(0.011, 8, 6), m.trim, g);
      b.position.copy(pad.at(i / tufts, a, 0.006));
    }
  }
}

/** The tank you chose, in the place of its own. */
function shaped(kind: Stuff['tank'], parts: Section[]): Section[] {
  if (kind === 'slim') return parts.map(([z, y, w, h]) => [z, y, w * 0.68, h * 0.78]);
  if (kind === 'full') return parts.map(([z, y, w, h]) => [z, y + h * 0.12, w * 1.3, h * 1.22]);
  if (kind !== 'drum') return parts;
  // A small oil drum on its side, tipped the way the old one was.
  const [a, b] = [parts[0], parts[parts.length - 1]];
  const r = Math.max(...parts.map(([, , w]) => w)) * 0.86;
  return [0.04, 0.05, 0.95, 0.96].map((k, i) => {
    const w = i % 3 ? r : r * 0.93;
    return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k + 0.03, w, w];
  });
}

/** A tank with two caps and a ridge down its middle; gives back its hull, to put a mark on. */
export function tank(m: Stuff, parts: Section[], mat = m.paint): Hull {
  const { s, g } = m;
  const drum = m.tank === 'drum';
  const hull = new Hull(shaped(m.tank, parts), drum ? 2 : 2.4, 0, s.p.fine);
  mesh(hull.body(0, 1, 40, 44), mat, g);
  // Its two hoops, and a rim at each end.
  if (drum)
    for (const u of [0.04, 0.35, 0.65, 0.96])
      pipe(
        s,
        g,
        Array.from({ length: 40 }, (_, i) => hull.at(u, (i / 40) * PI * 2, 0.002)),
        0.009,
        m.steel,
        true,
      );
  for (const u of [0, 1]) mesh(hull.cap(u, u ? 0.03 : -0.03), mat, g);
  mesh(hull.plate([0.08, 0.92], [-0.09, 0.09], 0.012, 24, 6), m.second, g);
  for (const x of [1, -1]) {
    const cap = hang(g, hull.at(0.4, x * 0.42, 0.004), V(x * 0.3, 1, 0));
    turned(
      s,
      cap,
      [
        [0.042, -0.01],
        [0.042, 0.018],
        [0.034, 0.03],
        [0, 0.032],
      ],
      m.trim,
      24,
    );
  }
  return hull;
}

/** The fender over the tail, short and round as if a wheel turned under it, in two plates a side, a stripe along its foot. */
export function cover(m: Stuff, parts: Section[]) {
  const { s, g } = m;
  if (m.tail === 'none') {
    // Off: two bare bars carry the seat, and the reactor lies open.
    for (const x of [1, -1]) {
      const [z, y] = parts[1];
      pipe(s, g, [V(x * 0.1, y + 0.16, z), V(x * 0.12, y - 0.1, z - 0.28)], 0.02, m.steel);
    }
    return;
  }
  const hull = new Hull(parts, 2.3, 0, s.p.fine);
  mesh(hull.body(0, 1, 40, 40, -0.012), m.dark, g);
  mesh(hull.cap(0), m.dark, g);
  mesh(hull.cap(1, 0.03), m.dark, g);
  for (const x of [1, -1]) {
    mesh(hull.plate([0.05, 0.6], [x * 0.09, x * 1.85], 0.016, 28), m.paint, g);
    mesh(hull.plate([0.61, 0.96], [x * 0.09, x * 1.85], 0.016, 20), m.paint, g);
    mesh(hull.plate([0.12, 0.9], [x * 1.42, x * 1.52], 0.0205, 30, 3), m.mark, g);
    pipe(
      s,
      g,
      [0.1, 0.3, 0.5, 0.7, 0.9].map((u) => hull.at(u, x * 1.95, 0.02)),
      0.011,
      m.steel,
    );
  }
  mesh(hull.plate([0.05, 0.96], [-0.075, 0.075], 0.022, 40, 5), m.second, g);
}

/**
 * A slim jet that points the way you go, its tip at `tip`. `sharp`: closed to a point; else open, with
 * a wheel of blades, which is given back to be spun. `swap`: the rocket you chose hangs here instead.
 */
export function dart(
  m: Stuff,
  tip: THREE.Vector3,
  long: number,
  r: number,
  sharp: boolean,
  mat: THREE.Material = m.paint,
  swap = true,
): { jet: JetAt; fan: THREE.Group | null } {
  const { s, g } = m;
  if (swap && m.nose !== 'own') return rocket(m, m.nose, tip, long, r);
  const z = (k: number) => tip.z - long * k;
  const rows: [number, number][] = sharp
    ? [
        [0, 0.03],
        [0.12, 0.45],
        [0.32, 0.88],
        [0.52, 1],
        [0.78, 0.9],
        [1, 0.62],
      ]
    : [
        [0, 0.82],
        [0.1, 0.96],
        [0.35, 1],
        [0.7, 0.88],
        [1, 0.62],
      ];
  const hull = new Hull(
    rows.map(([k, w]): Section => [z(k), tip.y, r * w, r * w]),
    2,
    tip.x,
    s.p.fine,
  );
  mesh(hull.body(0.01, 1, 34, 32, -0.008), m.dark, g);
  mesh(hull.cap(1), m.dark, g);
  for (const x of [1, -1]) {
    mesh(hull.plate([0.005, 0.5], [x * 0.02, x * (PI - 0.02)], 0.012, 26), mat, g);
    mesh(hull.plate([0.53, 0.78], [x * 0.02, x * (PI - 0.02)], 0.012, 14), m.steel, g);
    mesh(hull.plate([0.3, 0.48], [x * 1.45, x * 1.62], 0.016, 12, 3), m.mark, g);
  }
  for (const u of [0.515, 0.8]) {
    const line = Array.from({ length: 40 }, (_, i) => hull.at(u, (i / 40) * PI * 2, 0.012));
    pipe(s, g, line, 0.008, m.trim, true);
  }
  nozzle(m, hang(g, V(tip.x, tip.y, z(1) - 0.1)), r * 0.62);
  const jet = { at: V(tip.x, tip.y, z(1) - 0.1), r: r * 0.52, long: 1 };
  if (sharp) return { jet, fan: null };
  const mouth = hang(g, tip);
  turned(
    s,
    mouth,
    [
      [r * 0.6, -0.2],
      [r * 0.7, -0.04],
      [r * 0.74, 0.012],
      [r * 0.82, 0.022],
      [r * 0.87, 0],
    ],
    m.trim,
  );
  bar(s, mouth, r * 0.68, -0.22, -0.19, m.dark);
  const blades = fan(m, r * 0.64);
  blades.position.copy(tip).add(V(0, 0, -0.1));
  return { jet, fan: blades };
}

/** The rocket you chose on a bike that comes without one, hung at each of these tips; or nothing. */
export function extra(m: Stuff, tips: THREE.Vector3[], long: number, r: number) {
  const { nose } = m;
  const all = nose === 'own' ? [] : tips.map((tip) => rocket(m, nose, tip, long, r));
  return { jets: all.map((a) => a.jet), fans: all.flatMap((a) => a.fan ?? []) };
}

/** The boards your feet stand on, one each side. */
export function boards(m: Stuff, at: THREE.Vector3, inner: number) {
  const { s, g } = m;
  for (const x of [1, -1]) {
    const board = hang(g, V(x * at.x, at.y, at.z));
    board.rotation.x = -0.14;
    mesh(new THREE.BoxGeometry(0.13, 0.02, 0.32), m.steel, board);
    for (let i = 0; i < 6; i++) {
      const tread = mesh(new THREE.BoxGeometry(0.1, 0.012, 0.02), m.dark, board);
      tread.position.set(0, 0.013, i * 0.045 - 0.112);
    }
    pipe(
      s,
      g,
      [V(x * inner, at.y + 0.08, at.z - 0.14), V(x * (at.x - 0.03), at.y - 0.02, at.z - 0.04)],
      0.02,
      m.dark,
    );
  }
}

/** Two round pegs instead. */
export function pegs(m: Stuff, at: THREE.Vector3, inner: number) {
  for (const x of [1, -1]) {
    pipe(m.s, m.g, [V(x * inner, at.y, at.z), V(x * at.x, at.y, at.z)], 0.016, m.steel);
    pipe(m.s, m.g, [V(x * (at.x - 0.1), at.y, at.z), V(x * at.x, at.y, at.z)], 0.026, m.pad);
  }
}
