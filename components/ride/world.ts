/**
 * The Mars you ride through (docs/specs/drive-lizard.md): the space game's own desert, sky and
 * landmarks, but only what can be seen from the northern dunes, so it opens quickly on a phone.
 */

import * as THREE from 'three';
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
import { boulders, desert, marsMoon, mesas } from '@/components/space/mars-land';
import { dustDevils } from '@/components/space/mars-life';
import { marsRock } from '@/components/space/mars-rock';
import { spindrift, stormWall } from '@/components/space/mars-weather';
import { marsOasis } from '@/components/space/oasis';
import { later } from '@/components/space/slices';
import { holdIn, type Post, posts } from '@/lib/art/lizard-land';
import type { Land } from '@/lib/art/lizard-ride';
import { cactusPosts, DUNE_CACTI } from '@/lib/art/mars-cacti';
import { DUNE_KETTLES } from '@/lib/art/mars-eagles';
import { greenAt, nightAt } from '@/lib/art/mars-night';
import type { Sky } from '@/lib/art/roam-sky';
import { MARS_GROUND } from '@/lib/art/space';
import { worldTime } from '@/lib/art/super-clock';
import { Ground, gullySand } from './ground';

export interface RideWorld {
  group: THREE.Group;
  land: Land;
  /** The air a ship flies in; left out, there is only the ground to mind. */
  sky?: Sky;
  ground: Ground;
  update(t: number, camera: THREE.Camera): void;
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

/**
 * Each big piece waits its turn (slices.ts): inside a Slices the world is only whole at the end.
 * `hours`: whether day and night pass here. The story tells its own evening, so there they do not.
 * `open`: where a place of its own keeps the sand clear of cacti and loose rocks.
 */
export function rideWorld({
  hours = true,
  open = () => false,
}: {
  hours?: boolean;
  open?: (x: number, z: number) => boolean;
} = {}): RideWorld {
  const group = new THREE.Group();
  const world = { group } as RideWorld;
  const made = {} as Pieces;
  const make = <K extends keyof Pieces>(name: K, how: () => Pieces[K]) =>
    later(() => {
      made[name] = how();
    });
  // The desert shapes itself a piece at a time, and the ground reads its heights.
  make('desert', desert);
  make('ground', () => new Ground(made.desert));
  make('rocks', boulders);
  make('ring', fallenRing);
  make('city', () => marsCity(MARS_GROUND));
  make('crystals', () => marsCrystals(MARS_GROUND));
  make('stones', () => formations(MARS_GROUND));
  const cacti = DUNE_CACTI.filter(({ x, z }) => !open(x, z));
  make('cacti', () => marsCacti(cacti, made.ground));
  make('mesas', mesas);
  make('oasis', () => marsOasis(MARS_GROUND));
  make('town', () => desertTown(MARS_GROUND));
  later(() =>
    Object.assign(world, joined(group, made, hours, open, cactusPosts(made.ground.floor, cacti))),
  );
  return world;
}

/** The pieces of the world that take long to make. */
interface Pieces {
  desert: ReturnType<typeof desert>;
  ground: Ground;
  rocks: THREE.Group;
  ring: THREE.Object3D;
  city: ReturnType<typeof marsCity>;
  crystals: ReturnType<typeof marsCrystals>;
  stones: THREE.Group;
  cacti: THREE.Object3D;
  mesas: THREE.Object3D;
  oasis: THREE.Object3D;
  town: THREE.Object3D;
}

/** Puts them together, with everything that is quick. */
function joined(
  group: THREE.Group,
  made: Pieces,
  hours: boolean,
  open: (x: number, z: number) => boolean,
  cacti: Post[],
): Omit<RideWorld, 'group'> {
  const { ground, rocks, ring, city, crystals, stones } = made;
  const loose = looseRocks(rocks).filter(({ x, z }) => !open(x, z));
  // They lie in the desert's dips: here each stands on the dunes instead.
  liftRocks(rocks, ground, open);
  const devils = dustDevils();
  const wall = stormWall();
  const walkers = dustWalkers();
  const eagles = marsEagles(DUNE_KETTLES);
  ring.position.y += MARS_GROUND;
  const eggs = marsEggs();
  eggs.name = 'eggs';
  const sand = new THREE.Mesh(gullySand(ground.rocks.gullies), marsRock());
  sand.position.y = MARS_GROUND;
  stones.add(sand);
  group.add(
    marsSkyDome(),
    ground.group,
    made.mesas,
    rocks,
    devils,
    wall,
    walkers,
    eggs,
    eagles.mesh,
    made.cacti,
    spindrift(),
    ring,
    marsMoon(),
    city.group,
    stones,
    crystals.group,
    made.oasis,
    made.town,
  );
  // The lizard's shadow climbs with it.
  stones.traverse((o) => {
    o.receiveShadow = true;
  });
  const solid = [
    ...posts(),
    ...loose.map((p) => ({ ...p, top: ground.floor(p.x, p.z) + p.r })),
    ...ground.rocks.walls.map((p) => ({ ...p, top: MARS_GROUND + (p.top ?? 0) })),
    ...cacti,
  ];
  const tick = (o: THREE.Object3D, t: number) => (o.userData.tick as (t: number) => void)(t);
  return {
    ground,
    land: {
      floor: ground.floor,
      hold: (p, r, y) => holdIn(solid, p, r, y),
      sand: (x, z) => ground.sand(x, z) !== null,
    },
    update(t, camera) {
      const now = worldTime();
      stepAir(t, hours ? nightAt(now) : 0, hours ? greenAt(now) : 0);
      tick(devils, t);
      tick(wall, t);
      tick(walkers, t);
      eagles.update(t);
      city.update(t);
      crystals.update(t, camera);
    },
  };
}

/** Sets every loose rock on the sand that is really there, a third of it buried; `gone`: where they
 * stay under other ground. */
export function liftRocks(
  group: THREE.Group,
  ground: Ground,
  gone: (x: number, z: number) => boolean = () => false,
) {
  const m = new THREE.Matrix4();
  group.traverse((o) => {
    if (!(o instanceof THREE.InstancedMesh)) return;
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, m);
      const e = m.elements;
      if (gone(e[12], e[14])) continue;
      const size = Math.hypot(e[0], e[1], e[2]) * (o.geometry.boundingSphere?.radius ?? 1);
      e[13] = ground.floor(e[12], e[14]) - MARS_GROUND + size * 0.15;
      o.setMatrixAt(i, m);
    }
    o.instanceMatrix.needsUpdate = true;
  });
}
