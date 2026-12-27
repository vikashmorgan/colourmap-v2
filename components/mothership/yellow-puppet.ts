/**
 * The yellow robot moved by where his joints should be, for the way up to the radio tower
 * (docs/specs/drive-tower-cover.md): the same body as everywhere else (rebel-cast.ts), laid along the
 * poses the detective hides and shoots in.
 */

import * as THREE from 'three';
import type { DetectiveGun } from './detective-gun';
import { type Build, layBones, type Puppet, type Stance } from './detective-puppet';
import { ARM, HIP_JOINT, SHOULDER, SOLE } from './lantern-suit';
import { pocketRay } from './pocket-rays';
import { YELLOW_ROBOTS } from './rebel-cast';
import { rebelRobot } from './rebel-robot';
import { THIN_LEG } from './thin-robot';

/** His own bones stand taller than the detective, and the stones are made to hide the detective. */
export const FIT = 0.86;

export class YellowPuppet implements Puppet {
  readonly rig: Puppet['rig'];
  readonly build: Build;
  readonly gun: DetectiveGun;
  private body: ReturnType<typeof rebelRobot>;
  private grips = [new THREE.Quaternion(), new THREE.Quaternion()];

  constructor(env: THREE.Texture | null, fine = true) {
    this.body = rebelRobot('plain', env, YELLOW_ROBOTS.hero.choice, fine);
    this.body.close?.();
    this.body.root.scale.setScalar(FIT);
    const ray = pocketRay(env, fine);
    this.gun = { ...ray, update: (kick) => ray.update(kick, 0) };
    this.body.root.traverse((o) => {
      o.castShadow = true;
    });
    this.rig = { root: this.body.root, joints: this.body };
    const by = (a: readonly [number, number]): [number, number] => [a[0] * FIT, a[1] * FIT];
    this.build = {
      eyes: 0.94 * FIT,
      arm: by(ARM),
      leg: by(THIN_LEG),
      hip: by(HIP_JOINT),
      shoulder: by(SHOULDER),
      sole: SOLE * FIT,
      wrist: this.body.fist.position.length() * FIT,
    };
  }

  hand(i: number, palm: THREE.Vector3, turned: THREE.Quaternion): THREE.Vector3 {
    this.grips[i].copy(turned);
    // `fist` is in his right hand; the left one is its mirror.
    const hold = this.body.fist.position.clone();
    if (i === 0) hold.x *= -1;
    return palm.clone().sub(hold.multiplyScalar(FIT).applyQuaternion(turned));
  }

  pose(p: Stance, t: number, _dt: number) {
    // The lights in his head first: it also lets the arms hang, which the stance then overrules.
    this.body.sway(t, 0);
    layBones(this.body, p, FIT, this.grips);
  }
}
