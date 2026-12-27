/**
 * Hips and legs for the new robots of the crew (docs/specs/drive-pirates.md): bare metal, like their
 * arms in `rigs.ts`. On the Rebels' bones: a thigh hangs from y 0, the ankle is 0.07 over the sole.
 */

import * as THREE from 'three';
import type { HungLimb } from '@/components/mothership/lantern-suit';
import { LEG, SOLE } from '@/components/mothership/lantern-suit';
import { DARK, type Mats, STEEL } from '@/components/mothership/metals';
import {
  cord,
  ease,
  mix,
  type Piece,
  type Point,
  plate,
  put,
  sheet,
  type Wear,
} from '@/components/mothership/tailor';
import {
  along,
  boxed,
  elbow,
  piston,
  type RigTone,
  Scrap,
  type Skin,
  SOOT,
  turned,
  worn,
  X,
} from './rigs';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const FLAT: [number, number, number] = [Math.PI / 2, 0, 0];

/** Three plates round the hips. */
function hard(p: Piece, at: Skin, t: RigTone) {
  const cut = { off: 0.008, thick: 0.012, bevel: 0.003, fine: 0.022, cuts: 9 };
  const front: Point[] = [
    [-0.052, 0.012],
    [0.052, 0.012],
    [0.046, -0.12],
    [0.034, -0.138],
    [-0.034, -0.138],
    [-0.046, -0.12],
  ];
  p.add('metal', plate(front, at, cut), t.plate);
  p.add(
    'metal',
    plate(
      front.map(([x, y]): Point => [x * 0.45, y * 0.72 - 0.012]),
      at,
      { ...cut, off: 0.021, thick: 0.004 },
    ),
    t.second,
  );
  for (const s of [1, -1]) {
    const o: Point[] = [
      [0.08, 0.012],
      [0.24, 0.012],
      [0.235, -0.06],
      [0.215, -0.075],
      [0.1, -0.05],
    ];
    p.add('metal', plate(s > 0 ? o : o.map(([x, y]): Point => [-x, y]), at, cut), t.second);
  }
}
/** Over trousers: a short leather apron, and a bag on each side of it. */
function apron(p: Piece, at: Skin) {
  const hide = (base: string): Wear => ({
    base,
    worn: '#93643c',
    deep: '#170d07',
    edges: [0.06, 0, 0.06],
  });
  p.add(
    'soft',
    sheet(
      (u, v) =>
        at(
          mix(-0.12, 0.12, u) * mix(1, 0.86, v),
          0,
          0.012 + 0.016 * v + 0.006 * Math.sin(u * 9) * v,
        ).setY(0.02 - 0.24 * v - 0.02 * v * Math.sin(u * Math.PI)),
      [22, 18],
      hide('#3b2416'),
    ),
  );
  const cut = { off: 0.03, thick: 0.04, bevel: 0.01, fine: 0.022, cuts: 9 };
  for (const s of [1, -1]) {
    const bag: Point[] = [
      [0.155, 0.01],
      [0.245, 0.01],
      [0.25, -0.075],
      [0.235, -0.09],
      [0.165, -0.09],
      [0.15, -0.075],
    ];
    const lid: Point[] = [
      [0.15, 0.022],
      [0.25, 0.022],
      [0.252, -0.025],
      [0.2, -0.042],
      [0.148, -0.025],
    ];
    const way = (o: Point[]) => (s > 0 ? o : o.map(([x, y]): Point => [-x, y]));
    p.add('soft', plate(way(bag), at, cut), '#4a2c1a');
    p.add(
      'soft',
      plate(way(lid), at, { ...cut, off: 0.068, thick: 0.008, bevel: 0.003 }),
      '#6b4125',
    );
  }
}

/** A bowl for the hips with a hard flap in front; `wide` is half of it. */
export function rigHips(hips: THREE.Group, mats: Mats, t: RigTone, wide: number, dressed = false) {
  const p = new Scrap();
  const at: Skin = (x, y, off) => {
    const a = x / 0.17;
    const r = mix(wide * 0.62, wide, ease(y, -0.12, 0.02)) + off;
    return V(Math.sin(a) * r, y, Math.cos(a) * r * 0.8);
  };
  p.add(
    dressed ? 'weave' : 'metal',
    sheet(
      (u, v) => at(u * Math.PI * 2 * 0.17, mix(-0.13, 0.045, v), 0),
      [40, 12],
      worn(dressed ? '#4a3a30' : '#2b211b'),
      true,
    ),
  );
  const belt = Array.from({ length: 44 }, (_, k) => at((k / 44) * Math.PI * 2 * 0.17, 0.03, 0.006));
  p.add('metal', cord(belt, 0.015, true, 10, 1), t.second);
  if (dressed) apron(p, at);
  else hard(p, at, t);
  p.into(hips, mats, 'pelvis');
}

/** A foot: `toes` side by side, each `w` wide, in front of a heel; the ankle at y 0. */
function foot(leg: HungLimb, mats: Mats, t: RigTone, toes: number, w: number, long: number) {
  const p = new Scrap();
  p.add('metal', put(new THREE.SphereGeometry(0.04, 20, 14), [0, 0, 0]), DARK);
  const cut = { off: 0, thick: 1, bevel: 0.006, fine: 0.05, cuts: 5 };
  const block = (
    x: number,
    wide: number,
    z0: number,
    z1: number,
    high: number,
    tip: number,
    colour: string,
  ) => {
    const o: Point[] = [
      [x - wide / 2, z0],
      [x + wide / 2, z0],
      [x + wide / 2, z1 - 0.018],
      [x + wide / 3, z1],
      [x - wide / 3, z1],
      [x - wide / 2, z1 - 0.018],
    ];
    // Flat under, and lower toward its end.
    p.add(
      'metal',
      plate(
        o,
        (a, z, off) => V(a, -SOLE + 0.006 + off * (mix(high, tip, ease(z, z0, z1)) - 0.012), z),
        cut,
      ),
      colour,
    );
  };
  const all = toes * w + (toes - 1) * 0.008;
  for (let i = 0; i < toes; i++)
    block(-all / 2 + w / 2 + i * (w + 0.008), w, 0.035, long, 0.074, 0.042, t.plate);
  block(0, all * 0.86, -0.085, 0.05, 0.07, 0.08, t.second);
  p.into(leg.tip, mats, 'foot');
}

export const RIG_LEGS: Record<
  'heavy' | 'thin',
  (leg: HungLimb, side: 1 | -1, mats: Mats, t: RigTone) => void
> = {
  // Thin thighs in rods, and below the knee a drum down to a broad foot.
  heavy(leg, side, mats, t) {
    const up = new Scrap();
    up.add('metal', put(new THREE.SphereGeometry(0.068, 22, 16), [0, 0, 0]), DARK);
    up.add(
      'metal',
      turned([
        [0.03, 0.01],
        [0.074, -0.02],
        [0.086, -0.06],
        [0.082, -0.2],
        [0.07, -0.235],
        [0.04, -0.235],
      ]),
      t.plate,
    );
    up.add(
      'metal',
      put(new THREE.TorusGeometry(0.087, 0.0065, 8, 40), [0, -0.075, 0], FLAT),
      t.second,
    );
    up.add(
      'metal',
      cord([V(0, -0.1, 0), V(0, -0.3, 0), V(0, -LEG[0], 0)], 0.034, false, 18, 1),
      '#2b211b',
    );
    for (const z of [1, -1])
      piston(up, V(0, -0.22, z * 0.052), V(0, -LEG[0] + 0.02, z * 0.05), 0.0095, t.second);
    up.into(leg.group, mats, 'thigh');
    const low = new Scrap();
    elbow(low, 0.058, 0.116, t.trim);
    low.add(
      'metal',
      put(
        turned(
          [
            [0.04, -0.03],
            [0.07, -0.045],
            [0.088, -0.1],
            [0.1, -0.2],
            [0.106, -0.3],
            [0.106, -0.315],
            [0.098, -0.32],
            [0.098, -0.335],
            [0.114, -0.34],
            [0.118, -0.4],
            [0.11, -0.412],
            [0.08, -0.412],
            [0.05, -0.39],
          ],
          48,
        ),
        [0, 0, 0],
        [0, 0, 0],
        [0.92, 1, 1.02],
      ),
      t.plate,
    );
    const skin: Skin = (x, y, off) => {
      const r = mix(0.08, 0.106, ease(y, -0.08, -0.3)) + off;
      return V(Math.sin(x / 0.1) * r * 0.92, y, Math.cos(x / 0.1) * r * 1.02);
    };
    const cut = { off: 0, thick: 0.01, bevel: 0.003, fine: 0.02, cuts: 9 };
    low.add(
      'metal',
      plate(
        [
          [-0.045, -0.085],
          [0.045, -0.085],
          [0.062, -0.16],
          [0.05, -0.285],
          [-0.05, -0.285],
          [-0.062, -0.16],
        ],
        skin,
        cut,
      ),
      t.second,
    );
    low.add(
      'metal',
      cord([V(0, -0.38, 0), V(0, -0.42, 0), V(0, -LEG[1], 0)], 0.04, false, 18, 1),
      DARK,
    );
    low.into(leg.low, mats, 'shin');
    foot(leg, mats, t, 3, 0.058, 0.165);
    leg.tip.userData.side = side;
  },
  // A bone and its rods; a long square shell on the shin, and a foot with two toes.
  thin(leg, side, mats, t) {
    const up = new Scrap();
    up.add(
      'metal',
      put(new THREE.CylinderGeometry(0.052, 0.052, 0.08, 28), [0, 0, 0], [0, 0, Math.PI / 2]),
      DARK,
    );
    up.add(
      'metal',
      along(
        [
          [0, 0.01],
          [0.022, 0.01],
          [0.03, 0.02],
          [0.054, 0.014],
          [0.062, 0.002],
          [0.062, -0.014],
        ],
        X(side * 0.042),
        X(side),
      ),
      t.trim,
    );
    up.add(
      'metal',
      cord([V(0, 0, 0), V(0, -0.23, 0), V(0, -LEG[0], 0)], 0.021, false, 16, 1),
      STEEL,
    );
    up.add(
      'metal',
      turned([
        [0.034, -0.09],
        [0.056, -0.096],
        [0.06, -0.108],
        [0.054, -0.29],
        [0.049, -0.3],
        [0.032, -0.3],
      ]),
      t.plate,
    );
    up.add(
      'metal',
      put(new THREE.TorusGeometry(0.0585, 0.005, 8, 36), [0, -0.125, 0], FLAT),
      t.second,
    );
    for (const z of [1, -1])
      piston(up, V(0, -0.28, z * 0.038), V(0, -LEG[0] + 0.01, z * 0.036), 0.0065, t.second);
    up.into(leg.group, mats, 'thigh');
    const low = new Scrap();
    elbow(low, 0.046, 0.078, t.trim);
    low.add(
      'metal',
      cord([V(0, 0, 0), V(0, -0.23, 0), V(0, -LEG[1], 0)], 0.018, false, 16, 1),
      STEEL,
    );
    const box: Skin = (x, y, off) => {
      const w = mix(0.042, 0.068, (-0.06 - y) / 0.29) + off;
      const [s, c] = [Math.sin(x / 0.06), Math.cos(x / 0.06)];
      const r = (Math.abs(s) ** 5 + Math.abs(c) ** 5) ** (-1 / 5);
      return V(s * r * w, y, c * r * w * 1.1);
    };
    const cut = { off: 0, thick: 0.009, bevel: 0.003, fine: 0.015, cuts: 9 };
    low.add(
      'metal',
      boxed(
        [
          [0.068, -0.385],
          [0.067, -0.345],
          [0.063, -0.339],
          [0.063, -0.318],
          [0.065, -0.312],
          [0.053, -0.18],
          [0.042, -0.06],
        ],
        1.1,
        t.plate,
      ),
    );
    for (let i = 0; i < 4; i++) {
      const y = -0.1 - i * 0.022;
      low.add(
        'metal',
        plate(
          [
            [-0.022, y],
            [0.022, y],
            [0.022, y - 0.009],
            [-0.022, y - 0.009],
          ],
          box,
          { ...cut, off: 0.0025, thick: 0.001, bevel: 0.0005 },
        ),
        SOOT,
      );
    }
    for (const x of [1, -1])
      piston(
        low,
        V(x * 0.022, -0.03, -0.034),
        V(x * 0.022, -LEG[1] + 0.02, -0.034),
        0.0068,
        t.second,
      );
    low.into(leg.low, mats, 'shin');
    foot(leg, mats, t, 2, 0.048, 0.155);
  },
};
