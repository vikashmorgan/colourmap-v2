/**
 * The three buildings that stand alone on Mars (docs/specs/drive-lone-buildings.md), drawn: a post
 * office for tin birds on stilts, a round pump station with red lamps, and a tower of scrap grown
 * round the slabs of an old wall. Their places and solids are lib/art/lone-buildings.ts. Each front
 * looks to +z in its own plan; people are 3 m tall.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  BIRDS,
  LONE,
  LONE_IDS,
  type LoneId,
  letterBirds,
  PIPES_LONG,
  SCRAP_GATE,
  STILTS,
  TANK,
} from '@/lib/art/lone-buildings';
import { MARS_LIGHT } from '@/lib/art/mars-light';
import { CampForge } from './canyon-camp';
import { chain } from './canyon-landmarks';
import type { Dye } from './cloth';
import { bakeLight, halos, rockShape, type Shade, type Spill, type Tone } from './copper';
import { thin } from './far-town';
import { AIR, inAir } from './mars-air';
import { chance } from './mars-land';
import { marsRock, noMoss } from './mars-rock';
import { forecourt, pipelines } from './red-lamp-forecourt';
import { LampLight } from './red-lamp-light';
import { scrapyard } from './scrapyard';
import { later } from './slices';
import {
  barrel,
  clothOf,
  crate,
  HALF,
  pools,
  type Smoke,
  sheetSkin,
  smokes,
  TAU,
  V,
} from './town-kit';

/** Past this far only the big plates are drawn (m), and nothing shorter than this is one. */
const FAR = 620;
const PLAIN = 1.7;

const TIN: Record<Tone, string> = {
  sand: '#a98c66',
  copper: '#8a5a3c',
  burnt: '#6a4128',
  iron: '#33231a',
};
const TIMBER = ['#6b4c35', '#7d5c40', '#5a3e2c', '#8a6a4a'];
const PINE = '#a27a50';
const BLUE = '#50666e';
const VERDIGRIS = '#4f7264';
const MINT = '#7f9c87';
const OCHRE = '#b4862c';
const MOSS = '#4d5b49';
/** Rust of many years. Asked 2026-12-29: "it's not green in color, it's more like old rust". */
const RUSTED = '#743f29';
const RED = '#ff3a20';

type Spot = [number, number, number];

/** Builds something against a wall that looks to +z: there +x is out, and +z runs to its right to left. */
const front = (f: CampForge, x: number, y: number, z: number, build: () => void) =>
  f.at(x, y, z, -HALF, build);

/** A rail from a to b on posts, `h` high. */
function rail(f: CampForge, a: Spot, b: Spot, h = 2) {
  const [p, q] = [V(...a), V(...b)];
  const up = V(0, h, 0);
  for (const k of [0.5, 1])
    f.bar(p.clone().addScaledVector(up, k), q.clone().addScaledVector(up, k), 0.16, 'burnt');
  const n = Math.max(1, Math.round(p.distanceTo(q) / 2.4));
  for (let i = 0; i <= n; i++) {
    const at = p.clone().lerp(q, i / n);
    f.bar(at, at.clone().add(up), 0.18, 'burnt');
  }
}

/** A ladder up from a to b, its rungs along x. */
function ladder(f: CampForge, a: Spot, b: Spot, wide = 1.7) {
  const [p, q] = [V(...a), V(...b)];
  for (const k of [-1, 1]) {
    const off = V((k * wide) / 2, 0, 0);
    f.bar(p.clone().add(off), q.clone().add(off), 0.22, 'sand');
  }
  const n = Math.round(p.distanceTo(q) / 1.15);
  for (let i = 1; i < n; i++) {
    const { x, y, z } = p.clone().lerp(q, i / n);
    f.bar(V(x - wide / 2, y, z), V(x + wide / 2, y, z), 0.15, 'sand');
  }
}

/** A dish on a short post, looking along `way` and up. */
function dish(f: CampForge, [x, y, z]: Spot, r: number, way: number, tip = 0.95) {
  f.bar(V(x, y - r * 1.2, z), V(x, y, z), 0.32, 'iron');
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(tip, way, 0, 'YXZ'));
  f.at(x, y, z, q, () => {
    f.dyed('#c7ad85', () =>
      f.turned(
        [
          [0.05, 0],
          [r * 0.45, r * 0.08],
          [r * 0.8, r * 0.26],
          [r, r * 0.44],
          [r * 1.03, r * 0.44],
          [r * 1.03, r * 0.38],
          [r * 0.82, r * 0.16],
          [r * 0.4, -r * 0.03],
          [0.05, -r * 0.08],
        ].reverse() as [number, number][],
        [0, 0, 0],
        'sand',
        { seg: 26, plate: 1.6 },
      ),
    );
    f.round(3, () => f.bar(V(r * 0.85, r * 0.32, 0), V(0, r * 0.95, 0), 0.09, 'iron'));
    f.shaft([0.22, 0.14, 0.6], [0, r * 0.85, 0], 'burnt', { seg: 8 });
  });
}

/** A mast with a comb of rods on it. */
function aerial(f: CampForge, [x, y, z]: Spot, h: number, turn: number) {
  f.bar(V(x, y, z), V(x, y + h, z), 0.24, 'iron', 6);
  f.at(x, y + h * 0.94, z, turn, () => {
    f.bar(V(-2.6, -0.5, 0), V(3.4, 0.8, 0), 0.13, 'iron');
    for (let i = 0; i < 8; i++) {
      const u = i / 7;
      const w = 1.7 - 0.9 * u;
      const [px, py] = [-2.4 + 5.6 * u, -0.45 + 1.2 * u];
      f.bar(V(px, py, -w), V(px, py, w), 0.09, 'iron');
    }
  });
  f.at(x, y + h * 0.6, z, turn + 1, () => {
    f.bar(V(0, 0, -1.8), V(0, 0, 1.8), 0.12, 'iron');
    for (const k of [-1.7, -0.9, 0.9, 1.7])
      f.shaft([0.2, 0.14, 1.5], [0, -0.2, k], 'sand', { seg: 7 });
  });
}

/** A red lamp: a ring of light on a thin post. */
function redRing(f: CampForge, [x, y, z]: Spot, h: number, r = 0.85, blink = 0) {
  f.bar(V(x, y, z), V(x, y + h, z), 0.16, 'iron');
  f.at(x, y + h + r, z, new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), HALF), () =>
    f.glowing(RED, () => {
      f.hoop(r, 0.15, 0, 'neon', 0, TAU, 20);
      f.shaft([r * 0.35, r * 0.35, 0.14], [0, -0.07, 0], 'neon', { seg: 10 });
    }),
  );
  f.lamp(x, y + h + r, z, 11, 1.1, 6.5, blink);
}

/* ── The Sky Post ─────────────────────────────────────────── */

/** A loft for tin birds, `w` by `h` by `d`, its foot at 0: rows of round-headed doors, some lit. */
function loft(f: CampForge, w: number, h: number, d: number, seed: number) {
  const c = chance(seed);
  f.dyed(PINE, () => f.box([w, h, d], [0, 0, 0], 'copper', { plate: 4 }));
  const wall = (long: number, deep: number) => {
    const n = Math.floor((long - 0.8) / 1.75);
    const rows = Math.floor((h - 0.5) / 2.05);
    for (let j = 0; j < rows; j++) {
      const y = 0.55 + j * 2.05;
      f.dyed(TIMBER[(seed + j) % 4], () =>
        f.box([0.75, 0.16, long], [deep + 0.2, y - 0.2, 0], 'burnt'),
      );
      for (let i = 0; i < n; i++) {
        const z = (i - (n - 1) / 2) * 1.75;
        if (c() < 0.07) {
          // Here a shutter hangs open.
          f.at(deep, y, z, 0.9 * (c() < 0.5 ? 1 : -1), () =>
            f.dyed(TIMBER[3], () => f.box([0.14, 1.45, 1.3], [0.2, 0, 0.7], 'sand')),
          );
        }
        const lit = c() < 0.24;
        f.box([0.14, 0.85, 0.94], [deep + 0.02, y, z], lit ? 'window' : 'iron');
        f.at(
          deep - 0.05,
          y + 0.85,
          z,
          new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), -HALF),
          () => f.shaft([0.47, 0.47, 0.14], [0, 0, 0], lit ? 'window' : 'iron', { seg: 10 }),
        );
      }
    }
    for (const k of [-1, 1]) f.box([0.3, h, 0.34], [deep + 0.05, 0, (k * long) / 2], 'burnt');
  };
  for (const [turn, long, deep] of [
    [-HALF, w, d / 2],
    [HALF, w, d / 2],
    [0, d, w / 2],
    [Math.PI, d, w / 2],
  ])
    f.at(0, 0, 0, turn, () => wall(long, deep));
}

/** A gable roof over `w` by `d`, `h` high, with boards that reach out past the walls. */
function gable(f: CampForge, w: number, d: number, h: number, y: number, seed: number) {
  const c = chance(seed);
  f.dyed(PINE, () =>
    f.cut(
      [
        [-d / 2, y],
        [d / 2, y],
        [0, y + h],
      ],
      w - 0.2,
      -w / 2 + 0.1,
      'copper',
    ),
  );
  const lean = Math.atan2(h, d / 2);
  const long = Math.hypot(h, d / 2) + 1.1;
  for (const k of [-1, 1])
    f.at(0, y + h, 0, new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), k * lean), () => {
      // Tin sheets, no two quite alike.
      const n = Math.round(w / 2.3);
      for (let i = 0; i < n; i++)
        f.dyed(c() < 0.78 ? VERDIGRIS : c() < 0.5 ? '#7a5238' : BLUE, () =>
          f.box(
            [(w + 1.6) / n - 0.06, 0.22 + 0.12 * c(), long + 0.5 * c()],
            [((i + 0.5) / n - 0.5) * (w + 1.6), 0.02 + 0.08 * c(), (k * long) / 2 - k * 0.1],
            'copper',
            { plate: 1.3 },
          ),
        );
    });
  f.box([w + 1.8, 0.4, 0.55], [0, y + h - 0.05, 0], 'burnt');
}

export function skyPost(f: CampForge) {
  const c = chance(7);
  const { deck } = STILTS;
  const legs = [-1, 1].flatMap((i) => [-1, 1].map((k) => [i, k] as const));
  /** A leg's middle at a height: they draw together a little going up. */
  const at = (i: number, k: number, y: number) => {
    const s = 1.1 - (0.12 * y) / deck;
    return V(i * STILTS.x * s, y, k * STILTS.z * s);
  };
  f.dyed(BLUE, () => {
    for (const [i, k] of legs) f.bar(at(i, k, -4), at(i, k, deck), 1.05, 'copper');
    for (const [y0, y1, flip] of [
      [1.5, 9, 0],
      [9.5, 17, 1],
      [17.5, 25, 0],
      [25.5, 33, 1],
    ])
      for (const s of [-1, 1]) {
        f.bar(at(flip ? -1 : 1, s, y0), at(flip ? 1 : -1, s, y1), 0.42, 'copper');
        f.bar(at(s, flip ? 1 : -1, y0), at(s, flip ? -1 : 1, y1), 0.42, 'copper');
      }
  });
  for (const y of [9.2, 17.2, 25.2])
    for (const s of [-1, 1]) {
      const [a, b] = [at(-1, s, y), at(1, s, y)];
      f.bar(a.setX(a.x - 0.9), b.setX(b.x + 0.9), 0.62, 'burnt');
      f.bar(at(s, -1, y), at(s, 1, y), 0.62, 'burnt');
    }
  // Struts into the rocks at its foot.
  for (const [i, k] of legs) f.bar(at(i, k, 8), V(i * 9, -2, k * 7), 0.5, 'burnt');
  // Plates bolted over the worst of the rust, and the box that runs the lamps.
  for (const [x, y, w, h, colour] of [
    [0.6, 10.4, 7.6, 5.4, '#86512f'],
    [1.4, 19, 6.6, 5, '#8c8a74'],
  ] as const) {
    f.dyed(colour, () =>
      f.box([w, h, 0.3], [x, y, at(1, 1, y).z + 0.75], 'copper', { plate: 2.6 }),
    );
    for (const i of [-1, 1])
      for (const j of [0.06, 0.94])
        f.box(
          [0.3, 0.3, 0.2],
          [x + i * (w / 2 - 0.4), y + h * j - 0.15, at(1, 1, y).z + 0.92],
          'iron',
        );
  }
  f.dyed(MOSS, () => f.box([3.4, 6, 2.6], [-6.4, 17.6, 2.4], 'copper', { plate: 2 }));
  f.box([2.6, 4.2, 0.2], [-6.4, 18.5, 3.75], 'iron');
  for (let j = 0; j < 5; j++)
    for (let i = 0; i < 4; i++)
      if (c() < 0.7)
        f.box(
          [0.3, 0.26, 0.16],
          [-7.3 + i * 0.6, 19 + j * 0.7, 3.88],
          c() < 0.4 ? 'window' : 'burnt',
        );
  f.lamp(-6.4, 20.4, 5, 7, 0.7, 2.2);
  f.pipe(
    [
      [-6.4, 23.6, 2.2],
      [-6.2, 27, 2.4],
      [-5.4, 30, 2.6],
      [-5.4, deck, 2.6],
    ],
    0.26,
    'iron',
    6,
  );
  // The landing half way up, where parcels wait, with the hoist.
  f.box([7.6, 0.4, 4.6], [8.6, 24.6, 1.6], 'burnt', { plate: 1.1 });
  f.bar(V(4.6, 17.6, 2.6), V(11.4, 24.6, 2.6), 0.4, 'burnt');
  f.bar(V(4.6, 17.6, 0.4), V(11.4, 24.6, 0.4), 0.4, 'burnt');
  rail(f, [12.2, 25, -0.6], [12.2, 25, 3.8], 1.7);
  rail(f, [6.2, 25, 3.8], [12.2, 25, 3.8], 1.7);
  crate(f, 8.4, 0.7, 1.6, 0.2, 25);
  crate(f, 10.3, 0.8, 1.3, -0.3, 25);
  crate(f, 8.5, 0.8, 1, 0.6, 26.6);
  ladder(f, [2.2, -1, 7.4], [2.2, deck + 1.4, 4.9]);

  // The deck on its joists.
  f.box([19, 0.7, 14], [0, deck, 0], 'burnt', { plate: 1.2 });
  for (let i = 0; i < 9; i++)
    f.dyed(TIMBER[i % 4], () =>
      f.box([0.6, 0.8, 15.4 + 0.8 * c()], [-8.8 + i * 2.2, deck - 0.8, 0], 'burnt'),
    );
  for (const s of [-1, 1]) {
    f.bar(at(-1, s, 27), V(-9, deck, s * 5.6), 0.5, 'burnt');
    f.bar(at(1, s, 27), V(9, deck, s * 5.6), 0.5, 'burnt');
  }
  const y = deck + 0.7;
  rail(f, [-9.3, y, 6.8], [0.8, y, 6.8]);
  rail(f, [3.6, y, 6.8], [9.3, y, 6.8]);
  rail(f, [-9.3, y, -6.8], [-9.3, y, 6.8]);
  rail(f, [9.3, y, -6.8], [9.3, y, 6.8]);
  rail(f, [-9.3, y, -6.8], [9.3, y, -6.8]);
  // The sorting room: old blue tin, a wide hatch framed in ochre, light inside.
  f.dyed(BLUE, () => f.box([11.4, 8, 9], [3, y, -1.2], 'copper', { plate: 6 }));
  f.box([5.6, 3.4, 0.2], [1.6, y + 2.6, 3.32], 'window');
  f.dyed(OCHRE, () => {
    for (const k of [-1, 1]) f.box([0.5, 4.4, 0.6], [1.6 + k * 3, y + 2.1, 3.4], 'copper');
    for (const k of [0, 3.9]) f.box([6.6, 0.5, 0.7], [1.6, y + 2.1 + k, 3.4], 'copper');
    f.box([2.6, 5, 0.3], [7, y, 3.35], 'copper', { plate: 1.4 });
  });
  // Pigeonholes in front of the light, full of letters.
  for (const k of [-1.8, 0, 1.8]) f.box([0.14, 3.4, 0.3], [1.6 + k, y + 2.6, 3.4], 'iron');
  f.box([5.4, 0.14, 0.3], [1.6, y + 4.2, 3.4], 'iron');
  for (let i = 0; i < 9; i++)
    f.dyed('#cbb68c', () =>
      f.box([0.5, 0.4 + 0.5 * c(), 0.16], [-0.9 + i * 0.6, y + 2.6 + (i % 2) * 1.75, 3.5], 'sand'),
    );
  f.lamp(1.6, y + 4.4, 4.6, 12, 1.7, 5);
  f.lamp(1.6, y + 4, 1, 16, 1, 0);
  // The porch to its left under a bent tin roof, with a bench and a lamp.
  for (const z of [-5.6, 5.6]) f.bar(V(-8.8, y, z), V(-8.8, y + 6.4, z), 0.3, 'burnt');
  for (let i = 0; i < 6; i++) {
    const [u, v] = [i / 6, (i + 1) / 6];
    const p = (k: number) => V(-10.6 + 8.6 * k, y + 5.9 + 2.3 * Math.sin(k * 1.9), 0);
    const [a, b] = [p(u), p(v)];
    const q = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), Math.atan2(b.y - a.y, b.x - a.x));
    f.at((a.x + b.x) / 2, (a.y + b.y) / 2, 0, q, () =>
      f.dyed(i % 3 === 1 ? '#7a4630' : '#8f5436', () =>
        f.box([a.distanceTo(b) + 0.12, 0.2, 13.4], [0, 0, 0], 'copper', { plate: 1.2 }),
      ),
    );
  }
  f.shaft([0.55, 0.12, 0.45], [-6.6, y + 5.6, 4.2], 'iron', { seg: 10 });
  f.shaft([0.22, 0.26, 0.4], [-6.6, y + 5.2, 4.2], 'neon', { seg: 8 });
  f.lamp(-6.6, y + 5.2, 4.2, 11, 1.6, 4.5);
  crate(f, -7.4, -2.6, 1.7, 0.1, y);
  barrel(f, -7.6, -0.2, y);
  // The washing, and a lit string along the rail.
  const dyes: Dye[] = ['madder', 'linen', 'beige', 'faded', 'linen', 'burgundy'];
  dyes.forEach((dye, i) => {
    const x = -1.4 + i * 1.75;
    f.cloth(V(x, y + 1.7, 7.15), V(x + 1.5, y + 1.7, 7.15), 1.8 + 0.8 * c(), dye, i + 3, 0.4);
  });
  // What hangs under it: cables, jars, a lantern, and the letter basket on its long rope.
  for (let i = 0; i < 9; i++) {
    const x = -8 + 16 * c();
    f.cable(
      [x, deck - 0.4, 6.6],
      [x + 2 + 3 * c(), deck - 0.4, 5 - 8 * c()],
      1.6 + 2.6 * c(),
      0.09,
    );
  }
  for (const [x, l] of [
    [-8.2, 2.6],
    [-6.6, 3.8],
    [-5.4, 2.2],
  ]) {
    f.bar(V(x, deck - l, 6.4), V(x, deck, 6.4), 0.07, 'iron');
    f.shaft([0.5, 0.42, 1.3], [x, deck - l - 1.3, 6.4], x < -8 ? 'burnt' : 'copper', { seg: 10 });
  }
  f.bar(V(11.2, 9, 3.4), V(11.2, 24.6, 3.4), 0.08, 'iron');
  f.shaft([0.7, 1, 1.4], [11.2, 7.6, 3.4], 'burnt', { seg: 10, plate: 0.8 });
  f.dyed('#d8c294', () => f.box([1, 0.7, 0.14], [11.2, 8.7, 3.4], 'sand'));

  // The lofts, wider than the room that carries them.
  const up = y + 8;
  f.box([17.4, 0.6, 11.4], [0, up, 0], 'burnt', { plate: 1.2 });
  for (const s of [-1, 1])
    for (const x of [-7.8, -3.4])
      f.bar(V(x + 2.6, up - 3.2, s * 3.4), V(x, up, s * 5.4), 0.34, 'burnt');
  f.at(-1.2, up + 0.6, 0, 0, () => {
    loft(f, 14.6, 8.8, 9.6, 5);
    gable(f, 14.6, 9.6, 5, 8.8, 3);
  });
  f.at(9.2, up - 3.2, 0.4, 0, () => {
    f.box([6.4, 0.4, 7.8], [0, -0.4, 0], 'burnt', { plate: 1.2 });
    loft(f, 5.6, 6.9, 7, 11);
    gable(f, 5.6, 7, 2.6, 6.9, 9);
    f.at(0.4, 8.2, 0, 0, () => {
      loft(f, 3.4, 4.8, 3.6, 17);
      gable(f, 3.4, 3.6, 1.6, 4.8, 13);
    });
  });
  // Landing boards for the birds.
  for (const [x, h] of [
    [-5, 2.7],
    [1.4, 4.7],
    [4, 0.7],
  ]) {
    f.box([3.4, 0.2, 2], [x, up + h, 5.8], 'burnt', { plate: 0.9 });
    f.bar(V(x, up + h - 1.5, 4.9), V(x, up + h, 6.6), 0.16, 'burnt');
  }
  const ridge = up + 14.6;
  dish(f, [-6.4, ridge + 2, 0], 2.6, 0.7);
  dish(f, [9.8, ridge + 0.4, 0.2], 2.9, 0.9, 0.8);
  aerial(f, [3.6, ridge - 0.6, 0], 13.4, 0.6);
  f.box([1.2, 1.6, 1.2], [-1.6, ridge - 0.6, 0.6], 'copper');
  f.glowing(RED, () => f.shaft([0.24, 0.24, 0.5], [3.6, ridge + 12.8, 0], 'neon', { seg: 8 }));
  f.lamp(3.6, ridge + 13.1, 0, 5, 0.8, 5, 2.4);
  // A post box at the foot of the ladder.
  f.dyed('#8a2c1e', () => {
    f.shaft([0.75, 0.75, 3], [5.2, -0.2, 8.6], 'copper', { seg: 14, plate: 2 });
    f.turned(
      [
        [0.95, 2.8],
        [0.95, 3.1],
        [0.01, 3.7],
      ],
      [5.2, 0, 8.6],
      'copper',
      { seg: 14 },
    );
  });
  f.box([0.8, 0.16, 0.2], [5.2, 2.1, 9.3], 'iron');
  f.shaft([0.2, 0.26, 0.4], [3.9, 3.4, 7.8], 'neon', { seg: 8 });
  f.bar(V(3.2, 4, 7.2), V(3.9, 4, 7.8), 0.1, 'iron');
  f.lamp(3.9, 3.2, 8.2, 11, 1.5, 4);
}

/* ── The Red Lamp Station ─────────────────────────────────── */

export function redStation(f: CampForge): Smoke[] {
  const c = chance(19);
  const { x: tx, z: tz, r, low, top } = TANK;
  // The hall: old rust on the left, ochre where the door is, a lean-to on the right.
  f.dyed(RUSTED, () => f.box([25, 14, 18], [-10.5, -3, -1], 'copper', { plate: 8 }));
  f.dyed(OCHRE, () => f.box([14.8, 14, 18.8], [9, -3, -1.2], 'copper', { plate: 7 }));
  f.box([42, 0.7, 23], [-2.6, 11, 0], 'iron', { plate: 3 });
  for (const [x, w, tilt] of [
    [-16, 13, 0.05],
    [-3, 12.6, 0.1],
    [9.6, 15, 0.16],
  ])
    f.at(x, 11.3, 10.4, new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), tilt), () =>
      f.dyed('#5c4030', () => f.box([w, 0.3, 6.4], [0, 0, 0], 'copper', { plate: 1.6 })),
    );
  for (const x of [-21.5, -9.5, 2.4, 16.6]) f.bar(V(x, -2, 12.4), V(x, 11, 12.4), 0.5, 'iron');
  // The slot of light over the door.
  front(f, 9.6, 7.3, 8.35, () => {
    f.box([0.5, 2.3, 7.6], [0, 0, 0], 'iron');
    for (let i = 0; i < 5; i++) f.box([0.3, 0.2, 7], [0.3, 0.3 + i * 0.42, 0], 'neon');
    // A plate door with a rounded window beside it, and a step.
    f.dyed('#a87c2c', () =>
      f.box([0.4, 5.4, 3.2], [0.1, 0.6 - 7.3, -1.2], 'copper', { plate: 1.8 }),
    );
    f.box([0.5, 5.7, 0.3], [0.15, 0.6 - 7.3, 0.6], 'iron');
    f.box([0.5, 5.7, 0.3], [0.15, 0.6 - 7.3, -3], 'iron');
    pane(f, [0.1, -2.8, 3], 1.3, 2.3);
    f.box([2.4, 0.6, 4.4], [1, -7.3, -1.2], 'iron', { plate: 1.5 });
  });
  f.lamp(9.6, 8, 10.4, 19, 2.4, 7);
  f.lamp(9.6, 3, 11, 13, 0.9, 0);
  f.lamp(6.6, 4.4, 9.6, 8, 0.8, 2.4);

  // The great turbine sunk in the left wall: its casing and rings (the blades turn, see `fan`).
  f.at(FAN.x, FAN.y, FAN.z, new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), HALF), () => {
    f.turned(
      [
        [5.6, -1.5],
        [6.2, -0.2],
        [6.2, 0.8],
        [5.6, 1.6],
        [5, 1.7],
        [4.7, 0.9],
        [4.7, -0.6],
      ],
      [0, 0, 0],
      'burnt',
      { seg: 36, plate: 2 },
    );
    f.shaft([4.8, 4.8, 0.3], [0, -0.9, 0], 'iron', { seg: 30 });
    f.round(16, () => f.box([0.5, 0.4, 0.5], [5.9, 0.9, 0], 'iron'));
  });
  f.lamp(FAN.x, FAN.y, FAN.z - 0.6, 6.5, 1.3, 0);
  f.pipe(
    [
      [-7, 2.4, 9],
      [-4.4, 2.4, 9.6],
      [-3.6, 4, 9.8],
      [-3.6, 11, 9.8],
    ],
    1.1,
    'copper',
    12,
  );

  // The round tower, rust all the way up, with the old ochre showing through in patches.
  f.dyed('#8a4e30', () =>
    f.turned(
      [
        [r * 1.1, low - 2],
        [r * 1.1, low + 9],
        [r * 1.1, low + 9],
        [r, low + 10.5],
        [r, low + 10.5],
        [r * 0.97, top - 4],
        [r * 0.97, top - 4],
        [r * 1.32, top],
      ],
      [tx, 0, tz],
      'copper',
      { seg: 44, plate: 9 },
    ),
  );
  f.dyed('#c0aa7a', () =>
    f.turned(
      [
        [r * 1.11, low + 1.5],
        [r * 1.11, low + 8.6],
      ],
      [tx, 0, tz],
      'copper',
      { seg: 16, plate: 3, from: -0.9, arc: 1.7 },
    ),
  );
  for (let i = 0; i < 22; i++) {
    const h = 1.6 + 4.6 * c();
    const y = low + 11 + (top - low - 20) * c();
    f.dyed(['#b58f34', '#c5a24a', '#a5673a'][i % 3], () =>
      f.turned(
        [
          [r + 0.07, y],
          [r + 0.05, y + h],
        ],
        [tx, 0, tz],
        'copper',
        { seg: 5, plate: 2, from: 0.1 + 1.5 * c(), arc: 0.09 + 0.26 * c() },
      ),
    );
  }
  for (const y of [low + 9, low + 17.5, top - 9, top - 4])
    f.at(tx, 0, tz, 0, () =>
      f.hoop(r * (y < low + 10 ? 1.12 : 1.005), 0.22, y, 'burnt', 0, TAU, 44),
    );
  f.at(tx, 0, tz, 0, () => {
    // The wide cap: struts under it, a rail round it.
    f.round(18, () => f.bar(V(r, top - 5, 0), V(r * 1.42, top - 0.4, 0), 0.34, 'iron'));
    f.shaft([r * 1.46, r * 1.46, 0.9], [0, top, 0], 'iron', { seg: 40, plate: 3 });
    for (const h of [1.2, 2.4]) f.hoop(r * 1.42, 0.12, top + 0.9 + h, 'burnt', 0.5, TAU - 1, 44);
    f.round(20, (i) => {
      if (i) f.bar(V(r * 1.42, top + 0.9, 0), V(r * 1.42, top + 3.3, 0), 0.16, 'burnt');
    });
    f.turned(
      [
        [r * 0.9, top + 0.9],
        [r * 0.86, top + 2],
        [0.01, top + 3.4],
      ],
      [0, 0, 0],
      'burnt',
      { seg: 30, plate: 2.6 },
    );
  });
  // The big snorkel on its head.
  const head = top + 1.6;
  f.dyed('#7a6350', () => {
    f.shaft([3, 2.7, 4.4], [tx + 1.4, head, tz], 'copper', { seg: 20, plate: 2 });
    f.pipe(
      [
        [tx + 1.4, head + 4, tz],
        [tx + 1.5, head + 7.4, tz + 0.2],
        [tx + 3.6, head + 9.6, tz + 1],
        [tx + 7, head + 9.2, tz + 2.2],
        [tx + 10.4, head + 7.6, tz + 3.2],
      ],
      2.3,
      'copper',
      16,
    );
  });
  const way = V(3.4, -1.6, 1).normalize();
  f.at(
    tx + 10.4,
    head + 7.6,
    tz + 3.2,
    new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), way),
    () => {
      f.turned(
        [
          [2.3, -0.8],
          [2.8, 0],
          [2.8, 1.8],
          [2.4, 1.9],
          [2.2, 0.2],
        ],
        [0, 0, 0],
        'burnt',
        { seg: 20 },
      );
      f.shaft([2.2, 2.2, 0.1], [0, 0.3, 0], 'deep', { seg: 18 });
      for (const y of [-3.6, -6.4]) f.hoop(2.36, 0.24, y, 'burnt', 0, TAU, 20);
    },
  );
  // Pipes up the front of the tower and over the roof.
  const face = tz + r;
  for (const [x, w, colour] of [
    [2.2, 1.05, '#85593f'],
    [5.2, 1.2, '#9a6b48'],
  ] as const) {
    f.dyed(colour, () =>
      f.pipe(
        [
          [x + 2.6, low, face + 2.6],
          [x + 2.4, low + 6, face + 2.6],
          [x + 0.6, low + 11, face + 1.7],
          [x, low + 15, face + 1.1],
          [x, top - 1, face + 1],
        ],
        w,
        'copper',
        12,
      ),
    );
    for (const y of [low + 16, low + 22, top - 6])
      f.at(x, y, face + 1.05, 0, () => f.hoop(w * 1.1, 0.2, 0, 'burnt', 0, TAU, 16));
  }
  f.dyed('#8d8578', () =>
    f.pipe(
      [
        [-15, low + 1, 2],
        [-15, low + 5.4, 2],
        [-12.6, low + 7.4, 2.6],
        [-6, low + 7.6, 4.6],
        [-0.6, low + 7.2, 7],
        [0.8, low + 4.6, 7.8],
        [0.9, low, 7.8],
      ],
      1.75,
      'copper',
      16,
    ),
  );
  for (const [x, y, z, a] of [
    [-10.4, low + 7.55, 3.2, 0.3],
    [-3.4, low + 7.5, 5.6, 0.36],
  ])
    f.at(x, y, z, new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -a, -HALF, 'YXZ')), () =>
      f.shaft([2.1, 2.1, 0.9], [0, -0.45, 0], 'burnt', { seg: 18 }),
    );
  // On the roof: the red stack, a shed with fins, tanks.
  f.dyed('#8c3524', () =>
    f.turned(
      [
        [2.5, low],
        [2.1, low + 4],
        [1.2, low + 9.6],
        [1.1, low + 13.6],
      ],
      [-10.6, 0, 6],
      'copper',
      { seg: 10, plate: 2 },
    ),
  );
  f.turned(
    [
      [1.5, low + 13.4],
      [1.6, low + 14.4],
      [1.9, low + 14.6],
      [0.01, low + 15.6],
    ],
    [-10.6, 0, 6],
    'burnt',
    { seg: 14 },
  );
  f.dyed(RUSTED, () =>
    f.box([8.6, 6.4, 7], [-18.4, low, -2], 'copper', { plate: 2.2, taper: 0.92 }),
  );
  for (let i = 0; i < 6; i++) f.box([7.4, 0.24, 0.5], [-18.4, low + 0.8 + i * 0.85, 1.55], 'iron');
  f.box([6.6, 4.4, 6], [14.2, low, -7], 'burnt', { plate: 2 });
  rail(f, [-22.6, low + 0.7, 11], [16.4, low + 0.7, 11], 2.2);
  // Its aerial, and the red lamps.
  f.bar(V(-15.6, low, 7), V(-15.6, low + 27, 7), 0.42, 'iron', 6);
  f.at(-15.6, low + 22.5, 7, 0.3, () => {
    for (const x of [-3.2, -1.1, 1.1, 3.2]) f.bar(V(x, -3, 0), V(x, 3, 0), 0.13, 'iron');
    for (const y of [-2.2, 0, 2.2]) f.bar(V(-3.2, y, 0), V(3.2, y, 0), 0.13, 'iron');
  });
  redRing(f, [-21.4, low, 9.6], 12.4, 0.95);
  redRing(f, [-17, low, 9.8], 9.8, 0.62, 3.1);
  redRing(f, [tx - 5, top + 0.9, tz + 7.6], 5.4, 0.95, 2.3);
  redRing(f, [18.6, 10.6, 5.6], 8.6, 0.95);
  redRing(f, [16.6, low, 8.8], 6, 0.58, 3.7);
  f.glowing(RED, () => {
    f.bar(V(-20.4, low + 12.8, 9.6), V(-11.8, low + 10.8, 7), 0.16, 'neon');
    f.bar(V(-16.6, low + 14, 9), V(-11.4, low + 12, 6.8), 0.12, 'neon');
  });
  // The lean-to on the right with the pump's arm, drums, and an old tank lying by.
  f.at(23, 8.8, -1, new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), -0.12), () =>
    f.dyed('#5c4030', () => f.box([13, 0.3, 17], [0, 0, 0], 'copper', { plate: 1.6 })),
  );
  for (const z of [-8.6, 6.8]) f.bar(V(28.6, -2, z), V(28.6, 8, z), 0.5, 'iron');
  f.box([1, 10, 14], [18, -2, -2], 'iron', { plate: 3 });
  f.at(17, 12.6, 8.4, new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), HALF), () => {
    f.shaft([3, 3, 2.2], [0, -1.1, 0], 'burnt', { seg: 22, plate: 2 });
    f.hoop(2.2, 0.35, 1.2, 'copper', 0, TAU, 22);
    f.shaft([1, 1, 0.5], [0, 1.1, 0], 'iron', { seg: 14 });
  });
  f.truss(V(17.4, 12.4, 9.2), V(25, 14.4, 9.2), 1.3, 0.26, 'burnt');
  f.truss(V(25, 14.4, 9.2), V(27.4, 7, 9.2), 1, 0.24, 'burnt');
  chain(f, 27.4, 7, 9.2, 4);
  for (const [x, z] of [
    [15, 11.4],
    [17, 12.2],
    [20.2, 10.8],
  ])
    f.at(x, 0, z, c() * 3, () => barrel(f, 0, 0));
  f.at(25, 1.3, 11.6, new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0.4, HALF)), () =>
    f.dyed('#7d3a28', () =>
      f.turned(
        [
          [0.01, -3.4],
          [1.2, -3.1],
          [1.7, -2.4],
          [1.7, 2.4],
          [1.2, 3.1],
          [0.01, 3.4],
        ],
        [0, 0, 0],
        'copper',
        { seg: 18, plate: 2 },
      ),
    ),
  );
  // Fins on the tower's flank, and the wires that hold it in a storm.
  f.at(tx + r + 1.6, 0, tz + 1.4, 0, () => {
    for (let i = 0; i < 7; i++)
      f.shaft([1.9, 1.9, 0.34], [0, low + 17 + i * 0.75, 0], 'iron', { seg: 18 });
    f.shaft([1, 1, 9], [0, low + 13, 0], 'burnt', { seg: 12 });
  });
  for (const [x, z] of [
    [42, 14],
    [40, -20],
    [-34, -20],
  ]) {
    f.cable([tx + Math.sign(x) * r * 1.3, top, tz + Math.sign(z) * 4], [x, -0.4, z], 2.4, 0.12);
    f.shaft([0.9, 0.5, 1.4], [x, -0.6, z], 'iron', { seg: 8 });
  }
  return [
    { at: V(-10.6, low + 15, 6), wide: 1.1, high: 30 },
    { at: V(tx + 11.6, head + 7, tz + 3.6), wide: 1.5, high: 24 },
  ];
}
/** The middle of the station's turbine. */
const FAN = { x: -13, y: 5.4, z: 8.6 };

function fan(f: CampForge) {
  const flat = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), HALF);
  f.at(0, 0, 0, flat, () => {
    f.round(11, () =>
      f.at(0, 0, 0, new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), 0.5), () =>
        f.box([3.6, 0.16, 1.5], [2.7, 0, 0], 'sand', { plate: 5 }),
      ),
    );
    f.turned(
      [
        [1.5, -0.7],
        [1.5, 0.3],
        [1.1, 0.9],
        [0.01, 1.3],
      ],
      [0, 0, 0],
      'copper',
      { seg: 20, plate: 1.4 },
    );
  });
}

/* ── The Scrap Tower ──────────────────────────────────────── */

const PAINTS = [
  '#6d3b28',
  '#4c6070',
  '#8a5a3a',
  '#5a4a3e',
  '#a07a34',
  '#54685c',
  '#7a4a34',
  '#43505a',
];

/** One room of a shack `w` wide and `h` high that looks to +z, out of whatever was at hand. */
function room(f: CampForge, w: number, h: number, d: number, seed: number) {
  const c = chance(seed);
  const paint = () => PAINTS[Math.floor(c() * PAINTS.length)];
  f.at(
    0,
    0,
    0,
    new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, 0.07 * (c() - 0.5))),
    () => {
      f.dyed(paint(), () => f.box([w, h, d], [0, 0, 0], 'copper', { plate: 4 }));
      // Boards and sheets nailed over it.
      front(f, 0, 0, d / 2 + 0.1, () => {
        const n = Math.max(2, Math.round(w / 1.6));
        for (let i = 0; i < n; i++) {
          if (c() < 0.3) continue;
          const z = ((i + 0.5) / n - 0.5) * w;
          const tall = h * (0.45 + 0.6 * c());
          f.dyed(c() < 0.4 ? TIMBER[i % 4] : paint(), () =>
            c() < 0.35
              ? f.sheet((w / n) * 1.1, tall, [0.1, c() * (h - tall), z], 'copper', 0.5)
              : f.box(
                  [0.16, tall, (w / n) * 0.9],
                  [0.05 + 0.1 * c(), c() * (h - tall), z],
                  'copper',
                  { plate: 1.4 },
                ),
          );
        }
        if (c() < 0.62) {
          const z = (c() - 0.5) * w * 0.55;
          pane(f, [0.3, h * 0.54, z], Math.min(1.9, w * 0.32), h * 0.36);
          if (c() < 0.5) f.lamp(1.2, h * 0.5, z, 8, 0.9, 2.6);
        }
      });
      // A roof that is too big for it, held up by a stick or two.
      f.at(
        0,
        h,
        0.7,
        new THREE.Quaternion().setFromEuler(
          new THREE.Euler(0.1 + 0.14 * c(), 0, 0.12 * (c() - 0.5)),
        ),
        () =>
          f.dyed(paint(), () =>
            f.box([w + 1.4, 0.18, d + 2.2], [0, 0.1, 0], 'copper', { plate: 1.3 }),
          ),
      );
      for (const k of [-1, 1])
        f.dyed(TIMBER[seed % 4], () =>
          f.bar(
            V((k * w) / 2, -1.6, d / 2 + 0.5),
            V((k * w) / 2, h + 0.4 + c(), d / 2 + 0.7),
            0.24,
            'copper',
          ),
        );
    },
  );
}

/** Long poles standing about a line from `a` to `b`, tied together by shorter ones. */
function poles(f: CampForge, a: Spot, b: Spot, n: number, spread: [number, number], seed: number) {
  const c = chance(seed);
  const [p, q] = [V(...a), V(...b)];
  const stand: [THREE.Vector3, THREE.Vector3][] = [];
  for (let i = 0; i < n; i++) {
    const off = V((c() - 0.5) * spread[0], 0, (c() - 0.5) * spread[1]);
    const [u, v] = [0.3 * c() * c(), 1 - 0.34 * c()];
    const [s, e] = [
      p.clone().lerp(q, u).add(off),
      p
        .clone()
        .lerp(q, v)
        .add(off.multiplyScalar(0.8 + 0.4 * c())),
    ];
    stand.push([s, e]);
    f.dyed(TIMBER[i % 4], () => f.bar(s, e, 0.34 + 0.3 * c(), 'copper'));
  }
  for (let i = 0; i < n * 1.4; i++) {
    const [s, t] = [stand[Math.floor(c() * n)], stand[Math.floor(c() * n)]];
    const u = 0.1 + 0.8 * c();
    const at = (l: typeof s, k: number) => l[0].clone().lerp(l[1], Math.min(1, Math.max(0, k)));
    const [m, o] = [at(s, u), at(t, u + 0.12 * (c() - 0.5))];
    const out = o.clone().sub(m).normalize().multiplyScalar(0.9);
    if (m.distanceTo(o) > 0.6)
      f.dyed(TIMBER[(i + 1) % 4], () => f.bar(m.sub(out), o.add(out), 0.22, 'copper'));
  }
}

/** A slab of the old wall: pale mint plaster over concrete, its edges bitten, its top broken off. */
function slab(f: CampForge, w: number, h: number, d: number, seed: number) {
  const c = chance(seed);
  const rows = Math.round(h / 1.5);
  const g = new THREE.BoxGeometry(w, h, d, 6, rows, 5);
  const p = g.attributes.position;
  // How far each corner is eaten in, row by row: the same for all the faces that meet there.
  const eaten = Array.from(
    { length: (rows + 1) * 4 },
    () => 0.07 * c() + (c() < 0.16 ? 0.13 * c() : 0),
  );
  const broken = Array.from({ length: 7 }, () => 3.4 * c());
  for (let i = 0; i < p.count; i++) {
    const [u, v] = [p.getX(i) / w, p.getZ(i) / d];
    const row = Math.round((p.getY(i) / h + 0.5) * rows);
    const corner = eaten[row * 4 + (u > 0 ? 1 : 0) + (v > 0 ? 2 : 0)];
    const edge = (Math.abs(u) * 2) ** 6 * (Math.abs(v) * 2) ** 6;
    const k = 1 - corner * edge * 1.1;
    const drop = row === rows ? broken[Math.round((u + 0.5) * 6)] : 0;
    p.setXYZ(i, p.getX(i) * k, p.getY(i) + h / 2 - drop, p.getZ(i) * k);
    // One place on one plate: plaster has no seams.
    g.attributes.uv.setXY(i, 0.5, 0.5);
  }
  const flat = g.toNonIndexed();
  flat.computeVertexNormals();
  f.dyed(MINT, () => f.add(flat, 'copper'));
  // Where the plaster fell off, and the bars that show at the top.
  for (let i = 0; i < h / 14; i++) {
    const s = 0.7 + 1.5 * c();
    const spot = new THREE.CylinderGeometry(s, s * 1.06, 0.2, 13).rotateX(HALF).scale(1.3, 0.8, 1);
    // A ragged edge: every point of the rim is pulled in by its own amount.
    const rim = Array.from({ length: 13 }, () => 0.62 + 0.5 * c());
    const q = spot.attributes.position;
    for (let j = 0; j < q.count; j++) {
      const k = Math.round((Math.atan2(q.getY(j), q.getX(j)) / TAU + 1) * 13) % 13;
      q.setXYZ(j, q.getX(j) * rim[k], q.getY(j) * rim[k], q.getZ(j));
    }
    for (let j = 0; j < spot.attributes.uv.count; j++) spot.attributes.uv.setXY(j, 0.5, 0.5);
    spot.translate((c() - 0.5) * (w - 3.6), h * (0.08 + 0.8 * c()), d / 2 + 0.02);
    f.dyed('#8d7c60', () => f.add(spot, 'copper'));
  }
  for (let i = 0; i < 5; i++) {
    const [x, z] = [(c() - 0.5) * w * 0.8, (c() - 0.5) * d * 0.7];
    f.bar(V(x, h - 4, z), V(x + 0.8 * (c() - 0.5), h + 2 * c(), z), 0.12, 'burnt');
  }
}

/** A lit window on a wall that looks to +x, its middle at y, z, in a frame of whatever was at hand. */
function pane(f: CampForge, [x, y, z]: Spot, w: number, h: number) {
  f.box([0.2, h, w], [x, y - h / 2, z], 'window');
  for (const k of [-1, 1]) {
    f.box([0.34, h + 0.5, 0.2], [x + 0.06, y - h / 2 - 0.25, z + (k * w) / 2], 'burnt');
    f.box([0.4, 0.2, w + 0.5], [x + 0.06, y + (k * h) / 2 - 0.1, z], 'burnt');
  }
  f.box([0.26, h, 0.1], [x + 0.04, y - h / 2, z + w * 0.08], 'iron');
  f.box([0.26, 0.1, w], [x + 0.04, y + h * 0.1, z], 'iron');
}

export function scrapTower(f: CampForge) {
  const c = chance(29);
  /** Shacks in a row at one height, along x. */
  const row = (
    x0: number,
    x1: number,
    y: number,
    z: number,
    tall: number,
    deep: number,
    seed: number,
  ) => {
    const r = chance(seed);
    let x = x0;
    for (let i = 0; x < x1 - 1.6; i++) {
      const w = Math.min(x1 - x, 3.4 + 3 * r());
      const h = tall * (0.75 + 0.4 * r());
      f.at(x + w / 2, y + 0.7 * (r() - 0.5), z + 1.8 * (r() - 0.5), 0, () =>
        room(f, w, h, deep, seed + i * 3 + 1),
      );
      x += w;
    }
  };
  const back = (build: () => void) => f.at(0, 0, 0, Math.PI, build);
  const lean = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.012, 0, 0.032));
  f.at(0, 0, 0, lean, () => {
    // Two slabs with a dark cleft between them, poles tied all round.
    f.at(-5.6, -4, 0, 0, () => slab(f, 7.4, 55, 9, 3));
    f.at(5.6, -4, 0.6, 0, () => slab(f, 9.6, 56, 10, 8));
    f.dyed('#2c201a', () => f.box([4, 52, 6], [0, -3, -1], 'burnt', { plate: 5 }));
    for (let y = 6; y < 48; y += 7)
      f.box([5, 0.4, 1], [-0.4, y, 3 + c()], c() < 0.35 ? 'window' : 'burnt');
    f.lamp(-0.4, 14, 5, 12, 0.9, 3);
    f.lamp(-0.4, 35, 5, 12, 0.9, 3);
    poles(f, [-11, -3, 0], [-13, 52, 0], 17, [3.4, 11], 5);
    poles(f, [11.6, -3, 0], [14, 54, 0], 17, [3.6, 11], 9);
    poles(f, [0, -3, -6.6], [0, 52, -7.6], 14, [18, 2.4], 13);
    ladder(f, [-5.6, -1, 5.4], [-5.6, 44, 5.2], 1.9);
    // It widens to the first terrace: raking poles, a deck, and rooms all round.
    for (let i = 0; i < 9; i++) {
      const u = i / 8 - 0.5;
      f.dyed(TIMBER[i % 4], () => {
        f.bar(V(u * 22, 36, 5), V(u * 34, 49, 10.4), 0.46, 'copper');
        f.bar(V(u * 22, 36, -5), V(u * 34, 49, -10.4), 0.46, 'copper');
        f.bar(V(-11, 34, u * 12), V(-19, 49, u * 19), 0.46, 'copper');
        f.bar(V(12, 34, u * 12), V(18, 49, u * 19), 0.46, 'copper');
      });
    }
    f.box([36, 0.8, 21], [-0.6, 48.4, 0], 'burnt', { plate: 1.8 });
    row(-18, 17, 49.2, 7.6, 7.4, 6, 40);
    back(() => row(-17, 18, 49.2, 7.6, 7.4, 6, 60));
    f.at(0, 0, 0, HALF, () => row(-7, 7, 49.2, 14.4, 6.4, 5, 80));
    f.at(0, 0, 0, -HALF, () => row(-7, 7, 49.2, 15.4, 6.4, 5, 90));
    rail(f, [-18.6, 49.2, 10.6], [17.2, 49.2, 10.6], 1.8);
    f.dyed('#a3402c', () =>
      f.at(4, 58.6, 9, new THREE.Quaternion().setFromEuler(new THREE.Euler(0.42, 0.1, -0.08)), () =>
        f.box([9, 0.2, 6], [0, 0, 0], 'copper', { plate: 1.4 }),
      ),
    );
    // The second: narrower, lighter, set back to the left.
    f.box([27, 0.7, 17], [-3.4, 59, 0], 'burnt', { plate: 1.6 });
    row(-16, 8, 59.7, 5.8, 6.8, 5, 120);
    back(() => row(-8, 16, 59.7, 5.8, 6.8, 5, 140));
    f.at(0, 0, 0, HALF, () => row(-6, 6, 59.7, -13.6, 6, 4, 160));
    rail(f, [-16.8, 59.7, 8.4], [9.8, 59.7, 8.4], 1.8);
    row(-13, 3, 68, 4.6, 5.8, 5, 170);
    back(() => row(-3, 13, 68, 4.6, 5.8, 5, 190));
    f.dyed('#5f8f94', () => f.box([13, 1.8, 0.3], [-7, 60, 9], 'copper', { plate: 2 }));
    poles(f, [13, 48, 0], [11, 80, 0], 15, [5, 11], 23);
    // The wing: the plane whose wall this was lends it a roof, far out over the desert.
    f.at(-2, 80, 0, new THREE.Quaternion().setFromEuler(new THREE.Euler(0.04, 0, -0.2)), () => {
      const plank = (x0: number, x1: number, w0: number, w1: number, colour: string) => {
        const g = new THREE.BoxGeometry(x1 - x0, 0.7, 1, 6, 1, 6);
        const p = g.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const u = p.getX(i) / (x1 - x0) + 0.5;
          p.setZ(i, p.getZ(i) * (w0 + (w1 - w0) * u) + 2.4 * u);
          p.setX(i, p.getX(i) + (x0 + x1) / 2);
          g.attributes.uv.setXY(i, p.getX(i) / 3, p.getZ(i) / 3);
        }
        g.computeVertexNormals();
        f.dyed(colour, () => f.add(g, 'copper'));
      };
      plank(-14, 14, 21, 17, '#6e5a48');
      plank(14.1, 30, 17, 12, '#7d4a34');
      plank(30.1, 45, 12, 5.4, '#6e5a48');
      for (let i = 0; i < 13; i++)
        f.box([0.36, 0.5, 19 - i * 0.95], [-12 + i * 4.3, 0.3, 0.6 + i * 0.16], 'burnt');
      for (let i = 0; i < 7; i++)
        f.box([0.3, 0.3, 5 + 5 * c()], [40 + i * 0.9, -0.2, 1 + 2 * c()], 'burnt');
    });
    for (const z of [-5, 0, 5]) {
      f.truss(V(12, 66, z), V(29, 73, z * 0.8 + 1), 1.2, 0.3, 'burnt');
      f.bar(V(13, 58, z), V(23, 70, z * 0.9), 0.5, 'burnt');
    }
    for (const [x, l] of [
      [24, 7],
      [31, 11],
      [36, 5],
    ])
      chain(f, x, 80 - x * 0.24, 3, l);
    f.shaft([0.8, 0.5, 1.2], [31, 60.4, 3], 'burnt', { seg: 10 });
    f.shaft([0.4, 0.4, 0.5], [31, 60, 3], 'neon', { seg: 8 });
    f.lamp(31, 60, 3, 14, 1.4, 7);
    // The crown: a fin of the wall between poles that go on into the sky.
    f.at(-3.4, 80, 0.4, new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), 0.12), () => {
      f.dyed(MINT, () =>
        f.cut(
          [
            [-4.6, 0],
            [4.6, 0],
            [3.4, 13],
            [0.2, 19],
            [-3, 17],
          ],
          1.6,
          -0.8,
          'copper',
        ),
      );
      f.dyed(MINT, () => f.box([6, 15, 2.2], [3.4, -1, 2.6], 'copper', { plate: 3, taper: 0.7 }));
    });
    poles(f, [-10, 66, 0], [-9.4, 110, 0.6], 24, [7.6, 8], 31);
    poles(f, [-1, 76, 0], [-1.6, 101, 0], 9, [5, 5], 37);
    f.box([7, 0.5, 6], [-9.6, 95, 0], 'burnt', { plate: 1.2 });
    f.glowing(RED, () => f.shaft([0.35, 0.35, 0.8], [-9.4, 109, 0.4], 'neon', { seg: 8 }));
    f.lamp(-9.4, 109.6, 0.4, 7, 0.9, 7, 3.3);
    aerial(f, [-13.6, 78, 2], 17, 0.4);
    // Long cloths down its front.
    f.cloth(V(8, 47.6, 10.6), V(12.4, 47.6, 10.6), 15, 'madder', 5, 0.7, { woven: true });
    f.cloth(V(-13.8, 47.6, 10.4), V(-10.6, 47.6, 10.4), 10, 'beige', 8, 0.8);
    f.cable([-18, 50, 8], [-31, 0, 14], 3, 0.12);
  });
  // The shacks at its foot.
  row(-21, -8, -0.4, 7.4, 5.4, 6, 210);
  row(-19, -11, 5.4, 6.4, 4.4, 5, 230);
  row(2, 12, -0.4, 8, 4.8, 5, 240);
  back(() => row(-12, 12, -0.4, 7, 5, 6, 250));
  f.at(-24.5, -1.4, 4, 0.6, () =>
    f.dyed('#a9a184', () =>
      f.turned(
        [
          [4.4, 0],
          [4.2, 3.6],
          [3, 6.4],
          [0.01, 7.4],
        ],
        [0, 0, 0],
        'copper',
        { seg: 12, plate: 2.4, from: 0.4, arc: 4.2 },
      ),
    ),
  );
  // The way through: a bridge of junk under a blue sail, joined to the small tower beyond.
  const { x0, x1, high } = SCRAP_GATE;
  f.box([x1 - x0 + 8, 0.7, 10], [(x0 + x1) / 2, high, 0], 'burnt', { plate: 1.6 });
  row(x0 - 1, x1 + 1, high + 0.7, 2.6, 5.4, 5, 270);
  back(() => row(-x1 - 1, -x0 + 1, high + 0.7, 2, 5.4, 4, 280));
  f.sail(
    [
      V(x0 - 2, high + 9, 6),
      V(x1 + 2, high + 8, 6.6),
      V(x1 + 1, high + 9.4, -5),
      V(x0 - 1, high + 10, -5),
    ],
    1.6,
    'faded',
    { fine: 0.5 },
  );
  for (const k of [-1, 1])
    for (const [a, b] of [
      [x0, x0 + 4.4],
      [x1, x1 - 4.4],
    ])
      f.bar(V(a, high - 6, k * 4), V(b, high, k * 4), 0.4, 'burnt');
  f.shaft([0.3, 0.36, 0.6], [(x0 + x1) / 2, high - 2.2, 3.4], 'neon', { seg: 8 });
  f.bar(V((x0 + x1) / 2, high - 1.6, 3.4), V((x0 + x1) / 2, high, 3.4), 0.08, 'iron');
  f.lamp((x0 + x1) / 2, high - 2, 3.4, 17, 1.8, 6);

  f.at(35, 0, 0, new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, -0.05)), () => {
    f.at(0, -4, -1, 0, () => slab(f, 15, 13, 11, 15));
    f.at(-1, -4, -1.4, 0, () => slab(f, 10, 27, 8, 21));
    // The great corrugated sheet leaning on its face.
    front(f, -4, 0.4, 6.6, () => {
      f.dyed('#a4683f', () => f.sheet(8.4, 27, [0, 0, 0], 'copper', 1.2));
      f.dyed('#5e6b70', () => f.sheet(3.6, 15, [0.24, 9, -2.4], 'copper', 1.2));
    });
    row(1.4, 9.6, 8, 6, 5.4, 6, 300);
    row(0.4, 9, 14.6, 5, 5.4, 6, 310);
    back(() => row(-8, 6, 8.6, 5, 5.6, 5, 320));
    row(-6, 5, 23, 0.6, 5, 8, 330);
    poles(f, [-1, 20, 0], [-2, 47, 0], 11, [4.6, 4.6], 41);
    // A yellow pod on top: whoever lives here sees everybody first.
    f.dyed('#d2a02c', () =>
      f.turned(
        [
          [0.01, 36],
          [1.7, 36.6],
          [2.1, 38],
          [2.1, 43.6],
          [1.6, 45.4],
          [0.01, 46.4],
        ],
        [-3.4, 0, 1.4],
        'copper',
        { seg: 20, plate: 2 },
      ),
    );
    f.at(-3.4, 41.4, 3.4, new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), HALF), () => {
      f.shaft([0.85, 0.85, 0.2], [0, 0, 0], 'window', { seg: 14 });
      f.hoop(0.9, 0.16, 0.2, 'iron', 0, TAU, 16);
    });
    f.lamp(-3.4, 41.4, 4.6, 9, 1.2, 4);
    ladder(f, [-3.4, 26, 3.8], [-3.4, 37, 3.6], 1.3);
  });
  f.cable([14, 47, 6], [32, 44, 2], 4, 0.12);
  f.cable([16, 52, 8], [37, 30, 5], 5, 0.12);
  // What fell off it.
  for (const [x, z, a] of [
    [-6, 13, 0.4],
    [9, 14, 1.9],
    [40, 11, 0.8],
    [-24, 12, 2.6],
  ]) {
    f.at(x, 0, z, a, () => {
      f.dyed(PAINTS[Math.floor(c() * 8)], () =>
        f.at(0, 0.2, 0, new THREE.Quaternion().setFromEuler(new THREE.Euler(0.14, 0, 0.1)), () =>
          f.box([4.6, 0.18, 2.6], [0, 0, 0], 'copper', { plate: 1.3 }),
        ),
      );
      f.bar(V(-3, 0.1, 1.6), V(4, 0.8, -1), 0.34, 'burnt');
    });
  }
  barrel(f, 13.4, 8);
  crate(f, 27.6, 9.4, 1.8, 0.3);
  crate(f, 29.6, 9.8, 1.3, 0.9);
}

/* ── The letter birds ─────────────────────────────────────── */

/** A tin bird with a letter in its claws, 1 m from beak to tail, flying to +z. `aBend` is how far out
 * along its wing a point lies. */
function birdShape(): THREE.BufferGeometry {
  const pos: number[] = [];
  const bend: number[] = [];
  const col: number[] = [];
  const tint = new THREE.Color();
  const tri = (colour: string, ...p: [number, number, number, number?][]) => {
    tint.set(colour);
    for (const [x, y, z, b = 0] of p) {
      pos.push(x, y, z);
      bend.push(b);
      col.push(tint.r, tint.g, tint.b);
    }
  };
  // The body: a long lozenge folded out of four sheets a side.
  const beak: Spot = [0, 0.03, 0.56];
  const tail: Spot = [0, 0.03, -0.3];
  const ring: Spot[] = [
    [0, 0.13, 0.16],
    [0.12, 0, 0.12],
    [0, -0.12, 0.1],
    [-0.12, 0, 0.12],
  ];
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % 4];
    tri('#b98b5e', a, b, beak);
    tri('#8c6444', b, a, tail);
  });
  tri('#74523a', [0, 0.04, -0.24], [0.17, 0.03, -0.56], [-0.17, 0.03, -0.56]);
  for (const k of [-1, 1]) {
    const w = (x: number, z: number): [number, number, number, number] => [
      k * x,
      0.05,
      z,
      x - 0.08,
    ];
    tri('#a77d56', w(0.08, 0.26), w(0.5, 0.27), w(0.08, -0.12));
    tri('#8c6444', w(0.5, 0.27), w(0.46, -0.08), w(0.08, -0.12));
    tri('#74523a', w(0.5, 0.27), w(0.98, -0.04), w(0.46, -0.08));
  }
  tri('#e4d3ac', [-0.14, -0.2, 0.2], [0.14, -0.2, 0.2], [0.14, -0.2, 0]);
  tri('#e4d3ac', [-0.14, -0.2, 0.2], [0.14, -0.2, 0], [-0.14, -0.2, 0]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('aBend', new THREE.Float32BufferAttribute(bend, 1));
  g.computeVertexNormals();
  return g;
}

function birds(): { mesh: THREE.InstancedMesh; update(t: number): void } {
  const geo = birdShape();
  const wing = new THREE.InstancedBufferAttribute(new Float32Array(BIRDS), 1);
  wing.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('aWing', wing);
  const mat = new THREE.MeshLambertMaterial({
    vertexColors: true,
    side: THREE.DoubleSide,
    flatShading: true,
  });
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nattribute float aBend; attribute float aWing;',
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        transformed.y += aBend * aWing * (0.55 + 0.5 * aBend);
        transformed.x *= 1.0 - 0.22 * abs(aWing) * step(0.001, aBend);`,
      );
  };
  const mesh = new THREE.InstancedMesh(geo, inAir(mat, { key: 'letter-birds' }), BIRDS);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.userData.birds = BIRDS;
  // Never culled by where they were at first.
  mesh.boundingSphere = new THREE.Sphere(V(0, 48, 0), 90);
  const o = new THREE.Object3D();
  const update = (t: number) => {
    letterBirds(t).forEach((b, i) => {
      o.position.set(b.x, b.y, b.z);
      o.rotation.set(0, b.yaw, 0);
      o.scale.setScalar(2.1);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
      wing.setX(i, b.wing);
    });
    mesh.instanceMatrix.needsUpdate = true;
    wing.needsUpdate = true;
  };
  update(0);
  return { mesh, update };
}

/* ── What they stand among ────────────────────────────────── */

/** Broken rocks round each foot: where, how big, how they are stretched, and their run of chance. */
const ROCKS: Record<LoneId, [number, number, number, [number, number, number], number][]> = {
  post: [
    [-10.5, 3, 5.4, [1.2, 1, 0.95], 12],
    [10.5, 4.5, 4.8, [1, 1.3, 0.9], 37],
    [-3.4, -8.6, 4.2, [1.4, 0.8, 0.9], 64],
    [7, -8, 3, [1.1, 0.7, 1], 85],
    [-15.6, 8.4, 2, [1.3, 0.7, 1], 21],
    [14.4, 10, 1.6, [1, 0.8, 1.2], 33],
  ],
  station: [
    [-30, -10, 3, [1.3, 0.7, 1], 45],
    [-34, -6.4, 1.5, [1, 0.8, 1.2], 52],
    [34, -10, 3.6, [1, 0.8, 1.3], 71],
  ],
  scrap: [
    [-32, -4, 4.6, [1.3, 0.8, 1], 18],
    [50, 4, 3.8, [1, 0.9, 1.3], 27],
    [18, -17, 3, [1.4, 0.7, 1], 93],
  ],
};

function rocks(id: LoneId, sun: THREE.Vector3): THREE.Mesh {
  const one = mergeGeometries(
    ROCKS[id].map(([x, z, r, shape, seed]) => {
      const cuts = [0, 1, 2].map((k) => {
        const a = seed + k * 2.1;
        return { n: V(Math.cos(a), 0.35 + 0.4 * k, Math.sin(a)).normalize(), h: r * 0.72 };
      });
      return rockShape({ r, seed, shape, cuts }, 9, V(x, r * shape[1] * 0.3, z)).geo;
    }),
  ) as THREE.BufferGeometry;
  bakeLight(one, sun, [], []);
  noMoss(one);
  const m = new THREE.Mesh(one, marsRock());
  m.name = 'rocks';
  return m;
}

/* ── All three ────────────────────────────────────────────── */

/** Balls that throw each building's big shadows on itself. */
const SHADES: Record<LoneId, Shade[]> = {
  post: [[0, 50, 0, 7]],
  station: [[TANK.x, 30, TANK.z, 8]],
  scrap: [
    [0, 56, 0, 10],
    [-3, 70, 0, 8],
  ],
};

export interface LoneView {
  group: THREE.Group;
  update(t: number): void;
  /** The Red Lamp Station's own light, once it is built. */
  lamp(): LampLight | null;
}

/** `ids`: which of them; the story has only the station (docs/specs/drive-story.md), turned another
 * `quarter` into the sun, its old road all along: `road` is from where to where, along its front. */
export function loneBuildings(
  floor: number,
  ids: readonly LoneId[] = LONE_IDS,
  {
    road = [-PIPES_LONG, PIPES_LONG],
    quarter,
  }: { road?: readonly [number, number]; quarter?: number } = {},
): LoneView {
  let lamp: LampLight | null = null;
  const group = new THREE.Group();
  const moving: ((t: number) => void)[] = [];
  const skin = sheetSkin('lone', '1.0, 0.42, 0.13');
  const plain = (geo: THREE.BufferGeometry) => {
    const far = geo.clone();
    thin(far, PLAIN);
    return far;
  };
  const settle = (f: CampForge, sun: THREE.Vector3, shades: Shade[], spills: Spill[]) => {
    const made = f.finish(sun, shades, spills, skin);
    made.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const m = o.material as THREE.Material;
      if (!m.userData.air) inAir(m, { key: 'lone-light' });
    });
    return made;
  };
  const build = (id: LoneId) => {
    const b = { ...LONE[id], quarter: quarter ?? LONE[id].quarter };
    const place = new THREE.Group();
    place.name = `lone-${id}`;
    place.position.set(b.x, floor, b.z);
    place.rotation.y = b.quarter * HALF;
    group.add(place);
    // The sun as the building's own plan sees it.
    const sun = V(...MARS_LIGHT).applyAxisAngle(V(0, 1, 0), -b.quarter * HALF);
    const f = new CampForge(TIN);
    let smoke: Smoke[] = [];
    let leaks: Smoke[] = [];
    const near = new THREE.Group();
    // Close by, all of it; from far off the same building without its small pieces.
    const works = new THREE.LOD();
    place.add(works);
    later(() => {
      if (id === 'post') skyPost(f);
      else if (id === 'station') {
        smoke = redStation(f);
        forecourt(f);
        leaks = pipelines(f, PIPES_LONG);
      } else scrapTower(f);
    });
    later(() => {
      near.add(settle(f, sun, SHADES[id], f.spills));
      if (f.lot.count) near.add(clothOf(f));
      works.addLevel(near, 0);
    });
    later(() => {
      const far = new THREE.Group();
      near.traverse((o) => {
        if (o instanceof THREE.Mesh) far.add(new THREE.Mesh(plain(o.geometry), o.material));
      });
      works.addLevel(far, FAR, 0.05);
      const red = f.spills.filter((s) => s.halo >= 5 && (s.blink > 0 || s.power === 1.1));
      const warm = f.spills.filter((s) => !red.includes(s));
      place.add(halos(warm, AIR.uAirT), halos(red, AIR.uAirT, RED));
      const low = f.spills.filter((s) => s.at.y < 14 && s.halo > 0);
      place.add(
        pools(
          low.map((s) => ({ x: s.at.x, z: s.at.z, r: s.reach * 1.2, power: 0.3 })),
          () => 0,
          '#ff7a2c',
        ),
      );
      place.add(rocks(id, sun));
      if (smoke.length) place.add(smokes(smoke, '#4a3a32', '#8a5a3c', 0.34));
      if (id === 'post') {
        const flock = birds();
        place.add(flock.mesh);
        moving.push(flock.update);
      }
      if (id === 'station') {
        place.add(smokes(leaks, '#a98a68', '#ffc890', 0.4), scrapyard(road));
        lamp = new LampLight();
        place.add(lamp.group);
        const g = new CampForge(TIN);
        fan(g);
        const wheel = settle(g, sun, [], []);
        wheel.position.set(FAN.x, FAN.y, FAN.z + 0.3);
        wheel.name = 'fan';
        place.add(wheel);
        moving.push((t) => {
          wheel.rotation.z = t * 0.7;
        });
      }
    });
  };
  for (const id of ids) build(id);
  return {
    group,
    update(t) {
      for (const go of moving) go(t);
      lamp?.update(t);
    },
    lamp: () => lamp,
  };
}
