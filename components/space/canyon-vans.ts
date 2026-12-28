/**
 * Old trucks, vans and caravans people live in and sell from (docs/specs/drive-canyon-race.md, "The
 * start" and "Where people live"). Asked 2026-12-28: "Old trucks and Vans as the shacks or tea
 * shacks", "Vintage feel": rounded bodies in two faded paints, round headlights, worn chrome, a hatch
 * in the side with a flap and a counter. Our own shapes, no maker's badge. Each stands along z, its
 * nose toward +z, and sells toward -x.
 */

import * as THREE from 'three';
import type { CampForge } from './canyon-camp';
import { stairs, V, words } from './canyon-mine';
import { chance } from './mars-land';
import { barrel, crate } from './town-kit';

const HALF = Math.PI / 2;
const TAU = Math.PI * 2;
export const VANS = ['van', 'truck', 'caravan'] as const;
export type VanKind = (typeof VANS)[number];

/** Two paints each, years in the sun: below the belt and above it. */
const COATS: [string, string][] = [
  ['#7f8f7c', '#d3c19a'],
  ['#a5482f', '#cfb990'],
  ['#c3923f', '#e0cfa6'],
  ['#5f7c84', '#cdbd98'],
  ['#8a5136', '#b9a57f'],
];
const CHROME = '#b9ab92';

/** One cut across a body: where along it, half how wide, its bottom and its top. */
type Rib = [z: number, half: number, low: number, high: number];

/** A body drawn over its ribs, with rounded edges all along. Only what lies between `from` and `to`
 * in height is made, so a body can wear two paints. */
export function shellOver(
  ribs: Rib[],
  from: number,
  to: number,
  round = 0.42,
): THREE.BufferGeometry {
  const around = 36;
  const [at, uv, index]: [number[], number[], number[]] = [[], [], []];
  const bend = (v: number) => Math.sign(v) * Math.abs(v) ** round;
  for (const [z, half, low, high] of ribs)
    for (let i = 0; i <= around; i++) {
      const a = (i / around) * TAU;
      const y = (low + high) / 2 + ((high - low) / 2) * bend(Math.sin(a));
      at.push(half * bend(Math.cos(a)), Math.min(to, Math.max(from, y)), z);
      uv.push(z / 3, (i / around) * 5);
    }
  const row = around + 1;
  for (let j = 0; j < ribs.length - 1; j++)
    for (let i = 0; i < around; i++) {
      const a = j * row + i;
      index.push(a, a + 1, a + row, a + 1, a + row + 1, a + row);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** Turns what stands up so that it looks along the way. */
const AHEAD = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), HALF);
const SIDE = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), HALF);

const chrome = (f: CampForge, build: () => void) => f.dyed(CHROME, build);

/** A wheel standing at (x, z) with its chrome cap; or bricks, where somebody has sold it. */
function wheel(f: CampForge, x: number, z: number, r: number, gone: boolean) {
  if (gone) {
    for (let i = 0; i < 3; i++)
      f.box([0.9, 0.42, 1.3 - 0.2 * i], [x * 0.9, i * 0.42 - 0.2, z], 'burnt');
    return;
  }
  f.at(x, r * 0.86, z, SIDE, () => {
    f.shaft([r, r, 0.62], [0, -0.31, 0], 'iron', { seg: 22 });
    f.hoop(r * 0.86, r * 0.17, 0, 'iron', 0, TAU, 22);
    chrome(f, () => f.shaft([r * 0.42, r * 0.3, 0.86], [0, -0.43, 0], 'sand', { seg: 14 }));
  });
}

/** A round headlight looking ahead, lit or blind, in its chrome ring. */
function eye(f: CampForge, x: number, y: number, z: number, r: number, lit: boolean) {
  f.at(x, y, z, AHEAD, () => {
    f.shaft([r, r, 0.3], [0, -0.12, 0], lit ? 'window' : 'iron', { seg: 16 });
    chrome(f, () => f.hoop(r * 1.12, r * 0.2, 0.12, 'sand', 0, TAU, 18));
  });
  if (lit) f.lamp(x, y, z + 0.6, 12, 0.9, 3);
}

/** A bumper bent round the nose or the tail. */
const bumper = (f: CampForge, half: number, y: number, z: number, out: number) =>
  chrome(f, () =>
    f.pipe(
      [
        [-half, y, z - out],
        [-half * 0.86, y, z - out * 0.2],
        [0, y, z],
        [half * 0.86, y, z - out * 0.2],
        [half, y, z - out],
      ],
      0.2,
      'sand',
      7,
    ),
  );

/** The open hatch in its side: light inside, things on a shelf, a counter, and the flap held up. */
function hatch(
  f: CampForge,
  x: number,
  y: number,
  z: number,
  wide: number,
  high: number,
  seed: number,
) {
  const c = chance(seed);
  f.box([0.3, high, wide], [x + 0.02, y, z], 'window');
  for (const k of [-1, 1])
    f.box([0.42, high + 0.3, 0.2], [x - 0.02, y - 0.1, z + (k * wide) / 2], 'burnt');
  f.box([0.44, 0.12, wide], [x - 0.02, y + high * 0.56, z], 'burnt');
  const n = Math.round(wide * 1.6);
  for (let i = 0; i < n; i++)
    for (const [up, k] of [
      [0, 1],
      [high * 0.56 + 0.12, 0.7],
    ]) {
      if (c() < 0.25) continue;
      const s = (0.17 + 0.12 * c()) * k;
      f.dyed(['#7a4a2c', '#5a6a58', '#b5803c', '#3d2a20'][Math.floor(c() * 4)], () =>
        f.shaft(
          [s, s * 0.7, s * 3.2],
          [x - 0.26, y + up, z + ((i + 0.5) / n - 0.5) * wide * 0.92],
          'copper',
          {
            seg: 8,
          },
        ),
      );
    }
  f.box([1.3, 0.16, wide + 0.5], [x - 0.6, y - 0.16, z], 'sand', { plate: 1.2 });
  f.at(x - 0.1, y + high + 0.1, z, new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), -0.3), () =>
    f.box([2.3, 0.12, wide + 0.3], [-1.15, 0, 0], 'burnt', { plate: 1.4 }),
  );
  for (const k of [-1, 1])
    f.bar(
      V(x - 0.1, y + 0.5, z + k * wide * 0.52),
      V(x - 2, y + high + 0.6, z + k * wide * 0.52),
      0.07,
      'iron',
    );
  // Bulbs along the flap.
  for (let i = 0; i < 5; i++)
    f.shaft([0.12, 0.2, 0.3], [x - 2, y + high + 0.1, z + (i / 4 - 0.5) * wide], 'neon', {
      seg: 7,
    });
  f.lamp(x - 1.6, y + high * 0.5, z, 20, 2, 4);
}

/** Curtained windows along its other panes, some with light behind. */
function panes(
  f: CampForge,
  x: number,
  y: number,
  high: number,
  spots: [number, number][],
  seed: number,
) {
  const c = chance(seed + 77);
  for (const [z, w] of spots) {
    f.box([0.14, high, w], [x, y, z], c() < 0.6 ? 'window' : 'iron');
    chrome(f, () => {
      for (const u of [-0.06, high]) f.box([0.2, 0.1, w + 0.16], [x, y + u, z], 'sand');
    });
    f.dyed('#a4553a', () => f.box([0.18, high * 0.4, w * 0.9], [x, y + high * 0.6, z], 'copper'));
  }
}

/** What has gathered on a roof: a rack with bundles, a stovepipe, a bent aerial. */
function roofLoad(f: CampForge, y: number, z0: number, z1: number, seed: number) {
  const c = chance(seed + 31);
  for (const k of [-1, 1]) f.bar(V(k * 1.5, y + 0.3, z0), V(k * 1.5, y + 0.3, z1), 0.1, 'iron');
  const n = Math.max(2, Math.round((z1 - z0) / 1.5));
  for (let i = 0; i <= n; i++) {
    const z = z0 + ((z1 - z0) * i) / n;
    f.bar(V(-1.5, y + 0.3, z), V(1.5, y + 0.3, z), 0.1, 'iron');
    if (i === n || c() < 0.3) continue;
    f.dyed(['#8a6a44', '#6d3a2a', '#77745a', '#a98a5c'][Math.floor(c() * 4)], () =>
      f.at((c() - 0.5) * 0.9, y + 0.35, z + 0.75, 0.3 * (c() - 0.5), () =>
        f.box([1.3 + c(), 0.6 + 0.7 * c(), 1.2], [0, 0, 0], 'copper', { taper: 0.85 }),
      ),
    );
  }
  f.pipe(
    [
      [0.9, y - 0.4, z0 - 0.5],
      [0.9, y + 1.7, z0 - 0.5],
      [0.7, y + 2.1, z0 - 0.6],
    ],
    0.2,
    'iron',
    8,
  );
  f.shaft([0.42, 0.16, 0.35], [0.7, y + 2.2, z0 - 0.6], 'iron', { seg: 9 });
}

function microbus(f: CampForge, [low, high]: [string, string], seed: number) {
  const ribs: Rib[] = [
    [-5.6, 0.3, 1.8, 3.4],
    [-5.5, 1.5, 1.1, 4.4],
    [-5.1, 2.1, 0.85, 5],
    [-4, 2.3, 0.8, 5.3],
    [0, 2.35, 0.8, 5.4],
    [3.4, 2.32, 0.8, 5.3],
    [4.4, 2.2, 0.85, 4.9],
    [5.1, 1.95, 0.95, 3.9],
    [5.5, 1.5, 1.1, 3.1],
    [5.65, 0.3, 1.5, 2.4],
  ];
  f.dyed(low, () => f.add(shellOver(ribs, 0, 2.95), 'copper'));
  f.dyed(high, () => f.add(shellOver(ribs, 2.95, 9), 'sand'));
  chrome(f, () => {
    for (const k of [-1, 1]) f.box([0.12, 0.13, 9], [k * 2.36, 2.9, -0.4], 'sand');
  });
  // Its face: two panes in the slope over the nose, wide eyes, a mouth of slats.
  for (const k of [-1, 1])
    f.at(k * 0.96, 3.25, 4.98, new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -0.52), () =>
      f.box([1.65, 1.35, 0.16], [0, 0, 0], 'iron'),
    );
  for (const k of [-1, 1]) eye(f, k * 1.25, 2.1, 5.42, 0.42, k > 0 || seed % 2 === 0);
  chrome(f, () => {
    for (const y of [1.3, 1.55, 1.8]) f.box([1.3, 0.09, 0.2], [0, y, 5.62], 'sand');
  });
  bumper(f, 2.3, 0.95, 5.95, 0.9);
  bumper(f, 2.3, 0.95, -5.5, -0.5);
  hatch(f, -2.32, 2.95, -1.4, 4.6, 1.75, seed);
  panes(f, -2.28, 3.2, 1.2, [[2.6, 1.7]], seed);
  panes(
    f,
    2.3,
    3.2,
    1.2,
    [-3.6, -1.6, 0.4, 2.4].map((z) => [z, 1.6]),
    seed,
  );
  roofLoad(f, 5.4, -3.6, 1.6, seed);
  for (const [x, z] of [
    [-2.1, 3.5],
    [2.1, 3.5],
    [-2.1, -3.7],
    [2.1, -3.7],
  ])
    wheel(f, x, z, 1, (seed + z + x) % 3 < 1);
}

function truck(f: CampForge, [low, high]: [string, string], seed: number) {
  // The cab, tall and round, and a long nose between two fat wings.
  const cab: Rib[] = [
    [0.9, 2, 1.1, 4.7],
    [1.2, 2.1, 1.1, 5],
    [2.6, 2.1, 1.1, 5.1],
    [3.3, 2, 1.1, 4.6],
    [3.8, 1.8, 1.1, 3.5],
  ];
  const nose: Rib[] = [
    [3.2, 1.35, 1.2, 3.5],
    [5, 1.2, 1.2, 3.35],
    [6, 1.02, 1.3, 3.1],
    [6.3, 0.75, 1.5, 2.8],
    [6.36, 0.1, 2, 2.3],
  ];
  f.dyed(low, () => {
    f.add(shellOver(cab, 0, 3.2), 'copper');
    f.add(shellOver(nose, 0, 9, 0.6), 'copper');
  });
  f.dyed(high, () => f.add(shellOver(cab, 3.2, 9), 'sand'));
  for (const k of [-1, 1]) {
    const wing: Rib[] = [
      [2.6, 0.2, 1, 1.3],
      [3, 0.5, 1, 1.7],
      [4.2, 0.6, 1.1, 2.5],
      [5.2, 0.6, 1.1, 2.5],
      [6, 0.5, 1, 1.9],
      [6.3, 0.15, 1, 1.4],
    ];
    f.dyed(low, () => f.at(k * 1.75, 0, 0, 0, () => f.add(shellOver(wing, 0, 9, 0.7), 'copper')));
    eye(f, k * 1.55, 2.75, 5.8, 0.42, k < 0);
    f.at(k * 0.9, 3.45, 3.72, new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -0.42), () =>
      f.box([1.45, 1.15, 0.14], [0, 0, 0], 'iron'),
    );
    f.box([0.12, 1.1, 1.3], [k * 2.08, 3.4, 2.1], 'iron');
    wheel(f, k * 1.85, 4.7, 1.05, seed % 4 === 1 && k > 0);
    wheel(f, k * 1.9, -3.4, 1.15, false);
  }
  chrome(f, () => {
    for (let i = -3; i <= 3; i++)
      f.box([0.11, 1.3, 0.2], [i * 0.2, 1.6, 6.3 - Math.abs(i) * 0.03], 'sand');
  });
  bumper(f, 2.2, 1, 6.8, 0.7);
  f.box([1.2, 0.5, 9], [0, 0.9, -1.2], 'iron');
  // The box on its back, boards and a round roof of tin.
  f.box([4.7, 4.3, 7], [0, 1.4, -3], 'burnt', { plate: 1.1 });
  const roof: Rib[] = [
    [-6.9, 2.7, 4.2, 6.7],
    [0.9, 2.7, 4.2, 6.7],
  ];
  f.dyed(high, () => f.add(shellOver(roof, 5.4, 9, 0.6), 'sand'));
  for (const z of [-6.5, -4.7, -1.3, 0.5]) f.box([4.9, 4.2, 0.22], [0, 1.4, z], 'iron');
  hatch(f, -2.4, 3, -3, 3.3, 1.8, seed);
  panes(f, 2.38, 3.2, 1.3, [[-3, 2]], seed);
  roofLoad(f, 6.6, -5.6, -1, seed);
}

function caravan(f: CampForge, [low, high]: [string, string], seed: number) {
  const ribs: Rib[] = [
    [-4.4, 0.4, 1.4, 2.2],
    [-4.2, 1.6, 1, 3.2],
    [-3.4, 2.1, 0.8, 4.4],
    [-2, 2.2, 0.8, 5.1],
    [0.4, 2.2, 0.8, 5.3],
    [2.2, 2.2, 0.8, 5],
    [3.4, 2.1, 0.8, 4.1],
    [4, 1.6, 1, 3],
    [4.15, 0.4, 1.4, 2.2],
  ];
  f.dyed(low, () => f.add(shellOver(ribs, 0, 2.6, 0.45), 'copper'));
  f.dyed(high, () => f.add(shellOver(ribs, 2.6, 9, 0.45), 'sand'));
  chrome(f, () => {
    for (const k of [-1, 1]) f.box([0.12, 0.13, 6], [k * 2.2, 2.55, -0.2], 'sand');
  });
  hatch(f, -2.18, 2.8, 0.6, 2.7, 1.6, seed);
  f.box([0.14, 3.1, 1.4], [-2.16, 1, -2.1], 'burnt', { plate: 1.6 });
  f.box([0.2, 0.7, 0.7], [-2.18, 3, -2.1], 'window');
  panes(
    f,
    2.18,
    3,
    1.1,
    [
      [-1, 1.7],
      [1.4, 1.5],
    ],
    seed,
  );
  for (const k of [-1, 1]) wheel(f, k * 2, -0.4, 0.95, false);
  // The bar it was pulled by, on a block.
  f.bar(V(-0.9, 1, 3.8), V(0, 0.95, 6.2), 0.16, 'iron');
  f.bar(V(0.9, 1, 3.8), V(0, 0.95, 6.2), 0.16, 'iron');
  f.box([0.8, 1.6, 0.8], [0, -0.8, 6], 'burnt');
  roofLoad(f, 5.2, -1.4, 1, seed);
}

/** An old vehicle somebody lives in or sells from. With a sign it is a shop. */
export function wagon(f: CampForge, kind: VanKind, seed: number, sign?: string, deck = !!sign) {
  const c = chance(seed * 7 + 1);
  const coat = COATS[seed % COATS.length];
  // A shop stands level on the slope, on a deck of planks.
  if (deck) {
    f.box([9.6, 0.5, 14.6], [-1.6, -0.75, 0.2], 'burnt', { plate: 1.2 });
    for (const x of [-5.6, -1.4])
      for (const z of [-6.4, 0, 6.6]) f.box([0.6, 10, 0.6], [x, -10.6, z], 'iron');
    for (const z of [-6.4, 0]) f.bar(V(-5.6, -8, z), V(-5.6, -1, z + 6.4), 0.24, 'iron');
    // Its steps go down along the way, not out into it.
    f.at(-5, 0, 7.4, Math.PI / 2, () => stairs(f, 0, -0.5, 0, 2.6, -4.6));
  }
  // Settled a little into the sand, on softer springs at one end.
  const sunk = new THREE.Quaternion().setFromEuler(
    new THREE.Euler(0.05 * (c() - 0.5), 0, 0.05 * (c() - 0.5)),
  );
  f.at(0, -0.25, 0, sunk, () => {
    if (kind === 'van') microbus(f, coat, seed);
    else if (kind === 'truck') truck(f, coat, seed);
    else caravan(f, coat, seed);
    if (sign) {
      const [y, z] = kind === 'truck' ? [7, -3] : [6.1, -0.8];
      const long = sign.length * 1.3 + 0.9;
      f.box([0.24, 1.9, long], [-1.6, y, z], 'iron', { plate: 3 });
      for (const k of [-1, 1])
        f.bar(V(0, y - 1.2, z + k), V(-1.5, y + 1.2, z + k * 1.6), 0.1, 'iron');
      f.at(0, 0, z, 0, () => words(f, sign, 1.35, -1.8, y + 0.3, 'neon'));
    }
  });
  // An awning tied from its roof to two sticks, pointed like the tents, and what stands under it.
  const [z0, z1] = kind === 'truck' ? [-6, 0] : [-3.4, 2.2];
  f.sail([V(-1.9, 5.2, z0), V(-1.9, 5.2, z1), V(-6.4, 4.1, (z0 + z1) / 2 - 1.4)], 0.5, 'beige', {
    fine: 0.45,
    torn: 0.2,
  });
  f.bar(V(-6.4, -2, (z0 + z1) / 2 - 1.4), V(-6.4, 4.3, (z0 + z1) / 2 - 1.4), 0.12, 'sand');
  for (let i = 0; i < 2; i++) {
    const z = z0 + 1.4 + i * 1.7;
    f.shaft([0.42, 0.36, 1.15], [-4.4, 0, z], 'burnt', { seg: 9 });
  }
  barrel(f, -3.4, z1 + 1.2, 0);
  crate(f, -3.2, z0 - 1, 1.1, 0.4, 0);
}
