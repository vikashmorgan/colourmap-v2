/**
 * Some racers are robots forged in one skin with bones of their own, which follow the rider's joints
 * (components/riders/robot-rider.ts). To celebrate they hang on those joints themselves, like everybody
 * else (party-shape.ts).
 */

import * as THREE from 'three';
import type { Dressed } from '@/components/mothership/cowboy';

/** Hangs whatever follows a joint of `d` on that joint, looking as it does now. */
export function jointed(d: Dressed): Dressed {
  // Arms and legs a little out, so that nothing lies against its neighbour and is taken for a part of it.
  for (const [pair, out] of [
    [d.arms, 0.3],
    [d.legs, 0.1],
  ] as const)
    pair.forEach((l, i) => {
      l.group.rotation.z = i ? -out : out;
    });
  d.drape?.();
  d.root.updateMatrixWorld(true);
  const joints: THREE.Object3D[] = [
    d.hips,
    d.chest,
    d.head,
    ...[...d.arms, ...d.legs].flatMap((l) => [l.group, l.low, l.tip]),
  ];
  const at = new Map(joints.map((j) => [j, j.getWorldPosition(new THREE.Vector3())]));
  const here = new THREE.Vector3();
  const nearest = (o: THREE.Object3D) => {
    // The alien's neck bends lower down than the others' heads.
    if (o.name === 'neck') return d.head;
    o.getWorldPosition(here);
    const far = (j: THREE.Object3D) => at.get(j)?.distanceTo(here) ?? Infinity;
    return joints.reduce((a, b) => (far(b) < far(a) ? b : a));
  };
  const skins: THREE.SkinnedMesh[] = [];
  d.root.traverse((o) => {
    if (o instanceof THREE.SkinnedMesh) skins.push(o);
  });
  for (const skin of skins) {
    const { bones } = skin.skeleton;
    // Bones that hang on a joint already go with it as they are: a hand's fingers.
    const on = bones.map((b) => {
      for (let o = b.parent; o; o = o.parent) if (d.arms.some((a) => a.tip === o)) return b;
      const joint = nearest(b);
      // So does what is worn on a bone: a helmet, his hair.
      for (const worn of b.children.filter((o) => !(o instanceof THREE.Bone))) joint.attach(worn);
      return joint;
    });
    asPosed(skin);
    skin.bind(new THREE.Skeleton(on as THREE.Bone[]), skin.matrixWorld);
  }
  return d;
}

/** Makes the pose `skin` is in the shape it has at rest, and which way every point faces with it: a shape
 * made of it (components/town/statue.ts) reads only where the points have gone. */
function asPosed(skin: THREE.SkinnedMesh) {
  const g = skin.geometry.clone();
  const { position, normal, skinIndex, skinWeight } = g.attributes;
  const { bones, boneInverses } = skin.skeleton;
  const back = skin.matrixWorld.clone().invert();
  const moved = bones.map((b, i) =>
    new THREE.Matrix3().setFromMatrix4(
      back.clone().multiply(b.matrixWorld).multiply(boneInverses[i]).multiply(skin.bindMatrix),
    ),
  );
  const [p, n, one] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  for (let i = 0; i < position.count; i++) {
    skin.getVertexPosition(i, p);
    position.setXYZ(i, p.x, p.y, p.z);
    n.set(0, 0, 0);
    for (let j = 0; j < 4; j++) {
      one.fromBufferAttribute(normal, i).applyMatrix3(moved[skinIndex.getComponent(i, j)]);
      n.addScaledVector(one, skinWeight.getComponent(i, j));
    }
    n.normalize();
    normal.setXYZ(i, n.x, n.y, n.z);
  }
  // The look on his face is in the shape now.
  g.morphAttributes = {};
  skin.morphTargetInfluences = undefined;
  skin.geometry = g;
}
