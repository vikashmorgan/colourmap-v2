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
import { templeArena } from './arena-temple';
import { PULSE } from './copper';
import { deepMine } from './deep-mine';
import { formations } from './formations';
import { jungle } from './jungle';
import { marsSkyDome, skyToward, stepAir } from './mars-air';
import { boulders, desert, mesas } from './mars-land';
import { MARS_FOG, MARS_SKY, MARS_SUNLIGHT } from './mars-props';
import { marsOasis } from './oasis';
import { outposts } from './outposts';
import { JUPITER_DIR, paintPlanet, planet, turnPlanet } from './planet';
import { SKY, SUN_DIR, starfield } from './props';

export type { ArenaView } from './arena-kit';

export const BUILD_ARENA: Record<ArenaId, () => ArenaView> = {
  temple: templeArena,
  mesa: mesaArena,
  dome: domeArena,
  mine: mineArena,
};

/** What lies round an arena: only what can be seen from its floor, so a phone loads little. */
export interface AroundView {
  group: THREE.Group;
  background: THREE.Color;
  fog: THREE.FogExp2 | null;
  update(t: number, camera: THREE.Camera): void;
}

function marsAround(id: 'mesa' | 'mine'): AroundView {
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
  } else group.add(mesas(), boulders(), formations(MARS_GROUND), marsOasis(MARS_GROUND));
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
      skyToward(camera.getWorldDirection(look), camera.getWorldPosition(eye), fog.color);
    },
  };
}

function spaceAround(renderer: THREE.WebGLRenderer): AroundView {
  const group = new THREE.Group();
  const sun = new THREE.DirectionalLight('#ffd9ad', 2.4);
  sun.position.copy(SUN_DIR).multiplyScalar(100);
  const jupiter = planet('jupiter');
  paintPlanet(jupiter, renderer);
  const far = new THREE.Group();
  far.add(starfield(), jupiter);
  const stations = outposts();
  stations.choose('all');
  group.add(sun, sun.target, new THREE.HemisphereLight('#6a5240', '#1a0f0a', 0.7));
  group.add(far, stations.group);
  const from = JUPITER_DIR.clone().multiplyScalar(jupiter.position.length());
  return {
    group,
    background: new THREE.Color(SKY),
    fog: null,
    update(t, camera) {
      PULSE.value = t;
      // The stars and the planet ride with the eye, as they do in flight.
      camera.getWorldPosition(far.position);
      jupiter.position.copy(from);
      turnPlanet(jupiter, t);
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

export function aroundArena(id: ArenaId, renderer: THREE.WebGLRenderer, light = false): AroundView {
  const { world } = ARENAS[id];
  if (world === 'space') return spaceAround(renderer);
  return world === 'jungle' ? jungleAround(light) : marsAround(id as 'mesa' | 'mine');
}
