/**
 * The jungle side of Mars, whole (docs/specs/drive-space.md, "The jungle side"): the valley of the
 * red lake, its forest, its old stone, its first city, and the door home to the desert.
 */

import * as THREE from 'three';
import { CAVE_LIP, CAVE_WIDE, DOOR, DOOR_UP, DOOR_YAW, MINE } from '@/lib/art/jungle-land';
import { PULSE, type Spill } from './copper';
import { jungleSkyDome, mistToward, ringPlanet, shadeMaker } from './jungle-air';
import { jungleCity } from './jungle-city';
import { doorMouth, doorStone } from './jungle-door';
import { jungleMine } from './jungle-mine';
import { junglePlants } from './jungle-plants';
import { redLake, type Vent, vapour } from './jungle-red';
import { jungleStone, lampHalos, Yard } from './jungle-stone';
import { jungleWorks } from './jungle-works';
import { later } from './slices';

export interface JungleView {
  group: THREE.Group;
  update(t: number, camera: THREE.Camera): void;
  /** The mist's colour the way the camera looks, for whatever flies in it. */
  haze(d: THREE.Vector3, out: THREE.Color): THREE.Color;
}

/** Builds it, its lake at 0. `light` is the lighter copy for a phone. */
export function jungle(light = false): JungleView {
  const group = new THREE.Group();
  // What you cannot see from the bottom of the mine, and the forest you see only a rim of.
  const above = new THREE.Group();
  const planet = ringPlanet(light);
  const plants = new THREE.Group();
  // Each big piece in its turn, so the whole can be built a little at a time (slices.ts).
  const parts: {
    stone?: ReturnType<typeof jungleStone>;
    works?: ReturnType<typeof jungleWorks>;
    city?: ReturnType<typeof jungleCity>;
    mine?: ReturnType<typeof jungleMine>;
    mouth?: ReturnType<typeof doorMouth>;
  } = {};
  const lamps: Spill[] = [];
  const vents: Vent[] = [];
  group.add(shadeMaker(light ? 2048 : 4096), jungleSkyDome(), planet.group, above, plants);
  later(() => {
    parts.stone = jungleStone();
    lamps.push(...parts.stone.spills);
    above.add(redLake(), parts.stone.group);
  });
  later(() => {
    parts.works = jungleWorks(light);
    lamps.push(...parts.works.spills);
    vents.push(...parts.works.vents);
    above.add(parts.works.group);
  });
  later(() => {
    parts.city = jungleCity(light);
    lamps.push(...parts.city.spills);
    vents.push(...parts.city.vents);
    above.add(parts.city.group);
  });
  later(() => {
    const y = new Yard();
    y.at(DOOR.x, DOOR.y, DOOR.z, DOOR_YAW, () => doorStone(y));
    const mouth = doorMouth('desert');
    mouth.group.position.set(DOOR.x, DOOR.y + DOOR_UP, DOOR.z);
    mouth.group.rotation.y = DOOR_YAW;
    mouth.group.updateMatrixWorld();
    for (const s of mouth.spills)
      y.copper.spills.push({ ...s, at: s.at.clone().applyMatrix4(mouth.group.matrixWorld) });
    const door = y.finish();
    lamps.push(...door.spills);
    parts.mouth = mouth;
    above.add(door.group, mouth.group, lampHalos(lamps), vapour(vents));
  });
  later(() => plants.add(junglePlants(light)));
  later(() => {
    // The mine keeps its own lamps and steam: they are drawn where it stands.
    const mine = jungleMine(light);
    mine.group.add(lampHalos(mine.spills), vapour(mine.vents));
    parts.mine = mine;
    group.add(mine.group);
  });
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
      const { mine } = parts;
      if (mine) {
        mine.shell.visible = first || inside || (down < 0 && steep > 0.03 && far < 2600);
        mine.deep.visible = first || inside || (down < 0 && steep > 0.16 && far < 2600);
      }
      first = false;
      for (const p of Object.values(parts)) p.update(t);
    },
    haze: mistToward,
  };
}
