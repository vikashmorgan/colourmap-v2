/**
 * Lays a gesture of the party (lib/art/race-party.ts) on a body: its pose, then its hands where they
 * touch somebody (docs/specs/drive-race-finale.md).
 */

import * as THREE from 'three';
import { ARM, reach } from '@/components/mothership/lantern-suit';
import { layPose, type Posable } from '@/components/mothership/rebel-pose';
import type { BodyPose } from '@/lib/art/body-pose';
import type { Gesture, Hold } from '@/lib/art/race-party';

/** From the wrist to the palm (m, at 1.8 m tall). */
const PALM = 0.09;
/** An arm is never pulled straighter than this. */
const FULL = 0.985;

export interface PartyBody extends Posable {
  root: THREE.Object3D;
}

const V = (v: readonly number[]) => new THREE.Vector3(v[0], v[1], v[2]);
const spare = new THREE.Vector3();

/** Where a hold is, in the space of his chest. */
function placeOf(me: PartyBody, them: PartyBody | null, h: Hold): THREE.Vector3 | null {
  if (h.on === 'me') return V(h.at);
  if (!them) return null;
  if (h.on === 'them') return me.chest.worldToLocal(them.chest.localToWorld(V(h.at)));
  const [a, b] = [me.root, them.root].map((o) => o.getWorldPosition(new THREE.Vector3()));
  const size = (me.root.getWorldScale(spare).y + them.root.getWorldScale(spare).y) / 2;
  const at = a.lerp(b, 0.5);
  at.y += h.at[1] * size;
  return me.chest.worldToLocal(at);
}

/** First every body's pose, before anybody reaches for another. */
export function stand(b: PartyBody, p: BodyPose) {
  layPose(b, p);
  b.root.updateMatrixWorld(true);
}

const was = [new THREE.Quaternion(), new THREE.Quaternion()];
/** Then the hands: `k` of the way from where the pose has them. */
export function hold(me: PartyBody, them: PartyBody | null, hands: Gesture['hands'], k = 1) {
  hands.forEach((h, i) => {
    if (!h || k <= 0) return;
    const at = placeOf(me, them, h);
    if (!at) return;
    const arm = me.arms[i];
    const s = i ? -1 : 1;
    was[0].copy(arm.group.quaternion);
    was[1].copy(arm.low.quaternion);
    const pole = V(h.elbow ?? [s * 0.7, -1, -0.35]);
    const thumb = V(h.thumb ?? [0, 1, 0.25]);
    const shoulder = arm.group.position;
    // The hand goes on along the forearm, so the wrist settles behind it.
    const back = shoulder.clone().sub(at).normalize();
    const wrist = new THREE.Vector3();
    for (let n = 0; n < 4; n++) {
      wrist.copy(at).addScaledVector(back, PALM).sub(shoulder);
      wrist.clampLength(0, (ARM[0] + ARM[1]) * FULL).add(shoulder);
      reach(arm, ARM, wrist, pole, thumb);
      back.set(0, 1, 0).applyQuaternion(arm.low.quaternion).applyQuaternion(arm.group.quaternion);
    }
    arm.tip.rotation.set(0, 0, 0);
    if (k < 1) {
      arm.group.quaternion.slerpQuaternions(was[0], arm.group.quaternion.clone(), k);
      arm.low.quaternion.slerpQuaternions(was[1], arm.low.quaternion.clone(), k);
    }
  });
  me.root.updateMatrixWorld(true);
}
