/**
 * The crystal meteorites (docs/specs/drive-space.md, "Round 27: the crystals"): each one whole
 * crystal, as big as a station, turning slowly in space. Asked 2026-12-24: "They would only be cool
 * as entire meteorites of one crystal. Big". Blue ones only fly together, as a cluster circling its own
 * middle (asked 2026-12-26). Plain data; components/space/crystal-land.ts draws them.
 */

import type { CrystalShape } from './crystals';
import type { Rock, Vec3 } from './space';
import { type CrystalSpot, crystalAxes, crystalSolids } from './space-crystals';

export interface CrystalMeteor extends CrystalSpot {
  shape: Extract<CrystalShape, 'meteor' | 'boulder'>;
  /** How fast it turns about its long axis (radians a second). What is solid lies on that axis. */
  turn: number;
}

export const CRYSTAL_METEORS: CrystalMeteor[] = [
  {
    shape: 'meteor',
    look: 'whole-gold',
    at: [950, 520, -1980],
    size: 240,
    up: [0.75, 0.6, 0.35],
    spin: 0.4,
    turn: 0.012,
  },
  {
    shape: 'boulder',
    look: 'whole-red',
    at: [-1050, 420, 1050],
    size: 330,
    up: [-0.4, 1, 0.3],
    spin: 1.1,
    turn: -0.008,
  },
  {
    shape: 'meteor',
    look: 'whole-amber',
    at: [1350, -420, 1650],
    size: 300,
    up: [-0.5, 0.8, -0.5],
    spin: 2.2,
    turn: 0.009,
  },
  {
    // By the split rock, so it is the copper that grows on that rock.
    shape: 'boulder',
    look: 'whole-copper',
    at: [2050, 900, 1000],
    size: 230,
    up: [0.5, 1, -0.2],
    spin: 0.2,
    turn: 0.011,
  },
];

const dist = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** One crystal of the blue cluster, on a round path about the cluster's middle. */
export interface Orbiter {
  shape: CrystalShape;
  size: number;
  /** How far out it circles, the seconds one round takes, and where on the round it starts. */
  far: number;
  period: number;
  phase: number;
  /** What its path turns about. */
  about: Vec3;
  /** Its own long axis, and how fast it turns about that. */
  up: Vec3;
  turn: number;
}

/** The blue cluster: in the empty quarter past your carrier, against the black sky. */
export const BLUE_CLUSTER: { at: Vec3; look: string; bodies: Orbiter[] } = {
  at: [-2000, 700, -2100],
  look: 'whole-blue',
  bodies: [
    // Two great ones swing round each other, the heavier on the smaller round.
    {
      shape: 'boulder',
      size: 210,
      far: 200,
      period: 100,
      phase: 0,
      about: [0.15, 1, 0.1],
      up: [0.4, 1, -0.2],
      turn: 0.02,
    },
    {
      shape: 'meteor',
      size: 185,
      far: 280,
      period: 100,
      phase: 0.5,
      about: [0.15, 1, 0.1],
      up: [-0.5, 1, 0.4],
      turn: -0.025,
    },
    // Smaller ones further out, on two tilted rounds that keep step, so they never meet.
    {
      shape: 'point',
      size: 120,
      far: 620,
      period: 190,
      phase: 0.12,
      about: [0.5, 1, -0.2],
      up: [0.3, 1, 0.6],
      turn: 0.05,
    },
    {
      shape: 'meteor',
      size: 75,
      far: 640,
      period: 190,
      phase: 0.42,
      about: [0.5, 1, -0.2],
      up: [1, 0.4, 0.2],
      turn: -0.06,
    },
    {
      shape: 'point',
      size: 85,
      far: 600,
      period: 190,
      phase: 0.78,
      about: [0.5, 1, -0.2],
      up: [-0.6, 0.5, 1],
      turn: 0.08,
    },
    {
      shape: 'point',
      size: 100,
      far: 650,
      period: 190,
      phase: 0.6,
      about: [-0.35, 1, 0.3],
      up: [0.1, 1, -0.4],
      turn: -0.05,
    },
    {
      shape: 'boulder',
      size: 60,
      far: 630,
      period: 190,
      phase: 0.925,
      about: [-0.35, 1, 0.3],
      up: [0.7, 1, 0.3],
      turn: 0.07,
    },
    {
      shape: 'point',
      size: 65,
      far: 610,
      period: 190,
      phase: 0.3,
      about: [-0.35, 1, 0.3],
      up: [-0.8, 0.6, -0.4],
      turn: -0.09,
    },
  ],
};

/** Where the cluster's crystals are at a moment. */
export function clusterSpots(time: number): CrystalSpot[] {
  return BLUE_CLUSTER.bodies.map((b) => {
    const [x, , z] = crystalAxes({ up: b.about, spin: 0 });
    const a = (b.phase + time / b.period) * Math.PI * 2;
    return {
      shape: b.shape,
      look: BLUE_CLUSTER.look,
      at: BLUE_CLUSTER.at.map(
        (v, i) => v + (x[i] * Math.cos(a) + z[i] * Math.sin(a)) * b.far,
      ) as Vec3,
      size: b.size,
      up: b.up,
      spin: time * b.turn,
    };
  });
}

/** How far from its middle the cluster ever reaches. */
export const CLUSTER_REACH = Math.max(...BLUE_CLUSTER.bodies.map((b) => b.far + b.size * 1.3));

const asRocks = (spots: CrystalSpot[]): Rock[] =>
  crystalSolids(spots, 0).flatMap((s) =>
    s.kind === 'ball' ? [{ pos: s.pos, r: s.r, shape: 0, spin: [0, 0] as [number, number] }] : [],
  );

const STILL = asRocks(CRYSTAL_METEORS);

/** What you bump into on them at a moment, as rocks: the lone ones stay, the blue cluster circles. */
export const meteorSolids = (time = 0): Rock[] => [...STILL, ...asRocks(clusterSpots(time))];

/** Whether a rock of radius r at p stays out of them. */
export const clearOfMeteors = (p: Vec3, r: number) =>
  dist(p, BLUE_CLUSTER.at) > CLUSTER_REACH + r + 30 &&
  CRYSTAL_METEORS.every((m) => dist(p, m.at) > m.size * 1.3 + r + 30);
