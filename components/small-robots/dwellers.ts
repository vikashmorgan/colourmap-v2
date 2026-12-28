/**
 * The small robots left behind in the miners' pit (docs/specs/drive-small-robots.md). They creep about
 * on the steps while you fight and run from whoever comes near. Win, and one comes down to you.
 */

import * as THREE from 'three';
import { HOMES, haunts, pitFloor, pitHold } from '@/lib/art/small-dwellers';
import { follow, newPal, prowl, type Vec2 } from '@/lib/art/small-follow';
import { gaitOf } from '@/lib/art/small-gaits';
import { MINE_DWELLERS, type SmallBuild } from '@/lib/art/small-robots';
import { stand } from './helper';
import { smallRobot } from './robot';

export interface Dwellers {
  group: THREE.Group;
  /** `near`: everybody they are afraid of. `won`: you, once the fight is yours. */
  step(dt: number, near: readonly Vec2[], won?: { pos: Vec2; yaw: number; speed: number }): void;
  dispose(): void;
}

/** `friend` is the one that comes with you; `light`: fewer of them, for a phone. */
export function mineDwellers(
  friend: SmallBuild,
  light: boolean,
  rand: () => number = Math.random,
): Dwellers {
  const group = new THREE.Group();
  group.name = 'small robots';
  const builds = [friend, ...MINE_DWELLERS.map((r) => r.build)].slice(0, light ? 3 : HOMES.length);
  const all = builds.map((build, i) => {
    const spots = haunts(i);
    const v = smallRobot(build, null, false);
    v.group.scale.setScalar(SIZE);
    v.group.traverse((o) => {
      if (o instanceof THREE.Mesh)
        o.castShadow = !light && !(o.material as THREE.Material).transparent;
    });
    group.add(v.group);
    const at = spots[(i * 3) % spots.length];
    const pal = newPal([at[0] / SIZE, at[1] / SIZE], Math.atan2(-at[0], -at[1]), i * 1.7);
    return { v, pal, spots: spots.map(small), gait: gaitOf(build.walk) };
  });
  let first = true;
  return {
    group,
    step(dt, near, won) {
      const scare = near.map(small);
      all.forEach(({ v, pal, spots, gait }, i) => {
        if (won && i === 0)
          follow(pal, gait, { ...won, pos: small(won.pos), speed: won.speed / SIZE }, dt, keepOut);
        else prowl(pal, gait, spots, scare, dt, rand);
        stand(v, pal, pitFloor, dt, { scale: SIZE, fresh: first });
      });
      first = false;
    },
    dispose() {
      for (const { v } of all) v.dispose();
    },
  };
}

/** The fighters here are near 2 m tall; these reach a little over their belts. */
const SIZE = 1.15;
const keepOut = ([x, z]: Vec2) => small(pitHold([x * SIZE, z * SIZE]));
const small = ([x, z]: readonly [number, number]): Vec2 => [x / SIZE, z / SIZE];
