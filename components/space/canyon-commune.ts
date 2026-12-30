/**
 * The communists' ground (docs/specs/drive-canyon-race.md, "The communists' ground"). Once it was a
 * launch station. Its three black fuel domes carry the headquarters now, a stepped black tower with
 * a red star; its last rocket never left, people live in it and it is a chimney; its fuel works are
 * factories, on the sand and up on the rims. Where: lib/art/space-canyon-commune.ts. Every one looks
 * toward -x, the way.
 */

import * as THREE from 'three';
import { MARS_GROUND } from '@/lib/art/space';
import { COMMUNE, type CommuneSite, communeOff } from '@/lib/art/space-canyon-commune';
import { CampForge, settleCamp } from './canyon-camp';
import { beside, rail, stairs, V } from './canyon-mine';
import { Forge, halos, type Tone } from './copper';
import { AIR } from './mars-air';
import { chance } from './mars-land';
import { later } from './slices';
import { type Smoke, smokes } from './town-kit';

const TAU = Math.PI * 2;
const HALF = Math.PI / 2;

/** Black metal, warm where the dust lies on it: never a pure black. */
export const BLACK: Record<Tone, string> = {
  sand: '#5a4636',
  copper: '#2b221d',
  burnt: '#1f1916',
  iron: '#15110f',
};
/** Old paint the sun has bleached and the rust has eaten, one colour to a factory: oxblood, the
 * green of machines, ochre, grey blue. Asked 2026-12-29: "the communist factory is not so dark
 * black". */
const PAINTS = ['#8f4f39', '#6f7257', '#9a6c3c', '#666f72'];
export const oldPaint = (seed: number): Record<Tone, string> => ({
  sand: '#a88560',
  copper: '#7a452b',
  burnt: PAINTS[seed % PAINTS.length],
  iron: '#4e382b',
});
/** The old station's own white, gone to bone and rust. */
const BONE = '#b7a384';
const RED = '#7d2318';
/** Red light: the star, the line round the domes. */
export const STAR_RED = '#ff2c12';

/** A five-pointed star standing up, facing the way: lit, on a thicker dark one. */
export function star(f: CampForge, r: number, x: number, y: number, z: number) {
  const points = (k: number): [number, number][] =>
    Array.from({ length: 10 }, (_, i) => {
      const a = HALF + (i * TAU) / 10;
      const q = r * k * (i % 2 ? 0.4 : 1);
      return [z + Math.cos(a) * q, y + Math.sin(a) * q];
    });
  f.cut(points(1.16), r * 0.3, x - r * 0.15, 'iron');
  f.glowing(STAR_RED, () => f.cut(points(1), r * 0.4, x - r * 0.2, 'neon'));
  f.lamp(x - r * 0.6, y, z, r * 9, 1.3, r * 3.2);
}

/** How tall a fuel dome's shell is for its width (a half circle is 1). */
const SHELL = 0.68;

/** One of the old fuel domes: a drum with round windows, a black shell in ribs, a red line of light. */
export function fuelDome(f: CampForge, r: number, seed: number) {
  const seg = r > 25 ? 56 : 40;
  const wall = r * 0.27;
  f.shaft([r * 1.06, r * 1.03, 14], [0, -13, 0], 'burnt', { seg, plate: 5 });
  f.shaft([r, r, wall], [0, 1, 0], 'burnt', { seg, plate: 4 });
  const c = chance(seed * 31);
  const n = Math.round(r * 0.9);
  f.round(n, () => {
    f.box([0.9, wall, 0.7], [r + 0.2, 1, 0], 'iron');
    f.at(r + 0.05, 1 + wall * 0.52, (r * Math.PI) / n, -Math.PI / n, () => {
      const tilt = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), -HALF);
      f.at(0, 0, 0, tilt, () => {
        f.hoop(1.25, 0.26, 0, 'copper', 0, TAU, 16);
        if (c() < 0.75) f.pane(1.2, 0.1);
      });
    });
  });
  const y = 1 + wall;
  f.shaft([r * 1.045, r * 1.045, 1.1], [0, y, 0], 'copper', { seg, plate: 5 });
  f.glowing(STAR_RED, () => f.hoop(r * 1.05, 0.2, y + 0.5, 'neon', 0, TAU, seg));
  f.turned(Forge.curve(r, SHELL, 0, HALF, 16), [0, y + 1, 0], 'burnt', { seg, plate: 4.5 });
  for (let i = 0; i < 16; i++) f.rib(r * 1.004, 0.42, SHELL, y + 1, (i * TAU) / 16, 'iron', 1.25);
  for (const a of [0.42, 0.86]) {
    const [q, h] = [Math.cos(a) * r, Math.sin(a) * r * SHELL];
    f.hoop(q + 0.15, 0.4, y + 1 + h, 'iron', 0, TAU, seg);
  }
  f.shaft([r * 0.2, r * 0.17, 2.4], [0, y + r * SHELL - 0.4, 0], 'iron', { seg: 24 });
}

/** One storey of the tower: a black block, its fins, and tall thin windows between them. */
function storey(f: CampForge, wide: number, y: number, high: number, c: () => number) {
  f.box([wide, high, wide], [0, y, 0], 'burnt', { taper: 0.95, plate: 3.4 });
  f.box([wide * 1.06, 1.2, wide * 1.06], [0, y + high - 0.6, 0], 'copper', { plate: 3 });
  const n = Math.max(4, Math.round(wide / 3.2));
  for (const turn of [0, HALF, -HALF])
    f.at(0, y, 0, turn, () => {
      for (let i = 0; i <= n; i++) {
        const z = (i / n - 0.5) * wide * 0.94;
        f.box([1.1, high + 1.6, 0.7], [-wide * 0.49, 0, z], i % 2 ? 'iron' : 'burnt', { plate: 4 });
        if (i === n) continue;
        for (let k = 0; k < Math.floor(high / 4.6); k++) {
          if (c() < 0.34) continue;
          f.box(
            [0.4, 2.7, 1],
            [-wide * 0.492 + 0.02 * k, 2 + k * 4.5, z + (wide * 0.47) / n],
            'window',
          );
        }
      }
    });
}

/** The miner over the steps, his pickaxe up against the sky: black plates on a stone. */
function miner(f: CampForge, k: number) {
  const m = (x: number, y: number, z: number) => V(x * k, y * k, z * k);
  f.box([5 * k, 5 * k, 5 * k], [0, 0, 0], 'burnt', { taper: 0.86, plate: 2.4 });
  star(f, 1.1 * k, -2.55 * k, 2.6 * k, 0);
  f.at(0, 5 * k, 0, 0, () => {
    // One foot forward, the body bent back to swing.
    for (const [x, z] of [
      [-0.9, 0.75],
      [0.8, -0.75],
    ]) {
      f.bar(m(x, 0.1, z), m(x * 0.4, 1.9, z), 0.62 * k, 'iron', 8);
      f.bar(m(x * 0.4, 1.9, z), m(0, 3.6, z * 0.75), 0.72 * k, 'burnt', 8);
      f.box([1.6 * k, 0.5 * k, 0.9 * k], [(x - 0.3) * k, 0, z * k], 'iron');
      f.at(x * 0.4 * k, 1.9 * k, z * k, 0, () =>
        f.shaft([0.6 * k, 0.6 * k, 0.5 * k], [0, -0.25 * k, 0], 'copper', { seg: 10 }),
      );
    }
    f.shaft([0.85 * k, 1.35 * k, 2.6 * k], [0.1 * k, 3.4 * k, 0], 'burnt', { seg: 10, plate: 1.6 });
    f.shaft([1.5 * k, 1.1 * k, 0.6 * k], [0.15 * k, 5.9 * k, 0], 'iron', { seg: 10 });
    f.shaft([0.62 * k, 0.72 * k, 1.1 * k], [0, 6.6 * k, 0], 'copper', { seg: 12 });
    f.turned(Forge.curve(0.86 * k, 0.75, 0, HALF, 6), [0, 7.6 * k, 0], 'iron', { seg: 14 });
    f.box([0.3 * k, 0.5 * k, 0.5 * k], [-0.86 * k, 7.75 * k, 0], 'neon');
    f.lamp(-1.3 * k, 7.9 * k, 0, 16, 1.2, 7);
    // Both hands on the shaft, over his head.
    const [low, high] = [m(0.4, 8.6, 1.4), m(-0.4, 10.6, -0.5)];
    f.bar(m(0.1, 5.9, 1.4), m(0.9, 7.4, 1.95), 0.5 * k, 'burnt', 8);
    f.bar(m(0.9, 7.4, 1.95), low, 0.42 * k, 'iron', 8);
    f.bar(m(0.1, 5.9, -1.4), m(-0.2, 7.9, -1.9), 0.5 * k, 'burnt', 8);
    f.bar(m(-0.2, 7.9, -1.9), m(0, 9.6, 0.45), 0.42 * k, 'iron', 8);
    const run = high.clone().sub(low).normalize();
    const [tail, tip] = [
      low.clone().addScaledVector(run, -1.4 * k),
      low.clone().addScaledVector(run, 6 * k),
    ];
    f.bar(tail, tip, 0.2 * k, 'copper', 8);
    const across = V(0, run.z, -run.y).normalize();
    for (const e of [-1, 1]) {
      const mid = tip
        .clone()
        .addScaledVector(across, e * 1.5 * k)
        .addScaledVector(run, -0.12 * k);
      const end = tip
        .clone()
        .addScaledVector(across, e * 3 * k)
        .addScaledVector(run, -0.95 * k);
      f.bar(tip, mid, 0.36 * k, 'iron', 6);
      f.bar(mid, end, 0.22 * k, 'iron', 6);
    }
  });
}

/** A stuffed bear on its stone, heavy and brown, standing up with its paws before it: `k` times a
 * man's size. Asked 2026-12-29: "a few stuffed bears could be cool on the entry". */
export function bear(f: CampForge, k: number, seed: number) {
  const c = chance(seed * 13);
  const m = (x: number, y: number, z: number) => V(x * k, y * k, z * k);
  f.box([2.3 * k, 0.5 * k, 2.3 * k], [0, 0, 0], 'burnt', { taper: 0.94, plate: 1.4 });
  const fur = new THREE.Vector3();
  /** One round part of him between two places, `r` thick at each end, in short fur lying downward. */
  const part = (a: THREE.Vector3, b: THREE.Vector3, r0: number, r1: number, deep = 1) => {
    const long = a.distanceTo(b);
    const turn = new THREE.Quaternion().setFromUnitVectors(
      V(0, 1, 0),
      b.clone().sub(a).normalize(),
    );
    const [p, q] = [r0 * k, r1 * k];
    const run: [number, number][] = [];
    for (let i = 0; i <= 4; i++) {
      const w = (i / 4) * HALF;
      run.push([Math.max(0.01, Math.sin(w) * p), -Math.cos(w) * p * deep]);
    }
    for (let i = 0; i <= 4; i++) {
      const w = (i / 4) * HALF;
      run.push([Math.max(0.01, Math.cos(w) * q), long + Math.sin(w) * q * deep]);
    }
    f.at(a.x, a.y, a.z, turn, () => {
      f.turned(run, [0, 0, 0], 'sand', { seg: 18, plate: 40 });
      const low = V(0, -1, 0).applyQuaternion(turn.clone().invert());
      const from = -p * deep;
      const all = long + q * deep - from;
      const n = Math.round((TAU * Math.max(p, q) * all) / (0.024 * k * k));
      for (let i = 0; i < n; i++) {
        // Evenly over him, never in rows.
        const y = from + all * (0.04 + 0.92 * ((i + 0.5) / n));
        const at = run.findIndex(([, h]) => h >= y);
        const [r, h] = run[at];
        const [r9, h9] = run[at - 1];
        const thick = r9 + ((r - r9) * (y - h9)) / Math.max(0.001, h - h9);
        const w = i * 2.39996;
        const [cx, cz] = [Math.cos(w), Math.sin(w)];
        fur
          .set(cx * 0.13, 0, cz * 0.13)
          .add(low)
          .normalize();
        f.at(
          cx * thick * 0.985,
          y,
          cz * thick * 0.985,
          new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), fur),
          () =>
            f.turned(
              [
                [0.062 * k, 0],
                [0.003, (0.17 + 0.08 * c()) * k],
              ],
              [0, 0, 0],
              'sand',
              { seg: 3, plate: 40 },
            ),
        );
      }
    });
  };
  f.at(0, 0.5 * k, 0, 0, () => {
    f.dyed('#5a3a24', () => {
      // Short thick legs, a round belly, great shoulders, hardly a neck.
      for (const z of [-0.46, 0.46]) {
        part(m(-0.02, 0.3, z), m(0.02, 0.85, z * 0.95), 0.32, 0.46);
        part(m(-0.32, 0.12, z), m(-0.05, 0.14, z), 0.17, 0.19);
      }
      part(m(-0.04, 1.15, 0), m(0.02, 1.85, 0), 0.84, 0.8);
      part(m(0.04, 2.1, -0.36), m(0.04, 2.1, 0.36), 0.6, 0.6, 0.9);
      part(m(-0.02, 2.4, 0), m(-0.12, 2.72, 0), 0.52, 0.45);
      // Arms hanging heavy, the paws held out before the belly.
      for (const z of [-1, 1]) {
        part(m(0, 2.1, z * 0.82), m(-0.2, 1.5, z * 1.0), 0.34, 0.27);
        part(m(-0.2, 1.5, z * 1.0), m(-0.86, 1.52, z * 0.72), 0.26, 0.2);
      }
      for (const z of [-0.31, 0.31]) part(m(-0.04, 3.07, z), m(-0.04, 3.11, z), 0.12, 0.12);
    });
    // A short broad snout, a dark nose, small eyes, claws.
    f.dyed('#8a6647', () =>
      f.at(-0.42 * k, 2.72 * k, 0, new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), 1.62), () =>
        f.turned(
          [
            [0.24 * k, 0],
            [0.19 * k, 0.2 * k],
            [0.13 * k, 0.36 * k],
            [0.01, 0.41 * k],
          ],
          [0, 0, 0],
          'sand',
          { seg: 16, plate: 40 },
        ),
      ),
    );
    f.shaft([0.09 * k, 0.07 * k, 0.1 * k], [-0.79 * k, 2.74 * k, 0], 'iron', { seg: 10 });
    f.box([0.24 * k, 0.03 * k, 0.2 * k], [-0.72 * k, 2.6 * k, 0], 'iron');
    for (const z of [-0.18, 0.18])
      f.shaft([0.045 * k, 0.045 * k, 0.08 * k], [-0.54 * k, 2.88 * k, z * k], 'iron', { seg: 8 });
    f.dyed('#d8c49a', () => {
      for (const z of [-1, 1])
        for (let i = -1.5; i <= 1.5; i++) {
          const [paw, foot] = [z * 0.72 + i * 0.09, z * 0.46 + i * 0.09];
          f.bar(m(-1.0, 1.54, paw), m(-1.2, 1.4, paw), 0.045 * k, 'copper', 4);
          f.bar(m(-0.44, 0.12, foot), m(-0.62, 0.02, foot), 0.045 * k, 'copper', 4);
        }
    });
  });
}

/** Loudspeakers on a pole. */
function speakers(f: CampForge, h: number) {
  f.bar(V(0, -6, 0), V(0, h, 0), 0.3, 'iron', 6);
  for (const [turn, up] of [
    [0.5, 0],
    [-0.6, 0.7],
    [2.6, 1.4],
  ])
    f.at(0, h - 1.6 + up, 0, turn, () =>
      f.at(-0.4, 0, 0, new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), HALF), () =>
        f.turned(
          [
            [0.25, 0],
            [0.4, 0.9],
            [1.25, 2.2],
          ],
          [0, 0, 0],
          'copper',
          { seg: 12, plate: 2 },
        ),
      ),
    );
}

/** The headquarters: three black domes on a dark step, and on the middle one the tower. */
export function headquarters(f: CampForge, seed: number) {
  const c = chance(seed * 7);
  // The step they stand on, and the stairs up to it.
  f.box([92, 20, 140], [14, -18, 0], 'burnt', { plate: 6 });
  f.box([1, 1.1, 141], [-32.6, 1.2, 0], 'copper', { plate: 5 });
  f.at(0, 2, 0, 0, () => {
    stairs(f, -32.6, 0, 0, 26, -9);
    for (const k of [-1, 1]) {
      rail(f, -32, 0, k * 14.5, k * 69);
      f.box([12, 9, 3], [-38, -9, k * 15.4], 'burnt', { plate: 3 });
      // Bowls of fire on both sides of the stairs.
      f.shaft([1.6, 2.4, 2], [-38, 0, k * 15.4], 'iron', { seg: 14 });
      f.burn(-38, 1.9, k * 15.4, 1.5, 5, k + 1);
    }
    f.at(6, 0, 46, 0, () => fuelDome(f, 23, seed + 1));
    f.at(6, 0, -46, 0, () => fuelDome(f, 23, seed + 2));
    f.at(16, 0, 0, 0, () => fuelDome(f, 34, seed));
    // The gate: a tall black portal out of the middle dome, open, a lit hall behind it.
    for (const k of [-1, 1]) f.box([20, 15, 6.1], [-14, 0, k * 6.3], 'burnt', { plate: 3.4 });
    f.box([20, 6.4, 6.6], [-14, 8.6, 0], 'burnt', { plate: 3.4 });
    f.dyed(RED, () => f.box([20, 0.3, 4.2], [-14.6, 0, 0], 'copper', { plate: 2 }));
    f.box([21, 1.4, 20.4], [-14, 14.6, 0], 'copper', { plate: 3 });
    f.box([0.6, 8.6, 6.4], [-19.7, 0, 0], 'window');
    for (const z of [-1.1, 1.1]) f.box([0.7, 8.6, 0.3], [-20.1, 0, z], 'iron');
    // Its two leaves, swung out.
    for (const k of [-1, 1])
      f.at(-24.6, 0, k * 3.3, k * 0.3, () => {
        f.box([3.4, 8.4, 0.35], [-1.7, 0.1, 0], 'copper', { plate: 1.7 });
        f.box([3, 0.4, 0.6], [-1.7, 4.2, 0], 'iron');
      });
    f.lamp(-22, 6, 0, 26, 2.4, 6);
    for (const k of [-1, 1]) f.lamp(-26, 7, k * 11, 24, 2, 5);
    f.lamp(-28, 5, 0, 34, 2.4, 10);
    for (let i = 0; i < 4; i++)
      for (const k of [-1, 1])
        f.box([1.6, 15.4, 1.1], [-24, 0, k * (5.2 + i * 1.35)], i % 2 ? 'iron' : 'burnt');
    star(f, 3.6, -20, 20, 0);
    f.box([1, 5, 1.2], [-19.4, 15.4, 0], 'iron');
    f.cloth(V(-25.6, 13.6, -8.8), V(-25.6, 13.6, -6.4), 11, 'madder', 3, 0.1, { loose: 0.3 });
    f.cloth(V(-25.6, 13.6, 6.4), V(-25.6, 13.6, 8.8), 11, 'madder', 4, 0.1, { loose: 0.3 });
    // The tower on the dome, storey on storey, four small ones at its corners.
    f.at(16, 0, 0, 0, () => {
      const foot = 31;
      f.shaft([20, 17, 7], [0, foot - 3, 0], 'iron', { seg: 40, plate: 4 });
      f.glowing(STAR_RED, () => f.hoop(17.6, 0.18, foot + 3.4, 'neon', 0, TAU, 48));
      storey(f, 23, foot + 4, 25, c);
      for (const x of [-1, 1])
        for (const z of [-1, 1])
          f.at(x * 10.6, foot + 4, z * 10.6, 0, () => {
            f.box([7, 31, 7], [0, 0, 0], 'iron', { taper: 0.92, plate: 3 });
            f.box([7.4, 0.8, 7.4], [0, 30.4, 0], 'copper');
            for (let i = 0; i < 5; i++)
              if (c() < 0.75) f.box([0.4, 2.4, 1.1], [-3.4 + i * 0.05, 4 + i * 5, 0], 'window');
            f.shaft([2.6, 0.2, 9], [0, 31, 0], 'burnt', { seg: 8 });
          });
      storey(f, 17, foot + 29, 20, c);
      storey(f, 11.5, foot + 49, 14, c);
      f.shaft([5, 3.4, 6], [0, foot + 63, 0], 'iron', { seg: 8 });
      f.glowing(STAR_RED, () => f.hoop(4.9, 0.16, foot + 64, 'neon', 0, TAU, 24));
      f.shaft([3, 0.4, 20], [0, foot + 69, 0], 'burnt', { seg: 8, plate: 3 });
      star(f, 5, 0, foot + 92, 0);
      // Long red cloths down its face.
      for (const z of [-6.4, 0, 6.4])
        f.cloth(
          V(-13, foot + 27.5, z - 1.7),
          V(-13, foot + 27.5, z + 1.7),
          21,
          'madder',
          10 + z,
          0.12,
          {
            loose: 0.25,
          },
        );
      f.cloth(V(-9.8, foot + 47.5, -2.2), V(-9.8, foot + 47.5, 2.2), 17, 'madder', 21, 0.08, {
        loose: 0.25,
      });
    });
    f.at(-22.5, 0, 32, 0.25, () => miner(f, 2.5));
    for (const k of [-1, 1]) f.at(-27.6, 0, k * 11.6, 0, () => bear(f, 1.75, 5 + k));
    for (const [x, z] of [
      [-29, -20],
      [-29, 20],
      [-27, -66],
      [-27, 66],
    ])
      f.at(x, 0, z, 0, () => speakers(f, 12));
    // Pipes from dome to dome, as when they held fuel.
    for (const k of [-1, 1]) {
      f.pipe(
        [
          [0, 21, k * 38],
          [-3, 26, k * 33],
          [2, 27, k * 25],
          [9, 23, k * 20],
        ],
        1.1,
        'copper',
        10,
      );
      for (let i = 0; i < 5; i++) {
        const z = k * (18 + i * 7);
        f.bar(V(-31, 0, z), V(-31, 5.4, z), 0.16, 'iron');
        f.shaft([0.35, 0.5, 0.8], [-31, 5.3, z], 'neon', { seg: 7 });
        if (i % 2 === 0) f.lamp(-31, 5.6, z, 18, 1.1, 5);
      }
      // Red flags along the edge.
      for (let i = 0; i < 6; i++) {
        const z = k * (21.5 + i * 8.4);
        f.bar(V(-32, 0, z), V(-34.5, 13, z), 0.18, 'iron');
        f.cloth(V(-34.4, 12.6, z), V(-34.4, 12.6, z + 3), 6, 'madder', 30 + i + k, 0.25);
      }
    }
  });
}

/** A chimney with iron hoops, a red band near its top. */
function stack(
  f: CampForge,
  x: number,
  z: number,
  r: number,
  h: number,
  smoke: Smoke[],
  tall = 60,
) {
  f.shaft([r * 1.45, r, h + 12], [x, -12, z], 'burnt', { seg: 20, plate: 3.4 });
  f.at(x, 0, z, 0, () => {
    for (let y = 8; y < h - 8; y += 8)
      f.hoop(r * (1.45 - (0.45 * (y + 12)) / (h + 12)) + 0.05, 0.16, y, 'iron', 0, TAU, 20);
    f.dyed(RED, () =>
      f.shaft([r * 1.1, r * 1.06, 5], [0, h - 7, 0], 'copper', { seg: 20, plate: 3 }),
    );
    f.hoop(r * 1.06, 0.35, h, 'iron', 0, TAU, 20);
  });
  smoke.push({ at: f.where(x, h, z), wide: r * 2.1, high: tall });
}

/** A factory: a long hall under a saw's teeth, a furnace burning in its side, a dome of fuel,
 * tanks, chimneys, and the belt that brings the ore. */
export function factory(f: CampForge, k: number, seed: number, smoke: Smoke[]) {
  const c = chance(seed * 19);
  const long = 25 * k;
  const h = 15 * k;
  const flip = seed % 2 ? 1 : -1;
  f.box([44 * k, 22, long * 2.3], [6 * k, -21, 0], 'burnt', { plate: 6 });
  f.box([30 * k, h, long * 2], [6 * k, 0, 0], 'burnt', { plate: 4 });
  // The saw roof: each tooth's upright side is glass, lit from below.
  const teeth = 6;
  const w = (long * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const z = -long + i * w;
    const pts: [number, number][] =
      flip > 0
        ? [
            [z, h],
            [z + w, h],
            [z, h + 6 * k],
          ]
        : [
            [z, h],
            [z + w, h],
            [z + w, h + 6 * k],
          ];
    f.at(-9 * k, 0, 0, 0, () => f.cut(pts, 30 * k, 0, i % 2 ? 'burnt' : 'copper'));
    const face = flip > 0 ? z - 0.05 : z + w + 0.05;
    for (let j = 0; j < 7; j++)
      if (c() < 0.8)
        f.box([3.4 * k, 4.4 * k, 0.4], [(-6.6 + j * 4.2) * k, h + 0.6, face], 'window');
  }
  // The side that looks to the way: buttresses, high windows, great doors with the fire behind.
  const face = -9 * k;
  const doors = [1, 4];
  for (let i = 0; i <= teeth; i++)
    f.box([2 * k, h + 1, 1.5 * k], [face - 0.6 * k, 0, -long + i * w], 'iron', { taper: 0.9 });
  for (let i = 0; i < teeth; i++) {
    const z = -long + (i + 0.5) * w;
    if (doors.includes(i)) {
      f.glowing('#ff6a1c', () => f.box([0.5, h * 0.62, w * 0.56], [face - 0.2, 0, z], 'neon'));
      f.box([0.8, h * 0.62, 0.5], [face - 0.5, 0, z], 'iron');
      f.box([2.2, 1, w * 0.72], [face - 0.7, h * 0.64, z], 'copper');
      f.lamp(face - 5, 4, z, 38, 2.6, 13);
    } else
      for (const u of [0.28, 0.6])
        for (const q of [-0.24, 0, 0.24])
          f.box(
            [0.4, h * 0.2, w * 0.17],
            [face - 0.1, h * u, z + q * w],
            c() < 0.7 ? 'window' : 'iron',
          );
  }
  f.pipe(
    [
      [face - 2.5, h * 0.86, -long],
      [face - 2.8, h * 0.9, -long * 0.3],
      [face - 2.5, h * 0.84, long * 0.4],
      [face - 2.8, h * 0.88, long],
    ],
    0.9 * k,
    'copper',
    10,
  );
  // A dome at one end, two tall tanks at the other.
  f.at(2 * k, 0, flip * (long + 12 * k), 0, () => fuelDome(f, 11 * k, seed));
  for (const [x, z, q] of [
    [-3, 7, 1.1],
    [7, 8, 0.86],
  ]) {
    const at: [number, number, number] = [x * k, -10, -flip * (long + z * k)];
    f.turned(
      [
        [4.4 * k, 0],
        [4.4 * k, 26 * k * q],
        [3.6 * k, 28.4 * k * q],
        [0.01, 29.6 * k * q],
      ],
      at,
      'copper',
      { seg: 24, plate: 3.4 },
    );
    f.at(at[0], at[1], at[2], 0, () => {
      for (const u of [0.4, 0.66, 0.98]) f.hoop(4.5 * k, 0.24, 26 * k * q * u, 'iron', 0, TAU, 24);
    });
  }
  // The chimneys, none as tall as the next.
  stack(f, 16 * k, -flip * long * 0.72, 2.7 * k, (54 + 8 * c()) * k, smoke, 74 * k);
  stack(f, 18 * k, -flip * long * 0.26, 2.3 * k, (43 + 6 * c()) * k, smoke, 58 * k);
  stack(f, 15 * k, flip * long * 0.24, 1.9 * k, (34 + 5 * c()) * k, smoke, 46 * k);
  // The belt up to the roof, in its own long shed on legs.
  const [a, b] = [V(-19 * k, 0, flip * long * 1.25), V(-3 * k, h + 9 * k, flip * long * 0.1)];
  f.truss(a, b, 3.4 * k, 0.4 * k, 'iron');
  f.bar(a.clone().add(V(0, 1.4 * k, 0)), b.clone().add(V(0, 1.4 * k, 0)), 1.7 * k, 'burnt');
  for (const u of [0.35, 0.7]) {
    const p = a.clone().lerp(b, u);
    f.bar(V(p.x - 1.5, -10, p.z), p, 0.5 * k, 'iron');
    f.bar(V(p.x + 1.5, -10, p.z), p, 0.5 * k, 'iron');
  }
  star(f, 2.2 * k, face - 1.2 * k, h * 1.12, 0);
}

/** The launch station nobody launches from: the last rocket still in its arms, lived in, smoke from
 * its nose; a smithy in the pit where its fire was to go. */
export function launch(f: CampForge, seed: number, smoke: Smoke[]) {
  const c = chance(seed * 23);
  // The stand: a stepped black block on slanted walls, a ramp of rails up behind it.
  f.box([58, 14, 58], [4, -14, 0], 'burnt', { taper: 0.94, plate: 5 });
  f.box([48, 8, 48], [4, -1, 0], 'burnt', { taper: 0.9, plate: 4 });
  f.box([45, 0.9, 45], [4, 6.2, 0], 'copper', { plate: 4 });
  for (const turn of [0, HALF, -HALF])
    f.at(4, 0, 0, turn, () => {
      for (const z of [-20, -11, 11, 20]) f.bar(V(-29, -9, z), V(-20, 6, z), 1.7, 'iron');
      rail(f, -21.8, 7, -21.8, 21.8);
      f.dyed('#8c5f2c', () => f.box([0.6, 1.5, 46], [-23.2, 4.4, 0], 'copper', { plate: 2 }));
    });
  // The pit's mouth, where a smith works now.
  f.box([10, 13, 18], [-21, -8, 0], 'burnt', { taper: 0.96, plate: 3 });
  f.box([1, 9, 13], [-26, -7, 0], 'iron');
  f.glowing('#ff5a14', () => f.box([0.7, 8, 11], [-26.3, -7, 0], 'neon'));
  for (const z of [-4.2, -1.4, 1.4, 4.2]) f.box([0.9, 8.6, 0.5], [-26.6, -7, z], 'iron');
  f.lamp(-32, -2, 0, 42, 3, 13);
  leftovers(f);
  f.at(0, 7, 0, 0, () => {
    const lean = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.028, 0, -0.03));
    f.at(0, 4, 0, lean, () => rocket(f, c, smoke));
    // The arms that held it, fallen open like a flower.
    f.round(
      4,
      (i) => {
        const out = [0.42, 0.78, 0.36, 0.55][i];
        const [a, b] = [V(15, 0, 0), V(15 + Math.sin(out) * 33, Math.cos(out) * 33, 0)];
        f.truss(a, b, 2.8, 0.42, 'copper');
        f.box([5, 4.4, 5], [15 + 1.4, -0.4, 0], 'iron', { plate: 2 });
        f.bar(V(21, 0, 0), a.clone().lerp(b, 0.42), 0.4, 'iron');
      },
      TAU / 8,
    );
    gantry(f, c);
  });
}

/** A great dish on a braced mast `tall` high, looking up over the way. It listens to nothing. */
export function dish(f: CampForge, r: number, tall: number, seed: number) {
  const foot = r * 0.42;
  const top = r * 0.13;
  for (let i = 0; i < 4; i++)
    f.at(0, 0, 0, (i * TAU) / 4, () => {
      f.bar(V(foot, -8, foot), V(top, tall, top), r * 0.035, 'iron');
      for (let y = 0; y < 3; y++) {
        const w = (u: number) => foot + (top - foot) * ((u * tall + 8) / (tall + 8));
        const [a, b] = [y / 3, (y + 1) / 3];
        f.bar(V(w(b), b * tall, -w(b)), V(w(b), b * tall, w(b)), r * 0.02, 'copper');
        f.bar(V(w(a), a * tall, -w(a)), V(w(b), b * tall, w(b)), r * 0.016, 'copper');
      }
    });
  f.shaft([r * 0.24, r * 0.2, r * 0.16], [0, tall - r * 0.02, 0], 'iron', { seg: 20 });
  const look = new THREE.Quaternion().setFromEuler(
    new THREE.Euler(0.3 * Math.sin(seed * 2.4), 0, 0.82),
  );
  f.at(0, tall + r * 0.2, 0, look, () => {
    f.dyed(BONE, () => {
      for (const inside of [true, false])
        f.turned(
          Array.from({ length: 11 }, (_, i): [number, number] => {
            const u = inside ? 1 - i / 10 : i / 10;
            return [r * (0.03 + 0.97 * u), r * (0.36 * u * u + (inside ? 0 : -0.02))];
          }),
          [0, 0, 0],
          'copper',
          { seg: 48, plate: r * 0.16 },
        );
    });
    f.hoop(r, r * 0.022, r * 0.36, 'iron', 0, TAU, 48);
    f.hoop(r * 0.6, r * 0.014, r * 0.11, 'iron', 0, TAU, 40);
    // The ribs behind it, and the ear held before it on three arms.
    f.round(12, () => {
      f.bar(V(r * 0.14, -r * 0.12, 0), V(r * 0.62, r * 0.09, 0), r * 0.02, 'iron');
      f.bar(V(r * 0.62, r * 0.09, 0), V(r * 0.98, r * 0.32, 0), r * 0.02, 'iron');
    });
    f.round(3, () => f.bar(V(r * 0.78, r * 0.22, 0), V(0, r * 0.82, 0), r * 0.018, 'iron'));
    f.shaft([r * 0.07, r * 0.04, r * 0.14], [0, r * 0.76, 0], 'iron', { seg: 12 });
    f.glowing(STAR_RED, () =>
      f.shaft([r * 0.03, r * 0.03, r * 0.05], [0, r * 0.9, 0], 'neon', { seg: 8 }),
    );
    f.lamp(0, r * 0.93, 0, r * 0.8, 1, r * 0.24, 2.6);
  });
}

/** What the station left lying round its stand: a booster half in the sand, and the first of its
 * great dishes. */
function leftovers(f: CampForge) {
  const lying = new THREE.Quaternion().setFromEuler(new THREE.Euler(1.36, 0.5, 0));
  f.at(-24, -8, -58, lying, () => {
    f.dyed('#8d6a4e', () =>
      f.turned(
        [
          [4.4, 0],
          [4.4, 0],
          [4.4, 12],
          [3.8, 20],
          [1.4, 40],
          [0.01, 42],
        ],
        [0, 0, 0],
        'copper',
        { seg: 24, plate: 3.4 },
      ),
    );
    for (const y of [0.4, 12, 20]) f.hoop(4.5 - y * 0.03, 0.22, y, 'iron', 0, TAU, 24);
  });
  f.at(16, -4, 47, 0, () => dish(f, 25, 24, 2));
}

/** The rocket: a core and four boosters in old white, rooms with their light on, walks round it. */
function rocket(f: CampForge, c: () => number, smoke: Smoke[]) {
  const core: [number, number][] = [
    [5, 0],
    [5.6, 6],
    [5.6, 40],
    [6.9, 47],
    [6.9, 47],
    [6.9, 70],
    [6.9, 70],
    [5.6, 78],
    [3.4, 86],
    [1.7, 90],
  ];
  f.dyed(BONE, () => f.turned(core, [0, 0, 0], 'copper', { seg: 32, plate: 3.6 }));
  f.dyed(RED, () => {
    f.shaft([5.75, 5.75, 4], [0, 33, 0], 'copper', { seg: 32, plate: 3 });
    f.shaft([7.05, 7.05, 3], [0, 66, 0], 'copper', { seg: 32, plate: 3 });
  });
  f.shaft([1.9, 1.6, 6], [0, 89, 0], 'iron', { seg: 14 });
  smoke.push({ at: f.where(0, 95, 0), wide: 3.6, high: 58 });
  f.round(
    4,
    (i) => {
      f.dyed(i === 2 ? '#8d6a4e' : BONE, () =>
        f.turned(
          [
            [4.4, 0],
            [4.4, 9],
            [3.8, 16],
            [1.1, 34],
            [0.01, 35.5],
          ],
          [8.6, 0, 0],
          'copper',
          { seg: 24, plate: 3.4 },
        ),
      );
      f.at(8.6, 0, 0, 0, () => {
        for (const y of [0.4, 9]) f.hoop(4.5, 0.2, y, 'iron', 0, TAU, 24);
        f.round(4, () => f.shaft([1.5, 0.7, 2.6], [2, -2.4, 0], 'iron', { seg: 10 }));
        if (i !== 1) f.box([0.5, 2.2, 1.5], [4.2, 3.4, 0], 'window');
      });
    },
    TAU / 8,
  );
  for (const [y, r] of [
    [6, 5.8],
    [20, 5.8],
    [40, 5.8],
    [47, 7.1],
    [70, 7.1],
  ])
    f.hoop(r, 0.22, y, 'iron', 0, TAU, 32);
  // Holes cut for rooms, and walks hung round it.
  for (const [y, r, n] of [
    [26, 5.6, 7],
    [50.5, 6.9, 9],
    [58.5, 6.9, 9],
  ])
    f.round(
      n,
      () => {
        if (c() < 0.25) return;
        f.box([0.5, 2.6, 1.7], [r, y, 0], 'window');
        f.box([1.2, 0.3, 2.3], [r + 0.3, y + 2.7, 0], 'iron');
      },
      0.2 + y,
    );
  for (const [y, r] of [
    [24.4, 5.6],
    [48.6, 6.9],
    [56.8, 6.9],
  ]) {
    f.shaft([r + 2.8, r + 2.8, 0.35], [0, y, 0], 'burnt', { seg: 28, plate: 1.8 });
    for (const up of [1.2, 2.2]) f.hoop(r + 2.7, 0.09, y + up, 'iron', 0, TAU, 28);
    f.round(12, (i) => {
      f.bar(V(r + 2.7, y, 0), V(r + 2.7, y + 2.2, 0), 0.11, 'iron');
      if (i % 2) f.bar(V(r + 2.6, y, 0), V(r, y - 3, 0), 0.2, 'iron');
    });
    f.lamp(-r - 3, y + 2.6, 0, 20, 1.3, 6);
  }
  star(f, 2.3, -7.05, 74.5 - 11, 0);
}

/** The tower behind it, with its bridges over and washing on its lines. */
function gantry(f: CampForge, c: () => number) {
  const [x, w, h] = [18.5, 8, 82];
  for (const dx of [0, w])
    for (const dz of [-w / 2, w / 2]) f.bar(V(x + dx, -10, dz), V(x + dx, h, dz), 0.55, 'iron');
  for (let y = 0, i = 0; y < h - 1; y += 8, i++) {
    f.box([w, 0.4, w], [x + w / 2, y, 0], 'burnt', { plate: 2 });
    const [p, q] = i % 2 ? [-1, 1] : [1, -1];
    for (const dx of [0, w])
      f.bar(V(x + dx, y, (p * w) / 2), V(x + dx, y + 8, (q * w) / 2), 0.28, 'copper');
    for (const dz of [-w / 2, w / 2]) f.bar(V(x, y, dz), V(x + w, y + 8, dz), 0.28, 'copper');
    if (c() < 0.45) f.box([w * 0.8, 4.6, w * 0.7], [x + w / 2, y + 0.4, 0], 'copper', { plate: 2 });
    if (c() < 0.6) f.box([0.4, 1.8, 1.6], [x - 0.1, y + 2, 1.4], 'window');
  }
  for (const y of [29, 53, 61]) {
    f.truss(V(x, y + 1, 0), V(8.6, y, 0), 2.4, 0.3, 'copper');
    f.box([10, 0.3, 2.2], [x - 5, y + 2.2, 0], 'burnt');
  }
  f.truss(V(x + 4, h, 0), V(x - 16, h + 7, 5), 2.2, 0.3, 'copper');
  f.bar(V(x + 4, h, 0), V(x + 4, h + 13, 0), 0.25, 'iron');
  f.lamp(x + 4, h + 13.4, 0, 16, 1, 7, 2.2);
  // Lamps down to the ground on both sides, and red cloth tied to them.
  for (const k of [-1, 1]) {
    const [a, b]: [number, number, number][] = [
      [x, h * 0.72, k * 4],
      [-14, 3, k * 27],
    ];
    f.cable(a, b, 7, 0.09);
    for (let i = 1; i < 12; i++) {
      const u = i / 12;
      const [px, py, pz] = a.map((v, j) => v + (b[j] - v) * u);
      const y = py - 28 * u * (1 - u);
      if (i % 3 === 2)
        f.cloth(
          V(px, y, pz),
          V(px - 1, y - 1.5, pz + k * 1.2),
          2.2,
          i % 2 ? 'linen' : 'madder',
          i,
          0.2,
        );
      else f.shaft([0.28, 0.4, 0.7], [px, y - 0.9, pz], 'neon', { seg: 7 });
      if (i % 3 === 1) f.lamp(px, y - 1, pz, 14, 0.9, 3.6);
    }
  }
}

export function communeView(): THREE.Group {
  const group = new THREE.Group();
  group.position.y = MARS_GROUND;
  const spills: Forge['spills'] = [];
  const smoke: Smoke[] = [];
  const build = (f: CampForge, c: CommuneSite) => {
    if (c.kind === 'hq') headquarters(f, c.seed);
    else if (c.kind === 'launch') launch(f, c.seed, smoke);
    else if (c.kind === 'dish') dish(f, 30 * c.size, 26 * c.size, c.seed);
    else factory(f, c.size, c.seed, smoke);
  };
  for (const c of COMMUNE)
    later(() => {
      const f = new CampForge(c.kind === 'factory' ? oldPaint(c.seed) : BLACK);
      beside(f, c.s, communeOff(c), 0, c.side > 0 ? 0 : Math.PI, () => build(f, c));
      spills.push(...settleCamp(group, f, `commune-${c.kind}`));
    });
  later(() => group.add(smokes(smoke, '#4a3833', '#c9602c', 0.7)));
  later(() => group.add(halos(spills, AIR.uAirT)));
  return group;
}
