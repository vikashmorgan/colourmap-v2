/**
 * The roll of whoever you play (docs/specs/drive-mothership.md, "Your roll"): lib/art/roll.ts says
 * how far round he is and how tightly curled; this bends the bones and turns the whole of him over,
 * with whatever part of him is lowest on the ground. It works on any two-legged figure, with knees
 * and elbows or without.
 *
 *     onFoot(view, feet, who.roll, t, dt); // once a frame, in place of feet.go() and view.update()
 */

import * as THREE from 'three';
import type { Walker } from '@/components/space/walker';
import { curlOf, type Roll, type Way } from '@/lib/art/roll';

interface Limb {
  group: THREE.Object3D;
  low: THREE.Object3D;
  tip: THREE.Object3D;
}
export interface Bones {
  root: THREE.Object3D;
  hips: THREE.Object3D;
  chest: THREE.Object3D;
  head: THREE.Object3D;
  legL: THREE.Object3D;
  legR: THREE.Object3D;
  armL: THREE.Object3D;
  armR: THREE.Object3D;
  joints?: { legs: [Limb, Limb]; arms: [Limb, Limb] };
}

type Turn = [number, number, number];
/** A curled body: how each part is turned, the left limbs first. */
interface Curl {
  hips: Turn;
  chest: Turn;
  head: Turn;
  legs: [Turn, Turn];
  knees: [number, number];
  arms: [Turn, Turn];
  elbows: [number, number];
}

const BALL: Curl = {
  hips: [0.25, 0, 0],
  chest: [0.8, 0, 0],
  head: [0.6, 0, 0],
  legs: [
    [-2.1, 0, 0.06],
    [-1.8, 0, -0.06],
  ],
  knees: [2.3, 2.1],
  arms: [
    [-1.5, 0, -0.2],
    [-1.3, 0, 0.2],
  ],
  elbows: [-1.2, -1.4],
};
/** Each way its own: ahead over the shoulder, arms first; back with the hands by the ears, to push
 * off; to a side with that shoulder down and that arm across the chest. */
const CURLS: Record<Way, Curl> = {
  ahead: {
    ...BALL,
    chest: [0.85, 0.35, 0.12],
    arms: [
      [-2.0, 0, -0.35],
      [-1.5, 0, 0.3],
    ],
    elbows: [-0.9, -1.4],
  },
  back: {
    ...BALL,
    chest: [0.7, 0, 0],
    arms: [
      [-2.3, 0, 0.25],
      [-2.3, 0, -0.25],
    ],
    elbows: [-1.9, -1.9],
  },
  left: {
    ...BALL,
    chest: [0.7, -0.4, -0.35],
    arms: [
      [-1.0, 0, -0.7],
      [-1.4, 0, 0.1],
    ],
    elbows: [-1.9, -1.3],
  },
  right: {
    ...BALL,
    chest: [0.7, 0.4, 0.35],
    legs: [
      [-1.8, 0, 0.06],
      [-2.1, 0, -0.06],
    ],
    knees: [2.1, 2.3],
    arms: [
      [-1.4, 0, -0.1],
      [-1.0, 0, 0.7],
    ],
    elbows: [-1.3, -1.9],
  },
};
/** What the whole of him turns about: +x falls ahead, −z falls to his left. */
const AXIS: Record<Way, THREE.Vector3> = {
  ahead: new THREE.Vector3(1, 0, 0),
  back: new THREE.Vector3(-1, 0, 0),
  left: new THREE.Vector3(0, 0, -1),
  right: new THREE.Vector3(0, 0, 1),
};
/** How thick he is round each joint (m, at the hips' own size). */
const THICK = {
  hips: 0.17,
  chest: 0.2,
  head: 0.2,
  knee: 0.09,
  foot: 0.08,
  elbow: 0.08,
  hand: 0.08,
};
/** The head's middle is over its joint, and the back behind the chest's. */
const SKULL = new THREE.Vector3(0, 0.16, 0);
const BACK = new THREE.Vector3(0, 0.28, -0.06);
/** The part of the roll in which he comes out of what he was doing. */
const IN = 0.16;
/** Rolling ahead, his feet run on from here; out of the others he comes up standing. */
const UP_AGAIN = 0.76;

const smooth = (u: number) => {
  const k = Math.min(1, Math.max(0, u));
  return k * k * (3 - 2 * k);
};

export class Tumbler {
  private rolling: Roll | null = null;
  private was: THREE.Quaternion[] = [];
  private parts: { bone: THREE.Object3D; to: (c: Curl) => Turn }[];
  private touching: { bone: THREE.Object3D; at?: THREE.Vector3; r: number }[];

  constructor(
    private group: THREE.Object3D,
    private b: Bones,
  ) {
    const { hips, chest, head, joints } = b;
    const legs = [b.legL, b.legR];
    const arms = [b.armL, b.armR];
    this.parts = [
      { bone: hips, to: (c) => c.hips },
      { bone: chest, to: (c) => c.chest },
      { bone: head, to: (c) => c.head },
    ];
    this.touching = [
      { bone: hips, r: THICK.hips },
      { bone: chest, at: BACK, r: THICK.chest },
      { bone: head, at: SKULL, r: THICK.head },
    ];
    for (const i of [0, 1] as const) {
      this.parts.push({ bone: legs[i], to: (c) => c.legs[i] });
      this.parts.push({ bone: arms[i], to: (c) => c.arms[i] });
      if (!joints) continue;
      const [leg, arm] = [joints.legs[i], joints.arms[i]];
      this.parts.push({ bone: leg.low, to: (c) => [c.knees[i], 0, 0] });
      this.parts.push({ bone: leg.tip, to: () => [0.3, 0, 0] });
      this.parts.push({ bone: arm.low, to: (c) => [c.elbows[i], 0, 0] });
      this.touching.push({ bone: leg.low, r: THICK.knee }, { bone: leg.tip, r: THICK.foot });
      this.touching.push({ bone: arm.low, r: THICK.elbow }, { bone: arm.tip, r: THICK.hand });
    }
  }

  /** Remembers how he was as the roll began, before anything poses him again. */
  begin(roll: Roll) {
    if (this.rolling === roll) return;
    this.rolling = roll;
    this.was = this.parts.map(({ bone }) => bone.quaternion.clone());
  }

  /** Lays the roll over the pose he would stand in, and turns the group about his hips. */
  go(roll: Roll | null) {
    if (!roll) {
      this.rolling = null;
      return;
    }
    this.begin(roll);
    const { round, tuck } = curlOf(roll);
    const curl = CURLS[roll.way];
    const into = smooth(roll.t / IN);
    const q = new THREE.Quaternion();
    this.parts.forEach(({ bone, to }, i) => {
      if (into < 1) bone.quaternion.copy(this.was[i].clone().slerp(bone.quaternion, into));
      bone.quaternion.slerp(q.setFromEuler(new THREE.Euler(...to(curl))), tuck);
    });
    const group = this.group;
    const at = group.position.clone();
    const stands = group.quaternion.clone();
    group.quaternion.multiply(q.setFromAxisAngle(AXIS[roll.way], round * Math.PI * 2));
    // He turns about his hips, and they keep to the way he goes.
    group.updateMatrix();
    const hips = this.b.hips.position.clone().multiply(this.b.root.scale).multiply(group.scale);
    group.position
      .add(hips.clone().applyQuaternion(stands))
      .sub(hips.clone().applyQuaternion(group.quaternion));
    group.updateWorldMatrix(true, true);
    const size = group.getWorldScale(new THREE.Vector3()).y * this.b.root.scale.y;
    const floor = group.parent ? group.parent.localToWorld(at.clone()).y : at.y;
    let low = Number.POSITIVE_INFINITY;
    for (const { bone, at: off, r } of this.touching) {
      const p = off ? bone.localToWorld(off.clone()) : bone.getWorldPosition(new THREE.Vector3());
      low = Math.min(low, p.y - r * size);
    }
    // Curled up, whatever is lowest lies on the ground.
    group.position.y -= (low - floor) * smooth(tuck / 0.35);
  }
}

/** One frame of somebody on their own feet, or rolling. The group stands where they are now, upright. */
export function onFoot(
  view: {
    group: THREE.Object3D;
    update(t: number, walk: number, feet?: Walker): void;
    readonly tumble: Pick<Tumbler, 'begin' | 'go'>;
  },
  feet: Walker,
  roll: Roll | null | undefined,
  t: number,
  dt: number,
) {
  if (roll && (roll.way !== 'ahead' || roll.t < UP_AGAIN)) feet.rest(view.group);
  else feet.go(view.group, dt);
  if (roll) view.tumble.begin(roll);
  view.update(t, 0, feet);
  view.tumble.go(roll ?? null);
}
