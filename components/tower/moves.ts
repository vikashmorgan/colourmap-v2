/**
 * How the tower's robots move (docs/specs/drive-radio-tower.md): from what the fight says one is
 * doing (lib/art/tower-fight.ts) to where its hips, hands and feet are. In a man's size, front +z.
 */

import * as THREE from 'three';
import type { Fighter } from '@/lib/art/blade-duel';
import { blowOf, LEAP, RIFLE } from '@/lib/art/tower-fight';
import type { Reach, TowerPose, TowerRobotKind } from './robots';
import { PI, V } from './smith';

type P3 = [number, number, number];
/** One hand or foot: where, where its elbow or knee points, and what it holds points where. */
type Limb = [P3, P3, P3?];
export interface Key {
  hips: P3;
  turn?: P3;
  chest?: P3;
  head?: P3;
  hands: Limb[];
  feet: Limb[];
}

const reach = ([at, pole, grip]: Limb): Reach => ({
  at: V(...at),
  pole: V(...pole),
  ...(grip && { grip: V(...grip) }),
});
const poseOf = (k: Key): TowerPose => ({
  hips: V(...k.hips),
  turn: k.turn ?? [0, 0, 0],
  chest: k.chest ?? [0, 0, 0],
  head: k.head ?? [0, 0, 0],
  hands: k.hands.map(reach),
  feet: k.feet.map(reach),
});

/** From one pose toward another; `k` 0..1. */
export function between(a: TowerPose, b: TowerPose, k: number): TowerPose {
  const ang = (p?: P3, q?: P3): P3 => {
    const [u, v] = [p ?? [0, 0, 0], q ?? [0, 0, 0]];
    return [u[0] + (v[0] - u[0]) * k, u[1] + (v[1] - u[1]) * k, u[2] + (v[2] - u[2]) * k];
  };
  const limb = (p: Reach, q: Reach): Reach => {
    const grip = q.grip ?? p.grip;
    return {
      at: p.at.clone().lerp(q.at, k),
      pole: p.pole.clone().lerp(q.pole, k),
      ...(grip && {
        grip: (p.grip ?? grip)
          .clone()
          .lerp(q.grip ?? grip, k)
          .normalize(),
      }),
    };
  };
  return {
    hips: a.hips.clone().lerp(b.hips, k),
    turn: ang(a.turn, b.turn),
    chest: ang(a.chest, b.chest),
    head: ang(a.head, b.head),
    hands: a.hands.map((h, i) => limb(h, b.hands[i])),
    feet: a.feet.map((h, i) => limb(h, b.feet[i])),
  };
}

const smooth = (u: number) => {
  const k = Math.min(1, Math.max(0, u));
  return k * k * (3 - 2 * k);
};
/** Poses at moments (s), passed through one after the other. */
function along(t: number, keys: [number, TowerPose][]): TowerPose {
  for (let i = 1; i < keys.length; i++) {
    const [[t0, a], [t1, b]] = [keys[i - 1], keys[i]];
    if (t < t1) return between(a, b, smooth((t - t0) / (t1 - t0)));
  }
  return keys[keys.length - 1][1];
}

/* ── The lookout: thin, on its toes, the rifle always in both hands ── */

const LOOKOUT_FEET: Limb[] = [
  [
    [0.2, 0.05, 0.2],
    [0.35, 0, 1],
  ],
  [
    [-0.16, 0.05, -0.18],
    [-0.3, 0, 1],
  ],
];
const L = {
  ready: poseOf({
    hips: [0, 0.99, 0],
    turn: [0.06, 0.3, 0],
    chest: [0.08, 0.1, 0.02],
    head: [0, -0.4, 0.06],
    hands: [
      [
        [0.2, 1.24, 0.36],
        [0.7, -1, -0.2],
        [0.75, 0.2, 0.62],
      ],
      [
        [-0.18, 1.12, 0.26],
        [-1, -0.5, -0.5],
        [0.8, 0.2, 0.56],
      ],
    ],
    feet: LOOKOUT_FEET,
  }),
  // Side on, one knee deep, the whole body one line behind the barrel.
  aim: poseOf({
    hips: [-0.02, 0.86, -0.04],
    turn: [0.05, -0.72, 0],
    chest: [0.1, -0.1, 0.06],
    head: [0.02, 0.78, -0.16],
    hands: [
      [
        [0.09, 1.36, 0.52],
        [0.5, -1, 0.1],
        [0, 0.02, 1],
      ],
      [
        [-0.07, 1.34, 0.1],
        [-1, -0.15, -0.35],
        [0, 0.02, 1],
      ],
    ],
    feet: [
      [
        [0.2, 0.05, 0.42],
        [0.35, 0, 1],
      ],
      [
        [-0.2, 0.05, -0.36],
        [-0.8, 0, 0.6],
      ],
    ],
  }),
  // Folded small behind a stone, the rifle upright against it.
  duck: poseOf({
    hips: [0, 0.3, -0.12],
    turn: [0.5, 0.2, 0],
    chest: [0.35, 0.05, 0.04],
    head: [-0.55, -0.2, 0.08],
    hands: [
      [
        [0.2, 0.62, 0.42],
        [0.8, -0.6, -0.2],
        [0.2, 0.95, 0.12],
      ],
      [
        [-0.06, 0.34, 0.36],
        [-1, -0.2, -0.4],
        [0.2, 0.95, 0.12],
      ],
    ],
    feet: [
      [
        [0.2, 0.05, 0.22],
        [0.5, 0.2, 1],
      ],
      [
        [-0.2, 0.05, -0.14],
        [-0.6, 0.2, 1],
      ],
    ],
  }),
  // The butt of it, across your face.
  draw: poseOf({
    hips: [0, 0.96, -0.06],
    turn: [0, -0.6, 0],
    chest: [-0.05, -0.5, 0],
    head: [0, 0.8, 0],
    hands: [
      [
        [0.1, 1.5, 0.16],
        [0.8, -0.6, 0],
        [0.1, 0.96, -0.2],
      ],
      [
        [-0.22, 1.26, 0.02],
        [-1, -0.4, -0.5],
        [0.1, 0.96, -0.2],
      ],
    ],
    feet: LOOKOUT_FEET,
  }),
  swing: poseOf({
    hips: [0.02, 0.92, 0.12],
    turn: [0.12, 0.55, 0],
    chest: [0.2, 0.45, 0],
    head: [0, -0.7, 0],
    hands: [
      [
        [0.28, 1.3, 0.34],
        [0.9, -0.4, -0.2],
        [0.85, 0.2, -0.45],
      ],
      [
        [0.0, 1.22, 0.5],
        [-0.8, -0.6, 0],
        [0.85, 0.2, -0.45],
      ],
    ],
    feet: [
      [
        [0.2, 0.05, -0.2],
        [0.35, 0, 1],
      ],
      [
        [-0.16, 0.05, 0.36],
        [-0.3, 0, 1],
      ],
    ],
  }),
  hurt: poseOf({
    hips: [0, 0.9, -0.16],
    turn: [-0.2, 0.3, 0.1],
    chest: [-0.45, 0.3, 0.1],
    head: [-0.3, 0.2, 0.2],
    hands: [
      [
        [0.42, 1.5, 0.1],
        [0.7, -0.6, -0.4],
        [0.5, 0.75, 0.1],
      ],
      [
        [-0.36, 1.1, 0.1],
        [-1, -0.4, -0.5],
        [0.5, 0.75, 0.1],
      ],
    ],
    feet: [
      [
        [0.22, 0.05, 0.3],
        [0.35, 0, 1],
      ],
      [
        [-0.18, 0.05, -0.4],
        [-0.3, 0, 1],
      ],
    ],
  }),
};

/* ── The climber: low, long arms for legs ── */

const C = {
  ready: poseOf({
    hips: [0, 0.68, -0.14],
    turn: [0.55, 0, 0],
    chest: [0.35, 0, 0],
    head: [-0.8, 0, 0],
    hands: [
      [
        [0.62, 0.06, 0.62],
        [1, 0.9, -0.2],
      ],
      [
        [-0.62, 0.06, 0.62],
        [-1, 0.9, -0.2],
      ],
      [
        [0.26, 0.82, 0.56],
        [0.6, -1, 0],
        [0.1, 0.25, 1],
      ],
      [
        [-0.26, 0.82, 0.56],
        [-0.6, -1, 0],
        [-0.1, 0.25, 1],
      ],
    ],
    feet: [
      [
        [0.26, 0.05, 0.1],
        [0.7, 0, 1],
      ],
      [
        [-0.26, 0.05, -0.1],
        [-0.7, 0, 1],
      ],
    ],
  }),
  crouch: poseOf({
    hips: [0, 0.46, -0.3],
    turn: [0.75, 0, 0],
    chest: [0.25, 0, 0],
    head: [-0.95, 0, 0],
    hands: [
      [
        [0.66, 0.06, 0.3],
        [1, 1, -0.6],
      ],
      [
        [-0.66, 0.06, 0.3],
        [-1, 1, -0.6],
      ],
      [
        [0.34, 0.56, 0.3],
        [0.8, -0.4, -0.6],
        [0.3, 0.1, 1],
      ],
      [
        [-0.34, 0.56, 0.3],
        [-0.8, -0.4, -0.6],
        [-0.3, 0.1, 1],
      ],
    ],
    feet: [
      [
        [0.3, 0.05, -0.1],
        [0.9, 0, 1],
      ],
      [
        [-0.3, 0.05, -0.1],
        [-0.9, 0, 1],
      ],
    ],
  }),
  // In the air: everything it has thrown wide open.
  fly: poseOf({
    hips: [0, 0.8, 0],
    turn: [0.95, 0, 0],
    chest: [-0.35, 0, 0],
    head: [-0.75, 0, 0],
    hands: [
      [
        [0.72, 1.35, 0.5],
        [1, -0.2, -0.6],
      ],
      [
        [-0.72, 1.35, 0.5],
        [-1, -0.2, -0.6],
      ],
      [
        [0.36, 0.86, 0.76],
        [0.6, -1, 0],
        [0.05, 0.05, 1],
      ],
      [
        [-0.36, 0.86, 0.76],
        [-0.6, -1, 0],
        [-0.05, 0.05, 1],
      ],
    ],
    feet: [
      [
        [0.22, 0.5, -0.72],
        [0.5, -0.6, 0.6],
      ],
      [
        [-0.26, 0.62, -0.6],
        [-0.5, -0.6, 0.6],
      ],
    ],
  }),
  rear: poseOf({
    hips: [0, 0.8, -0.1],
    turn: [0.05, 0, 0],
    chest: [-0.1, 0, 0],
    head: [0, 0, 0],
    hands: [
      [
        [0.62, 1.68, 0.1],
        [1, 0, -0.7],
      ],
      [
        [-0.62, 1.68, 0.1],
        [-1, 0, -0.7],
      ],
      [
        [0.36, 1.02, 0.36],
        [0.8, -0.8, -0.2],
        [0.1, 0.4, 1],
      ],
      [
        [-0.36, 1.02, 0.36],
        [-0.8, -0.8, -0.2],
        [-0.1, 0.4, 1],
      ],
    ],
    feet: [
      [
        [0.24, 0.05, 0.16],
        [0.6, 0, 1],
      ],
      [
        [-0.24, 0.05, -0.2],
        [-0.6, 0, 1],
      ],
    ],
  }),
  tear: poseOf({
    hips: [0, 0.62, 0.1],
    turn: [0.6, 0, 0],
    chest: [0.45, 0, 0],
    head: [-0.8, 0, 0],
    hands: [
      [
        [0.2, 0.5, 0.98],
        [1, 0.5, 0],
      ],
      [
        [-0.2, 0.42, 0.98],
        [-1, 0.5, 0],
      ],
      [
        [0.12, 0.72, 0.84],
        [0.6, -1, 0],
        [0, 0, 1],
      ],
      [
        [-0.12, 0.72, 0.84],
        [-0.6, -1, 0],
        [0, 0, 1],
      ],
    ],
    feet: [
      [
        [0.26, 0.05, 0.3],
        [0.7, 0, 1],
      ],
      [
        [-0.26, 0.05, -0.3],
        [-0.7, 0, 1],
      ],
    ],
  }),
  hurt: poseOf({
    hips: [0, 0.7, -0.24],
    turn: [-0.35, 0.3, 0.1],
    chest: [-0.35, 0.2, 0.1],
    head: [-0.2, 0.3, 0.2],
    hands: [
      [
        [0.86, 1.2, 0.1],
        [0.6, -0.4, -1],
      ],
      [
        [-0.8, 0.8, 0.26],
        [-0.6, 0.4, -1],
      ],
      [
        [0.46, 1.0, 0.3],
        [0.8, -0.8, -0.2],
        [0.6, 0.6, 0.4],
      ],
      [
        [-0.42, 0.7, 0.36],
        [-0.8, -0.8, -0.2],
        [-0.6, 0.1, 0.6],
      ],
    ],
    feet: [
      [
        [0.26, 0.05, 0.26],
        [0.6, 0, 1],
      ],
      [
        [-0.26, 0.05, -0.3],
        [-0.6, 0, 1],
      ],
    ],
  }),
};

/* ── The furnace: the shield before it, the hammer dragging ── */

const FURNACE_FEET: Limb[] = [
  [
    [0.31, 0.1, 0.16],
    [0.35, 0, 1],
  ],
  [
    [-0.3, 0.1, -0.14],
    [-0.45, 0, 1],
  ],
];
const F = {
  ready: poseOf({
    hips: [0, 0.8, 0],
    turn: [0.12, -0.12, 0],
    chest: [0.18, -0.1, 0],
    head: [-0.24, 0.2, 0],
    hands: [
      [
        [0.34, 0.9, 0.6],
        [1, 0.1, -0.7],
        [0, 0, 1],
      ],
      [
        [-0.74, 0.7, 0.1],
        [-1, 0.1, -0.6],
        [-0.22, -0.3, 0.8],
      ],
    ],
    feet: FURNACE_FEET,
  }),
  raise: poseOf({
    hips: [0, 0.84, -0.12],
    turn: [-0.1, -0.35, 0],
    chest: [-0.28, -0.3, 0.08],
    head: [0.1, 0.5, 0],
    hands: [
      [
        [0.62, 0.84, 0.5],
        [1, 0, -0.7],
        [0.4, 0, 0.9],
      ],
      [
        [-0.62, 1.86, -0.06],
        [-1, 0, -0.5],
        [0, 0.72, -0.68],
      ],
    ],
    feet: [
      [
        [0.32, 0.1, 0.3],
        [0.35, 0, 1],
      ],
      [
        [-0.32, 0.1, -0.3],
        [-0.45, 0, 1],
      ],
    ],
  }),
  smash: poseOf({
    hips: [0, 0.62, 0.16],
    turn: [0.4, 0.2, 0],
    chest: [0.5, 0.25, 0],
    head: [-0.5, -0.2, 0],
    hands: [
      [
        [0.72, 0.72, 0.2],
        [1, 0.3, -0.7],
        [0.7, 0, 0.7],
      ],
      [
        [-0.16, 0.56, 0.92],
        [-1, 0.6, 0],
        [0.02, -0.3, 0.95],
      ],
    ],
    feet: [
      [
        [0.32, 0.1, 0.42],
        [0.35, 0, 1],
      ],
      [
        [-0.32, 0.1, -0.34],
        [-0.45, 0, 1],
      ],
    ],
  }),
  heave: poseOf({
    hips: [0, 0.9, -0.06],
    turn: [-0.12, 0, 0],
    chest: [-0.3, 0, 0],
    head: [0.1, 0, 0],
    hands: [
      [
        [0.4, 1.62, 0.42],
        [1, 0, -0.5],
        [0, 0.5, 0.85],
      ],
      [
        [-0.66, 1.5, 0.2],
        [-1, 0, -0.6],
        [-0.2, 0.8, 0.4],
      ],
    ],
    feet: FURNACE_FEET,
  }),
  drop: poseOf({
    hips: [0, 0.56, 0.06],
    turn: [0.35, 0, 0],
    chest: [0.42, 0, 0],
    head: [-0.45, 0, 0],
    hands: [
      [
        [0.3, 0.5, 0.78],
        [1, 0.4, -0.4],
        [0, -0.15, 1],
      ],
      [
        [-0.6, 0.42, 0.6],
        [-1, 0.6, -0.4],
        [-0.2, -0.25, 0.9],
      ],
    ],
    feet: [
      [
        [0.36, 0.1, 0.2],
        [0.5, 0, 1],
      ],
      [
        [-0.36, 0.1, -0.1],
        [-0.5, 0, 1],
      ],
    ],
  }),
  // The shield gone out of its hands' strength: down on one knee, its fire open to you.
  kneel: poseOf({
    hips: [0, 0.5, -0.12],
    turn: [0.1, 0.1, 0],
    chest: [0.3, 0.1, 0.08],
    head: [0.4, 0.1, 0.1],
    hands: [
      [
        [0.86, 0.42, 0.2],
        [0.8, 0.4, -0.8],
        [0.95, -0.1, 0.2],
      ],
      [
        [-0.6, 0.34, 0.5],
        [-1, 0.4, -0.4],
        [-0.3, -0.2, 0.9],
      ],
    ],
    feet: [
      [
        [0.34, 0.1, 0.36],
        [0.4, 0, 1],
      ],
      [
        [-0.3, 0.12, -0.46],
        [-0.3, 0, 1],
      ],
    ],
  }),
};

/* ── The operator: upright, one hand behind it, the glaive like a mast ── */

const OPERATOR_FEET: Limb[] = [
  [
    [0.15, 0.06, 0.16],
    [0.3, 0, 1],
  ],
  [
    [-0.14, 0.06, -0.12],
    [-0.35, 0, 1],
  ],
];
const O = {
  ready: poseOf({
    hips: [0, 1.07, 0],
    turn: [0, 0.22, 0],
    chest: [-0.02, 0.1, 0],
    head: [0.1, -0.3, 0],
    hands: [
      [
        [0.3, 1.0, -0.12],
        [1, 0, -0.5],
      ],
      [
        [-0.44, 1.18, 0.3],
        [-1, -0.3, -0.4],
        [-0.08, 0.98, 0.16],
      ],
    ],
    feet: OPERATOR_FEET,
  }),
  // Wound up on its left, the blade far behind.
  wind: poseOf({
    hips: [0, 0.96, -0.08],
    turn: [0.05, -0.75, 0],
    chest: [0.02, -0.55, 0.05],
    head: [0.05, 1.15, 0],
    hands: [
      [
        [-0.3, 1.36, 0.22],
        [0.4, -0.8, 0.5],
        [-0.72, 0.22, -0.66],
      ],
      [
        [-0.62, 1.42, -0.18],
        [-0.8, 0, -0.6],
        [-0.72, 0.22, -0.66],
      ],
    ],
    feet: [
      [
        [0.2, 0.06, 0.34],
        [0.3, 0, 1],
      ],
      [
        [-0.2, 0.06, -0.34],
        [-0.6, 0, 0.8],
      ],
    ],
  }),
  front: poseOf({
    hips: [0, 0.88, 0.14],
    turn: [0.14, 0.05, 0],
    chest: [0.16, 0.1, 0],
    head: [0.02, -0.1, 0],
    hands: [
      [
        [0.12, 1.22, 0.44],
        [0.8, -0.7, 0],
        [0.12, 0.02, 1],
      ],
      [
        [-0.14, 1.2, 0.34],
        [-0.9, -0.5, 0],
        [0.12, 0.02, 1],
      ],
    ],
    feet: [
      [
        [0.2, 0.06, 0.1],
        [0.3, 0, 1],
      ],
      [
        [-0.2, 0.06, 0.36],
        [-0.35, 0, 1],
      ],
    ],
  }),
  through: poseOf({
    hips: [0, 0.92, 0.16],
    turn: [0.12, 0.7, 0],
    chest: [0.12, 0.6, -0.05],
    head: [0.02, -1.1, 0],
    hands: [
      [
        [0.62, 1.3, 0.02],
        [0.8, 0, -0.6],
        [0.86, 0.1, -0.4],
      ],
      [
        [0.26, 1.24, 0.36],
        [-0.5, -0.8, 0.4],
        [0.86, 0.1, -0.4],
      ],
    ],
    feet: [
      [
        [0.2, 0.06, -0.2],
        [0.3, 0, 1],
      ],
      [
        [-0.2, 0.06, 0.42],
        [-0.35, 0, 1],
      ],
    ],
  }),
  crouch: poseOf({
    hips: [0, 0.74, -0.14],
    turn: [0.35, -0.3, 0],
    chest: [0.25, -0.2, 0],
    head: [-0.4, 0.4, 0],
    hands: [
      [
        [0.0, 1.0, 0.5],
        [0.8, -0.7, 0],
        [0.1, 0.35, 0.93],
      ],
      [
        [-0.42, 0.94, 0.06],
        [-0.9, 0, -0.6],
        [0.1, 0.35, 0.93],
      ],
    ],
    feet: [
      [
        [0.18, 0.06, 0.26],
        [0.3, 0, 1],
      ],
      [
        [-0.18, 0.06, -0.36],
        [-0.4, 0, 1],
      ],
    ],
  }),
  // Coming down out of the sky behind the blade.
  dive: poseOf({
    hips: [0, 1.15, -0.1],
    turn: [0.45, 0, 0],
    chest: [0.1, 0, 0],
    head: [-0.35, 0, 0],
    hands: [
      [
        [0.1, 1.5, 0.5],
        [0.9, -0.2, -0.2],
        [0, -0.55, 0.84],
      ],
      [
        [-0.14, 1.72, 0.2],
        [-0.9, 0.2, -0.4],
        [0, -0.55, 0.84],
      ],
    ],
    feet: [
      [
        [0.16, 0.42, 0.2],
        [0.3, 0.2, 1],
      ],
      [
        [-0.16, 0.3, -0.62],
        [-0.3, -0.3, 1],
      ],
    ],
  }),
  // Arms open to the dish: it calls the storm.
  call: poseOf({
    hips: [0, 1.1, 0],
    turn: [-0.06, 0, 0],
    chest: [-0.24, 0, 0],
    head: [-0.35, 0, 0],
    hands: [
      [
        [0.62, 1.96, 0.1],
        [1, -0.2, -0.4],
      ],
      [
        [-0.48, 2.02, 0.1],
        [-1, -0.2, -0.4],
        [0.05, 1, 0.04],
      ],
    ],
    feet: OPERATOR_FEET,
  }),
  kneel: poseOf({
    hips: [0, 0.6, -0.1],
    turn: [0.16, 0.1, 0],
    chest: [0.35, 0.1, 0.05],
    head: [0.4, 0.1, 0.1],
    hands: [
      [
        [0.36, 0.62, 0.42],
        [1, 0, -0.4],
      ],
      [
        [-0.36, 0.95, 0.4],
        [-1, -0.2, -0.4],
        [0.1, 0.97, 0.2],
      ],
    ],
    feet: [
      [
        [0.18, 0.06, 0.38],
        [0.3, 0, 1],
      ],
      [
        [-0.16, 0.08, -0.52],
        [-0.3, 0, 1],
      ],
    ],
  }),
  hurt: poseOf({
    hips: [0, 1.0, -0.16],
    turn: [-0.15, 0.35, 0.05],
    chest: [-0.35, 0.25, 0.08],
    head: [-0.2, 0.2, 0.15],
    hands: [
      [
        [0.62, 1.36, 0.12],
        [0.8, -0.3, -0.8],
      ],
      [
        [-0.6, 1.3, 0.16],
        [-1, -0.3, -0.4],
        [-0.3, 0.9, 0.3],
      ],
    ],
    feet: [
      [
        [0.18, 0.06, 0.32],
        [0.3, 0, 1],
      ],
      [
        [-0.18, 0.06, -0.4],
        [-0.35, 0, 1],
      ],
    ],
  }),
};

export const REST: Record<TowerRobotKind, TowerPose> = {
  lookout: L.ready,
  climber: C.ready,
  furnace: F.ready,
  operator: O.ready,
};
/** The poses a robot passes through, by name: for the tests, and for looking at them. */
export const KEYS: Record<TowerRobotKind, Record<string, TowerPose>> = {
  lookout: L,
  climber: C,
  furnace: F,
  operator: O,
};

/** What it is doing now, before its walk is put under it. */
export function doing(kind: TowerRobotKind, f: Fighter): TowerPose {
  const { act, t } = f;
  const { at: lands, time } = blowOf(kind);
  if (kind === 'climber') {
    if (act === 'drop') return C.fly;
    if (act === 'leap')
      return along(t, [
        [0, C.ready],
        [LEAP.wind * 0.8, C.crouch],
        [LEAP.wind + 0.12, C.fly],
        [LEAP.wind + LEAP.time * 0.8, C.fly],
        [LEAP.wind + LEAP.time, C.tear],
      ]);
    if (act === 'snap')
      return along(t, [
        [0, C.ready],
        [lands * 0.72, C.rear],
        [lands, C.tear],
        [time, C.ready],
      ]);
    return act === 'reel' ? C.hurt : C.ready;
  }
  if (kind === 'lookout') {
    if (act === 'aim') {
      const p = between(L.ready, L.aim, smooth(t / 0.4));
      // The shot goes through the whole of it.
      const kick = Math.max(0, 1 - Math.abs(t - RIFLE.aim) * 9);
      p.hips.z -= kick * 0.06;
      for (const h of p.hands) h.at.z -= kick * 0.08;
      return p;
    }
    if (act === 'snap')
      return along(t, [
        [0, L.ready],
        [lands * 0.7, L.draw],
        [lands, L.swing],
        [time, L.ready],
      ]);
    return act === 'reel' ? L.hurt : L.ready;
  }
  if (kind === 'furnace') {
    if (act === 'snap')
      return along(t, [
        [0, F.ready],
        [lands * 0.8, F.raise],
        [lands, F.smash],
        [time - 0.3, F.smash],
        [time, F.ready],
      ]);
    if (act === 'push')
      return along(t, [
        [0, F.ready],
        [0.42, F.heave],
        [0.6, F.drop],
        [0.9, F.drop],
        [1.2, F.ready],
      ]);
    return act === 'open' ? F.kneel : F.ready;
  }
  if (act === 'snap') {
    const out = f.side > 0 ? [O.wind, O.front, O.through] : [O.through, O.front, O.wind];
    return along(t, [
      [0, O.ready],
      [lands * 0.62, out[0]],
      [lands, out[1]],
      [lands + 0.14, out[2]],
      [time, out[2]],
    ]);
  }
  if (act === 'leap')
    return along(t, [
      [0, O.ready],
      [LEAP.wind * 0.85, O.crouch],
      [LEAP.wind + 0.2, O.dive],
      [LEAP.wind + LEAP.time * 0.9, O.dive],
      [LEAP.wind + LEAP.time, O.front],
    ]);
  if (act === 'push')
    return along(t, [
      [0, O.ready],
      [0.35, O.call],
      [0.85, O.call],
      [1.1, O.ready],
    ]);
  if (act === 'open') return O.kneel;
  return act === 'reel' ? O.hurt : O.ready;
}

/** How each walks: how long a step is, how high the foot comes, how much its hips dip and sway. */
const GAIT: Record<TowerRobotKind, { step: number; lift: number; dip: number; sway: number }> = {
  lookout: { step: 0.34, lift: 0.2, dip: 0.035, sway: 0.03 },
  climber: { step: 0.32, lift: 0.16, dip: 0.04, sway: 0.05 },
  furnace: { step: 0.26, lift: 0.13, dip: 0.05, sway: 0.07 },
  operator: { step: 0.4, lift: 0.1, dip: 0.02, sway: 0.02 },
};
export const strideOf = (kind: TowerRobotKind) => GAIT[kind].step * 4;

/**
 * Puts a walk under a pose. `phase` runs 0..1 over two steps, `go` is how much it is walking (0..1)
 * and `way` where to, in its own directions: x to its left hand's side, z ahead.
 */
export function walking(
  kind: TowerRobotKind,
  p: TowerPose,
  phase: number,
  go: number,
  way: [number, number],
  t: number,
): TowerPose {
  const g = GAIT[kind];
  const out = between(p, p, 0);
  const swing = (u: number) => {
    // On the ground for a little more than half of it, then quickly through the air.
    const v = ((u % 1) + 1) % 1;
    if (v < 0.56) return { along: 1 - (2 * v) / 0.56, up: 0 };
    const k = (v - 0.56) / 0.44;
    return { along: -1 + 2 * smooth(k), up: Math.sin(PI * k) };
  };
  const place = (r: Reach, u: number, k: number) => {
    const s = swing(u);
    // Its standing place, drawn in under the hips as it walks.
    r.at.x = r.at.x * (1 - 0.2 * go) + way[0] * s.along * g.step * go * k;
    r.at.z = r.at.z * (1 - 0.85 * go) + way[1] * s.along * g.step * go * k;
    r.at.y += s.up * g.lift * go;
  };
  out.feet.forEach((r, i) => {
    place(r, phase + i * 0.5, 1);
  });
  // The climber runs on its two long arms as well, each with the leg across from it.
  if (kind === 'climber' && p.hands[0].at.y < 0.2)
    out.hands.slice(0, 2).forEach((r, i) => {
      const z = r.at.z;
      place(r, phase + 0.5 + i * 0.5 + 0.08, 1.1);
      r.at.z += z * 0.85 * go;
    });
  const beat = Math.cos(phase * 4 * PI);
  const lean = Math.sin(phase * 2 * PI);
  const breath = Math.sin(t * 1.7) * 0.006;
  const moved = new THREE.Vector3(lean * g.sway * go, -g.dip * go * (0.5 + 0.5 * beat) + breath, 0);
  out.hips.add(moved);
  out.hands.forEach((h, i) => {
    if (kind !== 'climber' || i > 1 || p.hands[0].at.y > 0.2) h.at.add(moved);
  });
  const turn = out.turn as P3;
  turn[1] += lean * 0.12 * go;
  turn[2] -= lean * g.sway * go;
  return out;
}
