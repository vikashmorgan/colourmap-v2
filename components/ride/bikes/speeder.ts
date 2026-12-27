/**
 * The Speeder (docs/specs/drive-bike.md): half bike, half ship. You sit low in an open tub between
 * two big engines, a short nose before you and a third jet behind your head.
 */

import * as THREE from 'three';
import { mesh } from '@/components/pirates/paint';
import { bar, bolts, hang, pipe, ring, turned } from '@/components/robots/kit';
import { type BikeCoat, bikeOf } from '@/lib/art/bikes';
import {
  type BikeView,
  block,
  fan,
  finish,
  handlebar,
  nozzle,
  pane,
  type Stuff,
  stuff,
  V,
} from '../bike-kit';
import { Hull } from '../plating';

const { PI } = Math;
const X = 0.86;
const Y = 0.5;

function engine(m: Stuff, side: number): THREE.Group {
  const { s, g } = m;
  const hull = new Hull(
    [
      [1.72, Y, 0.34, 0.34],
      [1.5, Y, 0.4, 0.4],
      [0.9, Y + 0.01, 0.43, 0.42],
      [0.2, Y, 0.4, 0.39],
      [-0.45, Y, 0.31, 0.3],
      [-0.85, Y, 0.22, 0.22],
    ],
    2.5,
    side * X,
    s.p.fine,
  );
  mesh(hull.body(0.02, 1, 44, 44, -0.016), m.dark, g);
  mesh(hull.cap(1), m.dark, g);
  const arcs = [
    [0.02, 1.2],
    [1.22, 2.3],
    [2.32, PI - 0.02],
  ];
  for (const x of [1, -1])
    for (const [i, [a, b]] of arcs.entries()) {
      const arc: [number, number] = [x * a, x * b];
      mesh(hull.plate([0.1, 0.42], arc, 0.02, 22), m.paint, g);
      mesh(hull.plate([0.43, 0.7], arc, 0.02, 18), i === 2 ? m.second : m.paint, g);
      mesh(hull.plate([0.71, 0.84], arc, 0.014, 12), m.steel, g);
      mesh(hull.plate([0.85, 0.99], arc, 0.012, 12), m.second, g);
    }
  mesh(hull.plate([0.0, 0.09], [0.02, PI * 2 - 0.02], 0.03, 8, 60), m.dark, g);
  // Cream bands, slots and a hatch on the outside.
  for (const [u, k] of [
    [0.3, 0.022],
    [0.335, 0.01],
  ])
    mesh(hull.plate([u, u + k], [-2.2, 2.2], 0.0245, 4, 50), m.mark, g);
  for (let i = 0; i < 6; i++) {
    const u = 0.46 + i * 0.026;
    mesh(hull.plate([u, u + 0.014], [side * 0.55, side * 1.02], 0.03, 3, 8), m.dark, g);
  }
  mesh(hull.plate([0.14, 0.27], [side * 1.32, side * 1.9], 0.03, 10, 10), m.paint, g);
  mesh(hull.plate([0.47, 0.64], [side * 1.32, side * 2.0], 0.03, 10, 10), m.second, g);
  for (const u of [0.425, 0.705, 0.845]) {
    const c = hull.at(u, 0).lerp(hull.at(u, PI), 0.5);
    const line = Array.from({ length: 48 }, (_, i) => hull.at(u, (i / 48) * PI * 2, 0.02));
    pipe(s, g, line, 0.01, m.trim, true);
    c.set(0, 0, 0);
  }
  // Six short pipes stand along its shoulder.
  for (let i = 0; i < 6; i++) {
    const at = hull.at(0.36 + i * 0.05, -side * 0.42, 0);
    const o = hang(g, at, V(-side * 0.35, 1, -0.75));
    turned(
      s,
      o,
      [
        [0.03, -0.02],
        [0.03, 0.06],
        [0.024, 0.07],
        [0.024, 0.15],
        [0.034, 0.19],
        [0.028, 0.19],
        [0.02, 0.1],
      ],
      m.steel,
      18,
    );
  }
  // The mouth: a deep lip, bars across it, the wheel behind them.
  const mouth = hang(g, V(side * X, Y, 1.72));
  turned(
    s,
    mouth,
    [
      [0.27, -0.34],
      [0.29, -0.1],
      [0.295, 0.02],
      [0.32, 0.055],
      [0.35, 0.04],
      [0.36, -0.03],
    ],
    m.dark,
  );
  ring(s, mouth, 0.32, 0.011, 0.052, m.trim);
  for (let i = -4; i <= 4; i++) {
    const y = i * 0.062;
    const wide = 2 * Math.sqrt(0.29 ** 2 - y ** 2);
    const slat = mesh(new THREE.BoxGeometry(wide, 0.01, 0.05), m.steel, mouth);
    slat.position.set(0, y, 0.0);
    slat.rotation.x = 0.35;
  }
  bar(s, mouth, 0.28, -0.34, -0.3, m.dark);
  nozzle(m, hang(g, V(side * X, Y, -1.14)), 0.2);
  // Two arms and a bundle of lines to the tub.
  for (const z of [0.95, -0.35]) {
    const wing = new Hull(
      [
        [0.16, 0, 0.02, 0.012],
        [0.05, 0, 0.16, 0.04],
        [-0.14, 0, 0.12, 0.03],
      ],
      2.6,
    );
    const arm = mesh(wing.body(0, 1, 14, 24), m.dark, g);
    arm.position.set(side * 0.46, 0.44, z);
  }
  for (let i = 0; i < 4; i++) {
    const z = 0.42 - i * 0.07;
    pipe(
      s,
      g,
      [V(side * 0.34, 0.6, z), V(side * 0.41, 0.72 - i * 0.02, z), V(side * 0.52, 0.66, z - 0.03)],
      0.015,
      [m.pad, m.trim, m.steel, m.pad][i],
    );
  }
  const blades = fan(m, 0.27);
  blades.position.set(side * X, Y, 1.52);
  return blades;
}

function tub(m: Stuff) {
  const { s, g } = m;
  const nose = new Hull(
    [
      [1.62, 0.46, 0.12, 0.08],
      [1.45, 0.5, 0.22, 0.15],
      [1.1, 0.55, 0.3, 0.22],
      [0.68, 0.6, 0.345, 0.26],
    ],
    3,
    0,
    s.p.fine,
  );
  mesh(nose.body(0.02, 1, 30, 44, -0.016), m.dark, g);
  mesh(nose.cap(0, -0.03), m.dark, g);
  mesh(nose.cap(1), m.dark, g);
  for (const x of [1, -1]) {
    mesh(nose.plate([0.09, 0.62], [x * 0.16, x * 1.4], 0.02), m.paint, g);
    mesh(nose.plate([0.63, 0.99], [x * 0.16, x * 1.4], 0.02), m.paint, g);
    mesh(nose.plate([0.09, 0.99], [x * 1.43, x * 2.6], 0.016), m.second, g);
    // The tub's side: high at the dash, low where you climb in.
    const wall = new Hull(
      [
        [0.7, 0.62, 0.03, 0.24],
        [0.3, 0.55, 0.04, 0.2],
        [-0.25, 0.5, 0.045, 0.17],
        [-0.7, 0.66, 0.045, 0.26],
        [-1.0, 0.88, 0.02, 0.18],
      ],
      3.4,
      x * 0.34,
      s.p.fine,
    );
    mesh(wall.body(0, 1, 34, 26), m.paint, g);
    for (const u of [0, 1]) mesh(wall.cap(u), m.paint, g);
    pipe(
      s,
      g,
      Array.from({ length: 17 }, (_, i) => wall.at(i / 16, 0, 0.006)),
      0.02,
      m.pad,
    );
  }
  mesh(nose.plate([0.09, 0.99], [-0.14, 0.14], 0.028, 24, 6), m.mark, g);
  // Slats in its short mouth.
  for (let i = 0; i < 4; i++)
    mesh(
      nose.plate([0.02 + i * 0.016, 0.03 + i * 0.016], [1.9, PI * 2 - 1.9], 0.02, 3, 20),
      m.steel,
      g,
    );
  block(g, [0.66, 0.06, 1.55], V(0, 0.34, -0.06), m.dark, 0.02);
  block(g, [0.62, 0.1, 0.12], V(0, 0.82, 0.66), m.pad, 0.045);
  for (const [i, x] of [-0.17, 0, 0.17].entries()) {
    const dial = hang(g, V(x, 0.76, 0.665), V(0, 0.3, -1));
    bar(s, dial, i === 1 ? 0.06 : 0.045, -0.04, 0.008, m.trim, 24);
    const face = mesh(
      new THREE.CircleGeometry(i === 1 ? 0.05 : 0.036, 22),
      s.p.glow('#ffd596', 0.6),
      dial,
    );
    face.position.z = 0.01;
  }
  // The chair: brown leather, ribbed, with a high back.
  const chair = new Hull(
    [
      [0.02, 0.42, 0.18, 0.05],
      [-0.2, 0.41, 0.235, 0.07],
      [-0.52, 0.42, 0.24, 0.08],
      [-0.7, 0.55, 0.24, 0.08],
      [-0.78, 0.85, 0.225, 0.075],
      [-0.86, 1.15, 0.18, 0.065],
      [-0.89, 1.26, 0.09, 0.03],
    ],
    3,
    0,
    s.p.fine,
  );
  mesh(chair.body(0, 1, 50, 36), m.pad, g);
  for (const u of [0, 1]) mesh(chair.cap(u, u ? 0.02 : -0.03), m.pad, g);
  for (let i = 1; i < 14; i++)
    mesh(chair.plate([i / 14 - 0.004, i / 14 + 0.004], [-1.25, 1.25], 0.003, 3, 18), m.dark, g);
}

function tail(m: Stuff) {
  const { s, g } = m;
  const hull = new Hull(
    [
      [-0.86, 0.82, 0.31, 0.4],
      [-1.1, 0.86, 0.36, 0.45],
      [-1.5, 0.86, 0.31, 0.34],
      [-1.95, 0.78, 0.21, 0.22],
      [-2.12, 0.76, 0.17, 0.17],
    ],
    2.6,
    0,
    s.p.fine,
  );
  mesh(hull.body(0, 1, 40, 44, -0.014), m.dark, g);
  mesh(hull.cap(0), m.dark, g);
  mesh(hull.cap(1), m.dark, g);
  for (const x of [1, -1]) {
    mesh(hull.plate([0.02, 0.48], [x * 0.11, x * 1.4], 0.02), m.paint, g);
    mesh(hull.plate([0.49, 0.86], [x * 0.11, x * 1.4], 0.02), m.paint, g);
    mesh(hull.plate([0.02, 0.86], [x * 1.43, x * 2.7], 0.016), m.second, g);
    for (let i = 0; i < 5; i++) {
      const u = 0.54 + i * 0.05;
      mesh(hull.plate([u, u + 0.026], [x * 0.45, x * 1.05], 0.03, 4, 10), m.dark, g);
    }
    // A cage of thin bars over the hatch behind the wall.
    for (let i = 0; i < 4; i++)
      pipe(
        s,
        g,
        [0.1, 0.22, 0.34, 0.44].map((u) => hull.at(u, x * (0.95 + i * 0.15), 0.045)),
        0.006,
        m.steel,
      );
    // A low fin each side.
    const fin = new THREE.Shape();
    fin.moveTo(0, 0);
    fin.lineTo(0.5, 0);
    fin.lineTo(0.72, 0.3);
    fin.lineTo(0.5, 0.3);
    fin.closePath();
    const geo = new THREE.ExtrudeGeometry(fin, {
      depth: 0.024,
      bevelSize: 0.007,
      bevelThickness: 0.007,
      bevelSegments: 2,
    });
    geo
      .rotateY(PI / 2)
      .translate(-0.012, 0, 0)
      .rotateZ(-x * 0.75);
    mesh(geo, m.paint, g).position.set(x * 0.2, 1.1, -1.4);
  }
  mesh(hull.plate([0.02, 0.86], [-0.09, 0.09], 0.026, 30, 6), m.mark, g);
  const back = hang(g, V(0, 0.76, -2.42));
  nozzle(m, back, 0.16);
  bolts(s, hang(g, V(0, 0.76, -2.12), V(0, 0, -1)), 10, 0.14, 0.02, 0.01, m.steel);
  // The hoop behind your head.
  pipe(
    s,
    g,
    [
      V(0.3, 1.0, -0.96),
      V(0.27, 1.42, -1.0),
      V(0, 1.6, -1.02),
      V(-0.27, 1.42, -1.0),
      V(-0.3, 1.0, -0.96),
    ],
    0.022,
    m.steel,
  );
  for (const x of [0.2, -0.2]) pipe(s, g, [V(x, 1.5, -1.02), V(x, 1.2, -1.42)], 0.016, m.steel);
}

export function speeder(env: THREE.Texture | null, fine: boolean, coat?: BikeCoat): BikeView {
  const m = stuff(
    env,
    fine,
    {
      paint: bikeOf('speeder').own,
      second: '#40291e',
      mark: '#ead8ae',
      pad: '#56301a',
      steel: '#a79c8e',
      trim: '#a87f49',
      light: '#ffb25c',
    },
    coat,
  );
  const fans = [1, -1].map((side) => engine(m, side));
  tub(m);
  tail(m);
  const wheel = handlebar(m, V(0, 0.92, 0.46), [
    V(0, 0.92, 0.46),
    V(0.09, 0.92, 0.45),
    V(0.17, 0.95, 0.36),
    V(0.22, 1.0, 0.22),
    V(0.23, 1.02, 0.12),
  ]);
  pipe(m.s, m.g, [V(0, 0.72, 0.66), V(0, 0.92, 0.46)], 0.03, m.dark);
  return finish(m, {
    fit: {
      seat: V(0, 0.58, -0.42),
      grip: V(0.228, 1.015, 0.15),
      peg: V(0.15, 0.42, 0.42),
      back: -0.1,
    },
    wheel,
    fans,
    glass: [
      pane(m, { wide: 0.36, low: 0.86, high: 0.36, front: 0.94, back: 0.44, tint: '#d2a066' }),
    ],
    jets: [
      ...[1, -1].map((x) => ({ at: V(x * X, Y, -1.14), r: 0.17, long: 1.7 })),
      { at: V(0, 0.76, -2.42), r: 0.13, long: 1.2 },
    ],
    lamps: [1, -1].map((x) => ({ at: V(x * 0.19, 0.66, 1.36), r: 0.045 })),
    tails: [1, -1].map((x) => ({ at: V(x * 0.12, 0.97, -2.0), wide: 0.1 })),
    pads: [1, -1].flatMap((x) => [0.95, -0.1].map((z) => ({ at: V(x * X, 0.05, z), r: 0.15 }))),
  });
}
