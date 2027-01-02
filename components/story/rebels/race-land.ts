/**
 * What stands along the bikers' race (docs/specs/drive-story-rebels.md): their town, the Red Lamp
 * Station, the lizard men's camp, a crocodile's small round lake, and the line itself: fires in oil
 * drums, rags on poles, and an arch of exhaust pipes at the gate.
 */

import * as THREE from 'three';
import { jackHouse } from '@/components/lake/house';
import { bend, Kit, place, type Stuff, skin, tube, V } from '@/components/lake/kit';
import { morningWater } from '@/components/lake/morning';
import type { RideWorld } from '@/components/ride/world';
import { fromAfar } from '@/components/space/far-town';
import { loneBuildings } from '@/components/space/lone-buildings';
import { AIR, inAir } from '@/components/space/mars-air';
import { marsCacti } from '@/components/space/mars-cacti';
import { fires } from '@/components/space/mars-fire';
import { rebelTown } from '@/components/space/rebel-town';
import { later } from '@/components/space/slices';
import { REBEL_TOWN } from '@/lib/art/faction-towns';
import { LONG, onLine, POND, START_S } from '@/lib/art/gang-race';
import { clearOf, holdIn, type Post } from '@/lib/art/lizard-land';
import { cactusPosts } from '@/lib/art/mars-cacti';
import { channel, TRACK_CACTI, walled } from '@/lib/art/race-channel';
import { holdAtStation, STATION, STATION_YAW } from '@/lib/art/red-lamp';
import { MARS_GROUND } from '@/lib/art/space';
import { CAMP } from '@/lib/art/story';
import { Camp, HOMES } from '../camp';
import { painted } from '../red-lamp-road';
import { raceWrecks, type Wrecks } from './race-wrecks';

type Floor = (x: number, z: number) => number;
const DRUM: Stuff = { colour: '#7a3018', metal: 0.4, rough: 0.7 };
const POLE: Stuff = { colour: '#3a2418', metal: 0.3, rough: 0.8 };
const HIDE: Stuff = { colour: '#33401f', metal: 0.1, rough: 0.55, wood: -1 };
const RAGS = ['#a8371d', '#c98a2a', '#b9a27a', '#3f6058'];
/** Half as wide as the way between its fires (m). */
const HALF = 12;
/** A pair of fires every so far along. */
const EACH = 122;
/** Cells along a tile of the sand, so its channel is round. */
const FINER = 40;

/** The arch over the start, which is the end too. */
function arch(k: Kit, fine: boolean) {
  const pipe: Stuff = { colour: '#a89680', metal: 0.9, rough: 0.35 };
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const x = s * (HALF - 1 + i * 0.42);
      const top = 7.6 - i * 0.7;
      k.add(
        bend(
          [
            V(x, -0.5, 0.1 * i),
            V(x, top * 0.6, 0),
            V(x - s * 0.5, top, 0),
            V(x + s * 0.4, top + 1.1, -0.5),
          ],
          0.17,
          0.6,
          fine ? 12 : 7,
        ),
        i % 2 ? pipe : { ...pipe, colour: '#8a4a26' },
      );
    }
    k.add(tube(0.62, 0.62, 1.5, 16), DRUM, place(s * (HALF + 0.1), 0.7, 1));
  }
  for (const [y, r] of [
    [6.4, 0.13],
    [8.3, 0.1],
  ])
    k.add(tube(r, r, HALF * 2 - 1, 10).rotateZ(Math.PI / 2), POLE, place(0, y, 0));
}

/** The line: drums, poles and rags, each as one drawing. */
function fence(floor: Floor, fine: boolean, dress: (m: THREE.Material) => THREE.Material) {
  const g = new THREE.Group();
  const drum = new Kit(fine);
  drum.add(tube(0.42, 0.42, 1.2, fine ? 18 : 10, true), DRUM, place(0, 0.5, 0));
  for (const y of [0.1, 0.5, 0.9])
    drum.add(tube(0.45, 0.45, 0.05, fine ? 18 : 10), POLE, place(0, y, 0));
  const pole = new Kit(fine);
  pole.add(tube(0.05, 0.07, 4.4, 7), POLE, place(0, 1.9, 0));
  const spots: { at: [number, number, number]; s: number }[] = [];
  const rags: { m: THREE.Matrix4; c: THREE.Color }[] = [];
  for (let s = START_S + 60; s < LONG - 40; s += EACH)
    for (const side of [-1, 1]) {
      const { at } = onLine(s, side * HALF);
      spots.push({ at: [at[0], floor(...at), at[1]], s });
    }
  const poles: THREE.Matrix4[] = [];
  let n = 0;
  for (let s = START_S + 20; s < LONG - 20; s += 30.5)
    for (const side of [-1, 1]) {
      // Where there are dunes they stand on the crest, black against the sky.
      const { at, yaw } = onLine(s, side * (HALF + 1 + 9.5 * walled(s, side)));
      const lean = 0.09 * Math.sin(n * 5.1);
      const m = new THREE.Matrix4().compose(
        V(at[0], floor(...at), at[1]),
        new THREE.Quaternion().setFromEuler(
          new THREE.Euler(lean, yaw, 0.08 * Math.cos(n * 3.3), 'YXZ'),
        ),
        V(1, 1, 1),
      );
      poles.push(m);
      rags.push({ m, c: new THREE.Color(RAGS[n % RAGS.length]) });
      n++;
    }
  const put = (geo: THREE.BufferGeometry, all: THREE.Matrix4[]) => {
    const mesh = new THREE.InstancedMesh(geo, dress(skin(null, false)), all.length);
    all.forEach((m, i) => {
      mesh.setMatrixAt(i, m);
    });
    mesh.frustumCulled = false;
    g.add(mesh);
    return mesh;
  };
  put(
    drum.done(),
    spots.map(({ at }) => place(...at)),
  );
  put(pole.done(), poles);
  // The rags blow with the wind over the dunes.
  const cloth = new THREE.PlaneGeometry(1.7, 0.62, 10, 3).translate(0.87, 3.7, 0);
  const stuff = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
  stuff.onBeforeCompile = (s) => {
    s.uniforms.uAirT = AIR.uAirT;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uAirT;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        float far = position.x; float own = instanceMatrix[3].x * 0.37;
        transformed.z += sin(far * 3.4 - uAirT * 7.0 + own) * 0.2 * far; transformed.y -= 0.1 * far * far * (0.7 + 0.3 * sin(uAirT * 2.0 + own));
        transformed.y += (position.y - 3.7) * -0.42 * far;`,
      );
  };
  stuff.customProgramCacheKey = () => 'race-rags';
  const flags = new THREE.InstancedMesh(cloth, stuff, rags.length);
  rags.forEach(({ m, c }, i) => {
    flags.setMatrixAt(i, m);
    flags.setColorAt(i, c);
  });
  flags.frustumCulled = false;
  g.add(flags);
  const { at: gate } = onLine(START_S);
  g.add(
    fires([
      ...spots.map(({ at: [x, y, z] }, i) => ({
        at: [x, y + 1, z] as [number, number, number],
        r: 0.42,
        high: 2.1,
        lag: i * 1.3,
      })),
      ...[-1, 1].map((s) => {
        const { at } = onLine(START_S, s * (HALF + 0.1));
        return {
          at: [at[0], floor(...gate) + 1.4, at[1]] as [number, number, number],
          r: 0.6,
          high: 3,
        };
      }),
    ]),
  );
  return g;
}

/** A crocodile that swims: his back in rows of scales, his snout and his eyes over the water. */
function crocodile(fine: boolean): THREE.BufferGeometry {
  const k = new Kit(fine);
  const n = fine ? 20 : 12;
  k.add(new THREE.SphereGeometry(1, n, n / 2).scale(0.62, 0.42, 1.9), HIDE);
  k.add(new THREE.SphereGeometry(1, n, n / 2).scale(0.42, 0.3, 0.8), HIDE, place(0, 0.06, 2.2));
  k.add(new THREE.BoxGeometry(0.46, 0.2, 1.5), HIDE, place(0, 0.06, 3.2));
  for (const s of [-1, 1]) {
    k.add(new THREE.SphereGeometry(0.15, 10, 8), HIDE, place(s * 0.24, 0.32, 2.45));
    k.add(
      new THREE.SphereGeometry(0.075, 8, 6),
      { colour: '#ffb52e', metal: 0, rough: 0.3, glow: 1.4 },
      place(s * 0.28, 0.35, 2.55),
    );
    k.add(new THREE.SphereGeometry(0.08, 8, 6), HIDE, place(s * 0.12, 0.18, 3.9));
    for (let i = 0; i < 9; i++)
      k.add(
        new THREE.ConeGeometry(0.09, 0.28, 5),
        HIDE,
        place(s * 0.24, 0.4 - 0.005 * i * i, 1.5 - i * 0.42),
      );
  }
  for (let i = 0; i < 9; i++) {
    const r = 0.42 * (1 - i / 10);
    k.add(
      new THREE.SphereGeometry(1, 10, 6).scale(r, r * 0.75, 0.34),
      HIDE,
      place(0.22 * Math.sin(i * 0.55), 0, -1.8 - i * 0.36),
    );
    k.add(
      new THREE.ConeGeometry(0.08, 0.34, 5),
      HIDE,
      place(0.22 * Math.sin(i * 0.55), r * 0.8 + 0.08, -1.8 - i * 0.36),
    );
  }
  return k.done();
}

/** The lake's face as a round sheet that knows how far off its shore is. */
function roundSheet(r: number): THREE.BufferGeometry {
  const g = new THREE.RingGeometry(0.1, r + 3, 96, 22).rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  g.setAttribute(
    'aShore',
    new THREE.Float32BufferAttribute(
      Array.from({ length: p.count }, (_, i) => r - Math.hypot(p.getX(i), p.getZ(i))),
      1,
    ),
  );
  return g;
}

export interface RaceLand {
  group: THREE.Group;
  update(t: number, camera: THREE.Camera): void;
  dispose(): void;
}

export interface Dug {
  /** How high the lake's water stands in the world. */
  water: number;
  /** How high the channel's bed lies, `s` metres along the line. */
  bed: (s: number) => number;
  wrecks: Wrecks;
}

/** The lake and the channel must be dug before any sand is laid: call this before the ride's scene is
 * made. */
export function digLand(world: RideWorld, fine: boolean): Dug {
  const { ground } = world;
  const water = ground.sink(POND.x, POND.z, POND.r);
  // The land as it was, read before the channel is cut into it.
  const way = channel((x, z) => ground.floor(x, z) - MARS_GROUND, ground.plain);
  ground.finer(FINER);
  ground.shape = way;
  const bed = (s: number) => MARS_GROUND + way.bed(s);
  const wrecks = raceWrecks(ground.floor, bed, fine);
  const cacti = cactusPosts(ground.floor, TRACK_CACTI);
  const { floor, hold } = world.land;
  // A bike that hovers crosses water as it does sand.
  world.land.floor = (x, z) => {
    const y = floor(x, z);
    return Math.hypot(x - POND.x, z - POND.z) < POND.r + 3 ? Math.max(y, water) : y;
  };
  const solid: Post[] = [
    { x: POND.x, z: POND.z, r: 18 },
    ...HOMES.map(({ a, off, r }) => ({
      x: CAMP[0] + Math.sin(a) * off,
      z: CAMP[1] + Math.cos(a) * off,
      r: r + 0.6,
    })),
    { x: CAMP[0], z: CAMP[1], r: 2.6 },
    { x: REBEL_TOWN.x, z: REBEL_TOWN.z, r: REBEL_TOWN.r - 24 },
  ];
  world.land.hold = (p, r, y) =>
    holdIn(solid, clearOf([...wrecks.posts, ...cacti], holdAtStation(hold(p, r, y), r), r), r);
  return { water, bed, wrecks };
}

export function raceLand(
  world: RideWorld,
  { water, wrecks }: Dug,
  env: THREE.Texture,
  fine: boolean,
): RaceLand {
  const group = new THREE.Group();
  group.add(wrecks.group);
  later(() => group.add(marsCacti(TRACK_CACTI, world.ground)));
  const clock = { value: 0 };
  const { floor } = world.ground;
  const dress = (m: THREE.Material) => {
    inAir(m, { ownSand: true });
    return m;
  };
  const ticks: ((t: number, camera: THREE.Camera) => void)[] = [];
  later(() => {
    const town = fromAfar(rebelTown(floor));
    const [y, deep] = [town.position.y, world.ground.sinks(REBEL_TOWN.x, REBEL_TOWN.z)];
    ticks.push((t, camera) => {
      (town.userData.tick as (t: number) => void)(t);
      const d = Math.hypot(camera.position.x - REBEL_TOWN.x, camera.position.z - REBEL_TOWN.z);
      // Far off the dunes lie down, and the town with them.
      town.position.y = y - deep * THREE.MathUtils.smoothstep(d, 250, 390);
    });
    group.add(town);
  });
  later(() => {
    const base = floor(...STATION);
    const lone = loneBuildings(base, ['station'], { road: [-556, 224], quarter: 2 });
    const house = lone.group.getObjectByName('lone-station');
    house?.position.set(STATION[0], base, STATION[1]);
    if (house) house.rotation.y = STATION_YAW;
    drape(lone.group, floor, base);
    ticks.push((t) => lone.update(t));
    group.add(lone.group);
  });
  later(() => {
    const camp = new Camp(floor);
    ticks.push((t, camera) => camp.update(t, near(camera, CAMP, 700), camera));
    group.add(camp.group);
  });
  later(() => {
    const lake = new THREE.Group();
    lake.position.set(POND.x, water, POND.z);
    const face = morningWater(clock);
    face.geometry.dispose();
    face.geometry = roundSheet(POND.r);
    const house = jackHouse(dress(skin(env, false)), clock, false);
    house.rotation.y = 2.4;
    lake.add(house, face);
    const shape = crocodile(fine);
    const hide = dress(skin(env, false));
    const crocs = [0, 1, 2, 3].map((i) => {
      const m = new THREE.Mesh(shape, hide);
      lake.add(m);
      return { m, r: 26 + i * 5.2, pace: (i % 2 ? -1 : 1) * (0.07 + 0.012 * i), from: i * 1.8 };
    });
    ticks.push((t) => {
      for (const { m, r, pace, from } of crocs) {
        const a = from + t * pace;
        const sway = 0.12 * Math.sin(t * 2.1 + from);
        m.position.set(Math.sin(a) * r, 0.02 + 0.05 * Math.sin(t * 1.3 + from), Math.cos(a) * r);
        m.rotation.y = a + (Math.PI / 2) * Math.sign(pace) + sway;
      }
    });
    group.add(lake);
  });
  later(() => {
    const line = fence(floor, fine, dress);
    const { at, yaw } = onLine(START_S);
    const k = new Kit(fine);
    arch(k, fine);
    const gate = new THREE.Group();
    gate.position.set(at[0], floor(...at), at[1]);
    gate.rotation.y = yaw;
    const works = new THREE.Mesh(k.done(), dress(skin(env, false)));
    works.castShadow = true;
    gate.add(works);
    for (const s of [1, -1]) {
      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(9.4, 1.7),
        dress(
          new THREE.MeshStandardMaterial({
            map: painted([s > 0 ? 'HOME' : 'DO NOT DIE'], 1024, 186),
            roughness: 0.85,
          }),
        ),
      );
      sign.position.set(0, 7.35, s * 0.16);
      sign.rotation.y = s > 0 ? 0 : Math.PI;
      gate.add(sign);
    }
    group.add(line, gate);
  });
  return {
    group,
    update(t, camera) {
      clock.value = t;
      for (const f of ticks) f(t, camera);
    },
    dispose() {
      ticks.length = 0;
    },
  };
}

/** The road comes up out of a hollow and goes down into another: it lies on the sand. */
function drape(group: THREE.Group, floor: Floor, base: number) {
  const road = group.getObjectByName('road');
  if (!(road instanceof THREE.Mesh)) return;
  road.updateWorldMatrix(true, false);
  const p = road.geometry.attributes.position;
  const at = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    road.localToWorld(at.fromBufferAttribute(p, i));
    p.setY(i, p.getY(i) + floor(at.x, at.z) - base);
  }
  p.needsUpdate = true;
  road.geometry.computeBoundingSphere();
}
const near = (camera: THREE.Camera, [x, z]: readonly [number, number], far: number) =>
  Math.hypot(camera.position.x - x, camera.position.z - z) < far;
