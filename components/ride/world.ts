/**
 * The Mars you ride through (docs/specs/drive-lizard.md): the space game's own desert, sky and
 * landmarks, but only what can be seen from the northern dunes, so it opens quickly on a phone.
 */

import * as THREE from 'three';
import { daliLand } from '@/components/dali/land/land';
import { marsCrystals } from '@/components/space/crystal-land';
import { desertTown } from '@/components/space/desert-town';
import { dustWalkers } from '@/components/space/dust-walkers';
import { fallenRing } from '@/components/space/fallen-ring';
import { formations } from '@/components/space/formations';
import { marsSkyDome, stepAir } from '@/components/space/mars-air';
import { marsCacti } from '@/components/space/mars-cacti';
import { marsCity } from '@/components/space/mars-city';
import { marsEagles } from '@/components/space/mars-eagles';
import { marsEggs } from '@/components/space/mars-eggs';
import { boulders, marsMoon, mesas } from '@/components/space/mars-land';
import { dustDevils } from '@/components/space/mars-life';
import { marsRock } from '@/components/space/mars-rock';
import { spindrift, stormWall } from '@/components/space/mars-weather';
import { marsOasis } from '@/components/space/oasis';
import { wadeAt } from '@/lib/art/dali-land';
import { holdIn, type Post, posts } from '@/lib/art/lizard-land';
import type { Land } from '@/lib/art/lizard-ride';
import { cactusPosts, DUNE_CACTI } from '@/lib/art/mars-cacti';
import { DUNE_KETTLES } from '@/lib/art/mars-eagles';
import { MARS_GROUND } from '@/lib/art/space';
import { Ground, gullySand } from './ground';

/** How deep a paw goes into the liquid of the clock lagoon (m). */
const WADE = 0.25;

export interface RideWorld {
  group: THREE.Group;
  land: Land;
  ground: Ground;
  /** `now` is what the clocks show (ms, as Date.now); `feet`, where someone rides. */
  update(
    t: number,
    camera: THREE.Camera,
    now?: number,
    feet?: { x: number; z: number; speed: number },
  ): void;
}

/** The loose rocks big enough to run into, read off the drawing itself. */
export function looseRocks(group: THREE.Group): Post[] {
  const out: Post[] = [];
  const m = new THREE.Matrix4();
  const at = new THREE.Vector3();
  const q = new THREE.Quaternion();
  const size = new THREE.Vector3();
  group.traverse((o) => {
    if (!(o instanceof THREE.InstancedMesh)) return;
    o.geometry.computeBoundingSphere();
    const r = o.geometry.boundingSphere?.radius ?? 1;
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, m);
      m.decompose(at, q, size);
      out.push({ x: at.x, z: at.z, r: size.x * r * 0.75 });
    }
  });
  return out;
}

export function rideWorld(): RideWorld {
  const group = new THREE.Group();
  const ground = new Ground();
  const rocks = boulders();
  const loose = looseRocks(rocks);
  // They lie in the desert's dips: here each stands on the dunes instead.
  liftRocks(rocks, ground);
  const devils = dustDevils();
  const wall = stormWall();
  const walkers = dustWalkers();
  const eagles = marsEagles(DUNE_KETTLES);
  const dali = daliLand(ground.floor);
  const ring = fallenRing();
  ring.position.y += MARS_GROUND;
  const city = marsCity(MARS_GROUND);
  const crystals = marsCrystals(MARS_GROUND);
  const stones = formations(MARS_GROUND);
  const sand = new THREE.Mesh(gullySand(ground.rocks.gullies), marsRock());
  sand.position.y = MARS_GROUND;
  stones.add(sand);
  group.add(
    marsSkyDome(),
    ground.group,
    mesas(),
    rocks,
    devils,
    wall,
    walkers,
    marsEggs(),
    eagles.mesh,
    marsCacti(DUNE_CACTI, ground),
    spindrift(),
    ring,
    dali.group,
    marsMoon(),
    city.group,
    stones,
    crystals.group,
    marsOasis(MARS_GROUND),
    desertTown(MARS_GROUND),
  );
  // The lizard's shadow climbs with it.
  stones.traverse((o) => {
    o.receiveShadow = true;
  });
  const solid = [
    ...posts(),
    ...loose.map((p) => ({ ...p, top: ground.floor(p.x, p.z) + p.r })),
    ...ground.rocks.walls.map((p) => ({ ...p, top: MARS_GROUND + (p.top ?? 0) })),
    ...cactusPosts(ground.floor),
  ];
  // You wade in the clock lagoon: its liquid is ground, a little way under.
  const wade = dali.level() - WADE;
  const floor = (x: number, z: number) => {
    const y = ground.floor(x, z);
    return wadeAt(x, z) > 0.015 ? Math.max(y, wade) : y;
  };
  const tick = (o: THREE.Object3D, t: number) => (o.userData.tick as (t: number) => void)(t);
  return {
    group,
    ground,
    land: {
      floor,
      hold: (p, r, y) => holdIn(solid, p, r, y),
      // Nothing digs in the lagoon or its golden rim.
      sand: (x, z) => wadeAt(x, z) < -0.15 && ground.sand(x, z) !== null,
    },
    update(t, camera, now = Date.now(), feet) {
      stepAir(t);
      tick(devils, t);
      tick(wall, t);
      tick(walkers, t);
      eagles.update(t);
      city.update(t);
      crystals.update(t, camera);
      const stir = feet && wadeAt(feet.x, feet.z) > 0 ? 0.25 + Math.min(1, feet.speed / 14) : 0;
      dali.update(t, now, camera.position, feet && { x: feet.x, z: feet.z, stir });
    },
  };
}

/** Sets every loose rock on the sand that is really there, a third of it buried. */
function liftRocks(group: THREE.Group, ground: Ground) {
  const m = new THREE.Matrix4();
  group.traverse((o) => {
    if (!(o instanceof THREE.InstancedMesh)) return;
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, m);
      const e = m.elements;
      const size = Math.hypot(e[0], e[1], e[2]) * (o.geometry.boundingSphere?.radius ?? 1);
      e[13] = ground.floor(e[12], e[14]) - MARS_GROUND + size * 0.15;
      o.setMatrixAt(i, m);
    }
    o.instanceMatrix.needsUpdate = true;
  });
}
