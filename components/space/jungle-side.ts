/**
 * Everything the space game needs for the other side of Mars (docs/specs/drive-space.md, "The jungle
 * side"), in one piece that loads only once you are over the desert: the jungle, the desert's door to
 * it, the hyperspeed passage between them, and what a ship can hit there.
 */

import * as THREE from 'three';
import { jungleSolids } from '@/lib/art/jungle';
import { citySolids } from '@/lib/art/jungle-city';
import { DESERT_DOOR, DOOR_UP, facing } from '@/lib/art/jungle-land';
import { templeSolids } from '@/lib/art/jungle-temple';
import { MARS_LIGHT } from '@/lib/art/mars-light';
import { MARS_GROUND } from '@/lib/art/space';
import { copperSkin, halos, PULSE } from './copper';
import { MIST_GLSL, SHADE_GLSL } from './jungle-air';
import { doorMouth, doorStone } from './jungle-door';
import { stoneSkin, Yard } from './jungle-stone';
import { AIR, AIR_GLSL, inAir } from './mars-air';

export { jungle } from './jungle';
export { hyperPassage } from './jungle-door';

/** What a ship can hit in the jungle, beside its door. */
export const JUNGLE_SOLIDS = [
  ...jungleSolids(MARS_GROUND),
  ...templeSolids(MARS_GROUND),
  ...citySolids(MARS_GROUND),
];

/** The names the jungle's glass calls its air by, answered by the desert's. */
const DESERT_GLSL = `${AIR_GLSL}
  vec3 jungleSky(vec3 d){ return marsSky(d); }
  vec3 jungleAir(vec3 c, vec3 p){ return marsAir(c, p); }
  float mistOver(vec3 p){ return 0.0; }
  float sunAt(vec3 p, vec3 n){ return 1.0; }`;

/** The jungle's glass and glow, standing in the desert's air. */
export function overDesert(mat: THREE.ShaderMaterial) {
  mat.fragmentShader = mat.fragmentShader.replace(MIST_GLSL, DESERT_GLSL).replace(SHADE_GLSL, '');
  mat.uniforms = { ...mat.uniforms, ...AIR };
}

/** The door in the desert: the jungle's own stone, its moss come through with it. */
export function desertDoor(): { group: THREE.Group; update(t: number): void } {
  const group = new THREE.Group();
  group.position.set(DESERT_DOOR.x, MARS_GROUND, DESERT_DOOR.z);
  group.rotation.y = facing(DESERT_DOOR);
  group.updateMatrixWorld();
  const y = new Yard();
  doorStone(y);
  const mouth = doorMouth('jungle');
  mouth.group.position.y = DOOR_UP;
  mouth.group.traverse((o) => {
    if (o instanceof THREE.Mesh && !o.material.userData.air) {
      o.material.userData.air = true;
      overDesert(o.material);
    }
  });
  const spills = [...y.stone.spills, ...y.copper.spills];
  for (const s of mouth.spills)
    spills.push({ ...s, at: s.at.clone().add(new THREE.Vector3(0, DOOR_UP, 0)) });
  // The sun as the door sees it, turned the way it stands.
  const sun = new THREE.Vector3(...MARS_LIGHT).applyQuaternion(group.quaternion.clone().invert());
  const stone = y.stone.finish(sun, [], spills, stoneSkin('desert'));
  const copper = y.copper.finish(sun, [], spills, copperSkin());
  for (const g of [stone, copper])
    g.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const m = o.material as THREE.Material;
      if (!m.userData.air && !(m instanceof THREE.ShaderMaterial)) inAir(m, { key: 'door' });
    });
  group.add(stone, copper, mouth.group, halos(spills, PULSE));
  return { group, update: mouth.update };
}
