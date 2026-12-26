/**
 * The road into the Rebel town, drawn (docs/specs/drive-trails.md; the plan is
 * lib/art/rebel-trail.ts): packed sand with the wind running over it, a line of way-marks with one
 * wire from lamp to lamp, a fuel tank that is a well now, an engine's bell somebody lives in, the
 * frames of a hull that shade the road, and balls of torn wire rolling before the wind.
 *
 * All of it is a handful of drawings. It stands on the ride's dunes and lies down with them far off.
 */

import * as THREE from 'three';
import { inTown, REBEL_TOWN } from '@/lib/art/faction-towns';
import { MARS_LIGHT } from '@/lib/art/mars-light';
import { bendAt, MARKS, RIB_WIDE, RIBS, STOPS, swing, TRAIL } from '@/lib/art/rebel-trail';
import { ShadeMap } from '@/lib/art/shade-map';
import { townBeat } from '@/lib/art/town-beat';
import { halos } from './copper';
import { AIR, inAir } from './mars-air';
import { SINK } from './mars-cacti';
import { fires, type MarsFire } from './mars-fire';
import { chance } from './mars-land';
import {
  barrel,
  beating,
  bulbs,
  clothOf,
  crate,
  HALF,
  pools,
  type Smoke,
  sheetSkin,
  smokes,
  TAU,
  TownForge,
  V,
} from './town-kit';
import { trailBed, wireWeeds } from './trail-sand';

/** The ride's ground: how high the sand is, and how much lower it is drawn from far off. */
export interface TrailGround {
  floor(x: number, z: number): number;
  sinks(x: number, z: number): number;
}

export interface TrailView {
  group: THREE.Group;
  /** Where the sun throws real shadows: round this place, this far to each side (0: nowhere). */
  shadeNear(x: number, y: number, z: number, half: number): void;
  /** t in seconds, and where the rider is in the world. */
  update(t: number, you: [number, number]): void;
  /** Gives the shadows' picture back; the shapes go with the scene. */
  dispose(): void;
}

const T = REBEL_TOWN;
const LAMP = '#ff9440';
const RUST = ['#9c5a34', '#7d4527', '#b0703f', '#8a5a3c', '#6d3d26', '#a8623a'];
const CHROME = ['#cfc6b8', '#b9b0a4', '#d8cdbb'];
const PAINT = ['#b98a3e', '#8c3a22', '#c9a36a', '#7a2a1e'];
type R = () => number;
const pick = <X>(r: R, a: readonly X[]) => a[Math.floor(r() * a.length)];

/** Something that stands as one piece, and goes down with the sand under its middle. */
interface Foot {
  x: number;
  z: number;
  r: number;
}

/** The arch of a ship's frame: two flanges and the lattice between them, over the road along x. */
function frame(f: TownForge, rad: number, a0: number, a1: number, r: R) {
  const n = Math.max(6, Math.round((a1 - a0) * 13));
  const at = (k: number, a: number): [number, number, number] => [
    0,
    Math.sin(a) * k * 1.06,
    Math.cos(a) * k,
  ];
  const run = (k: number) =>
    Array.from({ length: n + 1 }, (_, i) => at(k, a0 + ((a1 - a0) * i) / n));
  f.dyed(pick(r, [RUST[1], RUST[4], CHROME[1], RUST[3]]), () => {
    f.pipe(run(rad), 0.52, 'copper', 6);
    f.pipe(run(rad - 2.1), 0.3, 'copper', 6);
    // The web between them, with round holes left in it, as ships' frames are cut.
    for (let i = 0; i < n; i++) {
      const a = a0 + ((a1 - a0) * (i + 0.5)) / n;
      const q = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), HALF - a);
      const [, y, z] = at(rad - 1.05, a);
      f.at(0, y, z, q, () => f.box([0.16, 2.1, 0.55], [0, -1.05, 0], 'copper', { plate: 2 }));
    }
  });
}

/** A piece of hull skin between two frames, from one angle to another. */
function skin(f: TownForge, rad: number, long: number, a0: number, a1: number, colour: string) {
  const n = 8;
  for (const side of [1, -1]) {
    const [pos, uv, idx]: [number[], number[], number[]] = [[], [], []];
    for (let j = 0; j <= 1; j++)
      for (let i = 0; i <= n; i++) {
        const a = a0 + ((a1 - a0) * i) / n;
        const k = rad + 0.6 + (side > 0 ? 0.09 : 0);
        pos.push(j * long, Math.sin(a) * k * 1.06, Math.cos(a) * k);
        uv.push((j * long) / 3.2, (a * rad) / 2.6);
      }
    for (let i = 0; i < n; i++) {
      const [a, b] = [i, i + n + 1];
      if (side > 0) idx.push(a, b, a + 1, a + 1, b, b + 1);
      else idx.push(a, a + 1, b, a + 1, b + 1, b);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    // (Which way round it is drawn is settled by its own normals: out from the middle, or in.)
    const nor = g.attributes.normal;
    if (
      Math.sign(nor.getY(n / 2) * pos[(n / 2) * 3 + 1] + nor.getZ(n / 2) * pos[(n / 2) * 3 + 2]) !==
      side
    ) {
      g.setIndex(idx.reverse());
      g.computeVertexNormals();
    }
    f.dyed(colour, () => f.add(g, 'copper'));
  }
}

/** A lamp under a tin shade on a short arm toward the road (-z). */
function lamp(f: TownForge, y: number) {
  f.pipe(
    [
      [0, y, 0],
      [0, y + 0.7, -0.8],
      [0, y + 0.3, -1.9],
    ],
    0.07,
    'iron',
    5,
  );
  f.shaft([0.62, 0.12, 0.42], [0, y - 0.05, -1.9], 'iron', { seg: 14 });
  f.add(new THREE.SphereGeometry(0.27, 10, 8).translate(0, y - 0.1, -1.9), 'neon');
  f.lamp(0, y - 0.3, -1.9, 13, 1.5, 5);
}

/** One way-mark, its foot at y 0, leaning toward the town. Returns where the wire is tied. */
function mark(
  f: TownForge,
  kind: 'fin' | 'leg' | 'mast',
  seed: number,
  burn: MarsFire[],
): THREE.Vector3 {
  const r = chance(seed * 97 + 5);
  const lean = new THREE.Quaternion().setFromEuler(
    new THREE.Euler((r() - 0.5) * 0.09, (r() - 0.5) * 0.3, -0.1 - 0.12 * r()),
  );
  let tie = V(0, 8, 0);
  f.at(0, 0, 0, lean, () => {
    if (kind === 'fin') {
      const h = 9.4 + 1.8 * r();
      const edge: [number, number][] = [
        [1.9, -2],
        [1.75, 1.5],
        [1.2, h * 0.62],
        [0.2, h],
        [-0.65, h * 0.985],
        [-0.8, h * 0.6],
        [-1.5, 1.2],
        [-1.7, -2],
      ];
      f.dyed(pick(r, [...CHROME, RUST[2]]), () => f.cut(edge, 0.26, -0.13, 'copper'));
      // Its worn leading edge, a painted band, and the ribs under the skin showing through.
      f.pipe(
        edge.slice(0, 4).map(([z, y]) => [0, y, z]),
        0.17,
        'iron',
        6,
      );
      f.dyed(pick(r, PAINT), () => f.box([0.36, 1.1, 2.3], [0, h * 0.45, 0.1], 'copper'));
      for (const u of [0.2, 0.33, 0.7]) f.box([0.34, 0.12, 2.6 - 1.6 * u], [0, h * u, 0], 'iron');
      f.at(0, 0, -0.75, 0, () => lamp(f, h * 0.62));
      tie = f.where(0, h * 0.97, -0.2);
      f.cloth(
        V(-0.2, h * 0.86, 0.7),
        V(-0.2, h * 0.9, -0.55),
        3.4 + r(),
        seed % 2 ? 'wine' : 'faded',
        seed,
        0.7,
        {
          loose: 1,
        },
      );
    } else if (kind === 'leg') {
      // A landing leg, its foot in the air: a bowl for a fire.
      const h = 8.2 + r();
      f.shaft([0.42, 0.42, h * 0.6 + 2], [0, -2, 0], 'iron', { seg: 12, plate: 2 });
      f.dyed(CHROME[0], () =>
        f.shaft([0.25, 0.25, h * 0.5], [0, h * 0.55, 0], 'copper', { seg: 12, plate: 3 }),
      );
      for (const s of [-1, 1])
        f.bar(V(0, h * 0.18, s * 0.4), V(0, h * 0.86, s * 1.25), 0.13, 'burnt', 6);
      const tip = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), -0.12);
      f.at(0, h, 0, tip, () => {
        f.dyed(RUST[0], () =>
          f.turned(
            [
              [0.35, 0],
              [1.75, 0.5],
              [1.95, 0.62],
              [1.95, 0.62],
              [1.7, 0.78],
              [0.02, 0.62],
            ],
            [0, 0, 0],
            'copper',
            { seg: 22, plate: 1.4 },
          ),
        );
      });
      const bowl = f.where(0.35, h + 0.62, 0);
      burn.push({ at: [bowl.x, bowl.y, bowl.z], r: 1.15, high: 4.6, lag: seed * 0.7 });
      f.lamp(0.3, h + 2, 0, 24, 2.4, 0);
      tie = f.where(0, h * 0.86, 0);
      f.cloth(V(-0.3, h * 0.62, 0.45), V(-0.3, h * 0.6, -0.4), 2.6, 'faded', seed, 0.6);
    } else {
      // A mast, and the ring of an aerial that no longer hears anything.
      const h = 12 + 1.5 * r();
      f.truss(V(0, -1.5, 0), V(0, h, 0), 0.95, 0.09, 'iron');
      const up = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), HALF - 0.12);
      f.at(0, h + 1.2, 0, up, () => {
        f.dyed(CHROME[1], () => f.hoop(2.5, 0.16, 0, 'copper', 0.5, TAU * 0.86, 40));
        f.hoop(1.1, 0.08, 0, 'burnt', 0, TAU, 24);
        for (const a of [0.7, 2.3, 4.1])
          f.bar(V(Math.cos(a) * 2.5, 0, Math.sin(a) * 2.5), V(0, 0, 0), 0.06, 'iron');
      });
      f.at(0, 0, -0.5, 0, () => lamp(f, h * 0.55));
      tie = f.where(0, h * 0.8, 0);
      f.cloth(V(0, h * 0.95, 0.5), V(0, h * 0.95, -1.6), 4.6, 'wine', seed, 0.8, { loose: 1 });
    }
  });
  return tie;
}

/** The well: a ship's fuel tank on its own landing legs, dew-cloths round it, a trough under it. */
function tank(f: TownForge) {
  const _r = chance(77);
  const tip = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.05, 0, -0.075));
  f.at(0, 0, 0, tip, () => {
    f.dyed(CHROME[0], () =>
      f.turned(
        [
          [0.02, 9],
          [2.4, 9.3],
          [4.3, 10.5],
          [5.1, 12.4],
          [5.1, 12.4],
          [5.1, 19.6],
          [5.1, 19.6],
          [4.4, 21.6],
          [2.6, 22.9],
          [0.02, 23.3],
        ],
        [0, 0, 0],
        'copper',
        { seg: 40, plate: 2.6 },
      ),
    );
    f.dyed(PAINT[3], () =>
      f.turned(
        [
          [5.17, 16.4],
          [5.17, 18.3],
        ],
        [0, 0, 0],
        'copper',
        { seg: 40, plate: 2.6 },
      ),
    );
    for (const y of [12.4, 15.9, 19.6]) f.hoop(5.16, 0.16, y, 'burnt', 0, TAU, 44);
    f.shaft([0.9, 0.7, 1.4], [0, 23.1, 0], 'iron', { seg: 14 });
    // What was plumbing; a ladder; a patch or two.
    f.pipe(
      [
        [5.3, 20.6, 0.6],
        [6.2, 18, 0.9],
        [5.7, 11, 0.8],
        [3.4, 8.2, 0.4],
        [1.2, 6.4, 0],
      ],
      0.26,
      'burnt',
      8,
    );
    for (const s of [-0.45, 0.45]) f.bar(V(-5.35, 0.2, s), V(-5.35, 21, s), 0.07, 'iron');
    for (let y = 0.8; y < 21; y += 0.85)
      f.bar(V(-5.35, y, -0.45), V(-5.35, y, 0.45), 0.055, 'iron');
    f.at(0, 0, 0, 2.2, () =>
      f.dyed(RUST[0], () => f.box([0.2, 2.4, 2], [5.05, 13.4, 0], 'copper', { plate: 1.3 })),
    );
    f.round(
      4,
      (i) => {
        f.bar(V(4.2, 11.4, 0), V(8.6, i === 2 ? 1.1 : 0, 0), 0.44, 'burnt', 8);
        f.bar(V(2.6, 9.3, 0), V(7.2, 3.6, 0), 0.2, 'iron', 6);
        f.dyed(RUST[1], () =>
          f.shaft([1.7, 1.2, 0.5], [8.7, -0.25, 0], 'copper', { seg: 18, plate: 1.4 }),
        );
      },
      0.55,
    );
  });
  // The spout, one lamp over it, and the trough: half a pipe with the evening in it.
  f.shaft([0.36, 0.5, 1], [1.2, 5.5, 0], 'iron', { seg: 12 });
  f.at(1.4, 0, 0.4, 0.35, () => {
    f.box([2.3, 1.1, 6.4], [0, 0, 0], 'burnt', { plate: 1.6 });
    f.dyed('#8fa6a2', () => f.box([1.9, 0.06, 6], [0, 1.09, 0], 'copper', { plate: 40 }));
    for (const s of [-1, 1]) f.box([0.24, 0.35, 6.6], [s * 1.12, 0.95, 0], 'iron');
  });
  f.add(new THREE.SphereGeometry(0.32, 10, 8).translate(2.6, 7.2, 0.4), 'neon');
  f.bar(V(2.6, 7.4, 0.4), V(2.6, 9.6, 0.4), 0.05, 'iron');
  f.lamp(2.6, 7, 0.4, 17, 2, 6);
  // Cloths on lines that catch the dew before sunrise.
  for (const [i, [x, z]] of (
    [
      [-12, -7],
      [-15, 1],
      [11, -10],
    ] as const
  ).entries()) {
    const [a, b] = [V(x - 1, 8.4, z - 3.4), V(x + 1, 8.8, z + 3.4)];
    for (const p of [a, b]) f.bar(V(p.x, -1.5, p.z), V(p.x, p.y + 0.5, p.z), 0.13, 'iron');
    f.cloth(a, b, 6.4, (['linen', 'burgundy', 'faded'] as const)[i], i + 3, 0.35, {
      sag: 0.3,
      woven: i === 1,
    });
  }
  f.sail(
    [V(8.8, 6.6, 4.4), V(8.6, 6.4, -4.4), V(15, 4.6, -3.4), V(15.2, 4.9, 3.6)],
    0.9,
    'burgundy',
    { torn: 0.2 },
  );
  for (const z of [-3.4, 3.6]) f.bar(V(15.1, -1, z), V(15.1, 5, z), 0.13, 'iron');
  crate(f, 11.5, -1.2, 1.3, 0.4);
  barrel(f, 12.8, 1.4);
  barrel(f, 7, -5.6);
}

/** The bell: an engine on its side, half drowned in sand. Somebody lives in its mouth. */
function bell(
  f: TownForge,
  smoke: Smoke[],
  burn: MarsFire[],
  floor: (x: number, z: number) => number,
) {
  const lie = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), -HALF + 0.13);
  const side: [number, number][] = Array.from({ length: 15 }, (_, i) => {
    const u = i / 14;
    return [2.3 + 7.4 * u ** 0.62, 2 + u * 15.5];
  });
  f.at(-9, 4.9, 0, lie, () => {
    f.dyed(RUST[3], () => f.turned(side, [0, 0, 0], 'copper', { seg: 48, plate: 2.6 }));
    // Its inside, seen from the mouth.
    f.dyed('#4b3226', () =>
      f.turned(
        [...side].reverse().map(([k, y]) => [k - 0.22, y]),
        [0, 0, 0],
        'copper',
        { seg: 48, plate: 2.6 },
      ),
    );
    for (let i = 1; i < 15; i += 2)
      f.hoop(side[i][0] + 0.12, 0.2, side[i][1], i % 4 === 1 ? 'burnt' : 'iron', 0, TAU, 48);
    f.dyed(CHROME[1], () => f.hoop(9.75, 0.34, 17.5, 'copper', 0, TAU, 56));
    // The chamber and its pumps behind.
    f.dyed(CHROME[2], () =>
      f.turned(
        [
          [0.02, -5.4],
          [2.9, -5],
          [3.4, -3.4],
          [3.2, -0.6],
          [2.3, 1],
          [2.3, 2.1],
        ],
        [0, 0, 0],
        'copper',
        { seg: 32, plate: 1.8 },
      ),
    );
    f.round(
      3,
      () =>
        f.pipe(
          [
            [3.2, -4, 0],
            [5, -2.6, 0.4],
            [4.7, 1.4, 0.6],
            [4.6, 5.2, 0],
          ],
          0.4,
          'burnt',
          8,
        ),
      0.3,
    );
    f.dyed('#1d120d', () =>
      f.add(new THREE.CircleGeometry(5.9, 36).rotateX(-HALF).translate(0, 5.6, 0), 'copper'),
    );
  });
  // At home: a floor, a hanging, a bed, a stove, a lamp in the deep of it.
  f.box([9, 0.3, 9], [3.2, -0.05, 0], 'burnt', { plate: 1.2 });
  f.cloth(V(2.2, 10.9, -4.9), V(2.2, 11.2, 4.9), 3.4, 'burgundy', 8, 0.35, {
    woven: true,
    loose: 0.5,
  });
  f.cloth(V(5.6, 0.36, -4.2), V(5.6, 0.36, -4.2).add(V(0, 0, 0.1)), 0.1, 'linen', 2);
  f.box([4, 0.7, 1.9], [1, 0.3, -4], 'burnt', { plate: 1 });
  f.dyed('#80664a', () => f.box([3.8, 0.4, 1.8], [1, 1, -4], 'copper', { plate: 9 }));
  f.shaft([0.62, 0.55, 1.5], [2.2, 0.3, 3.6], 'iron', { seg: 14 });
  f.box([0.2, 0.6, 0.6], [2.75, 0.75, 3.6], 'window');
  f.pipe(
    [
      [2.2, 1.7, 3.6],
      [2.2, 8, 4.2],
      [2.6, 13.4, 5.2],
      [2.6, 17, 5.2],
    ],
    0.26,
    'iron',
    8,
  );
  smoke.push({ at: f.where(2.6, 17.2, 5.2), wide: 0.9, high: 24 });
  f.lamp(3.4, 1.4, 3.4, 12, 1.6, 3.4);
  f.add(new THREE.SphereGeometry(0.34, 10, 8).translate(1.4, 6.6, 0), 'neon');
  f.bar(V(1.4, 6.8, 0), V(1.4, 12.4, 0), 0.05, 'iron');
  f.lamp(1.4, 6.3, 0, 19, 2.3, 7);
  // The fire before the door, stones and a pot round it, and a seat for whoever comes by.
  const hearth = f.where(14.5, 0, 0.6);
  const up = floor(hearth.x, hearth.z) - hearth.y;
  hearth.y += up + 0.25;
  burn.push({ at: [hearth.x, hearth.y, hearth.z], r: 1.5, high: 5.4, lag: 2 });
  f.at(14.5, up, 0.6, 0, () => {
    f.lamp(0, 1.6, 0, 30, 3, 0);
    f.round(9, (i) =>
      f.box([0.7, 0.55, 0.8], [1.75, -0.1, 0], i % 3 ? 'burnt' : 'iron', { taper: 0.7 }),
    );
    f.at(2.2, 0, 4.2, 1.1, () => f.box([4.4, 0.75, 1.1], [0, 0, 0], 'burnt', { plate: 1.3 }));
  });
  for (const [x, z] of [
    [8.8, 5.4],
    [10, 6.4],
    [9.4, -6.6],
  ])
    barrel(f, x, z);
  crate(f, 11, -5.2, 1.5, 0.7);
}

/** The ribs: a hull's frames over the road, cloth stretched between them where its skin has gone. */
function ribs(f: TownForge, floor: (x: number, z: number) => number, feet: Foot[]) {
  const r = chance(412);
  const { from, to } = STOPS.ribs;
  const n = RIBS;
  const step = (to - from) / (n - 1);
  const low = 3.4;
  const base = (i: number) => floor(from + i * step, swing(from + i * step)) - low;
  // Which frames have lost an arm: the wind took the north side first.
  const span: [number, number][] = [
    [-0.05, 1.25],
    [-0.05, 3.2],
    [-0.05, 3.2],
    [-0.05, 2.5],
    [-0.05, 3.2],
    [0.05, 3.2],
    [-0.05, 3.2],
    [-0.05, 3.2],
    [-0.05, 3.2],
  ];
  const over = (i: number, a: number, k = RIB_WIDE) =>
    V(from + i * step, base(i) + Math.sin(a) * k * 1.06, swing(from + i * step) + Math.cos(a) * k);
  for (let i = 0; i < n; i++) {
    const x = from + i * step;
    feet.push({ x, z: swing(x), r: 22 });
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, (r() - 0.5) * 0.09));
    f.at(x, base(i), swing(x), q, () => frame(f, RIB_WIDE, span[i][0], span[i][1], r));
  }
  // Long stringers still hold some of them together.
  for (const [a, i0, i1] of [
    [0.62, 0, 8],
    [1.2, 0, 8],
    [1.57, 1, 8],
    [2.05, 1, 8],
    [2.6, 4, 8],
    [0.25, 3, 8],
  ] as const)
    for (let i = i0; i < i1; i++)
      f.bar(over(i, a, RIB_WIDE + 0.55), over(i + 1, a, RIB_WIDE + 0.55), 0.2, 'burnt', 5);
  // What is left of its skin.
  for (const [i, a0, a1, c] of [
    [1, 0.1, 0.66, RUST[1]],
    [2, 0.1, 0.92, CHROME[1]],
    [5, 0.12, 0.6, RUST[2]],
    [6, 0.1, 1.16, CHROME[0]],
    [7, 0.1, 0.9, PAINT[3]],
    [6, 2.2, 3.05, RUST[4]],
    [7, 2.42, 3.05, CHROME[1]],
    [4, 2.62, 3.05, RUST[0]],
  ] as const)
    f.at(from + i * step, (base(i) + base(i + 1)) / 2, swing(from + i * step), 0, () =>
      skin(f, RIB_WIDE, step, a0, a1, c),
    );
  // Shade over the road: burgundy sails, tied frame to frame, some of them let go at a corner.
  for (const [i, a0, a1, dye] of [
    [1, 1.02, 1.62, 'burgundy'],
    [2, 1.5, 2.12, 'faded'],
    [4, 1.18, 1.86, 'burgundy'],
    [5, 1.62, 2.3, 'wine'],
    [7, 1.14, 1.84, 'burgundy'],
  ] as const)
    f.sail(
      [
        over(i, a0, RIB_WIDE - 2.4),
        over(i, a1, RIB_WIDE - 2.4),
        over(i + 1, a1, RIB_WIDE - 2.4),
        over(i + 1, a0, RIB_WIDE - 2.4),
      ],
      1.5,
      dye,
      { torn: 0.35 },
    );
  for (const [i, a] of [
    [3, 1.02],
    [6, 1.35],
    [8, 0.9],
    [8, 2.25],
    [1, 2.4],
  ] as const) {
    const p = over(i, a, RIB_WIDE - 2.3);
    f.cloth(
      V(p.x, p.y, p.z - 0.9),
      V(p.x, p.y, p.z + 0.9),
      5.2,
      i % 2 ? 'burgundy' : 'faded',
      i + a,
      0.75,
      { loose: 1 },
    );
  }
  for (const a of [0.55, 2.62])
    for (let i = a > 1 ? 1 : 0; i < n - 1; i++) {
      const [p, q] = [over(i, a, RIB_WIDE - 2.3), over(i + 1, a, RIB_WIDE - 2.3)];
      bulbs(f, [p.x, p.y, p.z], [q.x, q.y, q.z], 0.9);
    }
}

/** Plates and pipes the sand has nearly closed over. */
function litter(f: TownForge, floor: (x: number, z: number) => number, feet: Foot[]) {
  const r = chance(31);
  for (let i = 0; i < 46; i++) {
    const x = TRAIL.from + 20 + r() * (-200 - TRAIL.from);
    const off = (r() < 0.5 ? -1 : 1) * (6 + 24 * r() ** 1.6);
    const z = swing(x) + off;
    const q = new THREE.Quaternion().setFromEuler(
      new THREE.Euler((r() - 0.5) * 0.45, r() * TAU, 0.25 + 0.3 * r()),
    );
    const s = 0.6 + 1.5 * r();
    feet.push({ x, z, r: 4 });
    f.at(x, floor(x, z) - 0.42 * s, z, q, () => {
      const k = r();
      f.dyed(r() < 0.4 ? pick(r, CHROME) : pick(r, RUST), () => {
        if (k < 0.5) f.box([1.7 * s, 0.09, 1.2 * s], [0, 0.3 * s, 0], 'copper', { plate: 0.9 });
        else if (k < 0.75)
          f.shaft([0.3 * s, 0.3 * s, 2.4 * s], [0, -0.5, 0], 'copper', { seg: 10, plate: 1.4 });
        else f.hoop(1.1 * s, 0.12, 0.5 * s, 'copper', 0, TAU * 0.7, 20);
      });
    });
  }
}

/** How far off (0 near, 1 far) the dunes under a foot have lain down. */
const GONE = `smoothstep(${SINK[0].toFixed(1)}, ${SINK[1].toFixed(1)}, distance((modelMatrix * vec4(aSink.x, 0.0, aSink.y, 1.0)).xz, cameraPosition.xz)) * aSink.z`;

/** Everything in `g` goes down with the dunes: each point with the foot it stands on. */
function sinking(g: THREE.Group, feet: Foot[], sinks: (x: number, z: number) => number) {
  const deep = feet.map((f) => sinks(f.x, f.z));
  const low = (x: number, z: number): [number, number, number] => {
    let [best, k] = [-1, 0];
    feet.forEach((f, i) => {
      const near = 1 - Math.hypot(x - f.x, z - f.z) / f.r;
      if (near > k) [best, k] = [i, near];
    });
    if (best < 0) return [x, z, sinks(x, z)];
    const f = feet[best];
    const own = Math.min(1, k * 2);
    return own >= 1
      ? [f.x, f.z, deep[best]]
      : [x + (f.x - x) * own, z + (f.z - z) * own, sinks(x, z) * (1 - own) + deep[best] * own];
  };
  g.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || o.name === 'trail-wire') return;
    const geo = o.geometry as THREE.BufferGeometry;
    if (!geo.attributes.aSink) {
      const each = geo.attributes.aAt?.itemSize === 4 ? geo.attributes.aAt : null;
      const p = each ?? geo.attributes.position;
      const a = new Float32Array(p.count * 3);
      for (let i = 0; i < p.count; i++) a.set(low(p.getX(i), p.getZ(i)), i * 3);
      geo.setAttribute(
        'aSink',
        each ? new THREE.InstancedBufferAttribute(a, 3) : new THREE.BufferAttribute(a, 3),
      );
    }
    const mat = o.material as THREE.Material;
    if (mat instanceof THREE.ShaderMaterial) {
      mat.vertexShader = `attribute vec3 aSink;\n${mat.vertexShader
        .replace(
          'modelMatrix * vec4(position, 1.0)',
          `modelMatrix * vec4(position - vec3(0.0, ${GONE}, 0.0), 1.0)`,
        )
        .replace(
          'modelMatrix * vec4(p, 1.0)',
          `modelMatrix * vec4(p - vec3(0.0, ${GONE}, 0.0), 1.0)`,
        )
        .replace(
          'modelMatrix * vec4(aAt.xyz, 1.0)',
          `modelMatrix * vec4(aAt.xyz - vec3(0.0, ${GONE}, 0.0), 1.0)`,
        )
        .replace(
          'modelViewMatrix * vec4(aAt.xyz, 1.0)',
          `modelViewMatrix * vec4(aAt.xyz - vec3(0.0, ${GONE}, 0.0), 1.0)`,
        )}`;
    } else {
      const own = mat.onBeforeCompile;
      const key = mat.customProgramCacheKey();
      mat.onBeforeCompile = (s, r) => {
        own.call(mat, s, r);
        s.vertexShader = s.vertexShader
          .replace('#include <common>', '#include <common>\nattribute vec3 aSink;')
          .replace(
            '#include <project_vertex>',
            `transformed.y -= ${GONE};\n#include <project_vertex>`,
          );
      };
      mat.customProgramCacheKey = () => `${key}-sinks`;
    }
    o.frustumCulled = false;
  });
}

/** `cast`: it throws real shadows too, close to you. */
export function rebelTrail(ground: TrailGround, cast = true): TrailView {
  const floor = (x: number, z: number) => ground.floor(...inTown(T, x, z));
  const sinks = (x: number, z: number) => ground.sinks(...inTown(T, x, z));
  const f = new TownForge(
    { sand: '#cfc6b8', copper: '#9c5a34', burnt: '#5d3a28', iron: '#2c1d15' },
    { neon: [LAMP, 1.7], window: ['#f09a3e', 1.05], deep: ['#6a3010', 0.75] },
  );
  const smoke: Smoke[] = [];
  const feet: Foot[] = [];
  const burn: MarsFire[] = [];
  const place = (x: number, off: number) => {
    const a = bendAt(x);
    return [x - Math.sin(a) * off, swing(x) + Math.cos(a) * off] as const;
  };
  let last: THREE.Vector3 | null = null;
  MARKS.forEach(({ x, off, kind }, i) => {
    const [px, pz] = place(x, off);
    feet.push({ x: px, z: pz, r: 9 });
    let tie = V(0, 0, 0);
    f.at(px, floor(px, pz), pz, -bendAt(x), () => {
      tie = mark(f, kind, i + 1, burn);
    });
    if (last && tie.x - last.x < 60)
      f.cable([last.x, last.y, last.z], [tie.x, tie.y, tie.z], 2.4, 0.045);
    last = tie;
  });
  const { tank: tk, bell: bl } = STOPS;
  const [tx, tz] = place(tk.x, tk.off);
  feet.push({ x: tx, z: tz, r: 40 });
  f.at(tx, floor(tx, tz) - 0.2, tz, -0.5, () => tank(f));
  const [bx, bz] = place(bl.x, bl.off);
  feet.push({ x: bx, z: bz, r: 40 });
  // Its mouth looks back down the road, so whoever comes sees the light in it.
  f.at(bx, floor(bx, bz) - 0.3, bz, Math.PI - 0.75, () => bell(f, smoke, burn, floor));
  ribs(f, floor, feet);
  litter(f, floor, feet);

  const group = new THREE.Group();
  const sun = V(...MARS_LIGHT).applyAxisAngle(V(0, 1, 0), -T.yaw);
  const works = f.finish(sun, [], f.spills, sheetSkin('trail', '1.0, 0.45, 0.13'));
  works.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    o.castShadow = o.receiveShadow = !o.userData.light;
    const m = o.material as THREE.Material;
    if (!m.userData.air) inAir(m, { key: 'trail-light' });
  });
  const cloth = clothOf(f);
  const shade = new ShadeMap(
    { from: TRAIL.from - 60, to: TRAIL.gate + 6, half: 44, middle: swing },
    4096,
    320,
    floor,
  );
  works.add(cloth);
  works.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || !o.castShadow) return;
    const { position } = o.geometry.attributes;
    shade.cast(position.array, o.geometry.index?.array ?? null, [sun.x, sun.y, sun.z]);
    o.castShadow = cast;
  });
  shade.soften();
  const bed = trailBed(floor, sinks, shade);
  const lights = f.spills
    .map((s) => ({ s, up: s.at.y - floor(s.at.x, s.at.z) }))
    .filter(({ up }) => up < 11)
    .map(({ s, up }) => ({
      x: s.at.x,
      z: s.at.z,
      r: s.reach * 0.95,
      power: (0.36 * s.power) / (1 + up * 0.12),
    }));
  group.add(
    works,
    bed.mesh,
    pools(lights, floor, '#ff8a34'),
    halos(f.spills, AIR.uAirT, LAMP),
    smokes(smoke, '#5a4038', '#8a5a3c', 0.3),
    fires(burn),
  );
  sinking(group, feet, sinks);
  group.position.set(T.x, 0, T.z);
  group.rotation.y = T.yaw;
  beating(group, (t) => townBeat('rebel', t));
  const weeds = wireWeeds(ground.floor);
  const all = new THREE.Group();
  all.add(group, weeds.mesh);
  return {
    group: all,
    shadeNear: (x, y, z, half) => bed.real.value.set(x, y, z, half),
    update(t, you) {
      (group.userData.tick as (t: number) => void)(t);
      weeds.update(t, you);
    },
    dispose: () => bed.shade.dispose(),
  };
}
