/**
 * The Vintage (docs/specs/drive-bike.md): one short bare engine out of an old aeroplane, a star
 * of nine cylinders behind its polished mouth. You ride it standing, up above it, looking round.
 */

import * as THREE from 'three';
import { mesh } from '@/components/pirates/paint';
import { bar, bolts, hang, pipe, ring, turned } from '@/components/robots/kit';
import { type BikeCoat, bikeOf } from '@/lib/art/bikes';
import {
  type BikeView,
  bag,
  block,
  cylinder,
  fan,
  finish,
  handlebar,
  lamp,
  nozzle,
  type Stuff,
  stuff,
  V,
} from '../bike-kit';
import { Hull } from '../plating';
import { extra } from './custom-parts';
import { exhausts } from './pipes';
import { reactor } from './reactors';
import { girth } from './rockets';

const { PI } = Math;
const Y = 0.52;
/** How far its mouth and star are pushed back onto the short body. */
const FRONT = -0.3;
/** You stand on these, right under you. */
const PEG = -0.08;

function engine(m: Stuff) {
  const { s, g } = m;
  const o = hang(g, V(0, Y, 0));
  const front = hang(o, V(0, 0, FRONT));
  // The mouth: a polished ring, wide as a barrel.
  turned(
    s,
    front,
    [
      [0.33, 1.34],
      [0.42, 1.36],
      [0.475, 1.5],
      [0.485, 1.68],
      [0.455, 1.86],
      [0.42, 1.91],
      [0.385, 1.88],
      [0.37, 1.7],
      [0.33, 1.5],
    ],
    m.steel,
    64,
  );
  for (const z of [1.47, 1.78]) ring(s, front, z < 1.6 ? 0.473 : 0.472, 0.008, z, m.trim);
  if (s.p.fine) bolts(s, front, 26, 0.455, 1.41, 0.008, m.dark);
  bar(s, front, 0.34, 1.32, 1.38, m.dark);
  // The star.
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * PI * 2;
    const way = V(Math.sin(a), Math.cos(a), 0);
    cylinder(m, front, way.clone().multiplyScalar(0.2).setZ(1.14), way, 0.082, 0.25);
    // A rod up to its head, and its pipe back into the collector.
    const side = V(Math.cos(a), -Math.sin(a), 0).multiplyScalar(0.04);
    pipe(
      s,
      front,
      [
        way.clone().multiplyScalar(0.19).add(side).setZ(1.26),
        way.clone().multiplyScalar(0.43).add(side).setZ(1.21),
      ],
      0.008,
      m.trim,
    );
    pipe(
      s,
      front,
      [
        way.clone().multiplyScalar(0.4).setZ(1.08),
        way.clone().multiplyScalar(0.41).setZ(0.98),
        way.clone().multiplyScalar(0.345).setZ(0.88),
      ],
      0.02,
      m.mark,
    );
  }
  bar(s, front, 0.22, 0.95, 1.33, m.dark);
  ring(s, front, 0.345, 0.034, 0.86, m.mark);
  // The long body: rings, steps and ribs, each a little thinner.
  turned(
    s,
    o,
    [
      [0.2, 0.68],
      [0.3, 0.6],
      [0.3, 0.5],
      [0.335, 0.48],
      [0.335, 0.4],
      [0.29, 0.38],
      [0.29, 0.28],
      [0.31, 0.26],
      [0.31, -0.5],
      [0.33, -0.52],
      [0.33, -0.6],
      [0.29, -0.63],
      [0.27, -0.86],
      [0.29, -0.88],
      [0.28, -0.94],
      [0.22, -1.0],
      [0.19, -1.1],
    ],
    m.dark,
    56,
  );
  for (const z of [0.44, -0.56]) {
    ring(s, o, 0.336, 0.012, z, m.trim);
    if (s.p.fine) bolts(s, o, 20, 0.322, z > 0 ? 0.475 : -0.525, 0.009, m.steel);
  }
  const ribs = s.p.fine ? 28 : 14;
  for (let i = 0; i < ribs; i++) {
    const a = ((i + 0.5) / ribs) * PI * 2;
    const rib = new THREE.BoxGeometry(0.018, 0.05, 0.2);
    rib.translate(0, 0.292, -0.75).rotateZ(a);
    mesh(rib, m.steel, o);
  }
  for (let i = 0; i < 7; i++) ring(s, o, 0.292, 0.009, 0.285 + i * 0.014, m.steel);
  if (m.rear === 'own') nozzle(m, hang(o, V(0, 0, -1.36)), 0.2);
}

/** What is bolted along its sides: plates, tanks, pipes, a bag of tools. */
function sides(m: Stuff) {
  const { s, g } = m;
  const hull = new Hull(
    [
      [0.26, Y, 0.31, 0.31],
      [-0.5, Y, 0.31, 0.31],
    ],
    2,
    0,
    s.p.fine,
  );
  for (const x of [1, -1]) {
    const arc = (a: number, b: number): [number, number] => [x * a, x * b];
    mesh(hull.plate([0.03, 0.34], arc(0.5, 1.15), 0.02, 12), m.paint, g);
    mesh(hull.plate([0.36, 0.7], arc(0.5, 1.02), 0.016, 12), m.paint, g);
    mesh(hull.plate([0.73, 0.97], arc(0.5, 1.4), 0.024, 12), m.paint, g);
    mesh(hull.plate([0.05, 0.52], arc(1.85, 2.5), 0.018, 12), m.paint, g);
    mesh(hull.plate([0.55, 0.95], arc(1.75, 2.6), 0.022, 12), m.second, g);
    for (let i = 0; i < 6; i++) {
      const u = 0.75 + i * 0.034;
      mesh(hull.plate([u, u + 0.016], arc(0.62, 1.25), 0.034, 3, 8), m.steel, g);
    }
    // Lines that run the length of it.
    for (let i = 0; i < 3; i++) {
      const a = x * (1.3 + i * 0.12);
      const r = 0.335 + i * 0.008;
      const at = (z: number, k = 1) => V(Math.sin(a) * r * k, Y + Math.cos(a) * r * k, z);
      pipe(
        s,
        g,
        [at(0.52, 0.95), at(0.4, 1.06), at(0.18), at(-0.22 - i * 0.05), at(-0.38 - i * 0.05, 0.95)],
        0.013,
        [m.mark, m.trim, m.steel][i],
      );
    }
    // An oil tank of copper, held by two straps.
    const can = hang(g, V(x * 0.31, 0.3, -0.16));
    turned(
      s,
      can,
      [
        [0, -0.24],
        [0.055, -0.225],
        [0.075, -0.17],
        [0.075, 0.17],
        [0.055, 0.225],
        [0, 0.24],
      ],
      m.mark,
      28,
    );
    for (const z of [-0.12, 0.12]) ring(s, can, 0.077, 0.008, z, m.dark);
    // The peg.
    pipe(s, g, [V(x * 0.26, 0.46, PEG), V(x * 0.52, 0.43, PEG)], 0.02, m.steel);
    pipe(s, g, [V(x * 0.38, 0.446, PEG), V(x * 0.54, 0.428, PEG)], 0.028, m.pad);
  }
  bag(m, g, V(0.4, 0.56, -0.74), [0.13, 0.2, 0.26], 1);
  pipe(s, g, [V(0.33, 0.66, -0.66), V(0.2, 0.83, -0.66), V(0, 0.87, -0.66)], 0.012, m.pad);
  pipe(s, g, [V(0.33, 0.66, -0.82), V(0.2, 0.83, -0.82), V(0, 0.88, -0.82)], 0.012, m.pad);
}

function top(m: Stuff) {
  const { s, g } = m;
  // The saddle: one hide between a low horn and a high back, to lean on more than to sit in.
  const hide = new Hull(
    [
      [0.02, 0.96, 0.06, 0.018],
      [-0.1, 0.94, 0.1, 0.026],
      [-0.28, 0.93, 0.16, 0.034],
      [-0.46, 0.97, 0.19, 0.036],
      [-0.6, 1.06, 0.17, 0.028],
      [-0.67, 1.14, 0.11, 0.018],
    ],
    2.6,
    0,
    s.p.fine,
  );
  mesh(hide.body(0, 1, 44, 36), m.pad, g);
  mesh(hide.cap(0, -0.02), m.pad, g);
  mesh(hide.cap(1, 0.02), m.pad, g);
  for (const x of [1, -1])
    pipe(
      s,
      g,
      Array.from({ length: 15 }, (_, i) => hide.at(0.03 + (i / 14) * 0.94, x * 1.25, 0.002)),
      0.006,
      m.trim,
    );
  for (const [z, y] of [
    [-0.04, 0.95],
    [-0.48, 0.96],
  ])
    for (const x of [0.07, -0.07]) pipe(s, g, [V(x, y, z), V(x * 1.4, 0.8, z)], 0.017, m.steel);
  // The polished back of it, laid over the tail.
  const cover = new Hull(
    [
      [-0.6, Y, 0.35, 0.36],
      [-0.78, Y, 0.35, 0.37],
      [-1.02, Y, 0.3, 0.3],
      [-1.2, Y, 0.2, 0.2],
    ],
    2,
    0,
    s.p.fine,
  );
  for (const x of [1, -1])
    mesh(cover.plate([0, 0.98], [x * 0.02, x * 1.02], 0.016, 30, 22), m.steel, g);
  mesh(cover.plate([0.02, 0.96], [-0.06, 0.06], 0.026, 30, 5), m.trim, g);
  // Its fin, with two cream bands and a rust-red one.
  const fin = new THREE.Shape();
  fin.moveTo(0, 0);
  fin.lineTo(0.62, 0);
  fin.bezierCurveTo(0.7, 0.16, 0.74, 0.3, 0.72, 0.42);
  fin.bezierCurveTo(0.56, 0.44, 0.36, 0.36, 0, 0);
  const slab = (deep: number) =>
    new THREE.ExtrudeGeometry(fin, {
      depth: deep,
      bevelSize: 0.008,
      bevelThickness: 0.008,
      bevelSegments: 2,
      curveSegments: 12,
    })
      .translate(0, 0, -deep / 2)
      .rotateY(PI / 2);
  const tail = mesh(slab(0.022), m.paint, g);
  tail.position.set(0, 0.83, -0.74);
  tail.scale.z = 0.86;
  for (const [i, mat] of [m.second, m.mark, m.second].entries())
    block(
      g,
      [0.045, 0.034, 0.34 - i * 0.045],
      V(0, 0.95 + i * 0.046, -1.12 - i * 0.03),
      mat,
      0.004,
    );
  // The head of the bars, tall: you hold them standing.
  bar(s, hang(g, V(0, 0.8, 0.5), V(0, 1, -0.22)), 0.05, 0, 0.5, m.dark);
  for (const x of [0.12, -0.12])
    pipe(s, g, [V(x, 0.8, 0.34), V(x * 0.5, 1.2, 0.4)], 0.016, m.steel);
  const eye = lamp(m, g, V(0, 1.22, 0.68), 0.105);
  for (const x of [0.05, -0.05])
    pipe(s, g, [V(x, 1.16, 0.42), V(x * 0.7, 1.18, 0.6)], 0.012, m.steel);
  // Two small dials behind the lamp.
  for (const x of [0.055, -0.055]) {
    const dial = hang(g, V(x, 1.34, 0.4), V(0, 0.8, -1));
    bar(s, dial, 0.042, -0.05, 0.004, m.trim, 24);
    mesh(new THREE.CircleGeometry(0.034, 20), s.p.glow('#f3d9a0', 0.5), dial).position.z = 0.006;
  }
  const wheel = handlebar(m, V(0, 1.29, 0.4), [
    V(0, 1.29, 0.4),
    V(0.12, 1.33, 0.42),
    V(0.27, 1.42, 0.36),
    V(0.38, 1.43, 0.22),
    V(0.43, 1.41, 0.08),
  ]);
  return { eye, wheel };
}

export function vintage(env: THREE.Texture | null, fine: boolean, coat?: BikeCoat): BikeView {
  const m = stuff(
    env,
    fine,
    {
      paint: bikeOf('vintage').own,
      second: '#d9c79c',
      mark: '#8c4a2a',
      pad: '#5c341b',
      dark: '#2a2723',
      steel: '#b9b1a4',
      trim: '#b98b45',
      light: '#ffc27a',
    },
    coat,
  );
  engine(m);
  sides(m);
  const { eye, wheel } = top(m);
  const blades = fan(m, 0.36);
  blades.position.set(0, Y, 1.6 + FRONT);
  const pipes = exhausts(m, {
    from: V(0.3, 0.38, 0.3),
    end: V(0.45, 0.27, -1.2),
    foot: V(0.42, 0.5, -0.98),
  });
  const rockets = extra(
    m,
    [1, -1].map((x) => V(x * (0.47 + 0.115 * girth(m.nose)), 0.42, 1.75)),
    1.1,
    0.115,
  );
  const rear = reactor(m, { at: V(0, Y, -1.46), r: 0.2, long: 0.5 }, () => [
    { at: V(0, Y, -1.36), r: 0.175, long: 2, core: 0.176 },
  ]);
  return finish(m, {
    fit: {
      seat: V(0, 1.31, -0.52),
      grip: V(0.42, 1.42, 0.12),
      peg: V(0.46, 0.51, PEG),
      back: 0.1,
      stands: true,
    },
    wheel,
    fans: [blades, ...rockets.fans],
    jets: [...rear, ...pipes, ...rockets.jets],
    lamps: [eye],
    tails: [{ at: V(0, 1.23, -1.37), wide: 0.05 }],
    pads: [0.4, -0.2, -0.8].map((z) => ({ at: V(0, 0.19, z), r: 0.12 })),
  });
}
