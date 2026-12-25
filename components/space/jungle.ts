/**
 * The jungle side of Mars, whole (docs/specs/drive-space.md, "The jungle side"): the valley of the
 * red lake, its forest, its old stone, its first city, and the door home to the desert.
 */

import * as THREE from 'three';
import { CAVE_LIP, CAVE_WIDE, DOOR, DOOR_UP, DOOR_YAW, MINE } from '@/lib/art/jungle-land';
import { PULSE } from './copper';
import { jungleSkyDome, mistToward, ringPlanet, shadeMaker } from './jungle-air';
import { jungleCity } from './jungle-city';
import { doorMouth, doorStone } from './jungle-door';
import { jungleMine } from './jungle-mine';
import { junglePlants } from './jungle-plants';
import { redLake, vapour } from './jungle-red';
import { jungleStone, lampHalos, Yard } from './jungle-stone';
import { jungleWorks } from './jungle-works';

export interface JungleView {
  group: THREE.Group;
  update(t: number, camera: THREE.Camera): void;
  /** The mist's colour the way the camera looks, for whatever flies in it. */
  haze(d: THREE.Vector3, out: THREE.Color): THREE.Color;
}

/** Builds it, its lake at 0. `light` is the lighter copy for a phone. */
export function jungle(light = false): JungleView {
  const group = new THREE.Group();
  const stone = jungleStone();
  const works = jungleWorks(light);
  const city = jungleCity(light);
  const mine = jungleMine(light);
  const y = new Yard();
  y.at(DOOR.x, DOOR.y, DOOR.z, DOOR_YAW, () => doorStone(y));
  const mouth = doorMouth('desert');
  mouth.group.position.set(DOOR.x, DOOR.y + DOOR_UP, DOOR.z);
  mouth.group.rotation.y = DOOR_YAW;
  mouth.group.updateMatrixWorld();
  for (const s of mouth.spills)
    y.copper.spills.push({ ...s, at: s.at.clone().applyMatrix4(mouth.group.matrixWorld) });
  const door = y.finish();
  // The mine keeps its own lamps and steam: they are drawn where it stands.
  mine.group.add(lampHalos(mine.spills), vapour(mine.vents));
  // What you cannot see from the bottom of the mine, and the forest you see only a rim of.
  const above = new THREE.Group();
  above.add(
    redLake(),
    stone.group,
    works.group,
    city.group,
    door.group,
    mouth.group,
    lampHalos([...stone.spills, ...works.spills, ...city.spills, ...door.spills]),
    vapour([...works.vents, ...city.vents]),
  );
  const plants = junglePlants(light);
  const planet = ringPlanet(light);
  group.add(
    shadeMaker(light ? 2048 : 4096),
    jungleSkyDome(),
    planet.group,
    above,
    plants,
    mine.group,
  );
  let first = true;
  const eye = new THREE.Vector3();
  return {
    group,
    update(t, camera) {
      PULSE.value = t;
      camera.getWorldPosition(eye);
      group.worldToLocal(eye);
      planet.follow(eye, camera);
      const far = Math.hypot(eye.x - MINE.x, eye.z - MINE.z);
      const down = CAVE_LIP - eye.y;
      const inside = far < CAVE_WIDE && down > 12;
      // All of it throws its shade once, the first time; then only what can be seen is drawn.
      above.visible = plants.visible = first || !inside || down < 90;
      // From low and far off you see only a little way down the far wall; the town takes a steeper look.
      const steep = -down / Math.max(1, far - MINE.r);
      mine.shell.visible = first || inside || (down < 0 && steep > 0.03 && far < 2600);
      mine.deep.visible = first || inside || (down < 0 && steep > 0.16 && far < 2600);
      first = false;
      stone.update(t);
      works.update(t);
      city.update(t);
      mine.update(t);
      mouth.update(t);
    },
    haze: mistToward,
  };
}
