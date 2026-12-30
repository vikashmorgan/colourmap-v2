/**
 * Lays a whole pose (lib/art/body-pose.ts) on a figure's bones, over whatever they did before: call it
 * after the body's own update(). His knees or his feet are on the ground, however he is bent. `k`: how
 * much of it shows over what he did before.
 */

import type * as THREE from 'three';
import { type BodyPose, hipsOver } from '@/lib/art/body-pose';
import { HIP_JOINT, type HungLimb, LEG, SOLE } from './lantern-suit';

export interface Posable {
  hips: THREE.Object3D;
  chest: THREE.Object3D;
  head: THREE.Object3D;
  legs: readonly [HungLimb, HungLimb];
  arms: readonly [HungLimb, HungLimb];
  long?: [number, number];
}
/** Half of a knee, plate and all (m). */
const KNEE = 0.075;

export function layPose(b: Posable, p: BodyPose, k = 1) {
  const limbs = [...b.legs, ...b.arms].flatMap((l) => [l.group, l.low, l.tip]);
  const parts = [b.hips, b.chest, b.head, ...limbs];
  const before = k < 1 ? parts.map((o) => o.quaternion.clone()) : [];
  const low = b.hips.position.clone();
  const long = b.long ?? LEG;
  b.hips.position.set(0, hipsOver(p, long, { joint: HIP_JOINT[1], sole: SOLE, knee: KNEE }), 0);
  b.hips.rotation.set(...p.hips, 'YXZ');
  b.chest.rotation.set(...p.chest, 'YXZ');
  b.head.rotation.set(...p.head, 'YXZ');
  b.legs.forEach((leg, i) => {
    const [fore, out, bend] = p.legs[i];
    leg.group.rotation.set(fore, 0, out);
    leg.low.rotation.set(bend, 0, 0);
    // The foot is flat on the ground, or its toes go back with the shin.
    const shin = p.hips[0] + fore + bend;
    leg.tip.rotation.set(Math.max(-0.5, Math.min(0.75, shin > 1 ? 0.75 : -shin)), 0, 0);
  });
  b.arms.forEach((arm, i) => {
    const [fore, out, bend] = p.arms[i];
    arm.group.rotation.set(fore, 0, out);
    arm.low.rotation.set(bend, 0, 0);
    arm.tip.rotation.set(0, 0, 0);
  });
  if (k >= 1) return;
  parts.forEach((o, i) => {
    o.quaternion.copy(before[i].slerp(o.quaternion.clone(), k));
  });
  b.hips.position.copy(low.lerp(b.hips.position.clone(), k));
}
