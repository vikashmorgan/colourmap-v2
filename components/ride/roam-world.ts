/**
 * All of Mars to ride over (docs/specs/drive-free-roam.md): the very land the ship flies above, with
 * the dunes laid under you wherever you are.
 */

import * as THREE from 'three';
import { CanyonView } from '@/components/space/canyon-view';
import { stepAir } from '@/components/space/mars-air';
import { marsWorld } from '@/components/space/mars-props';
import { marsRock } from '@/components/space/mars-rock';
import { RallyView } from '@/components/space/rally';
import { later } from '@/components/space/slices';
import type { Land } from '@/lib/art/lizard-ride';
import { cactusPosts, MARS_CACTI } from '@/lib/art/mars-cacti';
import { greenAt, nightAt } from '@/lib/art/mars-night';
import { Bars, marsBars, ownFloor, underRace } from '@/lib/art/roam-land';
import { marsSky } from '@/lib/art/roam-sky';
import { MARS_GROUND } from '@/lib/art/space';
import { canyonRoof } from '@/lib/art/space-canyon-land';
import { worldTime } from '@/lib/art/super-clock';
import { Ground, gullySand } from './ground';
import { liftRocks, looseRocks, type RideWorld } from './world';

export function roamWorld(phone: boolean): RideWorld {
  const group = new THREE.Group();
  const world = { group } as RideWorld;
  const mars = marsWorld();
  let ground: Ground;
  let rally: RallyView;
  let canyon: CanyonView;
  later(() => {
    rally = new RallyView(phone);
  });
  later(() => {
    canyon = new CanyonView(null, phone);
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
    group.add(mars.group, rally.group, canyon.group, ground.group, cleft);
    // The loose rocks lie in the desert's dips: here each stands on the dunes instead, and
    // under a race's ground it stays buried.
    const rocks = mars.group.children.find((o) => o.userData.boulders) as THREE.Group;
    const loose = looseRocks(rocks).filter((p) => !underRace(p.x, p.z));
    liftRocks(rocks, ground, underRace);
    const bars = new Bars([
      ...loose.map((p) => ({ ...p, top: ground.floor(p.x, p.z) - MARS_GROUND + p.r })),
      ...marsBars(),
      ...ground.rocks.walls,
      ...cactusPosts(ground.floor, MARS_CACTI).map((p) => ({
        ...p,
        top: (p.top ?? 0) - MARS_GROUND,
      })),
    ]);
    let was = 0;
    const land: Land = {
      floor: ground.floor,
      hold: (p, r, y) => bars.hold(p, r, y === undefined ? undefined : y - MARS_GROUND),
      sand: (x, z) => ground.sand(x, z) !== null,
      roof: (x, z) => MARS_GROUND + canyonRoof(x, z),
    };
    Object.assign(world, {
      ground,
      land,
      sky: marsSky(land),
      update(t, camera) {
        mars.update(t, camera);
        // Nobody races here: its people stand and watch you go by.
        canyon.update(null, t, Math.min(0.1, Math.max(0, t - was)), 1, camera);
        was = t;
        const now = worldTime();
        stepAir(t, nightAt(now), greenAt(now));
      },
    } satisfies Omit<RideWorld, 'group'>);
  });
  return world;
}
