/**
 * The people of the racing teams (docs/specs/drive-race-stations.md): each a whole jointed body who
 * breathes, looks round and does something with his hands. `teamBody` builds one for whoever else needs
 * him (the party after the race).
 */

import * as THREE from 'three';
import { danceOn } from '@/components/aliens/dancing';
import { type Pose, posed } from '@/components/jazz/folk';
import { Kit, skin } from '@/components/lake/kit';
import type { Dressed } from '@/components/mothership/cowboy';
import { SOLE } from '@/components/mothership/lantern-suit';
import { type RobotChoice, rebelRobot } from '@/components/mothership/rebel-robot';
import { inFewPieces } from '@/components/space/lounge-robots';
import { type AlienDance, alienDance, type Flow } from '@/lib/art/alien-dance';
import { BIG, type Spot, type Walk } from '@/lib/art/space-race-stations';

export type P3 = [number, number, number];
type Env = THREE.Texture | null;

export interface Living {
  group: THREE.Object3D;
  /** `look`: how far round to his left whoever he looks at is, or null for nobody. */
  update(t: number, look: number | null, dt: number, walk?: Walk | null): void;
}

/** What a jointed robot does: his pose now, and what he holds. */
export interface Doing {
  pose: (t: number) => Pose;
  /** Dances instead, on and on, from the pose he has at t 0. */
  flow?: (t: number) => Flow;
  /** Lies in the pose he has at t 0; in his own space. */
  held?: (k: Kit) => void;
  /** The same, but it goes with his right hand. */
  tool?: (k: Kit) => void;
}

export interface Person {
  /** Goes his round (`roundAt`) instead of standing where he is. */
  walks?: boolean;
  name: string;
  at: Spot;
  yaw: number;
  /** Against the others. */
  big?: number;
  make: (env: Env, fine: boolean) => Living;
  /** Not on a phone. */
  spare?: boolean;
  /** Turns his whole head to whoever comes. */
  curious?: boolean;
}

/** A body on the shared bones, brought to life. */
export function alive(body: Dressed, doing: Doing, env: Env, fine: boolean): Living {
  const own = new THREE.Group();
  own.add(body.root);
  posed(body, doing.pose(0));
  const hand = new THREE.Group();
  for (const [make, on] of [
    [doing.held, own],
    [doing.tool, hand],
  ] as const) {
    if (!make) continue;
    const k = new Kit(fine);
    make(k);
    on.add(new THREE.Mesh(k.done(), skin(env, fine)));
  }
  own.add(hand);
  own.updateMatrixWorld(true);
  body.arms[1].tip.attach(hand);
  const limbs = [...body.arms, ...body.legs].flatMap((l) => [l.group, l.low, l.tip]);
  // Who dances keeps his trousers soft, or his knees would come through them.
  const soft: [THREE.Object3D, THREE.Object3D][] = [];
  if (doing.flow)
    own.traverse((o) => {
      if (o instanceof THREE.SkinnedMesh && o.parent) soft.push([o, o.parent]);
    });
  for (const [o] of soft) o.removeFromParent();
  inFewPieces(own, [body.head, body.chest, body.hips, ...limbs]);
  for (const [o, on] of soft) on.add(o);
  // What hangs is part of him now.
  const still = doing.flow ? body : { ...body, sway: () => {} };
  let turned = 0;
  return {
    group: own,
    update(t, look, dt, walk = null) {
      if (doing.flow) {
        turned = turnedTo(turned, look, dt);
        danceOn(still, doing.flow(t), turned);
        return;
      }
      const p = { ...doing.pose(t), ...(walk && steps(walk)) };
      turned = turnedTo(turned, look, dt);
      const [nod, side, tilt] = p.look ?? [0, 0, 0];
      posed(still, { ...p, look: [nod, side + turned, tilt] });
    },
  };
}

/** His head goes round to whoever he looks at, a little at a time. */
function turnedTo(turned: number, look: number | null, dt: number) {
  const want = look === null ? 0 : Math.max(-0.8, Math.min(0.8, look)) * 0.7;
  return turned + (want - turned) * Math.min(1, dt * 2.5);
}

/** Metres his feet go in one whole step, left and right, and how high they lift, on a body of 2.1 m. */
const STRIDE = { long: 1.05, high: 0.11 };
/** His feet, `walk.gone` metres along his way: one stays where it is while the other goes past it. */
function steps({ gone, pace }: Walk): Pick<Pose, 'feet'> {
  const foot = (late: number, x: number): P3 => {
    const u = (((gone / BIG / STRIDE.long + late) % 1) + 1) % 1;
    const z = u < 0.5 ? 0.25 - u : -0.25 + (u - 0.5);
    const up = u < 0.5 ? 0 : Math.sin((u - 0.5) * 2 * Math.PI) * STRIDE.high;
    return [x, SOLE + up * pace, z * STRIDE.long * pace];
  };
  return { feet: [foot(0, 0.12), foot(0.5, -0.12)] };
}

export const robot =
  (choice: RobotChoice, doing: Doing): Person['make'] =>
  (env, fine) =>
    alive(rebelRobot('plain', env, choice, fine), doing, env, fine);

/* ── What they do ─────────────────────────────────────────── */

const wave = (t: number, every: number, late = 0) => Math.sin(((t + late) / every) * Math.PI * 2);
/** Weight from one foot to the other, and a look about. */
export const idle = (pose: Pose, late = 0): Doing['pose'] => {
  const [nod, side, tilt] = pose.look ?? [0, 0, 0];
  return (t) => ({
    ...pose,
    lean: (pose.lean ?? 0) + 0.012 * wave(t, 3.4, late),
    twist: (pose.twist ?? 0) + 0.04 * wave(t, 9, late),
    look: [
      nod + 0.03 * wave(t, 5.1, late),
      side + 0.22 * wave(t, 11, late) * wave(t, 4.3, late + 1),
      tilt + 0.03 * wave(t, 7, late),
    ],
  });
};
export const STAND: Pose = { seat: null };
/** A slow dance of the aliens (docs/specs/drive-blue-aliens.md). */
export const dances = (late: number, order?: readonly AlienDance[]): Doing => ({
  pose: () => STAND,
  flow: (t) => alienDance(t, late, order),
});
/** Fists on the hips. */
export const AKIMBO: Pose = {
  seat: null,
  hands: [
    [0.21, 0.99, 0.09],
    [-0.21, 0.99, 0.09],
  ],
  elbows: [
    [1, 0, -0.25],
    [-1, 0, -0.25],
  ],
};
/** Arms folded over the chest. */
export const FOLDED: Pose = {
  seat: null,
  lean: -0.05,
  hands: [
    [-0.1, 1.2, 0.33],
    [0.1, 1.13, 0.37],
  ],
  elbows: [
    [1, -0.8, 0.1],
    [-1, -0.8, 0.1],
  ],
};
/** Hands behind the back, chest out. */
export const BEHIND: Pose = {
  seat: null,
  lean: -0.05,
  hands: [
    [0.07, 0.95, -0.27],
    [-0.07, 0.95, -0.27],
  ],
  elbows: [
    [1, 0, -0.4],
    [-1, 0, -0.4],
  ],
};
/** One arm goes up and down again with a fist or a glass in it. */
export const cheer = (late = 0): Doing['pose'] => {
  const still = idle(STAND, late);
  return (t) => {
    const up = Math.max(0, wave(t, 3.1, late)) ** 0.6;
    return {
      ...still(t),
      hands: [
        [0.27, 0.9, 0.1],
        [-0.33, 1.3 + 0.62 * up, 0.32 - 0.1 * up],
      ],
      elbows: [
        [0.7, -0.4, -0.5],
        [-1, -0.3, 0.1],
      ],
    };
  };
};
/** On one knee before something, his right hand turning a tool. */
export const kneeling =
  (late = 0): Doing['pose'] =>
  (t) => {
    const a = t * 2.1 + late;
    return {
      seat: 0.36,
      lean: 0.42 + 0.02 * Math.sin(t),
      look: [0.12, 0.1 * wave(t, 6, late), 0],
      hands: [
        [0.16, 0.86, 0.5],
        [-0.1 + 0.04 * Math.cos(a), 0.92 + 0.04 * Math.sin(a), 0.56],
      ],
      feet: [
        [0.17, 0.05, 0.36],
        [-0.14, 0.09, -0.36],
      ],
    };
  };
