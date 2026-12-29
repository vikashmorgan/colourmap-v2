/**
 * The Bagger (docs/specs/drive-bike.md, "The road bikes"): the one the leader of a gang rides. A
 * winged shield before the bars with three lamps in it, two hard cases that taper back, two seats.
 */

import type * as THREE from 'three';
import { mesh } from '@/components/pirates/paint';
import { bar, hang, pipe } from '@/components/robots/kit';
import { type BikeCoat, bikeOf } from '@/lib/art/bikes';
import {
  type BikeView,
  finish,
  handlebar,
  lamp,
  pane,
  type Stuff,
  spring,
  stuff,
  V,
} from '../bike-kit';
import { Hull } from '../plating';
import { boards, cover, dart, exhaust, saddle, tank, twin } from './custom-parts';
import { exhausts } from './pipes';
import { reactor } from './reactors';

function shield(m: Stuff) {
  const { s, g } = m;
  const hull = new Hull(
    [
      [1.2, 1.17, 0.07, 0.05],
      [1.06, 1.2, 0.26, 0.13],
      [0.84, 1.27, 0.42, 0.185],
      [0.66, 1.33, 0.46, 0.18],
    ],
    2.3,
    0,
    s.p.fine,
  );
  mesh(hull.body(0, 1, 30, 44, -0.01), m.dark, g);
  mesh(hull.cap(0, -0.02), m.dark, g);
  mesh(hull.cap(1, -0.06), m.dark, g);
  for (const x of [1, -1]) {
    mesh(hull.plate([0.1, 0.98], [x * 0.03, x * 1.5], 0.014, 26), m.paint, g);
    mesh(hull.plate([0.25, 0.98], [x * 1.53, x * 2.8], 0.014, 22), m.paint, g);
    mesh(hull.plate([0.2, 0.97], [x * 1.4, x * 1.48], 0.018, 26, 3), m.mark, g);
    // Two dials for the rider.
    const dial = hang(g, V(x * 0.13, 1.36, 0.59), V(0, 0.35, -1));
    bar(s, dial, 0.056, -0.03, 0.012, m.trim, 26);
  }
}

function cases(m: Stuff) {
  const { s, g } = m;
  for (const x of [1, -1]) {
    const hull = new Hull(
      [
        [-0.66, 0.6, 0.03, 0.05],
        [-0.84, 0.61, 0.095, 0.145],
        [-1.22, 0.59, 0.108, 0.15],
        [-1.5, 0.54, 0.085, 0.11],
        [-1.64, 0.51, 0.045, 0.055],
      ],
      3,
      x * 0.31,
      s.p.fine,
    );
    mesh(hull.body(0, 1, 26, 26, -0.008), m.dark, g);
    for (const u of [0, 1]) mesh(hull.cap(u), m.dark, g);
    for (const k of [1, -1]) {
      mesh(hull.plate([0.03, 0.97], [k * 0.02, k * 1.02], 0.012, 22), m.paint, g);
      mesh(hull.plate([0.03, 0.97], [k * 1.06, k * 3.1], 0.012, 22), m.paint, g);
    }
    mesh(hull.plate([0.12, 0.7], [x * 1.3, x * 1.4], 0.016, 26, 3), m.mark, g);
    mesh(hull.plate([0.78, 0.95], [x * 1.3, x * 1.55], 0.016, 14, 4), s.p.glow('#ff3a14', 2), g);
  }
}

export function bagger(env: THREE.Texture | null, fine: boolean, coat?: BikeCoat): BikeView {
  const m = stuff(
    env,
    fine,
    {
      paint: bikeOf('bagger').own,
      second: '#1d1613',
      mark: '#b08a4c',
      pad: '#2a1a13',
      dark: '#15110f',
      steel: '#c2b7a5',
      trim: '#b8934f',
      light: '#ffc27a',
    },
    coat,
  );
  const { s, g } = m;
  const engine = V(0, 0.42, -0.12);
  const front = dart(m, V(0, 0.5, 1.74), 1.12, 0.19, false);
  const low = [1, -1].map((x) => dart(m, V(x * 0.13, 0.24, 1.5), 0.86, 0.07, true, m.steel, false));
  for (const x of [1, -1]) {
    pipe(s, g, [V(x * 0.1, 1.3, 0.66), V(x * 0.12, 0.66, 1.16)], 0.04, m.steel);
    spring(m, g, V(x * 0.05, 1.12, 0.78), V(x * 0.05, 0.7, 1.08), 0.03);
    pipe(
      s,
      g,
      [
        V(x * 0.07, 1.2, 0.64),
        V(x * 0.09, 0.95, 0.4),
        V(x * 0.1, 0.88, -0.2),
        V(x * 0.1, 0.8, -0.9),
      ],
      0.022,
      m.second,
    );
    pipe(
      s,
      g,
      [
        V(x * 0.08, 0.92, 0.4),
        V(x * 0.13, 0.42, 0.34),
        V(x * 0.13, 0.2, 0.06),
        V(x * 0.13, 0.24, -0.6),
      ],
      0.022,
      m.second,
    );
    // Steel hoops that save its engine in a fall.
    pipe(
      s,
      g,
      [
        V(x * 0.1, 0.78, 0.3),
        V(x * 0.36, 0.72, 0.34),
        V(x * 0.4, 0.5, 0.32),
        V(x * 0.34, 0.32, 0.26),
        V(x * 0.12, 0.28, 0.2),
      ],
      0.014,
      m.steel,
    );
  }
  shield(m);
  cases(m);
  twin(m, engine, 0.24);
  const pipes = exhausts(
    m,
    { from: V(0.15, 0.7, -0.08), end: V(0.34, 0.25, -1.6), foot: V(0.5, 0.5, -0.86), size: 1.1 },
    (to) => [1, -1].map((x) => exhaust(m, engine, x, true, to(V(x * 0.3, 0.27, -1.62)), 0.036)),
  );
  const hull = tank(m, [
    [0.56, 1.07, 0.06, 0.06],
    [0.42, 1.07, 0.17, 0.135],
    [0.12, 1.04, 0.185, 0.145],
    [-0.12, 0.96, 0.07, 0.05],
  ]);
  for (const x of [1, -1])
    for (const a of [1.05, 1.5])
      mesh(hull.plate([0.14, 0.82], [x * a, x * (a + 0.05)], 0.006, 20, 3), m.mark, g);
  saddle(
    m,
    [
      [0.0, 0.94, 0.08, 0.035],
      [-0.18, 0.92, 0.17, 0.055],
      [-0.48, 0.92, 0.215, 0.06],
      [-0.68, 1.01, 0.18, 0.06],
    ],
    6,
  );
  saddle(
    m,
    [
      [-0.72, 1.03, 0.13, 0.05],
      [-0.95, 1.03, 0.17, 0.055],
      [-1.2, 1.1, 0.14, 0.05],
      [-1.3, 1.24, 0.09, 0.035],
    ],
    5,
  );
  cover(m, [
    [-0.55, 0.66, 0.1, 0.1],
    [-0.8, 0.78, 0.18, 0.15],
    [-1.1, 0.79, 0.205, 0.16],
    [-1.37, 0.71, 0.2, 0.15],
    [-1.53, 0.57, 0.17, 0.12],
  ]);
  boards(m, V(0.35, 0.34, 0.42), 0.13);
  const eyes = [lamp(m, g, V(0, 1.18, 1.24), 0.1, m.steel)];
  for (const x of [1, -1]) eyes.push(lamp(m, g, V(x * 0.235, 1.18, 1.11), 0.058, m.steel));
  const wheel = handlebar(m, V(0, 1.38, 0.58), [
    V(0, 1.36, 0.6),
    V(0.12, 1.4, 0.56),
    V(0.3, 1.42, 0.46),
    V(0.41, 1.36, 0.3),
    V(0.45, 1.3, 0.14),
  ]);
  const rear = reactor(m, { at: V(0, 0.4, -1.52), r: 0.2, long: 0.8 });
  return finish(m, {
    fit: {
      seat: V(0, 1.07, -0.38),
      grip: V(0.44, 1.315, 0.18),
      peg: V(0.34, 0.43, 0.42),
      back: 0.04,
    },
    wheel,
    fans: front.fan ? [front.fan] : [],
    glass: [
      pane(m, { wide: 0.36, low: 1.46, high: 0.2, front: 0.92, back: 0.34, tint: '#6a4a2c' }),
    ],
    jets: [...rear, front.jet, ...low.map((d) => d.jet), ...pipes],
    lamps: eyes,
    tails: [
      m.tail === 'none'
        ? { at: V(0, 0.74, -1.1), wide: 0.1 }
        : { at: V(0, 0.59, -1.66), wide: 0.12 },
    ],
    pads: [
      { at: V(0, 0.15, 1.05), r: 0.09 },
      { at: V(0, 0.15, -0.12), r: 0.11 },
      { at: V(0, 0.36, -1.2), r: 0.1 },
    ],
  });
}
