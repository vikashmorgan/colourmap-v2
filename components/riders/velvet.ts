/**
 * Velvet, the alien guitarist, in the saddle (docs/specs/drive-bike-racers.md): his own head and hands
 * (components/band), the long washed gown, camel trousers, and welder's goggles over his eyes.
 */

import * as THREE from 'three';
import { AlienHand } from '@/components/band/alien-hand';
import { alienHead, EYE } from '@/components/band/alien-head';
import type { Curl, HandShape } from '@/components/band/hands';
import { smooth } from '@/components/dali/solids';
import type { Dressed } from '@/components/mothership/cowboy';
import { rebelRobot } from '@/components/mothership/rebel-robot';
import { CHEST, HEAD, type TowerRobot } from '@/components/tower/robots';
import { robe, TRUNK, weldersGoggles } from './robe';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
/** Where his neck bends, from the waist. */
const NECK = V(0, 0.525, 0.012);
/** Farther than any of him can be from his middle (m). */
const REACH = 3;
/** Shut round the grips. */
const FIST: HandShape = {
  fingers: [0, 1, 2, 3].map((i): Curl => [1.1 + 0.05 * i, 1.4, 0.95]),
  thumb: [0.75, 0.75, 0.6],
};

/** In the saddle; or where he `stands`, his gown hanging down. */
export function velvet(env: THREE.Texture | null, fine: boolean, stands = false): Dressed {
  // The trousers and boots of the riders' suit, in camel; everything above is his own.
  const d = rebelRobot(
    'plain',
    env,
    { suit: { base: '#8f6a3c', worn: '#c79a5e', deep: '#4a3019' } },
    fine,
  );
  const joints = new Set<THREE.Object3D>([
    d.chest,
    d.head,
    ...d.arms.flatMap((a) => [a.group, a.low, a.tip]),
  ]);
  for (const j of joints) for (const o of [...j.children]) if (!joints.has(o)) o.removeFromParent();

  const neck = new THREE.Group();
  neck.name = 'neck';
  neck.position.copy(NECK);
  d.chest.add(neck);
  const bones: THREE.Object3D[] = [];
  bones[HEAD] = neck;
  bones[CHEST] = d.chest;
  const head = alienHead(
    { bones, frame: { neck: NECK }, group: d.root } as unknown as TowerRobot,
    // Thinner behind, where the gown covers him.
    (x, y, z) => TRUNK(x, y, z) + 0.05 * smooth(0.02, -0.06, z),
    env,
    fine,
  );
  // In a race he scowls with half a smile, as in the loudest bars of a solo.
  head.shine(1, 2);
  const goggles = weldersGoggles(env, fine, { apart: EYE.x + 0.0015 });
  goggles.position.set(0, EYE.y + 0.002, 0.094);
  head.group.add(goggles);

  d.arms.forEach((arm, i) => {
    const side = i ? -1 : 1;
    const hand = new AlienHand(side, env, fine);
    hand.shape(FIST);
    // Drawn with the fingers up and the palm ahead; on the arm they hang, the palm inward.
    const [y, palm] = [V(0, -1, 0), V(-side * Math.cos(0.9), 0, Math.sin(0.9))];
    hand.group.quaternion.setFromRotationMatrix(
      new THREE.Matrix4().makeBasis(y.clone().cross(palm), y, palm),
    );
    arm.tip.add(hand.group);
  });
  const blow = robe(d, fine, stands);

  d.root.traverse((o) => {
    if (!(o instanceof THREE.SkinnedMesh)) return;
    // Not measured, as in robot-rider.ts: by then the page may have dropped its copy of the shape.
    o.boundingSphere = new THREE.Sphere(V(0, 0, 0), REACH);
    o.boundingBox = new THREE.Box3(V(-REACH, -REACH, -REACH), V(REACH, REACH, REACH));
  });
  let time = 0;
  return {
    ...d,
    sway: (t) => {
      time = t;
    },
    drape: () => {
      neck.rotation.copy(d.head.rotation);
      blow(time);
    },
  };
}
