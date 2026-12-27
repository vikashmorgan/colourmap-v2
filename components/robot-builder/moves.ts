/**
 * What the robot in the builder does by himself (docs/specs/drive-robot-builder.md). Asked 2026-12-27:
 * "a kung fu kick or like a punch or two, and like he puts his arms up, or … one fist, like showing his
 * muscles, arms up, like a gorilla", and at the start he "looks at the hand and … picks" the menu up.
 * Poses in time, laid over how he stands.
 */

import * as THREE from 'three';
import type { Dressed } from '@/components/mothership/cowboy';

/** A shoulder: forward when below 0, twisted, out to the side; and how far the elbow is bent (radians). */
type Arm = [number, number, number, number];
/** A hip: forward when below 0, out to the side; and the knee. */
type Leg = [number, number, number];
interface Pose {
  /** His left and his right. */
  arms?: [Arm | null, Arm | null];
  /** The leg he kicks with, his right one. */
  leg?: Leg;
  /** Leans forward, turns to his left. */
  chest?: [number, number];
  /** Nods, turns to his left. */
  head?: [number, number];
}
type Key = [at: number, pose: Pose];

const GUARD: Arm = [-0.75, 0, 0.12, -2.0];
const guard: Pose = { arms: [GUARD, GUARD] };
const OUT: Arm = [-1.55, 0, -0.06, -0.06];
/** Arms out and fists up: what a strong man shows. */
const STRONG: Arm = [-1.5, 0, 1.42, -1.95];
const HARD: Arm = [-1.5, 0, 1.6, -2.35];

const MOVES = {
  kick: [
    [0, {}],
    [0.35, guard],
    [0.62, { ...guard, leg: [-1.65, 0.1, 2.0], chest: [-0.2, 0.2] }],
    [0.78, { ...guard, leg: [-1.72, 0.12, 0.08], chest: [-0.5, 0.45] }],
    [0.95, { ...guard, leg: [-1.72, 0.12, 0.08], chest: [-0.5, 0.45] }],
    [1.2, { ...guard, leg: [-1.45, 0.1, 1.9], chest: [-0.15, 0.2] }],
    [1.5, guard],
    [2, {}],
  ],
  punches: [
    [0, {}],
    [0.35, guard],
    [0.5, { arms: [GUARD, OUT], chest: [0.1, 0.5], head: [0, -0.4] }],
    [0.6, { arms: [GUARD, OUT], chest: [0.1, 0.5], head: [0, -0.4] }],
    [0.78, guard],
    [0.92, { arms: [OUT, GUARD], chest: [0.1, -0.5], head: [0, 0.4] }],
    [1.02, { arms: [OUT, GUARD], chest: [0.1, -0.5], head: [0, 0.4] }],
    [1.3, guard],
    [1.8, {}],
  ],
  fist: [
    [0, {}],
    [0.45, { arms: [null, [-0.9, 0, 0.3, -2.1]] }],
    [0.75, { arms: [null, [-2.85, 0, 0.12, -0.25]], chest: [-0.08, 0.1], head: [-0.35, 0] }],
    [1.9, { arms: [null, [-2.85, 0, 0.12, -0.2]], chest: [-0.08, 0.1], head: [-0.35, 0] }],
    [2.4, {}],
  ],
  muscles: [
    [0, {}],
    [0.55, { arms: [STRONG, STRONG], chest: [-0.08, 0] }],
    [0.8, { arms: [HARD, HARD], chest: [-0.12, 0.12], head: [0, 0.5] }],
    [1.1, { arms: [STRONG, STRONG], chest: [-0.08, 0] }],
    [1.35, { arms: [HARD, HARD], chest: [-0.12, -0.12], head: [0, -0.5] }],
    [1.65, { arms: [STRONG, STRONG], chest: [-0.08, 0] }],
    [1.9, { arms: [HARD, HARD], chest: [-0.14, 0], head: [-0.2, 0] }],
    [2.6, { arms: [HARD, HARD], chest: [-0.14, 0], head: [-0.2, 0] }],
    [3.1, {}],
  ],
  // He looks at his open hand, reaches down to his hip, and brings the machine up to his face.
  take: [
    [0, {}],
    [0.35, { arms: [null, [-0.7, 0, 0.05, -1.35]], head: [0.35, -0.35] }],
    [0.65, { arms: [null, [-0.7, 0, 0.05, -1.35]], head: [0.35, -0.35] }],
    [0.95, { arms: [null, [0.35, 0, 0.3, -0.7]], head: [0.4, -0.6], chest: [0.08, -0.2] }],
    [1.4, { arms: [null, [-0.95, 0, -0.12, -1.35]], head: [0.22, -0.12] }],
    [1.9, { arms: [null, [-0.95, 0, -0.12, -1.35]], head: [0.22, -0.12] }],
    [2.4, {}],
  ],
} satisfies Record<string, Key[]>;

export type MoveKind = keyof typeof MOVES;
export const MOVE_KINDS = Object.keys(MOVES) as MoveKind[];
/** Something he does, and for how long he has been at it (s). */
export interface Act {
  kind: MoveKind;
  at: number;
}
/** How long each takes (s). */
export const LONG = Object.fromEntries(
  MOVE_KINDS.map((k) => [k, (MOVES[k] as Key[]).at(-1)?.[0] ?? 0]),
) as Record<MoveKind, number>;
/** When the machine is in his hand, and when it is before his face, to be handed to you (s). */
export const TAKEN = { from: 0.95, shown: 1.65 };

const SHOWN: MoveKind[] = ['muscles', 'kick', 'fist', 'punches'];
/** What he shows as the n-th move: each of them in turn. */
export const nextMove = (n: number): MoveKind => SHOWN[n % SHOWN.length];

/** Lays what he does over his pose of this moment. */
export function strike(d: Pick<Dressed, 'arms' | 'legs' | 'chest' | 'head'>, act: Act | null) {
  if (!act) return;
  const keys: Key[] = MOVES[act.kind];
  const i = keys.findIndex(([at]) => at > act.at);
  if (i < 1) return;
  const [[t0, a], [t1, b]] = [keys[i - 1], keys[i]];
  const u = THREE.MathUtils.smoothstep(act.at, t0, t1);
  /** From one pose to the next; where one says nothing, it is how he stands. */
  const mix = (now: number[], from?: number[] | null, to?: number[] | null) =>
    now.map((v, k) => THREE.MathUtils.lerp(from?.[k] ?? v, to?.[k] ?? v, u));

  d.arms.forEach(({ group: { rotation: r }, low }, k) => {
    const s = k ? -1 : 1;
    const now = [r.x, r.y * s, r.z * s, low.rotation.x];
    const [x, y, z, elbow] = mix(now, a.arms?.[k], b.arms?.[k]);
    r.set(x, y * s, z * s);
    low.rotation.x = elbow;
  });
  if (a.leg || b.leg) {
    const { group, low, tip } = d.legs[1];
    const [x, z, knee] = mix([group.rotation.x, -group.rotation.z, low.rotation.x], a.leg, b.leg);
    group.rotation.set(x, 0, -z);
    low.rotation.x = knee;
    tip.rotation.x = 0;
  }
  for (const [part, from, to] of [
    [d.chest, a.chest, b.chest],
    [d.head, a.head, b.head],
  ] as const) {
    const r = part.rotation;
    const [x, y] = mix([r.x, r.y], from, to);
    r.x = x;
    r.y = y;
  }
}
