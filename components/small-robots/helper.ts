/**
 * The small robot that comes with you (docs/specs/drive-small-robots.md): "After clearing the mines,
 * we'll be able to have one that follows us as a helper" (2026-12-28). For any place you walk in: it
 * needs to know how high the ground is, what is solid, and where you are.
 *
 *   const helper = new Helper(helperNow(), env, { fine, floor, hold });
 *   scene.add(helper.group);
 *   helper.step(onFoot ? { pos, yaw, speed } : null, dt);
 */

import type * as THREE from 'three';
import { catchUp, follow, newPal, type Pal, type Vec2 } from '@/lib/art/small-follow';
import { gaitOf } from '@/lib/art/small-gaits';
import type { SmallBuild } from '@/lib/art/small-robots';
import { type SmallView, smallRobot } from './robot';

export interface Ground {
  /** How high the ground is at a place, and the nearest place to it where it can stand. */
  floor(x: number, z: number): number;
  hold?(to: Vec2, from: Vec2): Vec2;
}

/** How fast its body goes up or down a step (1/s): its feet are there at once. */
const RISE = 12;

/** Puts a robot where its pal is, `scale` times its size, its feet on the ground. */
export function stand(
  v: SmallView,
  p: Pal,
  floor: Ground['floor'],
  dt: number,
  { scale = 1, fresh = false } = {},
) {
  const [x, z] = [p.pos[0] * scale, p.pos[1] * scale];
  const g = v.group;
  const y = floor(x, z);
  g.position.set(x, fresh ? y : g.position.y + (y - g.position.y) * (1 - Math.exp(-RISE * dt)), z);
  g.rotation.y = p.yaw;
  const [s, c] = [Math.sin(p.yaw) * scale, Math.cos(p.yaw) * scale];
  v.show(p, (a, b) => (floor(x + c * a + s * b, z - s * a + c * b) - g.position.y) / scale);
}

export class Helper {
  readonly group: THREE.Group;
  readonly pal = newPal([0, 0]);
  private view: SmallView;
  private gait;
  /** It has been put down somewhere you can see it. */
  private here = false;

  constructor(
    build: SmallBuild,
    env: THREE.Texture | null,
    private at: Ground & { fine?: boolean; scale?: number },
  ) {
    this.gait = gaitOf(build.walk);
    this.view = smallRobot(build, env, at.fine);
    this.group = this.view.group;
    this.group.scale.setScalar(at.scale ?? 1);
    this.group.visible = false;
  }

  /** `you` on your feet, or null while you ride: then it is out of sight, and runs up again after. */
  step(you: { pos: readonly [number, number]; yaw: number; speed: number } | null, dt: number) {
    this.group.visible = you !== null;
    if (!you) {
      this.here = false;
      return;
    }
    const { scale = 1, floor, hold } = this.at;
    const p = this.pal;
    const own = ([x, z]: readonly [number, number]): Vec2 => [x / scale, z / scale];
    const stop = hold
      ? (to: Vec2) =>
          own(hold([to[0] * scale, to[1] * scale], [p.pos[0] * scale, p.pos[1] * scale]))
      : undefined;
    const leader = { pos: own(you.pos), yaw: you.yaw, speed: you.speed / scale };
    if (!this.here) catchUp(p, leader, stop);
    const jumped = follow(p, this.gait, leader, dt, stop);
    stand(this.view, p, floor, dt, { scale, fresh: jumped || !this.here });
    this.here = true;
  }

  dispose() {
    this.view.dispose();
  }
}
