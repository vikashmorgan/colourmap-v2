/**
 * The Chopper (docs/specs/drive-bike.md, "The road bikes"): forks as long as the rest of it, a fat
 * sharp jet at their end, bars above your shoulders and a tall steel back behind you.
 */

import type * as THREE from 'three';
import { mesh } from '@/components/pirates/paint';
import { bar, hang, pipe } from '@/components/robots/kit';
import { type BikeCoat, bikeOf } from '@/lib/art/bikes';
import { type BikeView, block, finish, handlebar, lamp, spring, stuff, V } from '../bike-kit';
import { cover, dart, exhaust, pegs, saddle, tank, twin } from './custom-parts';
import { exhausts } from './pipes';
import { reactor } from './reactors';

export function chopper(env: THREE.Texture | null, fine: boolean, coat?: BikeCoat): BikeView {
  const m = stuff(
    env,
    fine,
    {
      paint: bikeOf('chopper').own,
      second: '#17120f',
      mark: '#b9a98a',
      pad: '#1d1512',
      dark: '#1b1714',
      steel: '#c6bdae',
      trim: '#b99a62',
      light: '#ffb25a',
    },
    coat,
  );
  const { s, g } = m;
  const engine = V(0, 0.42, -0.08);
  // Where the forks end: far out, or close in.
  const out = m.fork === 'short' ? 1.42 : 2.12;
  const front = dart(m, V(0, 0.35, out + 0.6), 1.06, 0.17, true);
  for (const x of [1, -1]) {
    const [head, foot] = [V(x * 0.09, 1.36, 0.36), V(x * 0.185, 0.38, out)];
    const at = (k: number) => head.clone().lerp(foot, k);
    pipe(s, g, [head, at(0.62)], 0.024, m.steel);
    pipe(s, g, [at(0.55), at(1)], 0.032, m.steel);
    spring(m, g, at(0.12).add(V(-x * 0.045, 0, 0)), at(0.4).add(V(-x * 0.045, 0, 0)), 0.02);
    bar(s, hang(g, at(0.985), V(-x, 0, 0)), 0.036, -0.02, 0.05, m.dark);
    pipe(
      s,
      g,
      [at(0.6), at(0.8).add(V(0, -0.13, -0.12)), V(x * 0.13, 0.38, out - 0.24)],
      0.012,
      m.steel,
    );
    // The frame: one line down to the tail, one under the engine.
    pipe(
      s,
      g,
      [
        V(x * 0.06, 1.32, 0.39),
        V(x * 0.09, 0.95, -0.12),
        V(x * 0.11, 0.72, -0.56),
        V(x * 0.12, 0.58, -1.2),
      ],
      0.022,
      m.second,
    );
    pipe(
      s,
      g,
      [
        V(x * 0.06, 1.24, 0.5),
        V(x * 0.12, 0.42, 0.34),
        V(x * 0.13, 0.2, 0.08),
        V(x * 0.13, 0.22, -0.55),
        V(x * 0.12, 0.56, -1.15),
      ],
      0.022,
      m.second,
    );
  }
  for (const [y, z] of [
    [1.36, 0.36],
    [1.17, 0.36 + 0.194 * (out - 0.36)],
  ])
    bar(s, hang(g, V(0.12, y, z), V(-1, 0, 0)), 0.028, 0, 0.24, m.steel);
  twin(m, engine, 0.22);
  const pipes = exhausts(
    m,
    { from: V(0.15, 0.68, -0.04), end: V(0.3, 0.3, -1.42), foot: V(0.27, 0.55, -1.0) },
    (to) =>
      [1, -1].flatMap((x) => [
        exhaust(m, engine, x, true, to(V(x * 0.29, 0.24, -1.36)), 0.03),
        exhaust(m, engine, x, false, to(V(x * 0.27, 0.4, -1.5)), 0.03),
      ]),
  );
  const hull = tank(m, [
    [0.44, 1.14, 0.07, 0.07],
    [0.29, 1.14, 0.18, 0.155],
    [0.03, 1.07, 0.205, 0.175],
    [-0.18, 0.975, 0.1, 0.07],
  ]);
  // Pale flames along the tank: long and short tongues by turns.
  for (const x of [1, -1])
    for (let i = 0; i < 6; i++) {
      const a = x * (0.35 + i * 0.27);
      const far = i % 2 ? 0.5 : 0.74;
      mesh(hull.plate([0.1, far], [a, a + x * 0.15], 0.005, 16, 4), m.mark, g);
    }
  saddle(
    m,
    [
      [-0.22, 0.89, 0.07, 0.03],
      [-0.4, 0.83, 0.15, 0.05],
      [-0.64, 0.82, 0.19, 0.055],
      [-0.84, 0.92, 0.15, 0.05],
    ],
    5,
  );
  cover(m, [
    [-0.7, 0.6, 0.08, 0.07],
    [-0.87, 0.69, 0.135, 0.1],
    [-1.08, 0.69, 0.15, 0.11],
    [-1.25, 0.61, 0.145, 0.1],
    [-1.35, 0.5, 0.12, 0.08],
  ]);
  // The steel back, with a pad to lean on.
  pipe(
    s,
    g,
    [
      V(0.12, 0.62, -1.05),
      V(0.12, 1.2, -1.02),
      V(0.09, 1.74, -1.14),
      V(0, 1.9, -1.18),
      V(-0.09, 1.74, -1.14),
      V(-0.12, 1.2, -1.02),
      V(-0.12, 0.62, -1.05),
    ],
    0.013,
    m.steel,
  );
  block(g, [0.2, 0.34, 0.06], V(0, 1.2, -0.99), m.pad, 0.028);
  pegs(m, V(0.32, 0.4, 0.5), 0.1);
  pipe(s, g, [V(0.1, 0.36, 0.3), V(0.1, 0.4, 0.5)], 0.016, m.second);
  pipe(s, g, [V(-0.1, 0.36, 0.3), V(-0.1, 0.4, 0.5)], 0.016, m.second);
  const eye = lamp(m, g, V(0, 1.12, 0.53 + 0.245 * (out - 0.36)), 0.08, m.steel);
  const wheel = handlebar(
    m,
    V(0, 1.4, 0.36),
    [
      V(0, 1.4, 0.36),
      V(0.08, 1.42, 0.37),
      V(0.19, 1.57, 0.45),
      V(0.33, 1.68, 0.44),
      V(0.42, 1.63, 0.28),
      V(0.45, 1.53, 0.1),
    ],
    0.015,
  );
  const rear = reactor(m, { at: V(0, 0.38, -1.34), r: 0.18, long: 0.78 });
  return finish(m, {
    fit: {
      seat: V(0, 0.95, -0.6),
      grip: V(0.442, 1.55, 0.14),
      peg: V(0.29, 0.47, 0.5),
      back: -0.04,
    },
    wheel,
    fans: front.fan ? [front.fan] : [],
    jets: [...rear, front.jet, ...pipes],
    lamps: [eye],
    tails: [
      m.tail === 'none'
        ? { at: V(0, 0.74, -0.92), wide: 0.1 }
        : { at: V(0, 0.52, -1.45), wide: 0.1 },
    ],
    pads: [
      { at: V(0, 0.16, out + 0.03), r: 0.09 },
      { at: V(0, 0.16, -0.1), r: 0.1 },
      { at: V(0, 0.26, -1.1), r: 0.08 },
    ],
  });
}
