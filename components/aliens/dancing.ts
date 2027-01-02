/**
 * Lays a slow dance (lib/art/alien-dance.ts) on the bones of an alien in the clothes of the Rebels or of
 * the racing teams. Those in the Mafia's suits have other bones: components/tower/dancing.ts.
 */

import * as THREE from 'three';
import { HIP_JOINT, type HungLimb, LEG, reach, SOLE } from '@/components/mothership/lantern-suit';
import type { Flow, FlowArm, V3 } from '@/lib/art/alien-dance';

const V = (v: V3) => new THREE.Vector3(...v);
const DOWN = new THREE.Vector3(0, -1, 0);

/** How a part of an arm that hangs down -y lies when it points along `to`: turned from straight out to
 * his side the shortest way, so that it never spins about itself. */
function laid(s: number, to: THREE.Vector3): THREE.Quaternion {
  const side = new THREE.Vector3(s, 0, 0);
  return new THREE.Quaternion()
    .setFromUnitVectors(side, to)
    .multiply(new THREE.Quaternion().setFromUnitVectors(DOWN, side));
}

/** The turns of the upper arm, the forearm and the hand in the space of the chest. The fingers go down
 * -y; the thumb of a hanging hand is ahead. */
export function armTurns(
  { upper, fore, hand, palm }: Omit<FlowArm, 'told'>,
  i: number,
): [THREE.Quaternion, THREE.Quaternion, THREE.Quaternion] {
  const s = i ? -1 : 1;
  const y = V(hand).negate();
  const x = V(palm).multiplyScalar(-s);
  const fist = new THREE.Quaternion().setFromRotationMatrix(
    new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y)),
  );
  // A forearm turns half of the way with its hand.
  const arm = laid(s, V(fore));
  const rest = arm.clone().invert().multiply(fist);
  const twist = 2 * Math.atan2(rest.y, rest.w);
  const half = Math.atan2(Math.sin(twist), Math.cos(twist)) / 2;
  arm.multiply(new THREE.Quaternion().setFromAxisAngle(DOWN, -half));
  return [laid(s, V(upper)), arm, fist];
}

/** The bones it is laid on. */
interface Jointed {
  hips: THREE.Object3D;
  chest: THREE.Object3D;
  head: THREE.Object3D;
  arms: readonly [HungLimb, HungLimb];
  legs: readonly [HungLimb, HungLimb];
  long?: [number, number];
  sway?(t: number, w: number): void;
}

/** `look`: how far round to his left his head goes on top of the dance. `k`: how much of the dance
 * shows over how he stood before. */
export function danceOn(b: Jointed, f: Flow, look = 0, k = 1) {
  const limbs = [...b.arms, ...b.legs].flatMap((l) => [l.group, l.low, l.tip]);
  const parts = [b.hips, b.chest, b.head, ...limbs];
  const before = k < 1 ? parts.map((o) => o.quaternion.clone()) : [];
  const stood = b.hips.position.clone();
  const long = b.long ?? LEG;
  const [x, down, z] = f.hips;
  b.hips.position.set(x, SOLE + (long[0] + long[1]) * 0.995 - HIP_JOINT[1] - down, z);
  b.hips.rotation.set(...f.turn, 'YXZ');
  b.chest.rotation.set(...f.chest, 'YXZ');
  b.head.rotation.set(f.head[0], f.head[1] + look, f.head[2], 'YXZ');
  const back = b.hips.quaternion.clone().invert();
  b.legs.forEach((leg, i) => {
    const s = i ? -1 : 1;
    const [fx, fy, fz] = f.feet[i];
    const to = new THREE.Vector3(fx, SOLE + fy, fz).sub(b.hips.position).applyQuaternion(back);
    const knee = new THREE.Vector3(s * 0.3, 0.2, 1).applyQuaternion(back);
    reach(leg, long, to, knee, knee);
    // Soles flat on the floor, toes a little out.
    leg.tip.quaternion
      .copy(b.hips.quaternion)
      .multiply(leg.group.quaternion)
      .multiply(leg.low.quaternion)
      .invert()
      .multiply(new THREE.Quaternion().setFromAxisAngle(DOWN, -s * 0.25));
  });
  b.arms.forEach((arm, i) => {
    const [up, low, fist] = armTurns(f.arms[i], i);
    arm.group.quaternion.copy(up);
    arm.low.quaternion.copy(up).invert().multiply(low);
    arm.tip.quaternion.copy(low).invert().multiply(fist);
  });
  if (k < 1) {
    parts.forEach((o, i) => {
      o.quaternion.copy(before[i].slerp(o.quaternion, k));
    });
    b.hips.position.lerpVectors(stood, b.hips.position, k);
  }
  b.sway?.(0, 0);
}
