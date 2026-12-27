/**
 * Your robot moved by where his joints should be, for the way up to the radio tower
 * (docs/specs/drive-tower-cover.md): the one you built, or the yellow robot, whole as everywhere else
 * (your-robot.ts), laid along the poses the detective hides and shoots in.
 */

import * as THREE from 'three';
import type { RobotBuild } from '@/lib/art/robot-build';
import type { Dressed } from './cowboy';
import type { DetectiveGun } from './detective-gun';
import { type Build, layBones, type Puppet, type Stance } from './detective-puppet';
import { ARM, HIP_JOINT, LEG, SHOULDER, SOLE } from './lantern-suit';
import { pocketRay } from './pocket-rays';
import { THIN_LEG } from './thin-robot';
import { yourBody, yourBuild, yourCape } from './your-robot';

/** The thin legs stand taller than the detective, and the stones are made to hide the detective. */
export const FIT = 0.86;
/** Shorter legs carry a body that stays as low. */
const fitOf = ([thigh, shin]: [number, number]) =>
  Math.min(0.92, (FIT * (THIN_LEG[0] + THIN_LEG[1])) / (thigh + shin));

/** Puts everything that hangs on `o`, but for the `joints`, on a wider or thinner holder of its own. */
function widen(o: THREE.Object3D, k: number, joints: THREE.Object3D[]) {
  const wide = new THREE.Group();
  wide.scale.set(k, 1, k);
  wide.add(...o.children.filter((c) => !joints.includes(c)));
  o.add(wide);
}

/**
 * A slim or a big robot is made by stretching hips and chest, and everything below them with it. That is
 * fine for a walk; folded up behind a stone a stretched thigh would change its length. Here each part
 * is stretched alone. Gives back how wide the hips and the shoulders became.
 */
export function apart({ hips, chest, head, legs, arms }: Dressed): [number, number] {
  const low = hips.scale.x;
  const high = low * chest.scale.x;
  for (const o of [hips, chest, head]) o.scale.setScalar(1);
  if (low !== 1) {
    widen(hips, low, [chest, ...legs.map((l) => l.group)]);
    for (const l of legs) {
      l.group.position.x *= low;
      widen(l.group, low, [l.low]);
      widen(l.low, low, [l.tip]);
      widen(l.tip, low, []);
    }
  }
  if (high !== 1) {
    widen(chest, high, [head, ...arms.map((a) => a.group)]);
    for (const a of arms) a.group.position.x *= high;
  }
  return [low, high];
}

export class YellowPuppet implements Puppet {
  readonly rig: Puppet['rig'];
  readonly build: Build;
  readonly gun: DetectiveGun;
  private body: Dressed;
  private fit: number;
  private grips = [new THREE.Quaternion(), new THREE.Quaternion()];
  private cape: ReturnType<typeof yourCape> = null;
  private dressed = false;

  constructor(
    private env: THREE.Texture | null,
    private fine = true,
    private made: RobotBuild = yourBuild(),
  ) {
    const body = yourBody(env, fine, made);
    this.body = body;
    body.close?.();
    const long = body.long ?? LEG;
    const fit = fitOf(long);
    this.fit = fit;
    const [low, high] = apart(body);
    body.root.scale.setScalar(fit);
    const ray = pocketRay(env, fine);
    this.gun = { ...ray, update: (kick) => ray.update(kick, 0) };
    body.root.traverse((o) => {
      if (!o.userData.clear) o.castShadow = true;
    });
    this.rig = { root: body.root, joints: body };
    const by = (a: readonly [number, number], wide = 1): [number, number] => [
      a[0] * wide * fit,
      a[1] * fit,
    ];
    this.build = {
      eyes: 0.94 * fit,
      arm: by(ARM),
      leg: by(long),
      hip: by(HIP_JOINT, low),
      shoulder: by(SHOULDER, high),
      sole: SOLE * fit,
      wrist: body.fist.position.length() * fit,
    };
  }

  hand(i: number, palm: THREE.Vector3, turned: THREE.Quaternion): THREE.Vector3 {
    this.grips[i].copy(turned);
    // `fist` is in his right hand; the left one is its mirror.
    const hold = this.body.fist.position.clone();
    if (i === 0) hold.x *= -1;
    return palm.clone().sub(hold.multiplyScalar(this.fit).applyQuaternion(turned));
  }

  pose(p: Stance, t: number, dt: number) {
    // The lights in his head first: it also lets the arms hang, which the stance then overrules.
    this.body.sway(t, 0);
    layBones(this.body, p, this.fit, this.grips);
    // A cape is put on once he stands, and falls after everything else.
    if (!this.dressed) {
      this.dressed = true;
      this.body.root.updateMatrixWorld(true);
      this.cape = yourCape(this.body, this.env, this.fine, this.made);
    }
    this.cape?.(dt, () => 0.02);
  }
}
