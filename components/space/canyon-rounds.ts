/**
 * The round houses beside the old racers' saloon (docs/specs/drive-canyon-race.md, "The start"): low
 * round buildings grown into one another over the years, walls of sloping plaster, wide disc roofs
 * stacked like hats, a red door under a round hood of metal, a tower with a walk and hanging cloth.
 * Asked 2026-12-28, with a picture of a desert cantina: "And buildings next [to] it like this". The
 * mood of it, our own houses. They look toward -x.
 */

import * as THREE from 'three';
import type { CampForge } from './canyon-camp';
import { V } from './canyon-mine';
import { chance } from './mars-land';

const TAU = Math.PI * 2;
const HALF = Math.PI / 2;
const PLASTER = ['#b08c63', '#a37c55', '#bb9a70'];
/** How far they reach along the way, to each side of their middle. */
export const ROUNDS_HALF = 26.5;

/** A round wall that slopes in as it goes up, worn at its foot. */
function wall(f: CampForge, r: number, h: number, tone: number, lean = 0.86) {
  f.dyed(PLASTER[tone % PLASTER.length], () =>
    f.turned(
      [
        [r * 1.1, -7],
        [r * 1.06, 0],
        [r * 1.01, 1],
        [r * (1 + lean) * 0.5, h * 0.55],
        [r * lean, h],
      ],
      [0, 0, 0],
      'sand',
      { seg: 40, plate: 9 },
    ),
  );
  f.dyed('#7c5a3e', () =>
    f.turned(
      [
        [r * 1.13, -7],
        [r * 1.1, 0.7],
        [r * 1.04, 0.95],
      ],
      [0, 0, 0],
      'burnt',
      { seg: 40, plate: 2 },
    ),
  );
}

/** A roof like the brim of a hat: a wide thin disc with a turned-down lip, ribs over and under it. */
function brim(f: CampForge, r: number, y: number, rise: number, crown: number, seed: number) {
  const c = chance(seed);
  f.dyed(['#6a4834', '#5b4436', '#74523a'][seed % 3], () =>
    f.turned(
      [
        [crown * 0.9, y - 0.5],
        [r * 0.94, y - 0.45],
        [r, y - 0.75],
        [r * 1.015, y - 0.3],
        [r * 0.98, y + 0.05],
        [(r + crown) / 2, y + rise * 0.62],
        [crown, y + rise],
        [crown * 0.6, y + rise * 1.12],
        [0.01, y + rise * 1.16],
      ],
      [0, 0, 0],
      'copper',
      { seg: 48, plate: 2.4 },
    ),
  );
  const n = Math.round(r * 2.4);
  f.round(n, (i) => {
    f.bar(V(r * 1.0, y + 0.02, 0), V(crown, y + rise + 0.06, 0), 0.15, i % 3 ? 'burnt' : 'iron', 4);
    f.bar(V(r * 0.95, y - 0.6, 0), V(crown * 0.96, y - 1.3, 0), 0.2, 'iron', 4);
    if (c() < 0.18)
      f.dyed('#a5764a', () => f.box([1.4, 0.12, 1], [r * 0.8, y + rise * 0.36, 0], 'copper'));
  });
  f.hoop(r * 1.01, 0.13, y - 0.34, 'sand', 0, TAU, 48);
  f.hoop(crown * 1.02, 0.2, y + rise, 'iron', 0, TAU, 36);
}

/** A band of small lit panes between two roofs. */
function band(f: CampForge, r: number, y: number, h: number, n: number) {
  f.shaft([r, r * 0.97, h], [0, y, 0], 'deep', { seg: 36 });
  f.round(
    n,
    (i) => {
      f.box([0.4, h, 0.34], [r, y, 0], 'burnt');
      if (i % 4 === 1)
        f.box([0.24, h * 0.72, ((TAU * r) / n) * 0.8], [r + 0.02, y + h * 0.14, 0], 'copper');
    },
    0.1,
  );
}

/** A little lamp in a cage on the wall. */
function lantern(f: CampForge, x: number, y: number, z: number, big = false) {
  f.box([0.5, 0.16, 0.6], [x - 0.1, y + 0.9, z], 'iron');
  f.shaft([0.2, 0.24, 0.7], [x - 0.3, y + 0.15, z], 'neon', { seg: 9 });
  f.lamp(x - 0.8, y, z, big ? 17 : 12, big ? 1.8 : 1.1, big ? 4 : 2.6);
}

/** The way in: a thick block with sloping sides, a red door deep in it, a round metal hood over it. */
function door(f: CampForge, x: number) {
  f.dyed(PLASTER[2], () => {
    for (const k of [-1, 1])
      f.box([5.6, 7, 2.6], [x + 2, -1.4, k * 3], 'sand', { taper: 0.74, plate: 9 });
    f.box([4.4, 1.5, 5.6], [x + 2.2, 4.8, 0], 'sand', { taper: 0.92, plate: 9 });
  });
  f.box([0.3, 5.2, 3.4], [x + 1.5, 0, 0], 'iron');
  f.dyed('#8e2a1d', () => {
    for (const k of [-1, 1])
      f.box([0.24, 4.5, 1.32], [x + 1.25, 0.1, k * 0.72], 'copper', { plate: 1.5 });
  });
  for (const y of [1.2, 3.3]) f.box([0.3, 0.16, 2.7], [x + 1.2, y, 0], 'iron');
  f.box([0.2, 0.4, 2.7], [x + 1.2, 4.7, 0], 'window');
  // The hood: a half barrel of ribbed plates standing out over the step.
  f.at(x + 2.6, 4.2, 0, new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), HALF), () => {
    f.dyed('#6d4a34', () =>
      f.turned(
        [
          [3.1, 0],
          [3.1, 4.4],
          [2.6, 4.6],
          [2.5, 0],
        ],
        [0, 0, 0],
        'copper',
        { seg: 26, plate: 1.4, from: -HALF, arc: Math.PI },
      ),
    );
    for (const y of [0.4, 2.4, 4.4]) f.hoop(3.14, 0.17, y, 'iron', -HALF, Math.PI, 26);
  });
  for (const k of [-1, 1]) {
    f.box([0.5, 4.6, 0.5], [x - 1.5, 0, k * 2.85], 'burnt');
    lantern(f, x - 0.8, 3, k * 3.6, k > 0);
  }
}

/** Clay pots by a wall. */
function pots(f: CampForge, x: number, z: number, seed: number) {
  const c = chance(seed);
  for (let i = 0; i < 4; i++) {
    const s = 0.5 + 0.5 * c();
    f.dyed(['#9a5a38', '#b58a5c', '#7c4630'][i % 3], () =>
      f.turned(
        [
          [s * 0.5, 0],
          [s * 0.95, s * 0.8],
          [s * 0.85, s * 1.5],
          [s * 0.45, s * 1.9],
          [s * 0.58, s * 2.15],
          [s * 0.4, s * 2.1],
        ],
        [x - 1.3 * c(), 0, z + i * 1.25],
        'copper',
        { seg: 16, plate: 9 },
      ),
    );
  }
}

/** Slits in a round wall, some lit, each in a thick frame. */
function slits(f: CampForge, r: number, y: number, at: number[]) {
  at.forEach((a, i) => {
    f.at(0, 0, 0, a, () => {
      f.box([0.5, 1.5, 1.5], [r, y - 0.2, 0], 'burnt');
      f.box([0.6, 1.05, 1.05], [r, y, 0], i % 3 === 2 ? 'iron' : 'window');
      f.box([0.8, 0.18, 2], [r + 0.1, y + 1.4, 0], 'iron');
    });
  });
}

export function rounds(f: CampForge) {
  // Low steps all along, one round slab over another.
  for (const [x, z, r, y] of [
    [2, 0, 14, 0],
    [1, 0, 13, 0.45],
    [5, -13, 10.4, 0.2],
    [6, 13, 9.4, 0.25],
  ])
    f.dyed('#93714e', () =>
      f.shaft([r * 1.02, r, 0.5 + 6], [x, y - 6, z], 'sand', { seg: 44, plate: 3 }),
    );
  // The middle one: two hats, the upper one up on a band of light.
  f.at(5, 0.9, 0, 0, () => {
    wall(f, 8.6, 6.8, 0);
    brim(f, 12.4, 7.6, 1.5, 6.4, 4);
    band(f, 6, 9, 1.7, 26);
    brim(f, 8.6, 11.2, 1.3, 3.4, 8);
    f.turned(
      [
        [3.2, 12.3],
        [3, 13.3],
        [2, 14.1],
        [0.01, 14.4],
      ],
      [0, 0, 0],
      'burnt',
      { seg: 26, plate: 1.6 },
    );
    f.shaft([0.2, 0.09, 6], [1.2, 14, -0.8], 'iron', { seg: 6 });
    f.hoop(0.8, 0.08, 17.4, 'iron', 0, TAU, 16);
    slits(f, 8.3, 3.6, [Math.PI - 0.72, Math.PI + 0.74]);
    door(f, -9.6);
  });
  // The near one, lower and wider, with a lean-to roof running round it.
  f.at(7, 0.7, -13, 0, () => {
    wall(f, 7, 4.8, 1, 0.9);
    brim(f, 9.8, 5.4, 1.1, 4.6, 5);
    band(f, 4.2, 6.4, 1.1, 18);
    brim(f, 5.8, 8, 0.9, 1.8, 6);
    slits(f, 6.9, 2.4, [Math.PI - 0.5, Math.PI + 0.1, Math.PI + 0.7, Math.PI + 1.4]);
    for (const a of [2.4, 3.3, 4.2]) lantern(f, Math.cos(a) * 9, 3.6, -Math.sin(a) * 9);
    f.round(9, () => f.bar(V(9.2, -5, 0), V(9.2, 4.9, 0), 0.24, 'burnt'), 0.2);
    // Three pipes run out of its back toward the wall.
    for (const k of [-1, 0, 1])
      f.pipe(
        [
          [2, 5.6, -3 + k * 1.1],
          [3, 5.8, -8 + k],
          [4, 5, -11 + k * 0.8],
          [5, -4, -12 + k * 0.8],
        ],
        0.4,
        'burnt',
        9,
      );
  });
  // The far one: a hat low down, and a tower through it with a walk, a rail and old cloth.
  f.at(8, 0.7, 13, 0, () => {
    wall(f, 5.6, 5.6, 2, 0.92);
    brim(f, 8.6, 6.2, 1, 4.6, 7);
    f.at(1, 6.6, 0, 0, () => {
      wall(f, 4.2, 7.4, 1, 0.94);
      slits(f, 4, 3.4, [Math.PI - 0.6, Math.PI + 0.5]);
      f.shaft([6, 6.2, 0.5], [0, 7.2, 0], 'burnt', { seg: 30, plate: 1.6 });
      for (const y of [8.8, 9.9]) f.hoop(5.9, 0.09, y, 'iron', 0, TAU, 32);
      f.round(16, () => {
        f.bar(V(5.9, 7.6, 0), V(5.9, 10, 0), 0.12, 'iron');
        f.bar(V(5.8, 7.2, 0), V(4, 5.2, 0), 0.2, 'iron', 4);
      });
      f.dyed('#8a6848', () =>
        f.turned(
          [
            [2.6, 7.6],
            [2.5, 13],
            [2.9, 13.2],
            [2.9, 13.9],
            [1.6, 14.8],
            [0.01, 15.1],
          ],
          [0, 0, 0],
          'copper',
          { seg: 26, plate: 1.4 },
        ),
      );
      for (const y of [9.2, 11, 12.8]) f.hoop(2.66, 0.13, y, 'iron', 0, TAU, 24);
      f.box([0.2, 1, 0.9], [-2.5, 10, 0], 'window');
      f.lamp(-3.6, 10.6, 0, 18, 1.4, 5);
      f.shaft([0.13, 0.07, 5], [0.8, 14.6, 0.6], 'iron', { seg: 5 });
      for (const [a, dye, long] of [
        [2.5, 'madder', 5.4],
        [3.2, 'beige', 4.4],
        [3.9, 'umber', 5],
      ] as const) {
        const at = (da: number, y: number, k = 1) =>
          V(Math.cos(a + da) * 6.1 * k, y, -Math.sin(a + da) * 6.1 * k);
        f.sail(
          [at(-0.17, 7.6), at(0.17, 7.6), at(0.13, 7.6 - long, 1.03), at(-0.13, 7.9 - long, 1.03)],
          0.2,
          dye,
          {
            fine: 0.35,
            torn: 0.4,
          },
        );
      }
    });
    slits(f, 5.4, 2.4, [Math.PI + 0.25, Math.PI - 0.6]);
  });
  // What joins them: thick low walls between, with a bench along.
  for (const [z, d] of [
    [-7.6, 1],
    [8, -1],
  ])
    f.at(4, 0.6, z, d * 0.25, () => {
      f.dyed(PLASTER[1], () => f.box([5, 5.4, 6], [1, -1, 0], 'sand', { taper: 0.86, plate: 9 }));
      f.dyed('#5b4436', () => f.box([6, 0.4, 7], [0.8, 4.4, 0], 'copper', { plate: 2 }));
      f.box([1, 0.2, 4], [-2.4, 0.9, 0], 'burnt', { plate: 1 });
    });
  pots(f, -4.4, 5.6, 3);
  pots(f, -3.4, -10.4, 9);
  lantern(f, -1.6, 3, -7.6);
}
