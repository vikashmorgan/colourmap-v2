/** A rider's hands laid over a high bar: the palms turned down on it, whichever way the arms come. */

import * as THREE from 'three';
import type { Dressed } from '@/components/mothership/cowboy';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** Turns each hand about its own forearm until the palm looks down; `d.drape` does it after every pose. */
export function palmsDown(d: Dressed): Dressed {
  const { drape } = d;
  const [turn, up, palm, hand] = [
    new THREE.Quaternion(),
    V(0, 0, 0),
    V(0, 0, 0),
    new THREE.Matrix4(),
  ];
  d.drape = () => {
    drape?.();
    d.arms.forEach(({ group, low, tip }, i) => {
      turn.copy(d.hips.quaternion).multiply(d.chest.quaternion);
      turn.multiply(group.quaternion).multiply(low.quaternion);
      // A hand hangs down its own y; its palm looks along its x, inward.
      up.set(0, 1, 0).applyQuaternion(turn);
      palm.set(0, i ? -1 : 1, 0);
      palm.addScaledVector(up, -palm.dot(up)).normalize();
      hand.makeBasis(palm, up, V(0, 0, 0).crossVectors(palm, up));
      tip.quaternion.setFromRotationMatrix(hand).premultiply(turn.invert());
    });
  };
  return d;
}
