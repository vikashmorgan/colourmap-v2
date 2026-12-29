/**
 * The Cruiser (docs/specs/drive-bike.md): one slim engine in front, in old sandy chrome, a tank
 * and a tufted saddle over a glowing reactor, bars up high, and four pipes swept back. No wheels.
 */

import * as THREE from 'three';
import { mesh } from '@/components/pirates/paint';
import { bar, bolts, hang, pipe, ring, turned } from '@/components/robots/kit';
import { type BikeCoat, bikeOf } from '@/lib/art/bikes';
import {
  type BikeView,
  fan,
  finish,
  handlebar,
  lamp,
  type Stuff,
  spring,
  stuff,
  V,
} from '../bike-kit';
import { Hull } from '../plating';
import { boards, cover, dart, exhaust, saddle, tank, twin } from './custom-parts';
import { exhausts } from './pipes';
import { reactor } from './reactors';
import { rocket } from './rockets';

const { PI } = Math;
const Y = 0.6;

function barrel(m: Stuff) {
  const { s, g } = m;
  const hull = new Hull(
    [
      [1.66, Y, 0.215, 0.215],
      [1.52, Y, 0.255, 0.255],
      [1.2, Y, 0.28, 0.28],
      [0.8, Y, 0.265, 0.265],
      [0.4, Y, 0.19, 0.19],
      [0.08, Y, 0.13, 0.13],
    ],
    2,
    0,
    s.p.fine,
  );
  mesh(hull.body(0.02, 1, 40, 44, -0.014), m.dark, g);
  mesh(hull.cap(1), m.dark, g);
  // Six long panels a ring, riveted along their seams.
  const rows: [number, number][] = [
    [0, 0.13],
    [0.14, 0.5],
    [0.6, 0.99],
  ];
  for (const [u0, u1] of rows)
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * PI * 2;
      mesh(hull.plate([u0, u1], [a + 0.014, a + PI / 3 - 0.014], 0.013, 18, 14), m.paint, g);
      const n = s.p.fine ? Math.round((u1 - u0) * 26) : 0;
      for (let k = 0; k < n; k++) {
        const head = mesh(new THREE.SphereGeometry(0.0055, 6, 4), m.trim, g);
        head.position.copy(hull.at(u0 + ((k + 0.5) / n) * (u1 - u0), a + 0.07, 0.013));
      }
    }
  // Three leather belts round it, each with its buckle.
  for (const [i, u] of [0.507, 0.537, 0.567].entries()) {
    mesh(hull.plate([u, u + 0.022], [0.02, PI * 2 - 0.02], 0.026, 4, 60), m.pad, g);
    for (const x of [1, -1]) {
      const at = hull.at(u + 0.011, x * (1.25 + i * 0.05), 0.028);
      ring(s, hang(g, at, at.clone().sub(V(0, Y, at.z))), 0.018, 0.005, 0, m.trim);
    }
  }
  const mouth = hang(g, V(0, Y, 1.66));
  turned(
    s,
    mouth,
    [
      [0.165, -0.34],
      [0.19, -0.16],
      [0.195, 0],
      [0.207, 0.028],
      [0.224, 0.024],
      [0.233, -0.014],
    ],
    m.paint,
  );
  ring(s, mouth, 0.196, 0.008, 0.008, m.trim);
  bar(s, mouth, 0.185, -0.34, -0.31, m.dark);
  // The polished heart of it.
  turned(
    s,
    mouth,
    [
      [0.06, -0.32],
      [0.1, -0.24],
      [0.105, -0.16],
      [0.085, -0.05],
      [0.04, 0.03],
      [0, 0.06],
    ],
    m.steel,
  );
  bolts(s, mouth, 6, 0.09, -0.06, 0.007, m.dark);
  const blades = fan(m, 0.185);
  blades.position.set(0, Y, 1.46);
  return blades;
}

/** What the bars stand on: a thin trellis over the engine, two springs, one big lamp. */
function neck(m: Stuff) {
  const { s, g } = m;
  for (const x of [1, -1]) {
    const feet = [V(x * 0.1, 0.85, 1.2), V(x * 0.11, 0.83, 0.68)];
    const head = V(x * 0.07, 1.42, 0.72);
    for (const f of feet) pipe(s, g, [f, head], 0.014, m.second);
    pipe(s, g, [feet[0].clone().lerp(head, 0.5), feet[1].clone().lerp(head, 0.1)], 0.01, m.second);
    pipe(s, g, [feet[0].clone().lerp(head, 0.5), feet[1].clone().lerp(head, 0.75)], 0.01, m.second);
    spring(m, g, V(x * 0.036, 0.92, 1.06), V(x * 0.034, 1.4, 0.76), 0.024);
    pipe(s, g, [V(x * 0.11, 1.16, 1.08), V(x * 0.08, 1.18, 0.92)], 0.012, m.second);
    // The frame under the tank.
    pipe(
      s,
      g,
      [
        V(x * 0.06, 1.28, 0.74),
        V(x * 0.08, 0.95, 0.48),
        V(x * 0.09, 0.9, -0.1),
        V(x * 0.09, 0.86, -0.85),
      ],
      0.02,
      m.second,
    );
    pipe(
      s,
      g,
      [V(x * 0.12, 0.88, -0.8), V(x * 0.13, 0.66, -0.62), V(x * 0.13, 0.4, -0.45)],
      0.02,
      m.second,
    );
    spring(m, g, V(x * 0.11, 0.68, -0.72), V(x * 0.11, 0.9, -0.66), 0.034);
  }
  bar(s, hang(g, V(0.1, 1.43, 0.71), V(-1, 0, 0)), 0.024, 0, 0.2, m.second);
  return lamp(m, g, V(0, 1.16, 1.15), 0.115, m.steel);
}

export function cruiser(env: THREE.Texture | null, fine: boolean, coat?: BikeCoat): BikeView {
  const m = stuff(
    env,
    fine,
    {
      // Chrome that has stood in sandstorms: warm, dull in places, no blue in it.
      paint: bikeOf('cruiser').own,
      chrome: true,
      second: '#4a1b16',
      mark: '#5c241b',
      pad: '#3d1712',
      steel: '#c4b9a8',
      trim: '#b08a50',
      light: '#ffb765',
    },
    coat,
  );
  const { g } = m;
  const engine = V(0, 0.42, -0.2);
  // A rocket you chose takes the place of the whole barrel.
  const swapped =
    m.nose === 'own'
      ? null
      : rocket(m, m.nose, V(0, Y, 1.78), 1.5, m.nose === 'borer' ? 0.18 : 0.215);
  const blades = swapped ? swapped.fan : barrel(m);
  const under = dart(m, V(0, 0.24, 1.42), 0.9, 0.085, true, m.paint, false);
  twin(m, engine, 0.24);
  const pipes = exhausts(
    m,
    { from: V(0.15, 0.7, -0.14), end: V(0.33, 0.27, -1.42), foot: V(0.33, 0.62, -0.92) },
    (to) =>
      [1, -1].flatMap((x) => [
        exhaust(m, engine, x, true, to(V(x * 0.33, 0.19, -1.36))),
        exhaust(m, engine, x, false, to(V(x * 0.31, 0.36, -1.46))),
      ]),
  );
  const hull = tank(m, [
    [0.7, 1.1, 0.055, 0.055],
    [0.58, 1.1, 0.135, 0.115],
    [0.32, 1.085, 0.175, 0.15],
    [0.03, 1.025, 0.135, 0.11],
    [-0.16, 0.97, 0.06, 0.045],
  ]);
  // A dark red shape swept back along its side: a wing, no name.
  for (const x of [1, -1])
    for (const [i, a] of [1.0, 1.22, 1.44].entries())
      mesh(
        hull.plate([0.3 + i * 0.05, 0.74 - i * 0.09], [x * a, x * (a + 0.13)], 0.006, 16, 4),
        m.mark,
        g,
      );
  saddle(
    m,
    [
      [0.0, 0.94, 0.08, 0.035],
      [-0.16, 0.93, 0.155, 0.055],
      [-0.4, 0.935, 0.205, 0.065],
      [-0.58, 0.99, 0.18, 0.07],
    ],
    5,
  );
  saddle(
    m,
    [
      [-0.66, 1.0, 0.12, 0.05],
      [-0.85, 0.99, 0.145, 0.06],
      [-1.06, 0.99, 0.11, 0.05],
    ],
    4,
  );
  cover(m, [
    [-0.48, 0.64, 0.1, 0.11],
    [-0.7, 0.77, 0.18, 0.14],
    [-0.98, 0.79, 0.21, 0.15],
    [-1.23, 0.73, 0.21, 0.145],
    [-1.41, 0.6, 0.185, 0.12],
  ]);
  const eye = neck(m);
  boards(m, V(0.34, 0.36, 0.38), 0.12);
  const wheel = handlebar(
    m,
    V(0, 1.44, 0.7),
    [
      V(0, 1.46, 0.7),
      V(0.08, 1.47, 0.71),
      V(0.2, 1.6, 0.72),
      V(0.34, 1.68, 0.64),
      V(0.43, 1.62, 0.44),
      V(0.47, 1.53, 0.24),
    ],
    0.016,
  );
  const rear = reactor(m, { at: V(0, 0.4, -1.42), r: 0.19, long: 0.78 });
  return finish(m, {
    fit: {
      seat: V(0, 1.09, -0.45),
      grip: V(0.46, 1.55, 0.29),
      peg: V(0.33, 0.44, 0.38),
      back: 0.02,
    },
    wheel,
    fans: blades ? [blades] : [],
    jets: [...rear, under.jet, ...(swapped ? [swapped.jet] : []), ...pipes],
    lamps: [eye],
    tails: [
      m.tail === 'none'
        ? { at: V(0, 0.74, -1.0), wide: 0.1 }
        : { at: V(0, 0.61, -1.53), wide: 0.14 },
    ],
    pads: [
      { at: V(0, 0.13, 0.95), r: 0.06 },
      { at: V(0, 0.15, -0.2), r: 0.12 },
      { at: V(0, 0.28, -1.05), r: 0.1 },
    ],
  });
}
