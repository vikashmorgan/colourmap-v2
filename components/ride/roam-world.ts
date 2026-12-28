/**
 * All of Mars to ride over (docs/specs/drive-free-roam.md): the very land the ship flies above, with
 * the dunes laid under you wherever you are.
 */

import * as THREE from 'three';
import { stepAir } from '@/components/space/mars-air';
import { marsWorld } from '@/components/space/mars-props';
import { marsRock } from '@/components/space/mars-rock';
import { RallyView } from '@/components/space/rally';
import { later } from '@/components/space/slices';
import { cactusPosts, MARS_CACTI } from '@/lib/art/mars-cacti';
import { greenAt, nightAt } from '@/lib/art/mars-night';
import { Bars, marsBars, ownFloor } from '@/lib/art/roam-land';
import { MARS_GROUND } from '@/lib/art/space';
import { worldTime } from '@/lib/art/super-clock';
import { Ground, gullySand } from './ground';
import { liftRocks, looseRocks, type RideWorld } from './world';

export function roamWorld(phone: boolean): RideWorld {
  const group = new THREE.Group();
  const world = { group } as RideWorld;
  const mars = marsWorld();
  let ground: Ground;
  let rally: RallyView;
  later(() => {
    rally = new RallyView(phone);
  });
  later(() => {
    let sand: THREE.Mesh | null = null;
    mars.group.traverse((o) => {
      if (o.userData.desert) sand = o as THREE.Mesh;
    });
    ground = new Ground(sand ?? undefined, ownFloor);
  });
  later(() => {
    const cleft = new THREE.Mesh(gullySand(ground.rocks.gullies), marsRock());
    cleft.position.y = MARS_GROUND;
    group.add(mars.group, rally.group, ground.group, cleft);
    // The loose rocks lie in the desert's dips: here each stands on the dunes instead.
    const rocks = mars.group.children.find((o) => o.userData.boulders) as THREE.Group;
    const loose = looseRocks(rocks);
    liftRocks(rocks, ground);
    const bars = new Bars([
      ...loose.map((p) => ({ ...p, top: ground.floor(p.x, p.z) - MARS_GROUND + p.r })),
      ...marsBars(),
      ...ground.rocks.walls,
      ...cactusPosts(ground.floor, MARS_CACTI).map((p) => ({
        ...p,
        top: (p.top ?? 0) - MARS_GROUND,
      })),
    ]);
    Object.assign(world, {
      ground,
      land: {
        floor: ground.floor,
        hold: (p, r, y) => bars.hold(p, r, y === undefined ? undefined : y - MARS_GROUND),
        sand: (x, z) => ground.sand(x, z) !== null,
      },
      update(t, camera) {
        mars.update(t, camera);
        const now = worldTime();
        stepAir(t, nightAt(now), greenAt(now));
      },
    } satisfies Omit<RideWorld, 'group'>);
  });
  return world;
}
