/**
 * The Bobber (docs/specs/drive-bike.md, "The road bikes"): everything it did not need is gone. Short
 * and low, two hard jets side by side in front, a flat bar, one sprung seat, both pipes on one side.
 */

import type * as THREE from 'three';
import { mesh } from '@/components/pirates/paint';
import { bar, bolts, hang, pipe, ring } from '@/components/robots/kit';
import { type BikeCoat, bikeOf } from '@/lib/art/bikes';
import { type BikeView, finish, handlebar, lamp, spring, stuff, V } from '../bike-kit';
import { machinePaint } from '../plating';
import { cover, dart, exhaust, pegs, saddle, tank, twin } from './custom-parts';
import { exhausts } from './pipes';
import { reactor } from './reactors';
import { girth } from './rockets';

const DENIM = '#4b5f76';

export function bobber(env: THREE.Texture | null, fine: boolean, coat?: BikeCoat): BikeView {
  const m = stuff(
    env,
    fine,
    {
      paint: bikeOf('bobber').own,
      second: '#33281f',
      mark: '#e0d2ae',
      pad: '#5a3219',
      dark: '#1e1a17',
      steel: '#9a8f80',
      trim: '#a37c48',
      light: '#ffa84e',
    },
    coat,
  );
  const { s, g } = m;
  const engine = V(0, 0.42, -0.06);
  const apart = Math.max(0.15, 0.137 * girth(m.nose));
  const darts = [1, -1].map((x) => dart(m, V(x * apart, 0.37, 1.72), 0.86, 0.125, false));
  for (const x of [1, -1]) {
    const [head, foot] = [V(x * 0.1, 1.2, 0.5), V(x * 0.15, 0.46, 1.32)];
    const at = (k: number) => head.clone().lerp(foot, k);
    pipe(s, g, [head, at(0.5)], 0.034, m.second);
    pipe(s, g, [at(0.45), at(1)], 0.024, m.steel);
    spring(m, g, at(0.42), at(0.85), 0.04);
    pipe(
      s,
      g,
      [
        V(x * 0.06, 1.12, 0.52),
        V(x * 0.09, 0.9, 0.3),
        V(x * 0.11, 0.78, -0.4),
        V(x * 0.12, 0.56, -1.0),
      ],
      0.023,
      m.second,
    );
    pipe(
      s,
      g,
      [
        V(x * 0.06, 1.04, 0.54),
        V(x * 0.12, 0.46, 0.4),
        V(x * 0.13, 0.2, 0.12),
        V(x * 0.13, 0.2, -0.5),
        V(x * 0.12, 0.54, -0.98),
      ],
      0.023,
      m.second,
    );
    // The seat hangs on two springs alone.
    spring(m, g, V(x * 0.1, 0.72, -0.6), V(x * 0.1, 0.87, -0.6), 0.036);
  }
  bar(s, hang(g, V(0.14, 1.2, 0.5), V(-1, 0, 0)), 0.034, 0, 0.28, m.steel);
  bar(s, hang(g, V(0.2, 0.44, 1.38), V(-1, 0, 0)), 0.026, 0, 0.4, m.dark);
  twin(m, engine, 0.24);
  const pipes = exhausts(
    m,
    { from: V(0.15, 0.7, -0.02), end: V(0.33, 0.29, -1.3), foot: V(0.3, 0.55, -0.84) },
    (to) => [
      exhaust(m, engine, -1, true, to(V(-0.27, 0.3, -1.3)), 0.036),
      exhaust(m, engine, -1, false, to(V(-0.27, 0.46, -1.42)), 0.036),
    ],
  );
  // On the other side, a round oil tank in raw steel.
  const oil = hang(g, V(0.17, 0.56, -0.44), V(1, 0, 0));
  bar(s, oil, 0.12, -0.05, 0.09, m.steel, 40);
  ring(s, oil, 0.121, 0.009, 0.05, m.trim);
  bolts(s, oil, 8, 0.09, 0.093, 0.008, m.dark);
  // The tank in faded denim blue, bands of bone across it.
  const hull = tank(
    m,
    [
      [0.48, 1.04, 0.05, 0.05],
      [0.36, 1.04, 0.14, 0.11],
      [0.1, 1.0, 0.155, 0.12],
      [-0.12, 0.93, 0.06, 0.045],
    ],
    coat?.main ? m.paint : machinePaint(DENIM, env),
  );
  mesh(hull.plate([0.5, 0.62], [-1.9, 1.9], 0.006, 6, 30), m.mark, g);
  mesh(hull.plate([0.65, 0.68], [-1.9, 1.9], 0.006, 4, 30), m.mark, g);
  saddle(
    m,
    [
      [-0.16, 0.9, 0.07, 0.03],
      [-0.34, 0.875, 0.16, 0.045],
      [-0.56, 0.89, 0.2, 0.05],
      [-0.7, 0.95, 0.15, 0.04],
    ],
    4,
  );
  cover(m, [
    [-0.6, 0.58, 0.07, 0.06],
    [-0.76, 0.7, 0.16, 0.12],
    [-0.95, 0.72, 0.178, 0.13],
    [-1.12, 0.65, 0.175, 0.125],
    [-1.23, 0.53, 0.15, 0.1],
  ]);
  pegs(m, V(0.33, 0.38, 0.2), 0.12);
  const eye = lamp(m, g, V(0, 1.02, 0.94), 0.095, m.second);
  for (const x of [1, -1])
    pipe(s, g, [V(x * 0.09, 1.02, 0.86), V(x * 0.1, 1.08, 0.66)], 0.012, m.steel);
  const wheel = handlebar(
    m,
    V(0, 1.25, 0.5),
    [V(0, 1.25, 0.5), V(0.14, 1.27, 0.5), V(0.3, 1.25, 0.44), V(0.44, 1.21, 0.32)],
    0.017,
  );
  const rear = reactor(m, { at: V(0, 0.4, -1.22), r: 0.185, long: 0.74 });
  return finish(m, {
    fit: { seat: V(0, 1.0, -0.42), grip: V(0.42, 1.217, 0.34), peg: V(0.3, 0.45, 0.2), back: 0.12 },
    wheel,
    fans: darts.flatMap((d) => d.fan ?? []),
    jets: [...rear, ...darts.map((d) => d.jet), ...pipes],
    lamps: [eye],
    tails: [
      m.tail === 'none'
        ? { at: V(0, 0.74, -0.8), wide: 0.1 }
        : { at: V(0, 0.54, -1.34), wide: 0.12 },
    ],
    pads: [
      { at: V(0.15, 0.22, 1.32), r: 0.07 },
      { at: V(-0.15, 0.22, 1.32), r: 0.07 },
      { at: V(0, 0.15, -0.1), r: 0.11 },
    ],
  });
}
