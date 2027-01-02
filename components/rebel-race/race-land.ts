/**
 * What stands on the race round the Rebel camp (docs/specs/drive-camp-race.md): their town in the middle
 * of it, the green river and its lake, the mushrooms, the magnetic sand, and the gang's own fires, rags
 * and arch along the line.
 */

import * as THREE from 'three';
import { bend, Kit, place, type Stuff, skin, tube, V } from '@/components/lake/kit';
import type { RideWorld } from '@/components/ride/world';
import { fromAfar } from '@/components/space/far-town';
import { AIR, inAir } from '@/components/space/mars-air';
import { fires } from '@/components/space/mars-fire';
import { rebelTown } from '@/components/space/rebel-town';
import { later } from '@/components/space/slices';
import { painted } from '@/components/story/red-lamp-road';
import { type CampLand, campLand, stems } from '@/lib/art/camp-land';
import { GROVE, LOOP, onLine, SANDS, START_S } from '@/lib/art/camp-race';
import { REBEL_TOWN } from '@/lib/art/faction-towns';
import { holdIn, type Post } from '@/lib/art/lizard-land';
import { MARS_GROUND } from '@/lib/art/space';
import type { Wake } from './glow';
import { Grove } from './grove';
import { magneticSand } from './sands';
import { greenWater } from './water';

type Floor = (x: number, z: number) => number;
const DRUM: Stuff = { colour: '#7a3018', metal: 0.4, rough: 0.7 };
const POLE: Stuff = { colour: '#3a2418', metal: 0.3, rough: 0.8 };
const RAGS = ['#a8371d', '#c98a2a', '#b9a27a', '#3f6058'];
/** Half as wide as the way between its fires, and how far from one pair to the next (m). */
const HALF = 12;
const EACH = 96;

/** Gives the sand its new shape and the water its weight: call this before the ride's scene is made. */
export function digCamp(world: RideWorld): CampLand {
  const { ground, land } = world;
  const camp = campLand(ground.plain);
  ground.shape = camp;
  const { floor, hold } = land;
  // A bike that hovers crosses water, and the magnetic sand, as it does sand.
  land.floor = (x, z) => {
    const y = floor(x, z) + camp.sunk(x, z);
    const water = camp.water(x, z);
    return water === null ? y : Math.max(y, MARS_GROUND + water);
  };
  land.wet = (x, z) => camp.water(x, z) !== null;
  const solid: Post[] = [
    { x: REBEL_TOWN.x, z: REBEL_TOWN.z, r: REBEL_TOWN.r - 24 },
    ...stems().map((p) => ({ ...p, top: floor(p.x, p.z) + p.top })),
  ];
  land.hold = (p, r, y) => holdIn(solid, hold(p, r, y), r, y);
  return camp;
}
/** The arch over the start, which is the end too. */
function arch(k: Kit, fine: boolean) {
  const pipe: Stuff = { colour: '#a89680', metal: 0.9, rough: 0.35 };
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const x = s * (HALF - 1 + i * 0.42);
      const top = 7.6 - i * 0.7;
      const line = [
        V(x, -0.5, 0.1 * i),
        V(x, top * 0.6, 0),
        V(x - s * 0.5, top, 0),
        V(x + s * 0.4, top + 1.1, -0.5),
      ];
      k.add(bend(line, 0.17, 0.6, fine ? 12 : 7), i % 2 ? pipe : { ...pipe, colour: '#8a4a26' });
    }
    k.add(tube(0.62, 0.62, 1.5, 16), DRUM, place(s * (HALF + 0.1), 0.7, 1));
  }
  for (const [y, r] of [
    [6.4, 0.13],
    [8.3, 0.1],
  ])
    k.add(tube(r, r, HALF * 2 - 1, 10).rotateZ(Math.PI / 2), POLE, place(0, y, 0));
}

/** Nobody puts a fire where the aliens have their own light. */
const theirs = (s: number) => s > GROVE.from - 20 && s < SANDS.to + 20;

/** The line: drums with fires, poles and rags. On the water they stand in it. */
function fence(floor: Floor, fine: boolean, dress: (m: THREE.Material) => THREE.Material) {
  const g = new THREE.Group();
  const drum = new Kit(fine);
  drum.add(tube(0.42, 0.42, 1.2, fine ? 18 : 10, true), DRUM, place(0, 0.5, 0));
  for (const y of [0.1, 0.5, 0.9])
    drum.add(tube(0.45, 0.45, 0.05, fine ? 18 : 10), POLE, place(0, y, 0));
  const pole = new Kit(fine);
  pole.add(tube(0.05, 0.07, 7, 7), POLE, place(0, 0.6, 0));
  const spots: [number, number, number][] = [];
  const poles: THREE.Matrix4[] = [];
  const colours: THREE.Color[] = [];
  const along = (step: number, from: number, put: (s: number, side: 1 | -1) => void) => {
    const n = Math.floor(LOOP / step);
    for (let i = 0; i < n; i++) {
      const s = (i * LOOP) / n + from;
      if (!theirs(s)) for (const side of [-1, 1] as const) put(s, side);
    }
  };
  along(EACH, START_S + 48, (s, side) => {
    const { at } = onLine(s, side * HALF);
    spots.push([at[0], floor(...at), at[1]]);
  });
  along(30.5, START_S + 20, (s, side) => {
    const n = poles.length;
    const { at, yaw } = onLine(s, side * (HALF + 1));
    const q = new THREE.Quaternion().setFromEuler(
      new THREE.Euler(0.09 * Math.sin(n * 5.1), yaw, 0.08 * Math.cos(n * 3.3), 'YXZ'),
    );
    poles.push(new THREE.Matrix4().compose(V(at[0], floor(...at), at[1]), q, V(1, 1, 1)));
    colours.push(new THREE.Color(RAGS[n % RAGS.length]));
  });
  const put = (geo: THREE.BufferGeometry, mat: THREE.Material, all: THREE.Matrix4[]) => {
    const mesh = new THREE.InstancedMesh(geo, mat, all.length);
    for (const [i, m] of all.entries()) mesh.setMatrixAt(i, m);
    mesh.frustumCulled = false;
    g.add(mesh);
    return mesh;
  };
  put(
    drum.done(),
    dress(skin(null, false)),
    spots.map((p) => place(...p)),
  );
  put(pole.done(), dress(skin(null, false)), poles);
  // The rags blow with the wind over the dunes.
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
  const flags = put(
    new THREE.PlaneGeometry(1.7, 0.62, 10, 3).translate(0.87, 3.7, 0),
    stuff,
    poles,
  );
  for (const [i, c] of colours.entries()) flags.setColorAt(i, c);
  const gate = floor(...onLine(START_S).at);
  g.add(
    fires([
      ...spots.map(([x, y, z], i) => ({
        at: [x, y + 1, z] as [number, number, number],
        r: 0.42,
        high: 2.1,
        lag: i * 1.3,
      })),
      ...[-1, 1].map((s) => {
        const { at } = onLine(START_S, s * (HALF + 0.1));
        return { at: [at[0], gate + 1.4, at[1]] as [number, number, number], r: 0.6, high: 3 };
      }),
    ]),
  );
  return g;
}

export interface CampView {
  group: THREE.Group;
  grove: Grove | null;
  update(t: number, camera: THREE.Camera): void;
}

export function campView(
  world: RideWorld,
  camp: CampLand,
  wake: Wake,
  env: THREE.Texture,
  fine: boolean,
): CampView {
  const group = new THREE.Group();
  const { floor } = world.ground;
  const ticks: ((t: number, camera: THREE.Camera) => void)[] = [];
  const view: CampView = {
    group,
    grove: null,
    update(t, camera) {
      for (const f of ticks) f(t, camera);
    },
  };
  const dress = (m: THREE.Material) => inAir(m, { ownSand: true });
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
  later(() => group.add(greenWater(camp, wake, fine)));
  later(() => {
    view.grove = new Grove(floor, env, wake, fine);
    group.add(view.grove.group);
  });
  later(() => {
    const sands = magneticSand(camp, world.ground, wake, fine);
    const middle = onLine((SANDS.from + SANDS.to) / 2).at;
    ticks.push((_, { position: p }) => {
      // Beyond the haze nobody sees it, and it is the heaviest thing here.
      sands.visible = Math.hypot(p.x - middle[0], p.z - middle[1]) < 560;
    });
    group.add(sands);
  });
  later(() => {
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
            map: painted([s > 0 ? 'COME BACK' : 'ROUND THE CAMP'], 1024, 186),
            roughness: 0.85,
          }),
        ),
      );
      sign.position.set(0, 7.35, s * 0.16);
      sign.rotation.y = s > 0 ? 0 : Math.PI;
      gate.add(sign);
    }
    group.add(fence(world.land.floor, fine, dress), gate);
  });
  return view;
}
