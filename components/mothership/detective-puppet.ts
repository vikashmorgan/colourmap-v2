/**
 * The robot detective moved by where his joints should be, instead of by his walk: with a light
 * blade (docs/specs/drive-blade.md) and with a gun, in cover (docs/specs/drive-mothership.md, "His
 * gun and cover"). His skeleton is laid along those places, both hands close round what they hold,
 * and his coat is thrown about by what he does.
 */

import * as THREE from 'three';
import { TAILS } from '@/lib/art/detective-walk';
import { type DetectiveRig, detective } from './detective';
import type { DetectiveGun } from './detective-gun';

/** Where a hilt lies in his hand: in from the wrist, down along the palm, ahead. */
const HOLD = [0.043, 0.128, 0.011];
/** How far his fingers close round it. */
export const CLOSED = 0.86;

const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

/** His measures in the body's own metres, for whoever works out where his joints go. */
export interface Build {
  /** From the chest's foot to between the eyes. */
  eyes: number;
  arm: [number, number];
  leg: [number, number];
  /** From the hips' middle to a hip joint, and from the chest's foot to a shoulder. */
  hip: readonly [number, number];
  shoulder: readonly [number, number];
  /** From the ankle to the floor, and from the wrist to the middle of a fist. */
  sole: number;
  wrist: number;
}

/** One arm or leg as it should be: its joints, and the way its elbow or knee points. */
export interface Bent {
  from: THREE.Vector3;
  mid: THREE.Vector3;
  to: THREE.Vector3;
  pole: THREE.Vector3;
}

export interface Stance {
  hips: THREE.Object3D;
  chest: THREE.Object3D;
  head: THREE.Object3D;
  /** Left, then right. */
  arms: [Bent, Bent];
  legs: [Bent, Bent];
  feet: [THREE.Quaternion, THREE.Quaternion];
  /** How far the left and the right hand are closed: 0 flat, 1 a fist. */
  fists: [number, number];
  /** How high over the floor the hips are, where the coat has to lie down on it (m). */
  low?: number;
  /** How much room there is behind him for it (0..1). */
  room?: number;
}

/** The turn that takes the pair of directions (a, b) to (c, d); b and d are squared to a and c. */
export function turnTo(a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3) {
  const frame = (p: THREE.Vector3, q: THREE.Vector3) => {
    const y = p.clone().normalize();
    const z = q.clone().addScaledVector(y, -q.dot(y)).normalize();
    return new THREE.Matrix4().makeBasis(v().crossVectors(y, z), y, z);
  };
  return new THREE.Quaternion().setFromRotationMatrix(
    frame(c, d).multiply(frame(a, b).transpose()),
  );
}

/** The bones of anybody who can be laid along a stance: left, then right. */
export interface Bones {
  root: THREE.Object3D;
  hips: THREE.Object3D;
  chest: THREE.Object3D;
  head: THREE.Object3D;
  arms: { group: THREE.Object3D; low: THREE.Object3D; tip: THREE.Object3D }[];
  legs: { group: THREE.Object3D; low: THREE.Object3D; tip: THREE.Object3D }[];
}

/** Whoever holds a gun and hides behind stones: his body, moved by where his joints should be. */
export interface Puppet {
  /** His own gun, when it is not the detective's. */
  readonly gun?: DetectiveGun;
  readonly rig: { root: THREE.Object3D; joints: Pick<Bones, 'arms' | 'legs'> };
  readonly build: Build;
  /** Turns hand `i` just so, with `palm` the middle of what it holds. Gives where the wrist is. */
  hand(i: number, palm: THREE.Vector3, turned: THREE.Quaternion): THREE.Vector3;
  pose(p: Stance, t: number, dt: number): void;
}

/** Lays bones that stand `fit` times their own size along a stance, the hands turned as in `grips`. */
export function layBones(b: Bones, p: Stance, fit: number, grips: readonly THREE.Quaternion[]) {
  const { hips, chest, head } = b;
  hips.position.copy(p.hips.position).divideScalar(fit);
  hips.quaternion.copy(p.hips.quaternion);
  // The chest turns on the waist, which is higher than the bone it turns.
  const foot = v(0, chest.userData.rest ?? chest.position.y, 0);
  chest.userData.rest ??= chest.position.y;
  const back = hips.quaternion.clone().invert();
  chest.position
    .copy(foot)
    .multiplyScalar(fit)
    .applyQuaternion(p.chest.quaternion)
    .add(p.chest.position)
    .sub(p.hips.position)
    .divideScalar(fit)
    .applyQuaternion(back);
  chest.quaternion.copy(back).multiply(p.chest.quaternion);
  head.quaternion.copy(p.head.quaternion);
  const lay = (
    joint: Bones['arms'][number],
    up: THREE.Quaternion,
    to: Bent,
    knee: boolean,
    end: THREE.Quaternion,
  ) => {
    const across = v().crossVectors(to.to.clone().sub(to.from), to.pole);
    if (knee) across.negate();
    if (across.lengthSq() < 1e-8) across.set(1, 0, 0);
    const x = v(1, 0, 0);
    const high = turnTo(joint.low.position, x, to.mid.clone().sub(to.from), across);
    const low = turnTo(joint.tip.position, x, to.to.clone().sub(to.mid), across);
    joint.group.quaternion.copy(up).invert().multiply(high);
    joint.low.quaternion.copy(high).invert().multiply(low);
    joint.tip.quaternion.copy(low).invert().multiply(end);
  };
  for (const i of [0, 1]) {
    lay(b.legs[i], p.hips.quaternion, p.legs[i], true, p.feet[i]);
    lay(b.arms[i], p.chest.quaternion, p.arms[i], false, grips[i]);
  }
}

export class DetectivePuppet implements Puppet {
  readonly rig: DetectiveRig;
  readonly build: Build;
  /** What all of him is made of. */
  readonly metal: THREE.MeshStandardMaterial;
  private grips = [new THREE.Quaternion(), new THREE.Quaternion()];
  /** How far each half of the coat is swung out (right, ahead), and how fast. */
  private swung = TAILS.map(() => ({ x: 0, z: 0, vx: 0, vz: 0 }));
  private was: { at: THREE.Vector3; way: THREE.Quaternion } | null = null;

  /** `fit`: how much bigger than his own size he stands. */
  constructor(
    env: THREE.Texture | null,
    private fit = 1,
  ) {
    this.rig = detective(env, fit);
    const body = this.rig.hips.parent as THREE.SkinnedMesh;
    this.metal = body.material as THREE.MeshStandardMaterial;
    const { arms, legs } = this.rig.joints;
    const hip = legs[0].group.position;
    const shoulder = this.rig.chest.position.clone().add(arms[0].group.position);
    const feet = this.rig.hips.position.y + hip.y + legs[0].low.position.y + legs[0].tip.position.y;
    const long = (l: { low: THREE.Object3D; tip: THREE.Object3D }): [number, number] => [
      l.low.position.length() * fit,
      l.tip.position.length() * fit,
    ];
    this.build = {
      arm: long(arms[0]),
      leg: long(legs[0]),
      hip: [hip.x * fit, hip.y * fit],
      shoulder: [shoulder.x * fit, shoulder.y * fit],
      sole: feet * fit,
      wrist: Math.hypot(...HOLD) * fit,
      eyes: 0.7 * fit,
    };
  }

  /** From the wrist to the middle of what the hand holds, hanging straight down. */
  private hold(side: number) {
    return v(-side * HOLD[0], -HOLD[1], HOLD[2]).multiplyScalar(this.fit);
  }

  /**
   * How hand `i` (0 left, 1 right) is turned to hold a hilt along `along`, coming in from `wrist`;
   * or, held open, with its fingers along it and its palm to the front. Gives where the wrist is.
   */
  grip(
    i: number,
    palm: THREE.Vector3,
    along: THREE.Vector3,
    wrist: THREE.Vector3,
    open: boolean,
    ease: number,
  ): THREE.Vector3 {
    const s = i === 0 ? 1 : -1;
    const to = open
      ? turnTo(v(0, -1, 0), v(-s, 0, 0), along, v(0, 0, 1))
      : turnTo(v(-s * 0.22, 0.1, 0.96), v(0, -1, 0), along, palm.clone().sub(wrist));
    this.grips[i].slerp(to, ease);
    return palm.clone().sub(this.hold(s).applyQuaternion(this.grips[i]));
  }

  /** Turns hand `i` just so, with `palm` the middle of what it holds. Gives where the wrist is. */
  hand(i: number, palm: THREE.Vector3, turned: THREE.Quaternion): THREE.Vector3 {
    this.grips[i].copy(turned);
    return palm.clone().sub(this.hold(i === 0 ? 1 : -1).applyQuaternion(turned));
  }

  pose(p: Stance, t: number, dt: number) {
    const { rig } = this;
    layBones({ ...rig, ...rig.joints }, p, this.fit, this.grips);
    const back = p.hips.quaternion.clone().invert();
    const thighs = [0, 1].map((i) => {
      const l = p.legs[i];
      const high = l.mid.clone().sub(l.from).applyQuaternion(back);
      const low = l.to.clone().sub(l.mid).applyQuaternion(back);
      // Folded up over his head there is no more to lift.
      const ahead = (d: THREE.Vector3) => Math.atan2(d.z, Math.max(0.12, -d.y));
      return {
        thigh: ahead(high),
        shin: ahead(low),
        out: Math.max(0, (i === 0 ? 1 : -1) * Math.atan2(high.x, Math.max(0.2, -high.y))),
      };
    });
    this.swing(dt);
    rig.hang(t, thighs, this.swung, p.fists, p.low, p.room);
  }

  /** The coat stays behind what he does: a step, a turn, a jump, a somersault. */
  private swing(dt: number) {
    const { root } = this.rig;
    root.updateWorldMatrix(true, false);
    const at = v();
    const way = new THREE.Quaternion();
    root.matrixWorld.decompose(at, way, v());
    const was = this.was ?? { at, way };
    this.was = { at, way };
    if (dt < 1e-4) return;
    const back = way.clone().invert();
    const go = at.clone().sub(was.at).divideScalar(dt).clampLength(0, 14).applyQuaternion(back);
    const spun = back.multiply(was.way).invert();
    if (spun.w < 0) spun.set(-spun.x, -spun.y, -spun.z, -spun.w);
    const [rx, ry] = [spun.x, spun.y].map((a) => THREE.MathUtils.clamp((2 * a) / dt, -14, 14));
    // Falling, the air gets under it.
    const lift = THREE.MathUtils.clamp(-go.y * 0.07, 0, 0.6);
    const flare = Math.min(0.5, 0.01 * ry * ry) + lift;
    TAILS.forEach((around, i) => {
      const [ox, oz] = [Math.sin(around), -Math.cos(around)];
      const s = this.swung[i];
      const x = -go.x * 0.07 - ry * oz * 0.05 + flare * ox;
      const z = -go.z * 0.07 + ry * ox * 0.05 + rx * 0.05 + flare * oz;
      const h = Math.min(dt, 1 / 20) / 3;
      for (let k = 0; k < 3; k++) {
        s.vx += ((THREE.MathUtils.clamp(x, -0.7, 0.7) - s.x) * 110 - s.vx * 11) * h;
        s.vz += ((THREE.MathUtils.clamp(z, -0.7, 0.7) - s.z) * 110 - s.vz * 11) * h;
        s.x += s.vx * h;
        s.z += s.vz * h;
      }
    });
  }
}
