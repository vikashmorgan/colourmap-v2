/**
 * The Wanderer (docs/specs/drive-bike.md): made to cross a desert fast. A long closed nose that runs
 * to a point, a blade of light under its brow, a low pane, your luggage tucked in behind you.
 */

import * as THREE from 'three';
import { mesh } from '@/components/pirates/paint';
import { hang, pipe, ring, turned } from '@/components/robots/kit';
import { type BikeCoat, bikeOf } from '@/lib/art/bikes';
import {
  type BikeView,
  block,
  finish,
  handlebar,
  nozzle,
  pane,
  roll,
  type Stuff,
  stuff,
  V,
} from '../bike-kit';
import { Hull } from '../plating';
import { extra } from './custom-parts';
import { exhausts } from './pipes';
import { reactor } from './reactors';

const { PI } = Math;
/** Its two small lamps, deep under the blade of light. */
const LAMP = { x: 0.1, y: 0.51, z: 2.7, r: 0.026 };

function nose(m: Stuff) {
  const { s, g } = m;
  const hull = new Hull(
    [
      [2.86, 0.53, 0.05, 0.025],
      [2.6, 0.56, 0.2, 0.085],
      [2.1, 0.63, 0.32, 0.19],
      [1.5, 0.72, 0.385, 0.3],
      [0.95, 0.8, 0.4, 0.37],
      [0.5, 0.85, 0.385, 0.365],
    ],
    2.7,
    0,
    s.p.fine,
  );
  // Hollow behind: your legs go in there.
  mesh(hull.body(0.01, 1, 50, 48, -0.016), m.dark, g);
  mesh(hull.cap(0), m.dark, g);
  mesh(hull.cap(0.66), m.dark, g);
  const light = s.p.glow(m.light, 2.6);
  for (const x of [1, -1]) {
    const arc = (a: number, b: number): [number, number] => [x * a, x * b];
    // Long plates that run back from a point.
    mesh(hull.plate([0.005, 0.52], arc(0.03, 1.12), 0.02, 34), m.paint, g);
    mesh(hull.plate([0.53, 0.99], arc(0.03, 1.12), 0.024, 28), m.paint, g);
    mesh(hull.plate([0.3, 0.7], arc(1.42, 2.1), 0.02, 26), m.paint, g);
    mesh(hull.plate([0.71, 0.99], arc(1.15, 2.1), 0.02, 20), m.second, g);
    mesh(hull.plate([0.02, 0.99], arc(2.13, 3.0), 0.014, 30), m.dark, g);
    // A blade of light under the brow, from the tip back along the cheek, thinner as it goes.
    mesh(hull.plate([0.03, 0.27], arc(1.2, 1.34), 0.012, 30, 4), light, g);
    mesh(hull.plate([0.28, 0.5], arc(1.24, 1.3), 0.012, 24, 3), light, g);
    // A scoop behind it that swallows air, and gills that let it out.
    mesh(hull.plate([0.52, 0.69], arc(1.18, 1.38), 0.03, 12, 6), m.dark, g);
    for (let i = 0; i < 4; i++) {
      const u = 0.75 + i * 0.05;
      mesh(hull.plate([u, u + 0.03], arc(1.28, 1.72), 0.03, 3, 10), m.dark, g);
    }
    // A low wing that holds its nose down.
    const wing = new THREE.Shape();
    wing.moveTo(0, 0);
    wing.lineTo(0.2, -0.36);
    wing.lineTo(0.2, -0.52);
    wing.lineTo(0, -0.48);
    wing.closePath();
    const geo = new THREE.ExtrudeGeometry(wing, {
      depth: 0.012,
      bevelSize: 0.005,
      bevelThickness: 0.005,
      bevelSegments: 2,
    });
    geo.rotateX(PI / 2);
    const blade = mesh(geo, m.second, g);
    blade.scale.x = x;
    blade.position.set(x * 0.24, 0.47, 2.3);
    blade.rotation.z = x * 0.22;
    turned(
      s,
      hang(g, V(x * LAMP.x, LAMP.y, LAMP.z)),
      [
        [0.04, -0.2],
        [0.042, 0],
        [0.034, 0.012],
        [0.028, 0],
        [0, -0.01],
      ],
      m.steel,
      24,
    );
  }
  mesh(hull.plate([0.16, 0.98], [-0.028, 0.028], 0.03, 50, 4), m.mark, g);
  // A pad along the rim, where your knees are.
  pipe(
    s,
    g,
    Array.from({ length: 33 }, (_, i) => hull.at(0.995, ((i / 32) * 2 - 1) * 2.3, 0.01)),
    0.02,
    m.pad,
  );
}

function body(m: Stuff) {
  const { s, g } = m;
  const keel = new Hull(
    [
      [1.1, 0.36, 0.16, 0.12],
      [0.3, 0.33, 0.19, 0.12],
      [-0.4, 0.37, 0.22, 0.13],
      [-0.9, 0.5, 0.24, 0.17],
      [-1.3, 0.74, 0.22, 0.17],
      [-1.75, 0.86, 0.16, 0.12],
    ],
    2.8,
    0,
    s.p.fine,
  );
  mesh(keel.body(0, 1, 60, 40, -0.012), m.dark, g);
  for (const u of [0, 1]) mesh(keel.cap(u), m.dark, g);
  for (const x of [1, -1]) {
    mesh(keel.plate([0.22, 0.58], [x * 0.5, x * 2.2], 0.018, 26), m.paint, g);
    mesh(keel.plate([0.59, 0.98], [x * 0.3, x * 2.2], 0.018, 26), m.paint, g);
    mesh(keel.plate([0.24, 0.96], [x * 1.3, x * 1.38], 0.0225, 40, 3), m.mark, g);
    // Boards for your feet, in the lee of the nose.
    const board = hang(g, V(x * 0.27, 0.36, 0.52));
    board.rotation.x = -0.35;
    mesh(new THREE.BoxGeometry(0.17, 0.02, 0.3), m.steel, board);
    // A jet each side of the tail, half under the bags, unless you put another reactor there.
    if (m.rear !== 'own') continue;
    const can = hang(g, V(x * 0.2, 0.36, -1.0), V(0, 0, -1));
    turned(
      s,
      can,
      [
        [0, -0.42],
        [0.07, -0.4],
        [0.11, -0.3],
        [0.12, 0.2],
        [0.105, 0.42],
        [0.085, 0.6],
      ],
      m.steel,
      36,
    );
    for (const z of [-0.26, 0.0, 0.26]) ring(s, can, 0.12, 0.01, z, m.trim);
    nozzle(m, hang(g, V(x * 0.2, 0.36, -1.82)), 0.095);
  }
  // The seat: a deep pan and a back to lean on.
  const pan = new Hull(
    [
      [-0.04, 0.53, 0.17, 0.05],
      [-0.25, 0.53, 0.225, 0.07],
      [-0.6, 0.545, 0.23, 0.075],
      [-0.78, 0.62, 0.225, 0.07],
      [-0.92, 0.78, 0.205, 0.065],
      [-1.04, 0.95, 0.15, 0.05],
      [-1.08, 1.0, 0.08, 0.03],
    ],
    2.8,
    0,
    s.p.fine,
  );
  mesh(pan.body(0, 1, 50, 36), m.pad, g);
  for (const u of [0, 1]) mesh(pan.cap(u, u ? 0.02 : -0.03), m.pad, g);
  for (let i = 1; i < 15; i++)
    mesh(pan.plate([i / 15 - 0.004, i / 15 + 0.004], [-1.2, 1.2], 0.003, 3, 18), m.dark, g);
  // The tail behind it, swept up to a point, a line of red light along each side.
  const tail = new Hull(
    [
      [-1.04, 0.83, 0.17, 0.15],
      [-1.25, 0.9, 0.215, 0.165],
      [-1.62, 0.98, 0.175, 0.12],
      [-1.95, 1.06, 0.1, 0.06],
      [-2.2, 1.12, 0.035, 0.02],
    ],
    2.6,
    0,
    s.p.fine,
  );
  mesh(tail.body(0, 1, 40, 40, -0.012), m.dark, g);
  for (const u of [0, 1]) mesh(tail.cap(u, u ? 0.02 : 0), m.dark, g);
  for (const x of [1, -1]) {
    mesh(tail.plate([0.02, 0.5], [x * 0.02, x * 1.3], 0.02), m.paint, g);
    mesh(tail.plate([0.51, 0.97], [x * 0.02, x * 1.3], 0.02), m.paint, g);
    mesh(tail.plate([0.02, 0.97], [x * 1.33, x * 2.4], 0.016), m.second, g);
    mesh(tail.plate([0.5, 0.97], [x * 1.36, x * 1.46], 0.022, 26, 3), s.p.glow('#ff3a14', 2.2), g);
    mesh(tail.plate([0.04, 0.48], [x * 1.25, x * 1.31], 0.0235, 30, 3), m.mark, g);
  }
}

function luggage(
  m: Stuff,
  canvas: THREE.Material,
  wool: THREE.Material,
  stripe: THREE.Material,
  rolls: boolean,
) {
  const { s, g } = m;
  // A case on each side, their corners in brass.
  for (const x of [1, -1]) {
    const o = hang(g, V(x * 0.3, 0.68, -1.4));
    const [w, h, d] = [0.13, 0.24, 0.6];
    block(o, [w, h, d], V(0, 0, 0), m.pad, 0.03);
    for (const z of [-0.19, 0.19]) {
      block(o, [w + 0.014, h + 0.014, 0.036], V(0, 0, z), m.dark, 0.006);
      block(o, [0.02, 0.05, 0.056], V(x * (w / 2 + 0.008), 0.07, z), m.trim, 0.006);
    }
    for (const y of [1, -1])
      for (const z of [1, -1])
        block(
          o,
          [w + 0.01, 0.06, 0.06],
          V(0, y * (h / 2 - 0.026), z * (d / 2 - 0.026)),
          m.trim,
          0.012,
        );
    pipe(
      s,
      o,
      [
        V(0, h / 2, 0.07),
        V(0, h / 2 + 0.045, 0.045),
        V(0, h / 2 + 0.045, -0.045),
        V(0, h / 2, -0.07),
      ],
      0.011,
      m.dark,
    );
    for (const z of [-1.22, -1.56])
      pipe(s, g, [V(x * 0.28, 0.72, z), V(x * 0.12, 0.84, z)], 0.016, m.steel);
  }
  if (!rolls) return;
  // Two rolls, low in the lee of the seat.
  roll(m, g, V(0, 1.15, -1.36), 0.085, 0.5, canvas);
  roll(m, g, V(0, 1.18, -1.52), 0.07, 0.42, wool, [stripe, stripe, stripe]);
  for (const x of [0.14, -0.14])
    pipe(
      s,
      g,
      [V(x, 1.04, -1.24), V(x, 1.25, -1.36), V(x, 1.26, -1.54), V(x, 1.06, -1.64)],
      0.007,
      m.dark,
    );
}

export function wanderer(
  env: THREE.Texture | null,
  fine: boolean,
  coat?: BikeCoat,
  /** With the two rolls behind the seat. */
  rolls = true,
): BikeView {
  const m = stuff(
    env,
    fine,
    {
      paint: bikeOf('wanderer').own,
      second: '#3b211b',
      mark: '#dcc698',
      pad: '#55301a',
      steel: '#ab9f90',
      trim: '#b58a4a',
      light: '#ffc987',
    },
    coat,
  );
  nose(m);
  body(m);
  const { p } = m.s;
  luggage(m, p.pad('#8c7a55'), p.pad('#30504e'), p.pad('#d9b36a'), rolls);
  const wheel = handlebar(m, V(0, 1.05, 0.55), [
    V(0, 1.05, 0.55),
    V(0.12, 1.07, 0.53),
    V(0.25, 1.06, 0.4),
    V(0.3, 1.04, 0.26),
    V(0.32, 1.02, 0.14),
  ]);
  const pipes = exhausts(m, {
    from: V(0.22, 0.4, -0.1),
    end: V(0.42, 0.32, -1.7),
    foot: V(0.42, 0.45, -0.98),
    size: 1.1,
  });
  const rockets = extra(
    m,
    [1, -1].map((x) => V(x * 0.5, 0.36, 2.35)),
    1.3,
    0.13,
  );
  const rear = reactor(m, { at: V(0, 0.42, -1.8), r: 0.16, long: 0.8 }, () =>
    [1, -1].map((x) => ({ at: V(x * 0.2, 0.36, -1.82), r: 0.08, long: 1.8, core: 0.084 })),
  );
  return finish(m, {
    fit: {
      seat: V(0, 0.7, -0.44),
      grip: V(0.316, 1.025, 0.17),
      peg: V(0.23, 0.46, 0.46),
      back: -0.06,
    },
    wheel,
    glass: [
      pane(m, { wide: 0.32, low: 1.13, high: 0.29, front: 1.22, back: 0.8, tint: '#7a5a38' }),
    ],
    fans: rockets.fans,
    jets: [...rear, ...pipes, ...rockets.jets],
    lamps: [1, -1].map((x) => ({ at: V(x * LAMP.x, LAMP.y, LAMP.z), r: LAMP.r })),
    tails: [{ at: V(0, 1.12, -2.22), wide: 0.05 }],
    pads: [
      { at: V(0, 0.4, 1.7), r: 0.12 },
      { at: V(0, 0.19, 0.1), r: 0.1 },
      { at: V(0, 0.22, -0.9), r: 0.12 },
    ],
  });
}
