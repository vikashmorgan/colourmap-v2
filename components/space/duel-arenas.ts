/** The duel arenas, by name (lib/art/duel-arenas.ts), and the part of the game each one stands in. */

import * as THREE from 'three';
import { ARENAS, type ArenaId } from '@/lib/art/duel-arenas';
import { JUNGLE_LIGHT } from '@/lib/art/jungle-land';
import { MARS_LIGHT } from '@/lib/art/mars-light';
import { MARS_GROUND } from '@/lib/art/space';
import { domeArena } from './arena-dome';
import type { ArenaView } from './arena-kit';
import { mesaArena } from './arena-mesa';
import { mineArena } from './arena-mine';
import { ringArena } from './arena-ring';
import { templeArena } from './arena-temple';
import { throneArena } from './arena-throne';
import { PULSE } from './copper';
import { deepMine } from './deep-mine';
import { domeSky } from './dome-sky';
import { dustWalkers } from './dust-walkers';
import { fallenRing } from './fallen-ring';
import { formations } from './formations';
import { jungle } from './jungle';
import { marsSkyDome, skyToward, stepAir } from './mars-air';
import { marsEggs } from './mars-eggs';
import { boulders, desert, marsMoon, mesas } from './mars-land';
import { MARS_FOG, MARS_SKY, MARS_SUNLIGHT } from './mars-props';
import { stormWall } from './mars-weather';
import { marsOasis } from './oasis';
import { outposts } from './outposts';
import { SKY, SUN_DIR } from './props';

export type { ArenaView } from './arena-kit';

/** `light`: the lighter copy, for a phone, where an arena has one. */
export const BUILD_ARENA: Record<ArenaId, (light?: boolean) => ArenaView> = {
  temple: templeArena,
  mesa: mesaArena,
  dome: domeArena,
  mine: mineArena,
  ring: ringArena,
  throne: throneArena,
};

/** What lies round an arena: only what can be seen from its floor, so a phone loads little. */
export interface AroundView {
  group: THREE.Group;
  background: THREE.Color;
  fog: THREE.FogExp2 | null;
  update(t: number, camera: THREE.Camera): void;
}

function marsAround(id: 'mesa' | 'mine' | 'ring'): AroundView {
  const group = new THREE.Group();
  const L = MARS_SUNLIGHT;
  const sun = new THREE.DirectionalLight(L.sun, L.power);
  sun.position.set(...MARS_LIGHT).multiplyScalar(100);
  group.add(sun, sun.target, new THREE.HemisphereLight(L.sky, L.sand, L.fill));
  group.add(marsSkyDome(), desert());
  const deep = id === 'mine' ? deepMine() : null;
  if (deep) {
    deep.group.position.y = MARS_GROUND;
    group.add(deep.group);
  } else group.add(mesas(), boulders(), formations(MARS_GROUND));
  if (id === 'mesa') group.add(marsOasis(MARS_GROUND));
  // The ring with the moon in it, and what drifts and walks before them.
  const walkers = id === 'ring' ? dustWalkers() : null;
  if (walkers) {
    const ring = fallenRing();
    ring.position.y += MARS_GROUND;
    group.add(ring, marsMoon(), walkers, marsEggs(), stormWall());
  }
  const fog = new THREE.FogExp2(MARS_SKY, MARS_FOG);
  const look = new THREE.Vector3();
  const eye = new THREE.Vector3();
  return {
    group,
    background: new THREE.Color(MARS_SKY),
    fog,
    update(t, camera) {
      stepAir(t);
      PULSE.value = t;
      deep?.update(t);
      walkers?.userData.tick(t);
      skyToward(camera.getWorldDirection(look), camera.getWorldPosition(eye), fog.color);
    },
  };
}

function spaceAround(renderer: THREE.WebGLRenderer): AroundView {
  const group = new THREE.Group();
  const sun = new THREE.DirectionalLight('#ffd9ad', 2.4);
  sun.position.copy(SUN_DIR).multiplyScalar(100);
  const sky = domeSky(renderer);
  const stations = outposts();
  stations.choose('all');
  group.add(sun, sun.target, new THREE.HemisphereLight('#6a5240', '#1a0f0a', 0.7));
  group.add(sky.group, stations.group);
  return {
    group,
    background: new THREE.Color(SKY),
    fog: null,
    update(t, camera) {
      PULSE.value = t;
      sky.update(t, camera);
      stations.update(t, camera);
    },
  };
}

/** The whole valley: from this roof you see most of it. `light` is its lighter copy for a phone. */
function jungleAround(light: boolean): AroundView {
  const group = new THREE.Group();
  const L = MARS_SUNLIGHT;
  const sun = new THREE.DirectionalLight(L.sun, L.power);
  sun.position.set(...JUNGLE_LIGHT).multiplyScalar(100);
  group.add(sun, sun.target, new THREE.HemisphereLight(L.sky, L.sand, L.fill));
  const valley = jungle(light);
  valley.group.position.y = MARS_GROUND;
  group.add(valley.group);
  const fog = new THREE.FogExp2(MARS_SKY, MARS_FOG);
  const look = new THREE.Vector3();
  return {
    group,
    background: new THREE.Color(MARS_SKY),
    fog,
    update(t, camera) {
      valley.update(t, camera);
      valley.haze(camera.getWorldDirection(look), fog.color);
    },
  };
}

/** Dalí's room brings its own sky and light: nothing stands round it but the dusk. */
function throneAround(): AroundView {
  return {
    group: new THREE.Group(),
    background: new THREE.Color('#2a0c1c'),
    fog: null,
    update(t) {
      PULSE.value = t;
    },
  };
}

export function aroundArena(id: ArenaId, renderer: THREE.WebGLRenderer, light = false): AroundView {
  const { world } = ARENAS[id];
  if (world === 'throne') return throneAround();
  if (world === 'space') return spaceAround(renderer);
  return world === 'jungle' ? jungleAround(light) : marsAround(id as 'mesa' | 'mine' | 'ring');
}
