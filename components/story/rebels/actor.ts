/**
 * Somebody of the Dust Riders who acts (docs/specs/drive-story-rebels.md): a robot whose arms, chest and
 * head move, in few pieces, laid out by lib/art/stance.ts. Everything in the room's own metres.
 */

import * as THREE from 'three';
import { posed } from '@/components/jazz/folk';
import type { Dressed } from '@/components/mothership/cowboy';
import { ARM, reach } from '@/components/mothership/lantern-suit';
import { inFewPieces } from '@/components/space/lounge-robots';
import { mixStance, type Stance, stance, wrestlingArm } from '@/lib/art/stance';

const v = (p: readonly [number, number, number]) => new THREE.Vector3(...p);

export class Actor {
  readonly group = new THREE.Group();
  now: Stance;

  constructor(
    readonly body: Dressed,
    { at, yaw, big = 1 }: { at: [number, number]; yaw: number; big?: number },
    /** How his legs are. Only somebody `loose` can move them later: he costs far more to draw. */
    legs: Stance = stance(),
    readonly loose = false,
  ) {
    this.group.add(body.root);
    this.group.position.set(at[0], 0, at[1]);
    this.group.rotation.y = yaw;
    this.group.scale.setScalar(big);
    this.now = legs;
    this.lay(legs);
    if (!loose)
      inFewPieces(this.group, [
        body.chest,
        body.head,
        ...body.arms.flatMap((a) => [a.group, a.low, a.tip]),
      ]);
    this.group.traverse((o) => {
      if (o instanceof THREE.Mesh && !(o.material as THREE.Material).transparent)
        o.castShadow = o.receiveShadow = true;
    });
  }

  lay(s: Stance) {
    const legs = this.loose ? s : { ...s, seat: this.now.seat, feet: this.now.feet };
    posed(this.body, legs);
    this.body.arms.forEach((arm, i) => {
      arm.tip.rotation.set(0, (i ? -1 : 1) * s.palms, 0);
    });
    this.now = legs;
  }

  /** From what he does to `s`, quickly but not at once. */
  toward(s: Stance, dt: number, rate = 8) {
    this.lay(mixStance(this.now, s, 1 - Math.exp(-rate * dt)));
  }

  /** His right arm on the drum, over what `lay` did. */
  wrestle(at: number, side: 1 | -1) {
    const { chest, root, arms } = this.body;
    const { elbow, way } = wrestlingArm(at, side);
    root.updateWorldMatrix(true, true);
    const into = (p: THREE.Vector3) => chest.worldToLocal(root.localToWorld(p));
    const from = arms[1].group.position;
    const e = into(v(elbow));
    const on = into(v(elbow).add(v(way)))
      .sub(e)
      .normalize();
    // The elbow as near to its cushion as his upper arm lets it.
    const joint = e.sub(from).normalize();
    const wrist = from.clone().addScaledVector(joint, ARM[0]).addScaledVector(on, ARM[1]);
    reach(arms[1], ARM, wrist, joint, v([0, 0.4, 1]));
    arms[1].tip.rotation.set(0, 0, 0);
  }

  /** The middle of his head, in the world. */
  face(out = new THREE.Vector3()): THREE.Vector3 {
    this.body.head.updateWorldMatrix(true, false);
    return out.set(0, 0.06, 0.03).applyMatrix4(this.body.head.matrixWorld);
  }
  /** What is in his right hand is hung here. */
  get fist(): THREE.Object3D {
    return this.body.arms[1].tip;
  }
}
