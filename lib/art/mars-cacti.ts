/**
 * The cactuses of Mars (docs/specs/drive-space.md, "Round 47"). Asked 2026-12-26: "It gives a desert
 * vibe. Maybe a few cactuses as well. Just normal cactuses." Pure: how each kind is built, where
 * each stands and what of it is solid. The view is components/space/mars-cacti.ts.
 */

import type { Post } from './lizard-land';

type V3 = [number, number, number];

/** One stem: the line it grows along, from its foot, and how thick it is (half its width). */
export interface Limb {
  path: V3[];
  r: number;
  /** Ribs round it. */
  ribs: number;
}

/** An arm: it leaves the trunk level at `y`, bends within `out` and grows up to `top`. */
const arm = (turn: number, y: number, out: number, top: number, r: number): Limb => {
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  const at = (d: number, h: number): V3 => [c * d, h, s * d];
  return {
    path: [
      at(0.01, y - 0.012),
      at(out * 0.55, y - 0.004),
      at(out * 0.93, y + out * 0.3),
      at(out, y + out * 0.85),
      at(out * 1.02, (y + out * 0.85 + top) / 2),
      at(out, top),
    ],
    r,
    ribs: 9,
  };
};
const trunk = (r: number, lean = 0): Limb => ({
  path: [
    [0, -0.05, 0],
    [0, 0.3, 0],
    [lean * 0.4, 0.65, 0],
    [lean, 1, 0],
  ],
  r,
  ribs: 13,
});
const ball = (x: number, z: number, high: number, r: number): Limb => ({
  path: [
    [x, -0.2 * high, z],
    [x, 0.4 * high, z],
    [x, high, z],
  ],
  r,
  ribs: 15,
});

/** Every kind, one high. The first four are saguaros, the last a family of barrel cactuses. */
export const CACTUS_KINDS = {
  classic: [trunk(0.05), arm(0.2, 0.4, 0.17, 0.82, 0.037), arm(3.5, 0.52, 0.15, 0.76, 0.034)],
  great: [
    trunk(0.052, 0.015),
    arm(-0.3, 0.36, 0.2, 0.86, 0.037),
    arm(2.7, 0.44, 0.17, 0.92, 0.036),
    arm(1.4, 0.55, 0.15, 0.78, 0.032),
    arm(4.4, 0.5, 0.16, 0.7, 0.031),
  ],
  oneArm: [trunk(0.056, -0.02), arm(0.5, 0.46, 0.18, 0.72, 0.038)],
  spear: [trunk(0.07, 0.03)],
  barrels: [ball(0, 0, 1, 0.44), ball(0.82, 0.3, 0.72, 0.34), ball(0.2, -0.8, 0.55, 0.27)],
} satisfies Record<string, Limb[]>;
export type CactusKind = keyof typeof CACTUS_KINDS;

export interface Cactus {
  kind: CactusKind;
  x: number;
  z: number;
  /** How tall it stands (m). */
  high: number;
  turn: number;
}
const c = (kind: CactusKind, x: number, z: number, high: number, turn: number): Cactus => ({
  kind,
  x,
  z,
  high,
  turn,
});

/** On the lizard's dunes: a few here and there, most of them alone, as they grow. */
export const DUNE_CACTI: Cactus[] = [
  // Before you as you start, either side of the way to the ring.
  c('classic', -612, 2690, 11, 0.3),
  c('barrels', -606, 2684, 1.5, 1),
  c('great', -760, 2700, 13, 2.2),
  c('spear', -748, 2712, 5, 0),
  // Toward the stone wave.
  c('oneArm', -440, 2700, 10, 1.2),
  c('classic', -330, 2830, 12, 2.6),
  c('barrels', -322, 2824, 1.7, 2),
  c('spear', -342, 2842, 6, 1),
  c('great', -120, 2900, 14, 0.8),
  // Under the honeycomb, toward the sun.
  c('oneArm', -330, 2480, 11, 4),
  c('classic', -180, 2440, 9, 5.2),
  // The middle of the dunes.
  c('great', -420, 3160, 13, 3.4),
  c('spear', -404, 3172, 7, 0.4),
  c('classic', -60, 3230, 12, 1.9),
  c('barrels', -52, 3222, 1.6, 0.2),
  c('oneArm', 240, 3080, 11, 0.1),
  c('classic', 420, 3330, 13, 4.4),
  c('spear', 436, 3318, 6, 2),
  // Out past the ring, and the far north.
  c('great', -470, 3560, 14, 1.5),
  c('classic', -260, 3640, 11, 0),
  c('oneArm', 60, 3820, 12, 2.9),
  c('barrels', 70, 3812, 1.8, 3),
  c('classic', -560, 4060, 12, 5),
];

/** Beside the race: taller, to be seen at speed, and well off the track. */
export const RACE_CACTI: Cactus[] = [
  // Down both sides from the grid.
  c('classic', -1092, -3167, 30, 0.6),
  c('barrels', -1076, -3160, 4, 0),
  c('great', -1004, -3458, 34, 2),
  c('spear', -990, -3470, 16, 1),
  c('oneArm', -879, -3166, 28, 3.6),
  c('classic', -660, -3522, 32, 4.4),
  c('great', -527, -3191, 33, 1.1),
];

export const MARS_CACTI: Cactus[] = [...DUNE_CACTI, ...RACE_CACTI];

/** How far a kind's trunk, or its family of balls, bars the way, for a height of 1. */
const BAR: Record<CactusKind, number> = {
  classic: 0.06,
  great: 0.06,
  oneArm: 0.065,
  spear: 0.08,
  barrels: 0.85,
};

/** What a rider runs into: the trunk, up to its top. The arms are over your head. */
export function cactusPosts(
  floor: (x: number, z: number) => number,
  all: Cactus[] = DUNE_CACTI,
): Post[] {
  return all.map(({ kind, x, z, high }) => ({
    x,
    z,
    r: BAR[kind] * high,
    top: floor(x, z) + high,
  }));
}
