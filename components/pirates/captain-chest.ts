/**
 * What is under the captain's coat (docs/specs/drive-pirates.md). Asked 2026-12-26: "the breastplate
 * looks too medieval … I'd like it to be more robotic". So no straps, buckles or belly plates: the
 * body of a machine, in shells with thin gaps, over a waist of rings and pistons. Three of them.
 *
 * On the Rebels' bones: the waist is at y 0, the shoulders at 0.49, the neck at 0.6, facing +z.
 */

import * as THREE from 'three';
import { DARK, type Mats, STEEL } from '@/components/mothership/metals';
import {
  clamp,
  cord,
  Piece,
  type Point,
  plate,
  put,
  sheet,
  through,
} from '@/components/mothership/tailor';

/** The chest of a captain with an iron head, and golden chrome for a copper one. */
export const IRON_CHEST = { plate: '#7d746c', second: '#4a423c' };
export const GOLD_CHEST = { plate: '#b67c40', second: '#6b4a2a', polish: 0.18 };

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export const CHESTS = ['shell', 'window', 'blocks'] as const;
export type ChestKind = (typeof CHESTS)[number];
export interface ChestTone {
  plate: string;
  second: string;
  /** How rough the shells are, 0 a mirror; left out they are the same worn metal as the rest. */
  polish?: number;
}

const side = through([
  [0.132, 0],
  [0.136, 0.1],
  [0.168, 0.2],
  [0.21, 0.32],
  [0.226, 0.42],
  [0.206, 0.51],
  [0.13, 0.575],
  [0.07, 0.6],
]);
/** Half its width at a height. */
const half = (y: number) => {
  let [lo, hi] = [0, 1];
  for (let i = 0; i < 14; i++) {
    const m = (lo + hi) / 2;
    if (side(m).y < y) lo = m;
    else hi = m;
  }
  return side(lo).x;
};
/** On the chest, `x` round it from the middle of the front: broad and flat in front, with corners. */
const skin = (x: number, y: number, off: number) => {
  const a = x / 0.2;
  const [s, c] = [Math.sin(a), Math.cos(a)];
  const w = half(clamp(y, 0, 0.598));
  const n = 2.7;
  const r = (Math.abs(s / w) ** n + Math.abs(c / (w * 0.74)) ** n) ** (-1 / n) + off;
  return V(s * r, y, c * r);
};

const mirror = (o: Point[]) => o.map(([x, y]): Point => [-x, y]);
/** The same outline with its corners rounded by `r`. */
function rounded(o: Point[], r: number): Point[] {
  const out: Point[] = [];
  o.forEach((q, i) => {
    const [a, b] = [o[(i + o.length - 1) % o.length], o[(i + 1) % o.length]];
    const to = (e: Point): Point => {
      const l = Math.hypot(e[0] - q[0], e[1] - q[1]);
      const k = Math.min(0.45, r / l);
      return [q[0] + (e[0] - q[0]) * k, q[1] + (e[1] - q[1]) * k];
    };
    const [p0, p1] = [to(a), to(b)];
    for (let k = 0; k <= 4; k++) {
      const t = k / 4;
      const f = (j: 0 | 1) => (1 - t) ** 2 * p0[j] + 2 * t * (1 - t) * q[j] + t * t * p1[j];
      out.push([f(0), f(1)]);
    }
  });
  return out;
}

interface Lay {
  off?: number;
  thick?: number;
  r?: number;
  twice?: boolean;
  what?: 'metal' | 'glass';
}
/** How small the triangles of a shell are (m): on a computer, and on a phone. */
class Shells extends Piece {
  /** The shells themselves, apart from the dark machine under them, so they can be polished. */
  readonly skins = new Piece();
  constructor(readonly fine: boolean) {
    super();
  }
}
const CUT = [0.02, 0.045];
/** One shell, or the same on both sides. */
function lay(p: Shells, o: Point[], colour: string, l: Lay = {}) {
  const { off = 0.006, thick = 0.014, r = 0.016, twice = true, what = 'metal' } = l;
  const cut = {
    off,
    thick,
    bevel: Math.min(0.0032, thick / 3),
    fine: CUT[p.fine ? 0 : 1],
    cuts: 9,
  };
  const line = rounded(o, r);
  const on = what === 'metal' ? p.skins : p;
  on.add(what, plate(line, skin, cut), colour);
  if (twice) on.add(what, plate(mirror(line), skin, cut), colour);
}
/** Slots to breathe, one under the other. */
function slots(p: Shells, x: number, y: number, n: number, wide: number, off: number) {
  for (let i = 0; i < n; i++) {
    const q = y - i * 0.021;
    lay(
      p,
      [
        [x, q],
        [x + wide - i * 0.007, q + 0.014],
        [x + wide - i * 0.007, q + 0.0045],
        [x, q - 0.0095],
      ],
      '#0f0b08',
      { off, thick: 0.0012, r: 0.004 },
    );
  }
}
const BUILD: Record<ChestKind, (p: Shells, t: ChestTone) => void> = {
  // One smooth shell a side from the shoulder to the ribs, gills low in it, a sunken spine between.
  shell(p, { plate: a, second }) {
    lay(
      p,
      [
        [0.02, 0.51],
        [0.085, 0.54],
        [0.185, 0.525],
        [0.262, 0.45],
        [0.268, 0.33],
        [0.21, 0.225],
        [0.075, 0.195],
        [0.02, 0.205],
      ],
      a,
      { r: 0.03, thick: 0.016 },
    );
    slots(p, 0.046, 0.325, 5, 0.105, 0.0262);
    lay(
      p,
      [
        [-0.015, 0.515],
        [0.015, 0.515],
        [0.015, 0.21],
        [-0.015, 0.21],
      ],
      DARK,
      { off: 0.003, thick: 0.01, r: 0.008, twice: false },
    );
    for (let i = 0; i < 9; i++)
      lay(
        p,
        [
          [-0.0105, 0.496 - i * 0.031],
          [0.0105, 0.496 - i * 0.031],
          [0.0105, 0.476 - i * 0.031],
          [-0.0105, 0.476 - i * 0.031],
        ],
        second,
        { off: 0.011, thick: 0.004, r: 0.004, twice: false },
      );
  },
  // A wide pane of the same black glass as his face, let into the chest.
  window(p, { plate: a, second }) {
    lay(
      p,
      [
        [-0.135, 0.465],
        [0.135, 0.465],
        [0.105, 0.355],
        [-0.105, 0.355],
      ],
      '#0d0a09',
      { what: 'glass', off: 0.009, thick: 0.008, r: 0.022, twice: false },
    );
    // Over it, beside it and under it.
    lay(
      p,
      [
        [-0.19, 0.53],
        [-0.08, 0.54],
        [0, 0.508],
        [0.08, 0.54],
        [0.19, 0.53],
        [0.205, 0.478],
        [-0.205, 0.478],
      ],
      a,
      { twice: false, r: 0.018, thick: 0.016 },
    );
    lay(
      p,
      [
        [0.149, 0.468],
        [0.21, 0.468],
        [0.264, 0.44],
        [0.268, 0.33],
        [0.215, 0.235],
        [0.14, 0.27],
        [0.118, 0.35],
      ],
      a,
      { r: 0.02, thick: 0.016 },
    );
    lay(
      p,
      [
        [-0.105, 0.342],
        [0.105, 0.342],
        [0.126, 0.262],
        [0.085, 0.2],
        [-0.085, 0.2],
        [-0.126, 0.262],
      ],
      second,
      { twice: false, r: 0.02 },
    );
    slots(p, 0.17, 0.335, 4, 0.06, 0.0262);
    slots(p, 0.022, 0.312, 4, 0.07, 0.0242);
  },
  // Shells in blocks all the way down, each by itself, with the dark machine between them.
  blocks(p, { plate: a, second }) {
    lay(
      p,
      [
        [0.009, 0.478],
        [0.075, 0.505],
        [0.2, 0.495],
        [0.262, 0.43],
        [0.235, 0.345],
        [0.12, 0.325],
        [0.009, 0.345],
      ],
      a,
      { r: 0.024, thick: 0.018 },
    );
    lay(
      p,
      [
        [0.05, 0.525],
        [0.11, 0.55],
        [0.2, 0.535],
        [0.205, 0.512],
        [0.08, 0.52],
      ],
      second,
      { r: 0.008 },
    );
    [0.333, 0.262, 0.193].forEach((y, i) => {
      const w = 0.1 - i * 0.008;
      lay(
        p,
        [
          [0.007, y],
          [w, y - 0.015],
          [w + 0.004, y - 0.07],
          [0.007, y - 0.06],
        ],
        i % 2 ? second : a,
        { r: 0.012, thick: 0.013 - i * 0.001 },
      );
      if (i < 2)
        lay(
          p,
          [
            [w + 0.014, y - 0.017],
            [w + 0.12, y - 0.0 + (i ? 0 : 0.002)],
            [w + 0.105, y - 0.052],
            [w + 0.018, y - 0.07],
          ],
          i % 2 ? a : second,
          { r: 0.012, thick: 0.01 },
        );
    });
    slots(p, 0.075, 0.402, 3, 0.09, 0.0282);
  },
};

/** The whole trunk: a dark core, a waist that bends, the shells of a kind, a neck. */
export function captainChest(
  kind: ChestKind,
  tone: ChestTone,
  mats: Mats,
  fine = true,
): THREE.Group {
  const g = new THREE.Group();
  g.userData.chest = kind;
  const p = new Shells(fine);
  p.add(
    'metal',
    sheet(
      (u, v) => skin(u * Math.PI * 0.4, side(v).y, 0),
      fine ? [56, 24] : [28, 12],
      { base: '#1d1612', worn: '#43352a', deep: '#0b0806' },
      true,
    ),
  );
  // Rings round the waist, a piston and two cables on each side.
  for (let i = 0; i < 7; i++) {
    const y = 0.012 + i * 0.028;
    const n = fine ? 44 : 26;
    const ring = Array.from({ length: n }, (_, k) =>
      skin((k / n) * Math.PI * 0.4, y, i % 2 ? 0.002 : 0.005),
    );
    p.add('metal', cord(ring, 0.0118, true, fine ? 8 : 6, 1), i % 2 ? '#120d0a' : DARK);
  }
  for (const s of [1, -1]) {
    const [low, high] = [skin(s * 0.125, 0.0, 0.022), skin(s * 0.135, 0.235, 0.014)];
    const mid = low.clone().lerp(high, 0.5);
    p.add('metal', cord([low, low.clone().lerp(mid, 0.5), mid], 0.0125, false, 14, 1), tone.second);
    p.add('metal', cord([mid, mid.clone().lerp(high, 0.5), high], 0.0068, false, 10, 1), STEEL);
    for (const [x, r] of [
      [0.185, 0.0085],
      [0.215, 0.0065],
    ])
      p.add(
        'metal',
        cord(
          [0, 0.07, 0.15, 0.24].map((y, i) => skin(s * (x + 0.012 * Math.sin(i * 1.6)), y, 0.014)),
          r,
          false,
          10,
          4,
        ),
        '#17110d',
      );
  }
  BUILD[kind](p, tone);
  // The rim the neck comes out of, and a neck of rings between two rods.
  const throat = Array.from({ length: 32 }, (_, k) => {
    const a = (k / 32) * Math.PI * 2;
    return V(Math.sin(a) * 0.098, 0.576 - 0.012 * Math.cos(a), Math.cos(a) * 0.084);
  });
  p.add('metal', cord(throat, 0.015, true, 10, 1), tone.second);
  for (let i = 0; i < 7; i++)
    p.add(
      'metal',
      put(
        new THREE.TorusGeometry(0.057 - 0.0015 * i, 0.0108, fine ? 8 : 6, fine ? 28 : 18),
        [0, 0.585 + i * 0.0175, 0.004],
        [Math.PI / 2, 0, 0],
      ),
      i % 2 ? '#120d0a' : DARK,
    );
  for (const s of [1, -1])
    p.add(
      'metal',
      cord(
        [V(s * 0.082, 0.575, 0.048), V(s * 0.072, 0.63, 0.05), V(s * 0.05, 0.7, 0.042)],
        0.0075,
        false,
        8,
        5,
      ),
      STEEL,
    );
  p.into(g, mats, 'chest');
  const metal =
    tone.polish === undefined
      ? mats.metal
      : new THREE.MeshPhysicalMaterial({
          vertexColors: true,
          metalness: 1,
          roughness: tone.polish,
          clearcoat: 0.4,
          clearcoatRoughness: 0.12,
          envMap: (mats.metal as THREE.MeshStandardMaterial).envMap,
          side: THREE.DoubleSide,
        });
  p.skins.into(g, { ...mats, metal }, 'shells');
  return g;
}
