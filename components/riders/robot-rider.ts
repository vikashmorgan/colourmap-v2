/**
 * A robot forged in one skin (components/tower/robots.ts) in the saddle: it follows, joint by joint, the
 * bones everybody rides on.
 */

import * as THREE from 'three';
import type { Dressed } from '@/components/mothership/cowboy';
import type { TowerRobot } from '@/components/tower/robots';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
/** Farther than any of it can be from its middle (m). */
const REACH = 3;
type Turn = [number, number, number];
const turnOf = ({ rotation: r }: THREE.Object3D): Turn => [r.x, r.y, r.z];

type Bones = Omit<Dressed, 'sway' | 'fist'>;

/** Hangs it on the bones; gives back what brings it after them, each frame they have moved. */
export function rides(b: Bones, man: TowerRobot): () => void {
  // The bones are already a man's size.
  man.group.scale.setScalar(1);
  b.root.add(man.group);
  man.group.traverse((o) => {
    if (!(o instanceof THREE.SkinnedMesh)) return;
    // Not measured: by the time three.js asks, the page may have given back its copy of the shape
    // (components/space/spare.ts).
    o.boundingSphere = new THREE.Sphere(V(0, 0, 0), REACH);
    o.boundingBox = new THREE.Box3(V(-REACH, -REACH, -REACH), V(REACH, REACH, REACH));
  });
  const into = new THREE.Matrix4();
  const at = (o: THREE.Object3D) =>
    V(0, 0, 0).setFromMatrixPosition(o.matrixWorld).applyMatrix4(into);
  /** From the middle of a limb out to its knee or elbow. */
  const poleOf = (from: THREE.Vector3, bend: THREE.Vector3, end: THREE.Vector3) =>
    bend.clone().sub(from.clone().add(end).multiplyScalar(0.5)).normalize();
  return () => {
    b.root.updateMatrixWorld(true);
    into.copy(b.root.matrixWorld).invert();
    man.pose({
      hips: b.hips.position.clone(),
      turn: turnOf(b.hips),
      chest: turnOf(b.chest),
      head: turnOf(b.head),
      hands: b.arms.map((a, i) => {
        const [from, elbow, end] = [at(a.group), at(a.low), at(a.tip)];
        return {
          at: end,
          pole: poleOf(from, elbow, end),
          grip: end.clone().sub(elbow).normalize(),
          up: V(i ? 1 : -1, 0.12, 0.25),
        };
      }),
      feet: b.legs.map((l) => {
        const [from, knee, end] = [at(l.group), at(l.low), at(l.tip)];
        return { at: end, pole: poleOf(from, knee, end), grip: V(0, 0.12, 1).normalize() };
      }),
    });
  };
}
