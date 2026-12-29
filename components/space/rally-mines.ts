/**
 * The dark mines by the Mars Rally's track (docs/specs/drive-space.md, "Round 52: slopes and dark
 * mines"). Asked 2026-12-27: "more buildings that are like mining equipment … mining sort of dome
 * buildings … that are darker and cool from all the inspirations I gave you": a great ribbed dome
 * with rows of gold windows, a bucket wheel digging at a dune, a headframe over its shaft, drill
 * rigs, a village of small domes, and a dark hulk of towers against the low sun. Where each stands
 * is `MINES` in lib/art/space-rally-land.ts; each stands on y = 0 with its front along +x.
 */

import * as THREE from 'three';
import { MARS_LIGHT } from '@/lib/art/mars-light';
import { MARS_GROUND } from '@/lib/art/space';
import { MINES, type MineKind, rallyFloor } from '@/lib/art/space-rally-land';
import { CampForge } from './canyon-camp';
import { factory, oldPaint } from './canyon-commune';
import { copperSkin, Forge, halos, type Paint, UMBER } from './copper';
import { cup } from './flat-domes';
import { chance } from './mars-land';
import { later } from './slices';
import { coil } from './spring-works';
import { type Smoke, smokes } from './town-kit';

type Three = [number, number, number];
const TAU = Math.PI * 2;
const HALF = Math.PI / 2;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const leaning = (axis: 'x' | 'z', a: number) =>
  new THREE.Quaternion().setFromAxisAngle(axis === 'x' ? V(1, 0, 0) : V(0, 0, 1), a);

/* ── Parts ─────────────────────────────────────────────────── */

/** A row of gold windows round a wall `r` wide, some of them dark, from one angle to another. */
function windowRow(
  f: Forge,
  r: number,
  y: number,
  [w, h]: [number, number],
  seed: number,
  dark = 0.2,
) {
  const random = chance(seed);
  const n = Math.max(6, Math.round((TAU * r) / (w * 1.75)));
  f.round(n, () => {
    if (random() < dark) return;
    f.box([0.5, h, w], [r, y, 0], 'window');
  });
}

/** One belt of armour round a dome, from one height angle to the next, with a hard lower lip. */
function belt(f: Forge, r: number, squash: number, a0: number, a1: number, seg: number) {
  const run = Forge.curve(r, squash, a0, a1, 4);
  const [foot, top] = [run[0], run[run.length - 1]];
  f.turned(
    [
      [foot[0] * 0.95, foot[1]],
      [foot[0], foot[1]],
      [foot[0], foot[1]],
      ...run.slice(1),
      top,
      [top[0] * 0.94, top[1] + r * 0.004],
    ],
    [0, 0, 0],
    'copper',
    { seg, plate: r * 0.11 },
  );
}

/** A dark dome in belts of armour, light in the gaps between them and ribs over it all. */
export function mineDome(f: Forge, r: number, seed: number, squash = 0.72) {
  const seg = r > 50 ? 60 : r > 20 ? 34 : 24;
  const wall = r * 0.16;
  f.shaft([r * 1.12, r * 1.06, wall * 0.4], [0, -2, 0], 'iron', { seg });
  f.shaft([r * 1.02, r * 1, wall + 2], [0, -2, 0], 'burnt', { seg, plate: r * 0.1 });
  windowRow(f, r * 1.008, wall * 0.42, [r * 0.045 + 0.5, wall * 0.36], seed, 0.15);
  f.at(0, wall, 0, 0, () => {
    // The dark core the gaps look in on.
    f.turned(Forge.curve(r * 0.945, squash, 0, HALF, 8), [0, 0, 0], 'iron', {
      seg,
      plate: r * 0.2,
    });
    const cuts = [0, 0.32, 0.4, 0.74, 0.81, 1.16];
    for (let i = 0; i < cuts.length; i += 2) belt(f, r, squash, cuts[i], cuts[i + 1], seg);
    // Long rows of gold in the gaps.
    [0.36, 0.775].forEach((a, i) => {
      const y = Math.sin(a) * r * squash;
      windowRow(
        f,
        Math.cos(a) * r * 0.955,
        y - r * 0.018,
        [r * 0.05 + 0.5, r * 0.032],
        seed + i + 1,
        0.3,
      );
    });
    f.round(r > 50 ? 18 : 10, (i) =>
      f.rib(r * 1.015, r * (i % 3 ? 0.011 : 0.02), squash, 0, 0, i % 3 ? 'burnt' : 'iron', 1.2),
    );
    // The crown: a collar, a lit lantern and what the mine breathes and hears with.
    const top = r * squash * 0.93;
    f.shaft([r * 0.42, r * 0.36, r * 0.07], [0, top, 0], 'burnt', { seg: 26, plate: r * 0.1 });
    windowRow(f, r * 0.31, top + r * 0.085, [r * 0.04 + 0.3, r * 0.04], seed + 9, 0);
    f.shaft([r * 0.3, r * 0.26, r * 0.09], [0, top + r * 0.06, 0], 'iron', { seg: 22 });
    f.shaft([r * 0.33, r * 0.12, r * 0.05], [0, top + r * 0.15, 0], 'copper', { seg: 22 });
  });
}

/** A mast with a warning light on it. */
function mast(f: Forge, x: number, y: number, z: number, h: number, blink = 0) {
  f.bar(V(x, y, z), V(x, y + h, z), Math.max(0.35, h * 0.016), 'iron', 5);
  f.bar(V(x - h * 0.07, y + h * 0.72, z), V(x + h * 0.07, y + h * 0.72, z), 0.3, 'iron');
  f.lamp(x, y + h, z, h * 0.4, 0.5, 5, blink);
}

/** A banded chimney, wide at the foot, its mouth glowing. */
function stack(f: Forge, x: number, z: number, r: number, h: number) {
  f.at(x, 0, z, 0, () => {
    f.shaft([r, r * 0.62, h], [0, -2, 0], 'burnt', { seg: 16 });
    for (const u of [0.4, 0.62, 0.8, 0.96])
      f.hoop(r * (1 - 0.38 * u) * 1.05, r * 0.1, h * u - 2, 'copper', 0, TAU, 16);
    f.hoop(r * 0.52, r * 0.09, h - 1.9, 'deep', 0, TAU, 14);
    f.lamp(0, h, 0, r * 7, 0.9, r * 3, 3.4);
  });
}

/** A strut that carries a load: a ram in its sleeve with a spring coiled over it. */
function ram(f: Forge, a: Three, b: Three, r: number) {
  const [from, to] = [V(...a), V(...b)];
  const l = from.distanceTo(to);
  const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), to.clone().sub(from).normalize());
  f.at(a[0], a[1], a[2], q, () => {
    f.shaft([r, r, l * 0.5], [0, 0, 0], 'burnt', { seg: 10 });
    f.shaft([r * 0.55, r * 0.55, l], [0, 0, 0], 'sand', { seg: 8 });
    f.at(0, l * 0.5, 0, 0, () => coil(f, r * 1.05, l * 0.36, 5, r * 0.2, 'copper'));
    f.shaft([r * 1.4, r * 1.4, r * 0.7], [0, l * 0.86, 0], 'iron', { seg: 10 });
  });
}

/** A covered belt on legs, climbing from one place to another, lit along its side. */
function gallery(f: Forge, a: Three, b: Three, w: number, legs: number) {
  const [from, to] = [V(...a), V(...b)];
  const l = from.distanceTo(to);
  const dir = to.clone().sub(from).normalize();
  const flat = Math.atan2(-dir.z, dir.x);
  f.at(a[0], a[1], a[2], flat, () => {
    f.at(0, 0, 0, leaning('z', Math.asin(dir.y)), () => {
      f.box([l, w * 0.9, w], [l / 2, 0, 0], 'copper', { plate: w });
      f.box([l, w * 0.18, w * 1.2], [l / 2, w * 0.9, 0], 'burnt');
      const n = Math.round(l / (w * 1.5));
      for (let i = 1; i < n; i++)
        for (const s of [-1, 1])
          f.box([w * 0.5, w * 0.24, 0.3], [(i / n) * l, w * 0.45, s * w * 0.5], 'window');
    });
  });
  for (let i = 1; i <= legs; i++) {
    const p = from.clone().lerp(to, i / (legs + 0.6));
    for (const s of [-1, 1])
      f.bar(
        V(p.x, p.y, p.z),
        V(p.x - dir.z * s * w * 0.9, -2, p.z + dir.x * s * w * 0.9),
        w * 0.11,
        'iron',
      );
  }
}

/** A heap of what was dug up. */
function heap(f: Forge, x: number, z: number, r: number) {
  f.turned(
    [
      [r, -2],
      [r * 0.72, r * 0.2],
      [r * 0.3, r * 0.5],
      [0.01, r * 0.64],
    ],
    [x, 0, z],
    'sand',
    { seg: 14, plate: 40 },
  );
}

/* ── The mines ─────────────────────────────────────────────── */

/** The great dome: small domes leaning on it, rams all round its foot, a lit gate toward you. */
function greatDome(f: Forge) {
  const r = 66;
  mineDome(f, r, 11);
  f.round(14, (i) => {
    if (i === 0) return;
    ram(f, [r * 1.3, -2, 0], [r * 1.0, r * 0.32, 0], 2.3);
    if (i % 2) f.lamp(r * 1.2, 7, 0, 34, 1.1, 0);
  });
  // The gate: a deep hood over a tall lit mouth, and the road out of it.
  f.at(r * 0.86, -2, 0, 0, () => {
    f.box([26, 30, 34], [8, 0, 0], 'burnt', { taper: 0.86 });
    f.box([30, 4, 38], [9, 28, 0], 'copper', { taper: 0.92 });
    f.box([1, 19, 17], [20.6, 2, 0], 'window');
    for (const z of [-5.6, 0, 5.6]) f.box([1.6, 19, 1.1], [21, 2, z], 'iron');
    for (const s of [-1, 1]) f.box([14, 24, 5], [19, 0, s * 13], 'iron', { taper: 0.8 });
    f.lamp(34, 12, 0, 74, 2.6, 30);
  });
  f.at(-r * 0.7, 0, r * 0.98, 0.5, () => mineDome(f, 25, 21));
  f.at(r * 0.1, 0, -r * 1.24, 0, () => mineDome(f, 18, 31));
  stack(f, -r * 0.75, -r * 0.95, 6.5, 78);
  stack(f, -r * 1.02, -r * 0.7, 5, 62);
  // Pipes over its flank, from the stacks to the little dome.
  for (const k of [0, 1])
    f.pipe(
      [
        [-r * 0.75, 16 + k * 7, -r * 0.95],
        [-r * 1.12, 20 + k * 7, -r * 0.2],
        [-r * 1.05, 18 + k * 7, r * 0.5],
        [-r * 0.7, 10, r * 0.98],
      ],
      2,
      k ? 'sand' : 'copper',
      8,
    );
  const top = r * (0.16 + 0.72 * 0.93) + 9;
  mast(f, 5, top, 4, 40, 2.6);
  mast(f, -7, top, -3, 27);
  mast(f, 2, top, -9, 18);
}

/** The bucket wheel's middle, and how big it is; the digger's drawing leaves it out. */
export const BUCKETS = { at: [78, 25, 0] as Three, r: 21, deep: 7 };

/** The digger: a house on crawlers, a mast, a boom out to the wheel and a belt back to its heap. */
function digger(f: Forge) {
  for (const s of [-1, 1])
    for (const x of [-15, 13]) {
      f.box([24, 7, 8], [x, -2, s * 15], 'iron', { taper: 0.94 });
      for (let i = -2; i <= 2; i++)
        f.at(x + i * 4.6, 1.4, s * 19.2, leaning('x', HALF), () =>
          f.shaft([2, 2, 1.2], [0, -0.6, 0], 'sand', { seg: 10 }),
        );
    }
  f.shaft([17, 14, 6], [0, 4, 0], 'burnt', { seg: 24 });
  f.hoop(14.6, 0.35, 10.2, 'neon', 0, TAU, 28);
  f.box([42, 14, 24], [-6, 10, 0], 'copper', { taper: 0.93 });
  f.box([26, 8, 20], [-10, 24, 0], 'burnt', { taper: 0.9 });
  for (const s of [-1, 1])
    for (let i = -4; i <= 4; i++) f.box([2.6, 3, 0.4], [-6 + i * 4, 17, s * 11.9], 'window');
  const head: Three = [-2, 74, 0];
  for (const s of [-1, 1]) {
    f.truss(V(8, 24, s * 9), V(...head), 4, 0.8, 'copper');
    f.truss(V(-20, 30, s * 9), V(...head), 4, 0.8, 'burnt');
    // The boom, in two trusses that close on the wheel.
    f.truss(V(10, 20, s * 7), V(BUCKETS.at[0] + 2, BUCKETS.at[1], s * 6.5), 5, 0.9, 'copper');
    f.cable(head, [54, 27, s * 6], 1.5, 0.45);
    f.cable(head, [32, 25, s * 6], 1, 0.4);
    f.cable(head, [-64, 36, s * 5], 2, 0.45);
  }
  f.box([9, 7, 5], [64, 28, 11], 'burnt');
  f.box([0.5, 3.4, 4], [68.8, 30, 11], 'window');
  f.lamp(60, 34, 0, 46, 1.6, 16);
  f.lamp(BUCKETS.at[0], BUCKETS.at[1], 13, 30, 1.6, 12);
  // Behind: the counterweight, and the belt that throws what it dug on a heap.
  f.truss(V(-24, 28, 0), V(-66, 34, 0), 9, 1.1, 'burnt');
  f.box([16, 13, 17], [-64, 25, 0], 'iron', { taper: 0.9 });
  gallery(f, [-18, 24, 12], [-44, 36, 46], 5, 1);
  heap(f, -48, 52, 24);
  heap(f, -24, 64, 15);
  mast(f, -2, 74, 0, 15, 2.6);
}

/** The bucket wheel itself, standing in the x/y plane round its own middle. */
function bucketWheel(f: Forge) {
  const { r, deep } = BUCKETS;
  f.at(0, 0, 0, leaning('x', HALF), () => {
    for (const s of [-1, 1]) {
      f.hoop(r, r * 0.045, s * deep * 0.45, 'copper', 0, TAU, 40);
      f.hoop(r * 0.6, r * 0.025, s * deep * 0.45, 'sand', 0, TAU, 30);
      f.hoop(r * 0.9, r * 0.014, s * deep * 0.55, 'neon', 0, TAU, 40);
    }
    f.shaft([r * 0.2, r * 0.2, deep * 2], [0, -deep, 0], 'burnt', { seg: 18 });
  });
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU;
    const [x, y] = [Math.cos(a), Math.sin(a)];
    for (const s of [-1, 1])
      f.bar(
        V(x * r * 0.15, y * r * 0.15, s * deep * 0.45),
        V(x * r, y * r, s * deep * 0.45),
        r * 0.035,
        'burnt',
      );
    f.at(x * r * 1.02, y * r * 1.02, 0, leaning('z', a - HALF), () => {
      f.box([r * 0.3, r * 0.2, deep * 1.25], [0, 0, 0], 'copper', { taper: 1.18 });
      f.box([r * 0.07, r * 0.27, deep * 1.32], [r * 0.18, 0, 0], 'sand');
    });
  }
}

/** The headframe: leaning legs over a lit shaft, two wheels on top, belts down to the silos. */
function headframe(f: Forge) {
  const h = 104;
  for (const s of [-1, 1]) {
    f.truss(V(12, -2, s * 16), V(0, h, s * 6), 6, 1.1, 'copper');
    f.truss(V(-52, -2, s * 20), V(-2, h - 6, s * 6), 6, 1.1, 'burnt');
  }
  for (const u of [0.28, 0.52, 0.76])
    f.bar(V(12 - 12 * u, h * u, -16 + 10 * u), V(12 - 12 * u, h * u, 16 - 10 * u), 1.4, 'iron');
  f.box([24, 5, 24], [-2, h - 4, 0], 'burnt');
  f.box([26, 1, 26], [-2, h + 1, 0], 'iron');
  f.box([18, 12, 18], [-4, 47, 0], 'copper', { taper: 0.92 });
  for (const s of [-1, 1])
    for (const x of [-9, -4, 1]) f.box([2.8, 3.6, 0.4], [x, 52, s * 8.7], 'window');
  for (const s of [-1, 1])
    f.at(0, h + 13, s * 6, leaning('x', HALF), () => {
      f.hoop(11, 0.8, 0, 'sand', 0, TAU, 32);
      f.shaft([1.8, 1.8, 4], [0, -2, 0], 'iron', { seg: 10 });
      f.round(8, () => f.bar(V(1, 0, 0), V(11, 0, 0), 0.45, 'burnt'));
    });
  for (const s of [-1, 1]) {
    f.bar(V(-9, h + 2, s * 8.5), V(0, h + 13, s * 7), 1, 'iron');
    f.bar(V(9, h + 2, s * 8.5), V(0, h + 13, s * 7), 1, 'iron');
    f.cable([10.6, h + 13, s * 6], [9, 4, s * 5], 0, 0.35);
    f.cable([-10, h + 16, s * 6], [-62, 14, s * 6], 2, 0.35);
  }
  // The mouth of the shaft, light coming up out of it, and the winding house.
  f.shaft([15, 13, 7], [8, -2, 0], 'iron', { seg: 22 });
  f.hoop(11.6, 1.1, 5.3, 'deep', 0, TAU, 26);
  f.lamp(8, 12, 0, 60, 2.2, 26);
  f.at(-62, 0, 0, 0, () => mineDome(f, 20, 41));
  // Silos in a row, the belt climbing to them.
  for (const [i, z] of [-34, -52, -70].entries()) {
    f.shaft([8.4, 8.4, 44], [-8, -2, z], 'copper', { seg: 20 });
    f.turned(Forge.curve(8.6, 0.5, 0, HALF, 4), [-8, 42, z], 'burnt', { seg: 20 });
    for (const y of [10, 22, 34]) f.at(-8, 0, z, 0, () => f.hoop(8.7, 0.5, y, 'iron', 0, TAU, 20));
    f.box([0.5, 26, 1.1], [0.6, 8, z], i === 1 ? 'neon' : 'window');
    f.lamp(6, 20, z, 26, 0.9, 0);
  }
  gallery(f, [2, 48, -8], [-8, 47, -74], 6, 0);
  gallery(f, [6, 6, 60], [-3, 50, 9], 6, 2);
  heap(f, 10, 70, 22);
  heap(f, -16, 58, 14);
  mast(f, -8, h + 2, 0, 28, 2.6);
}

/** One drill rig: a tall narrowing tower over a hole full of light. */
function rig(f: Forge, h: number, seed: number) {
  for (const [x, z] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ])
    f.bar(V(x * 13, -2, z * 13), V(x * 2.6, h, z * 2.6), 1.5, 'copper');
  const n = 7;
  for (let i = 0; i < n; i++) {
    const w = (u: number) => 13 - 10.4 * u;
    const [a, b] = [i / n, (i + 1) / n];
    f.round(4, (k) => {
      const flip = (i + k) % 2 ? 1 : -1;
      f.bar(V(w(a), h * a, -w(a) * flip), V(w(b), h * b, w(b) * flip), 0.55, 'burnt');
      f.bar(V(w(b), h * b, -w(b)), V(w(b), h * b, w(b)), 0.55, 'iron');
    });
  }
  f.shaft([1.3, 1.3, h * 0.9], [0, -2, 0], 'sand', { seg: 8 });
  f.box([7, 9, 7], [0, h * 0.42, 0], 'burnt', { taper: 0.8 });
  f.at(0, h * 0.42 + 9, 0, 0, () => coil(f, 2.8, h * 0.2, 6, 0.5, 'copper'));
  f.shaft([7, 5.6, 4], [0, -2, 0], 'iron', { seg: 18 });
  f.hoop(4.8, 0.9, 2.4, 'deep', 0, TAU, 20);
  f.lamp(0, 7, 0, 46, 2, 20);
  f.box([6, 5, 6], [0, h - 1, 0], 'burnt');
  mast(f, 0, h + 4, 0, 13, seed);
}

function rigs(f: Forge) {
  f.at(6, 0, -24, 0.4, () => rig(f, 92, 2.6));
  f.at(-14, 0, 26, 0.1, () => rig(f, 70, 3.1));
  f.at(-36, 0, -8, 0, () => mineDome(f, 17, 51));
  for (const k of [0, 1])
    f.pipe(
      [
        [6, 2, -24 + k * 4],
        [-8, 5, -8 + k * 4],
        [-18, 5, 8 + k * 4],
        [-14, 2, 26],
      ],
      1.2,
      k ? 'copper' : 'sand',
      7,
    );
  f.cable([6, 84, -24], [-14, 64, 26], 9, 0.35);
  heap(f, 14, 14, 12);
}

/** The village: dark domes leaning on each other, a dish listening to the sky, stacks behind. */
function village(f: Forge) {
  f.at(0, 0, 0, 0, () => mineDome(f, 36, 61, 0.66));
  f.at(12, 0, 47, 0, () => mineDome(f, 21, 71));
  f.at(16, 0, -44, 0, () => mineDome(f, 24, 81, 0.62));
  f.at(-40, 0, 40, 0, () => mineDome(f, 18, 91));
  f.at(44, 0, 20, 0, () => mineDome(f, 12, 101));
  stack(f, -46, -10, 6, 74);
  stack(f, -52, 8, 5, 58);
  stack(f, -38, -28, 5, 64);
  // Tubes from dome to dome.
  for (const [a, b] of [
    [
      [30, 5, 10],
      [12, 5, 40],
    ],
    [
      [30, 5, -12],
      [18, 5, -36],
    ],
    [
      [-46, 12, -10],
      [-20, 16, -4],
    ],
  ] as [Three, Three][])
    f.pipe([a, [(a[0] + b[0]) / 2 + 4, a[1] + 5, (a[2] + b[2]) / 2], b], 2.4, 'copper', 8);
  // The dish: a dark bowl on a braced foot, tipped to the sky.
  f.at(-6, 0, -76, 0, () => {
    for (const k of [0, 1, 2, 3]) {
      const a = (k / 4) * TAU + 0.5;
      f.bar(V(Math.cos(a) * 13, -2, Math.sin(a) * 13), V(0, 27, 0), 1.3, 'burnt');
    }
    f.shaft([5, 4, 9], [0, 22, 0], 'iron', { seg: 14 });
    f.at(0, 33, 0, new THREE.Quaternion().setFromEuler(new THREE.Euler(0.5, 0, -0.75)), () =>
      cup(f, 25),
    );
  });
  f.lamp(40, 8, -8, 60, 2, 18);
  mast(f, 0, 36 * 0.8 + 6, 0, 30, 2.6);
}

/** One tower of the hulk: blocks standing on blocks, each set a little off, thinly lit. */
export function hulkTower(f: Forge, x: number, z: number, w: number, h: number, seed: number) {
  const r = chance(seed);
  let y = -3;
  let wide = w;
  let [ax, az] = [x, z];
  while (y < h) {
    const tall = Math.min(h - y + 1, h * (0.2 + 0.16 * r()));
    const paint: Paint = r() < 0.5 ? 'copper' : 'burnt';
    const deep = wide * (0.38 + 0.16 * r());
    f.box([wide, tall, deep * 2 - 0.4], [ax, y, az], paint, { taper: 0.94, plate: 9 });
    f.box([wide * 1.12, 3, wide * 1.08], [ax, y + tall - 2, az], 'iron');
    // Fins and boxes hung on its sides.
    for (let k = 0; k < 3; k++) {
      const s = r() < 0.5 ? -1 : 1;
      const long = tall * (0.3 + 0.5 * r());
      f.box(
        [wide * 0.16, long, wide * 0.3],
        [ax + s * wide * 0.52, y + r() * (tall - long), az + (r() - 0.5) * wide * 0.7],
        'iron',
      );
    }
    // A few rows of gold on the side that looks at you, most of it dark.
    for (let k = 1; k < tall / 9; k++) {
      if (r() < 0.25) continue;
      const long = wide * (0.15 + 0.45 * r());
      f.box(
        [0.6, 1.5, long],
        [ax + wide * 0.505, y + k * 9, az + (r() - 0.5) * wide * 0.3],
        'window',
      );
      for (const s of [-1, 1])
        if (r() < 0.5)
          f.box(
            [long, 1.5, 0.6],
            [ax + (r() - 0.5) * wide * 0.3, y + k * 9, az + s * deep],
            'window',
          );
    }
    y += tall;
    wide *= 0.74 + 0.16 * r();
    ax += (r() - 0.5) * wide * 0.2;
    az += (r() - 0.5) * wide * 0.2;
  }
  mast(f, ax, y - 2, az, h * 0.16, seed % 2 ? 2.6 : 0);
}

/** The hulk: a dark works of towers on one great deck, for the low sun to stand behind. */
function hulk(f: Forge) {
  f.box([110, 22, 150], [0, -3, 0], 'burnt', { taper: 0.92, plate: 12 });
  f.box([96, 4, 132], [0, 19, 0], 'iron');
  for (let i = -8; i <= 8; i++) if (i % 4) f.box([0.6, 5, 4.4], [53.6, 5, i * 7.6], 'window');
  for (const [i, [x, z, w, h]] of (
    [
      [-6, -38, 40, 214],
      [2, 8, 32, 152],
      [-20, 46, 28, 176],
      [22, -58, 20, 92],
      [28, 34, 22, 78],
      [24, -14, 18, 104],
    ] as [number, number, number, number][]
  ).entries())
    hulkTower(f, x, z, w, h, 211 + i * 17);
  // Braces between the towers, all of them slanting.
  f.truss(V(-6, 96, -26), V(-14, 132, 40), 6, 1.1, 'burnt');
  f.truss(V(4, 70, 0), V(-6, 112, -28), 5, 1, 'copper');
  f.truss(V(30, 20, 74), V(-16, 92, 48), 6, 1.1, 'burnt');
  f.cable([-6, 190, -38], [-20, 150, 46], 16, 0.6);
  f.cable([-6, 170, -38], [28, 70, 34], 14, 0.6);
  f.lamp(66, 12, -20, 80, 1.8, 20);
  f.lamp(66, 12, 34, 80, 1.8, 20);
}

const DRAW: Record<Exclude<MineKind, 'foundry'>, (f: Forge) => void> = {
  dome: greatDome,
  digger,
  hulk,
  headframe,
  rigs,
  village,
};

/** How far the digger is swung round from facing the track, so you see its wheel side on. */
const SWUNG = 0.7;
/** Seconds the bucket wheel takes to go round. */
const ROUND = 14;

/** Past this a factory is drawn without what is too small to see (m). */
const PLAIN_FROM = 700;

/** One of the communists' factories, whole and plain. It looks out along -x, the mines along +x. */
function foundry(
  seed: number,
  sun: THREE.Vector3,
  metal: THREE.Material,
  smoke: Smoke[],
): [CampForge, THREE.Group] {
  const both = new THREE.LOD();
  const [fine, plain] = [false, true].map((coarse) => {
    const f = new CampForge(oldPaint(seed), undefined, coarse);
    f.at(0, 0, 0, Math.PI, () => factory(f, 1, seed, coarse ? [] : smoke));
    return f;
  });
  both.addLevel(fine.finish(sun, [], fine.spills, metal), 0);
  both.addLevel(plain.finish(sun, [], fine.spills, metal), PLAIN_FROM, 0.05);
  const stand = new THREE.Group();
  stand.add(both);
  return [fine, stand];
}

export interface MinesView {
  group: THREE.Group;
  update(t: number): void;
}

/** Everything the mines are drawn with: one drawing of metal and one of light each, and a wheel. */
export function minesView(time: { value: number }): MinesView {
  const group = new THREE.Group();
  group.position.y = MARS_GROUND;
  const sun = new THREE.Vector3(...MARS_LIGHT);
  const metal = copperSkin('umber');
  const spills: Forge['spills'] = [];
  const smoke: Smoke[] = [];
  const wheel = new THREE.Group();
  // One mine at a time, so none holds up the picture while Mars is being built.
  for (const m of MINES)
    later(() => {
      const own: Smoke[] = [];
      let f = new Forge(false, UMBER);
      let stand: THREE.Group;
      if (m.kind === 'foundry') [f, stand] = foundry(Math.abs(Math.round(m.x)), sun, metal, own);
      else {
        DRAW[m.kind](f);
        stand = f.finish(sun, [], f.spills, metal);
      }
      stand.position.set(m.x, rallyFloor(m.x, m.z), m.z);
      stand.rotation.y = m.turn + (m.kind === 'digger' ? SWUNG : 0);
      stand.scale.setScalar(m.size);
      stand.updateMatrix();
      group.add(stand);
      for (const s of f.spills)
        spills.push({ ...s, at: s.at.clone().applyMatrix4(stand.matrix), halo: s.halo * m.size });
      for (const s of own)
        smoke.push({
          at: s.at.clone().applyMatrix4(stand.matrix),
          wide: s.wide * m.size,
          high: s.high * m.size,
        });
      if (m.kind !== 'digger') return;
      const w = new Forge(false, UMBER);
      bucketWheel(w);
      wheel.add(w.finish(sun, [], [], metal));
      wheel.position.set(...BUCKETS.at);
      stand.add(wheel);
    });
  later(() => group.add(smokes(smoke, '#4a3833', '#c9602c', 0.7)));
  later(() => group.add(halos(spills, time)));
  group.userData.mines = MINES.length;
  return {
    group,
    update(t) {
      wheel.rotation.z = (-t / ROUND) * TAU;
    },
  };
}
