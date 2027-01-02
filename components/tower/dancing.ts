/**
 * Lays a slow dance (lib/art/alien-dance.ts) on a body whose bones lie side by side: the aliens of the
 * Miami crew (components/mafia/miami.ts) and whoever else is a slim TowerRobot.
 */

import * as THREE from 'three';
import { armTurns } from '@/components/aliens/dancing';
import type { Flow } from '@/lib/art/alien-dance';
import { CHEST, LIMBS, type TowerRobot } from './robots';

const DOWN = new THREE.Vector3(0, -1, 0);
/** How high the hips of a slim one of the crew are when his legs are nearly straight (m). */
const HIGH = 1.0;

/** `look`: how far round to his left his head goes on top of the dance. */
export function danceTower(robot: TowerRobot, f: Flow, look = 0) {
  const { arms } = robot.frame;
  const [x, down, z] = f.hips;
  const aside = (s: number) => new THREE.Vector3(s, -0.5, 0.2);
  robot.pose({
    hips: new THREE.Vector3(x, HIGH - down, z),
    turn: f.turn,
    chest: f.chest,
    head: [f.head[0], f.head[1] + look, f.head[2]],
    hands: [1, -1].map((s) => ({ at: new THREE.Vector3(s * 0.4, 1, 0.2), pole: aside(s) })),
    feet: f.feet.map(([fx, fy, fz], i) => ({
      at: new THREE.Vector3(fx, 0.05 + fy, fz),
      pole: new THREE.Vector3(i ? -0.34 : 0.34, 0, 1),
    })),
  });
  const chest = robot.bones[CHEST];
  arms.forEach(({ at, upper, fore }, i) => {
    const turns = armTurns(f.arms[i], i);
    const to = at.clone();
    [0, upper, fore].forEach((long, j) => {
      if (j)
        to.add(
          DOWN.clone()
            .multiplyScalar(long)
            .applyQuaternion(turns[j - 1]),
        );
      const bone = robot.bones[LIMBS + i * 3 + j];
      bone.position.copy(to).applyQuaternion(chest.quaternion).add(chest.position);
      bone.quaternion.copy(chest.quaternion).multiply(turns[j]);
    });
  });
}
