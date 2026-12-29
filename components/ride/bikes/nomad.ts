/**
 * The Nomad (docs/specs/drive-bike.md): a light bike put together from scrap. A thin open frame, long
 * sprung forks with a sharp jet on each end, and all you own tied on behind.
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
  finish,
  handlebar,
  lamp,
  nozzle,
  roll,
  type Stuff,
  spring,
  stuff,
  V,
} from '../bike-kit';
import { Hull } from '../plating';
import { dart } from './custom-parts';
import { exhausts } from './pipes';
import { reactor } from './reactors';

const { PI } = Math;
/** The two jets its forks hold out in front, found on two different wrecks. */
function forks(m: Stuff): ReturnType<typeof dart>[] {
  const { s, g } = m;
  const jets = [1, -1].map((x) => {
    const long = x > 0 ? 0.92 : 0.84;
    return dart(m, V(x * 0.2, 0.3, 2.2), long, 0.095, true, x > 0 ? m.paint : m.second);
  });
  for (const x of [1, -1]) {
    const head = V(x * 0.105, 1.22, 0.46);
    const foot = V(x * 0.2, 0.4, 1.8);
    const at = (k: number) => head.clone().lerp(foot, k);
    pipe(s, g, [at(-0.04), at(0.5)], 0.032, m.dark);
    pipe(s, g, [at(0.45), at(1)], 0.021, m.steel);
    spring(m, g, at(0.5), at(0.86), 0.044);
    // A second thinner leg, and what ties it to the first.
    const thin = (k: number) => at(k).add(V(0, -0.1, -0.09));
    pipe(s, g, [thin(0.05), thin(0.92)], 0.014, m.steel);
    for (const k of [0.16, 0.46, 0.9]) pipe(s, g, [at(k), thin(k)], 0.018, m.dark);
    bar(s, hang(g, foot, V(0, -1, 0)), 0.04, -0.03, 0.05, m.dark);
    // A hose down to the ring.
    pipe(
      s,
      g,
      [
        V(x * 0.1, 0.8, 0.3),
        V(x * 0.2, 0.62, 0.72),
        V(x * 0.22, 0.46, 1.05),
        V(x * 0.2, 0.34, 1.5),
      ],
      0.015,
      m.pad,
    );
  }
  const across = (k: number) => {
    const a = V(0.105, 1.22, 0.46).lerp(V(0.2, 0.4, 1.8), k);
    pipe(s, g, [a, a.clone().setX(-a.x)], 0.03, m.dark);
  };
  for (const k of [0.02, 0.2, 0.97]) across(k);
  return jets;
}

function frame(m: Stuff) {
  const { s, g } = m;
  const tube = (r: number, ...line: THREE.Vector3[]) => pipe(s, g, line, r, m.dark);
  for (const x of [1, -1]) {
    tube(
      0.021,
      V(x * 0.07, 1.12, 0.46),
      V(x * 0.11, 0.9, 0.36),
      V(x * 0.13, 0.84, -0.3),
      V(x * 0.13, 0.86, -1.42),
    );
    tube(
      0.021,
      V(x * 0.07, 1.02, 0.44),
      V(x * 0.14, 0.5, 0.36),
      V(x * 0.15, 0.24, 0.2),
      V(x * 0.15, 0.2, -0.45),
    );
    tube(0.018, V(x * 0.13, 0.84, -0.25), V(x * 0.15, 0.22, -0.4));
    tube(0.018, V(x * 0.13, 0.85, -0.3), V(x * 0.16, 0.3, 0.24));
    tube(0.016, V(x * 0.13, 0.86, -1.3), V(x * 0.16, 0.62, -0.72));
    spring(m, g, V(x * 0.19, 0.38, -0.5), V(x * 0.17, 0.82, -0.7), 0.042);
    // Pegs.
    pipe(s, g, [V(x * 0.14, 0.34, 0.27), V(x * 0.4, 0.33, 0.27)], 0.016, m.steel);
    pipe(s, g, [V(x * 0.3, 0.332, 0.27), V(x * 0.41, 0.33, 0.27)], 0.025, m.pad);
    // A radiator, a different one each side, as they were found.
    const k = x > 0 ? 7 : 5;
    for (let i = 0; i < k; i++)
      block(g, [0.09, 0.2, 0.012], V(x * 0.2, 0.66, 0.24 - i * 0.03), m.steel, 0.003);
    block(
      g,
      [0.1, 0.025, k * 0.03 + 0.02],
      V(x * 0.2, 0.77, 0.255 - (k * 0.03) / 2),
      m.second,
      0.006,
    );
  }
  // The engine, and its two cylinders leaning apart.
  bar(s, hang(g, V(-0.14, 0.38, -0.06), V(1, 0, 0)), 0.17, 0, 0.28, m.dark, 40);
  for (const x of [1, -1]) {
    const lid = hang(g, V(x * 0.14, 0.38, -0.06), V(x, 0, 0));
    turned(
      s,
      lid,
      [
        [0.15, 0],
        [0.14, 0.025],
        [0.08, 0.04],
        [0, 0.042],
      ],
      x > 0 ? m.trim : m.second,
      32,
    );
    bolts(s, lid, 6, 0.115, 0.032, 0.008, m.steel);
  }
  cylinder(m, g, V(0, 0.46, 0.02), V(0, 0.9, 0.42), 0.09, 0.3);
  cylinder(m, g, V(0, 0.46, -0.14), V(0, 0.9, -0.34), 0.09, 0.3);
  block(g, [0.2, 0.14, 0.3], V(0, 0.24, -0.1), m.second, 0.02);
  // One pipe, up and out to the right, unless you put others on.
  if (m.pipes === 'own')
    pipe(
      s,
      g,
      [
        V(-0.05, 0.74, 0.14),
        V(-0.2, 0.72, 0.18),
        V(-0.25, 0.56, 0.02),
        V(-0.24, 0.52, -0.4),
        V(-0.25, 0.6, -0.72),
      ],
      0.028,
      m.mark,
    );
}

function shell(m: Stuff) {
  const { s, g } = m;
  // Two jets, one over the other, in a case of old plates.
  const hull = new Hull(
    [
      [-0.42, 0.44, 0.12, 0.17],
      [-0.6, 0.46, 0.18, 0.25],
      [-0.95, 0.47, 0.19, 0.27],
      [-1.2, 0.46, 0.17, 0.24],
    ],
    3.4,
    0,
    s.p.fine,
  );
  mesh(hull.body(0, 1, 30, 40, -0.012), m.dark, g);
  mesh(hull.cap(0), m.dark, g);
  mesh(hull.cap(1), m.dark, g);
  for (const x of [1, -1]) {
    mesh(hull.plate([0.06, 0.5], [x * 0.12, x * 1.5], 0.018), m.paint, g);
    mesh(hull.plate([0.52, 0.97], [x * 0.12, x * 1.5], 0.018), x > 0 ? m.second : m.paint, g);
    mesh(hull.plate([0.1, 0.94], [x * 1.55, x * 2.7], 0.014), x > 0 ? m.paint : m.second, g);
  }
  if (m.rear === 'own')
    for (const [y, r] of [
      [0.58, 0.095],
      [0.35, 0.075],
    ])
      nozzle(m, hang(g, V(0, y, -1.36)), r);
  // A narrow tank.
  const tank = new Hull(
    [
      [0.5, 1.02, 0.07, 0.06],
      [0.38, 1.02, 0.125, 0.1],
      [0.1, 0.99, 0.135, 0.105],
      [-0.12, 0.94, 0.07, 0.05],
    ],
    3.2,
    0,
    s.p.fine,
  );
  mesh(tank.body(0, 1, 30, 36), m.paint, g);
  for (const u of [0, 1]) mesh(tank.cap(u), m.paint, g);
  mesh(tank.plate([0.42, 0.58], [-2.0, 2.0], 0.008, 6, 30), m.mark, g);
  mesh(tank.plate([0.14, 0.3], [0.9, 1.9], 0.012, 6, 8), m.second, g);
  bar(s, hang(g, V(0, 1.08, 0.24), V(0, 1, 0)), 0.04, 0, 0.035, m.trim, 20);
  // The saddle, long enough for two.
  const seat = new Hull(
    [
      [0.0, 0.93, 0.08, 0.035],
      [-0.2, 0.925, 0.135, 0.055],
      [-0.55, 0.925, 0.16, 0.06],
      [-0.86, 0.985, 0.145, 0.06],
      [-1.0, 1.03, 0.09, 0.035],
    ],
    2.8,
    0,
    s.p.fine,
  );
  mesh(seat.body(0, 1, 36, 32), m.pad, g);
  for (const u of [0, 1]) mesh(seat.cap(u, u ? 0.02 : -0.02), m.pad, g);
  for (let i = 1; i < 13; i++)
    mesh(seat.plate([i / 13 - 0.004, i / 13 + 0.004], [-1.3, 1.3], 0.003, 3, 16), m.dark, g);
}

/** Everything tied on: a rack with a bedroll and a blanket, two bags, a lantern, an aerial. */
function load(
  m: Stuff,
  cloth: { wool: THREE.Material; canvas: THREE.Material; stripe: THREE.Material[] },
) {
  const { s, g } = m;
  const rack = [V(0.24, 0.9, -0.98), V(0.25, 0.9, -1.5), V(-0.25, 0.9, -1.5), V(-0.24, 0.9, -0.98)];
  pipe(s, g, [rack[0], rack[1]], 0.014, m.dark);
  pipe(s, g, [rack[2], rack[3]], 0.014, m.dark);
  for (const z of [-0.98, -1.15, -1.32, -1.5])
    pipe(s, g, [V(0.25, 0.9, z), V(-0.25, 0.9, z)], 0.011, m.dark);
  pipe(
    s,
    g,
    [
      V(0.25, 0.9, -1.5),
      V(0.25, 1.18, -1.6),
      V(0, 1.2, -1.61),
      V(-0.25, 1.18, -1.6),
      V(-0.25, 0.9, -1.5),
    ],
    0.014,
    m.dark,
  );
  roll(m, g, V(0, 1.03, -1.16), 0.115, 0.66, cloth.wool, cloth.stripe);
  roll(m, g, V(0.02, 1.02, -1.4), 0.105, 0.56, cloth.canvas);
  roll(m, g, V(-0.02, 1.2, -1.3), 0.085, 0.5, cloth.stripe[1], [
    cloth.wool,
    cloth.stripe[0],
    cloth.wool,
  ]);
  bag(m, g, V(0.33, 0.62, -0.98), [0.17, 0.32, 0.38], 1, cloth.canvas);
  bag(m, g, V(-0.33, 0.64, -1.0), [0.16, 0.28, 0.32], -1);
  for (const x of [1, -1])
    for (const z of [-0.88, -1.08])
      pipe(s, g, [V(x * 0.33, 0.78, z), V(x * 0.27, 0.9, z), V(x * 0.22, 0.91, z)], 0.01, m.dark);
  // A pot, and the lantern that swings from the rack.
  const pot = hang(g, V(-0.36, 0.86, -1.38), V(0, -1, 0));
  turned(
    s,
    pot,
    [
      [0.066, -0.05],
      [0.07, -0.05],
      [0.074, 0.06],
      [0.05, 0.085],
      [0, 0.088],
    ],
    m.steel,
    24,
  );
  const lantern = hang(g, V(0.36, 0.78, -1.44), V(0, 1, 0));
  bar(s, lantern, 0.045, -0.09, -0.06, m.trim, 20);
  bar(s, lantern, 0.045, 0.05, 0.08, m.trim, 20);
  ring(s, lantern, 0.022, 0.005, 0.1, m.trim);
  mesh(new THREE.SphereGeometry(0.034, 14, 10), s.p.glow(m.light, 1.7), lantern);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * PI * 2;
    const [x, y] = [Math.cos(a) * 0.042, Math.sin(a) * 0.042];
    pipe(s, lantern, [V(x, y, -0.06), V(x, y, 0.05)], 0.003, m.trim);
  }
  pipe(s, g, [V(0.36, 0.88, -1.44), V(0.25, 0.9, -1.44)], 0.008, m.dark);
  pipe(s, g, [V(-0.23, 0.9, -1.5), V(-0.26, 1.6, -1.6), V(-0.3, 2.15, -1.78)], 0.005, m.dark);
}

export function nomad(env: THREE.Texture | null, fine: boolean, coat?: BikeCoat): BikeView {
  const m = stuff(
    env,
    fine,
    {
      paint: bikeOf('nomad').own,
      second: '#56645a',
      mark: '#a8481f',
      pad: '#6f4524',
      dark: '#2c2620',
      steel: '#a59a8a',
      trim: '#a88248',
      light: '#ffb45e',
    },
    coat,
  );
  const darts = forks(m);
  frame(m);
  shell(m);
  const pipes = exhausts(m, {
    from: V(0.17, 0.56, -0.02),
    end: V(0.34, 0.27, -1.3),
    foot: V(0.4, 0.42, -0.7),
    size: 0.92,
  });
  const { p } = m.s;
  load(m, {
    wool: p.pad('#8a2f1b'),
    canvas: p.pad('#87734b'),
    stripe: [
      p.pad('#e2cf9e'),
      p.pad('#2f5f5b'),
      p.pad('#e2cf9e'),
      p.pad('#d08a34'),
      p.pad('#e2cf9e'),
    ],
  });
  const eye = lamp(m, m.g, V(0, 1.1, 0.68), 0.08, m.dark);
  const small = lamp(m, m.g, V(0.13, 1.02, 0.66), 0.045, m.dark);
  const wheel = handlebar(m, V(0, 1.27, 0.44), [
    V(0, 1.27, 0.44),
    V(0.1, 1.29, 0.45),
    V(0.2, 1.42, 0.43),
    V(0.34, 1.44, 0.33),
    V(0.43, 1.4, 0.17),
  ]);
  const rear = reactor(m, { at: V(0, 0.46, -1.52), r: 0.155, long: 0.45 }, () => [
    { at: V(0, 0.58, -1.36), r: 0.08, long: 1.2, core: 0.084 },
    { at: V(0, 0.35, -1.36), r: 0.062, long: 1, core: 0.066 },
  ]);
  return finish(m, {
    fit: {
      seat: V(0, 1.03, -0.42),
      grip: V(0.42, 1.41, 0.21),
      peg: V(0.36, 0.4, 0.29),
      back: 0.02,
    },
    wheel,
    fans: darts.flatMap((d) => d.fan ?? []),
    jets: [...darts.map((d) => d.jet), ...pipes, ...rear],
    lamps: [eye, small],
    tails: [{ at: V(0, 0.76, -1.26), wide: 0.12 }],
    pads: [
      { at: V(0.2, 0.185, 1.8), r: 0.06 },
      { at: V(-0.2, 0.185, 1.8), r: 0.06 },
      { at: V(0, 0.15, -0.1), r: 0.08 },
      { at: V(0, 0.16, -0.86), r: 0.12 },
    ],
  });
}
