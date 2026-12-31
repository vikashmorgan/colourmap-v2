/**
 * Hound's machine (docs/specs/drive-bike-racers.md, "The six"): the Chopper grown bigger, without the steel
 * back, so you see his jacket. A much fatter rocket on a shorter fork, and four horns that rise behind.
 */

import * as THREE from 'three';
import { mesh } from '@/components/pirates/paint';
import {
  type BikeView,
  finish,
  handlebar,
  lamp,
  type Stuff,
  spring,
  stuff,
  V,
} from '@/components/ride/bike-kit';
import { cover, dart, pegs, saddle, tank, twin } from '@/components/ride/bikes/custom-parts';
import { reactor } from '@/components/ride/bikes/reactors';
import { bar, hang, pipe, ring, turned } from '@/components/robots/kit';
import { type BikeCoat, bikeOf } from '@/lib/art/bikes';

/** A fat pipe out of the engine, low along the side, then up at the back into a wide horn. */
function raised(m: Stuff, x: number, z: number, end: THREE.Vector3, r: number) {
  const way = V(x * 0.1, 0.42, -0.9).normalize(),
    lip = V(x * end.x, end.y, end.z),
    at = (d: number) => lip.clone().addScaledVector(way, d);
  pipe(
    m.s,
    m.g,
    [
      V(x * 0.09, 0.74, z - 0.06),
      V(x * 0.27, 0.7, z - 0.03),
      V(x * end.x, 0.5, z),
      V(x * end.x, end.y * 0.62 - 0.08, z - 0.28),
      V(x * end.x, end.y * 0.62 - 0.1, z - 0.6),
      at(-0.52),
      at(-0.3),
    ],
    r,
    m.steel,
  );
  const o = hang(m.g, lip, way);
  turned(
    m.s,
    o,
    [
      [r, -0.42],
      [r * 1.35, -0.36],
      [r * 1.5, -0.2],
      [r * 1.55, -0.12],
      [r * 2.15, 0],
      [r * 2.05, 0.008],
      [r * 1.4, -0.1],
      [r * 1.2, -0.26],
    ],
    m.steel,
    40,
  );
  for (const [q, k] of [
    [-0.35, 1.42],
    [-0.15, 1.56],
  ])
    ring(m.s, o, r * k, 0.011, q, m.trim);
  const soot = mesh(new THREE.CircleGeometry(r * 1.3, 24), m.dark, o);
  soot.position.z = -0.14;
  return { at: at(-0.03), r: r * 1.35, long: 1.15, way };
}

export function hog(env: THREE.Texture | null, fine: boolean, coat?: BikeCoat): BikeView {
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
  const out = 1.5;
  const front = dart(m, V(0, 0.4, out + 1.02), 1.72, 0.29, true);
  for (const x of [1, -1]) {
    const [head, foot] = [V(x * 0.09, 1.36, 0.36), V(x * 0.31, 0.42, out)];
    const at = (k: number) => head.clone().lerp(foot, k);
    pipe(s, g, [head, at(0.62)], 0.031, m.steel);
    pipe(s, g, [at(0.55), at(1)], 0.041, m.steel);
    spring(m, g, at(0.12).add(V(-x * 0.045, 0, 0)), at(0.4).add(V(-x * 0.045, 0, 0)), 0.02);
    bar(s, hang(g, at(0.985), V(-x, 0, 0)), 0.036, -0.02, 0.05, m.dark);
    pipe(
      s,
      g,
      [at(0.6), at(0.8).add(V(0, -0.13, -0.12)), V(x * 0.24, 0.42, out - 0.24)],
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
  const pipes = [1, -1].flatMap((x) => [
    raised(m, x, 0.16, V(0.37, 0.78, -1.62), 0.056),
    raised(m, x, -0.2, V(0.35, 0.5, -1.8), 0.056),
  ]);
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
  pegs(m, V(0.32, 0.4, 0.5), 0.1);
  pipe(s, g, [V(0.1, 0.36, 0.3), V(0.1, 0.4, 0.5)], 0.016, m.second);
  pipe(s, g, [V(-0.1, 0.36, 0.3), V(-0.1, 0.4, 0.5)], 0.016, m.second);
  const eye = lamp(m, g, V(0, 1.12, 0.6 + 0.245 * (out - 0.36)), 0.1, m.steel);
  const wheel = handlebar(
    m,
    V(0, 1.4, 0.36),
    [
      V(0, 1.4, 0.36),
      V(0.08, 1.42, 0.37),
      V(0.19, 1.57, 0.45),
      V(0.27, 1.67, 0.42),
      V(0.35, 1.66, 0.29),
      V(0.54, 1.6, 0.17),
    ],
    0.015,
  );
  const rear = reactor(m, { at: V(0, 0.38, -1.34), r: 0.21, long: 0.86 });
  const v = finish(m, {
    fit: {
      seat: V(0, 0.95, -0.6),
      grip: V(0.47, 1.643, 0.19),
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
  v.group.scale.setScalar(1.16);
  // Warm smoke off the horns.
  const map = puff();
  const many = fine ? 9 : 4;
  for (const [n, j] of pipes.entries())
    for (let i = 0; i < many; i++) {
      const f = (i + 1) / many;
      const a = i * 2.4 + n;
      const p = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map,
          color: f < 0.3 ? '#d99a62' : '#8d705c',
          transparent: true,
          opacity: 0.55 * (1 - f * 0.75),
          depthWrite: false,
          rotation: a,
        }),
      );
      p.position
        .copy(j.at)
        .addScaledVector(j.way, 0.35 + 1.7 * f)
        .add(V(0.1 * Math.sin(a) * f, 0.22 * f * f + 0.06 * Math.cos(a) * f, 0));
      p.scale.setScalar(0.2 + 0.62 * f);
      v.group.add(p);
    }
  return v;
}

/** A soft round cloud. */
function puff() {
  const n = 32;
  const d = new Uint8Array(n * n * 4).fill(255);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const far = Math.hypot(i - 15.5, j - 15.5) / 15.5;
      d[(j * n + i) * 4 + 3] = 190 * Math.max(0, 1 - far) ** 1.5;
    }
  const t = new THREE.DataTexture(d, n, n);
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}
