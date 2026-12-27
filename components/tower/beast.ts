/**
 * One of the tower's robots in the fight (docs/specs/drive-radio-tower.md): the body from robots.ts,
 * moved as moves.ts says. To change who fights here, change the robot its kind stands for in WHO.
 */

import * as THREE from 'three';
import type { BeastView } from '@/components/blade/place';
import type { FoeKind } from '@/lib/art/blade-duel';
import { SIZE, towerFloor } from '@/lib/art/tower-fight';
import { between, doing, strideOf, walking } from './moves';
import { type TowerPose, TowerRobot, type TowerRobotKind } from './robots';

/** Which body each of the tower's fighters wears. */
export const WHO: Partial<Record<FoeKind, TowerRobotKind>> = {
  lookout: 'lookout',
  climber: 'climber',
  furnace: 'furnace',
  operator: 'operator',
};

/** How quickly a body takes up its next pose (1/s): blows snap, standing about is slower. */
const RATE = { blow: 26, rest: 11 };

export interface TowerBeast extends BeastView {
  /** Its lights: 1 while it lives. */
  heart: { value: number };
}

/** `ground` is how high the floor under you is; the fight's own floor is always that. */
export function towerBeast(
  kind: FoeKind,
  env: THREE.Texture | null,
  ground: () => number,
): TowerBeast {
  const who = WHO[kind];
  if (!who) throw new Error(`No robot of the tower fights as ${kind}`);
  const robot = new TowerRobot(who, env);
  const { group } = robot;
  group.scale.setScalar(robot.frame.scale / SIZE);
  let pose: TowerPose | null = null;
  let id = -1;
  let phase = 0;
  let go = 0;
  const way = new THREE.Vector2(0, 1);
  return {
    group,
    kind,
    heart: robot.heart,
    update(t, f, dt) {
      if (f.id !== id) {
        id = f.id;
        pose = null;
        go = 0;
        phase = (f.id * 0.37) % 1;
      }
      const speed = Math.hypot(...f.vel);
      const [s, c] = [Math.sin(f.yaw), Math.cos(f.yaw)];
      if (speed > 0.1) {
        const [x, z] = [f.vel[0] * c - f.vel[1] * s, f.vel[0] * s + f.vel[1] * c];
        way.lerp(new THREE.Vector2(x, z).divideScalar(speed), Math.min(1, dt * 8));
      }
      const still = f.y > 0.05 || f.act === 'leap' || f.act === 'open';
      go += ((still ? 0 : Math.min(1, speed / 1.4)) - go) * Math.min(1, dt * 9);
      phase += (speed * dt * SIZE) / (robot.frame.scale * strideOf(who));
      const goal = doing(who, f);
      const rate =
        f.act === 'free' || f.act === 'guard' || f.act === 'back' ? RATE.rest : RATE.blow;
      pose = pose ? between(pose, goal, 1 - Math.exp(-rate * dt)) : goal;
      robot.pose(walking(who, pose, phase, go, [way.x, way.y], t + f.id));
      const over = (towerFloor(f.pos) - ground()) / SIZE;
      const struck = f.hurt ** 3;
      group.position.set(f.pos[0], f.y + over, f.pos[1]);
      const reel = f.act === 'reel' ? Math.sin(f.t * 26) * 0.07 * Math.exp(-f.t * 3) : 0;
      group.rotation.set(0, f.yaw, reel);
      robot.heart.value = 1 + 2.2 * struck;
      for (const h of robot.halos)
        if (h instanceof THREE.Sprite) h.material.opacity = 0.55 + 0.4 * struck;
    },
    dispose: () => robot.dispose(),
  };
}
