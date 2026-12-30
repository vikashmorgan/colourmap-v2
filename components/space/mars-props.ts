/**
 * The fight over Mars (docs/specs/drive-space.md, asked 2026-12-20: "a portal to Mars and another
 * space fight above Mars landscape … with those satellite fields on Mars"): the gate between the
 * two places, and the Mars below: the desert floor, mesas on the horizon, the radio-dish fields,
 * two Rebel carriers landed in the sand and the huge orange moon. The rules are lib/art/space.ts.
 */

import * as THREE from 'three';
import { dishGeometry } from '@/components/drive/rebel-world-view';
import { glowSprite } from '@/components/drive/vehicles';
import { moundField } from '@/components/mound/field';
import { MARS_CACTI } from '@/lib/art/mars-cacti';
import { DUNE_KETTLES, SKY_KETTLES } from '@/lib/art/mars-eagles';
import { greenAt, nightAt } from '@/lib/art/mars-night';
import { MARS_SHIPS } from '@/lib/art/mars-ships';
import { MARS_DISH, MARS_FIELDS, MARS_GROUND, marsDishSpots, type Place } from '@/lib/art/space';
import { rallyFloor } from '@/lib/art/space-rally-land';
import { worldTime } from '@/lib/art/super-clock';
import { PULSE } from './copper';
import { marsCrystals } from './crystal-land';
import { deepMine } from './deep-mine';
import { desertTown, farTown } from './desert-town';
import { dustWalkers } from './dust-walkers';
import { fallenRing } from './fallen-ring';
import { formations } from './formations';
import { harvestTerraces } from './harvest-terraces';
import { HULL, hullSkin } from './hull-skin';
import { landedShip } from './landed-ship';
import { loneBuildings } from './lone-buildings';
import { magma } from './magma';
import { inAir, marsSkyDome, skyToward, stepAir } from './mars-air';
import { marsCacti } from './mars-cacti';
import { type MarsCityView, marsCity } from './mars-city';
import { marsEagles } from './mars-eagles';
import { marsEggs } from './mars-eggs';
import { boulders, desert, marsMoon, mesas, readDesert } from './mars-land';
import { dustDevils, type Lamp, lampField } from './mars-life';
import { marsRail } from './mars-rail';
import { marsTowns } from './mars-towns';
import { spindrift, stormWall } from './mars-weather';
import { marsOasis } from './oasis';
import { cutPortal } from './rings';
import { later } from './slices';
import { sulfurLakes } from './sulfur';

/** The dusty Mars sky the fight there is fought under. */
export const MARS_SKY = '#a2623c';
/** The plain haze the ships fly in; the land and the city have their own air (mars-air.ts). */
export const MARS_FOG = 0.00024;
/** The low sun's light on ships and buildings, and what the sky and the sand throw back. */
export const MARS_SUNLIGHT = {
  sun: '#ffb56e',
  power: 4.5,
  sky: '#9c5a40',
  sand: '#6a3218',
  fill: 1.05,
};

/**
 * Clockwork round a gate (his picture, 2026-12-21: "high-tech stuff around, like clockwork …
 * around that portal"): thin rings of dark metal turning at their own speeds, one each way, a
 * geared ring, rings of ticks with a few lit amber, and arc brackets with small lamps.
 */
export function clockwork(R: number): THREE.Group {
  const g = new THREE.Group();
  const metal = hullSkin(HULL.copper, { plate: 9 });
  const dark = hullSkin(HULL.umber, { plate: 6, glow: 0.02 });
  const lit = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#ffb070').multiplyScalar(1.5),
    toneMapped: false,
  });
  const ring = (r: number, tube: number, speed: number, arc = Math.PI * 2) => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(r, tube, 6, 96, arc), metal);
    m.userData.clock = speed;
    g.add(m);
    return m;
  };
  // A geared ring: a band with teeth all round, turning slowly.
  const gear = ring(R * 1.2, R * 0.025, 0.08);
  const teeth = 60;
  const tooth = new THREE.BoxGeometry(R * 0.03, R * 0.06, R * 0.05);
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2;
    const t = new THREE.Mesh(tooth, dark);
    t.position.set(Math.cos(a) * R * 1.24, Math.sin(a) * R * 1.24, 0);
    t.rotation.z = a;
    gear.add(t);
  }
  // A tick ring turning the other way, every sixth tick lit.
  const ticks = ring(R * 1.36, R * 0.008, -0.14);
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    const long = i % 6 === 0;
    const t = new THREE.Mesh(
      new THREE.BoxGeometry(R * 0.012, R * (long ? 0.09 : 0.045), R * 0.012),
      long ? lit : metal,
    );
    t.position.set(Math.cos(a) * R * 1.42, Math.sin(a) * R * 1.42, 0);
    t.rotation.z = a - Math.PI / 2;
    ticks.add(t);
  }
  // Two broken arcs, offset, turning at different speeds.
  for (const [k, speed, start] of [
    [1.54, 0.05, 0.3],
    [1.62, -0.03, 2.1],
  ] as const) {
    for (let j = 0; j < 3; j++) {
      const arc = ring(R * k, R * 0.012, speed, Math.PI * 0.42);
      arc.rotation.z = start + (j * Math.PI * 2) / 3;
    }
  }
  // Four brackets at the corners, still, each with a small lamp.
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const b = new THREE.Mesh(new THREE.BoxGeometry(R * 0.05, R * 0.22, R * 0.08), dark);
    b.position.set(Math.cos(a) * R * 1.72, Math.sin(a) * R * 1.72, 0);
    b.rotation.z = a;
    g.add(b);
    const l = new THREE.Mesh(new THREE.BoxGeometry(R * 0.03, R * 0.03, R * 0.03), lit);
    l.position.set(Math.cos(a) * R * 1.8, Math.sin(a) * R * 1.8, R * 0.04);
    l.userData.blink = i;
    g.add(l);
  }
  g.userData.clockwork = true;
  return g;
}

/** Turns a clockwork's rings and blinks its lamps. */
export function turnClockwork(g: THREE.Object3D, t: number) {
  for (const c of g.children) {
    const speed = c.userData.clock as number | undefined;
    if (speed !== undefined) {
      if (c.userData.z0 === undefined) c.userData.z0 = c.rotation.z;
      c.rotation.z = c.userData.z0 + t * speed;
    }
    if (c.userData.blink !== undefined) c.visible = Math.sin(t * 2 + c.userData.blink * 1.7) > -0.3;
  }
}

/**
 * The gate: a portal ring with the other place showing inside. From space you see the Mars desert
 * under its orange sky; from Mars you see the dark of space with a few stars.
 */
export function marsGate(to: Place): THREE.Group {
  const g = cutPortal('horns');
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uMars: { value: to === 'mars' ? 1 : 0 } },
    vertexShader: `varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `uniform float uTime; uniform float uMars; varying vec2 vU;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main(){
        vec2 p = vU - 0.5;
        float r = length(p) * 2.0;
        vec3 col;
        if (uMars > 0.5) {
          float horizon = -0.05 + 0.03 * sin(p.x * 9.0 + uTime * 0.3);
          vec3 sky = mix(vec3(1.0, 0.55, 0.28), vec3(0.6, 0.28, 0.16), clamp(p.y * 2.2, 0.0, 1.0));
          vec3 sand = mix(vec3(0.75, 0.33, 0.16), vec3(0.45, 0.18, 0.09), clamp(-p.y * 2.5, 0.0, 1.0));
          col = p.y > horizon ? sky : sand;
          float moon = smoothstep(0.17, 0.15, length(p - vec2(0.12, 0.16)));
          col = mix(col, vec3(1.0, 0.42, 0.12), moon);
        } else {
          col = vec3(0.04, 0.03, 0.03);
          float s = step(0.996, hash(floor(vU * 90.0)));
          col += vec3(0.95, 0.9, 0.8) * s;
        }
        float edge = smoothstep(1.0, 0.82, r);
        float shimmer = 0.92 + 0.08 * sin(r * 20.0 - uTime * 3.0);
        gl_FragColor = vec4(col * shimmer, edge * 0.92);
      }`,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: false,
  });
  const view = new THREE.Mesh(new THREE.CircleGeometry(62, 48), mat);
  view.userData.window = to;
  g.add(view);
  const glow = glowSprite(to === 'mars' ? '#ff6a2a' : '#c8b8a8', 260, 0.35);
  g.add(glow);
  const clock = clockwork(70);
  g.add(clock);
  g.userData.gateTo = to;
  g.userData.tick = (t: number) => {
    mat.uniforms.uTime.value = t;
    turnClockwork(clock, t);
  };
  return g;
}

export interface MarsWorldView {
  group: THREE.Group;
  update(t: number, camera?: THREE.Camera): void;
  /** You come down to Mars at this moment: the three elephants walk out of the dust before you. */
  arrive(t: number): void;
  /** The colour of the haze where the camera looks, for the ships' own fog. */
  haze(camera: THREE.Camera, out: THREE.Color): void;
}

/** What of Mars is seen from only one of its two races, and what is seen from neither. */
export type MarsLot = 'rallyLand' | 'canyonLand' | 'wide';

/**
 * Everything below and around the fight over Mars. `apart` is handed the making of each lot that not
 * every race sees, to have it made when it is wanted, after the rest; left out, all is made here.
 */
export function marsWorld(apart?: (lot: MarsLot, make: () => THREE.Group) => void): MarsWorldView {
  const group = new THREE.Group();
  const devils = dustDevils();
  let into = group;
  // Each big piece in its turn, so the whole can be built a little at a time (slices.ts).
  const add = (make: () => THREE.Object3D) => {
    const to = into;
    later(() => to.add(make()));
  };
  const lot = (name: MarsLot, fill: () => void) => {
    const make = () => {
      const own = new THREE.Group();
      group.add(own);
      into = own;
      fill();
      into = group;
      return own;
    };
    if (apart) apart(name, make);
    else make();
  };
  /** The same for a piece planned from the floor, which stands at the ground's height. */
  const stand = (make: () => THREE.Object3D) =>
    add(() => {
      const o = make();
      o.position.y += MARS_GROUND;
      return o;
    });
  const wall = stormWall();
  const walkers = dustWalkers();
  add(marsSkyDome);
  const sand: THREE.Mesh[] = [];
  add(() => {
    sand.push(desert());
    return sand[0];
  });
  add(mesas);
  add(boulders);
  later(() => group.add(devils, wall, spindrift(), walkers));
  add(marsEggs);
  let eagles: ReturnType<typeof marsEagles> | null = null;
  add(() => {
    eagles = marsEagles([...DUNE_KETTLES, ...SKY_KETTLES]);
    return eagles.mesh;
  });
  // The radio-dish fields, twice the racing map's size, each field turned its own way.
  const spots = marsDishSpots();
  const metal = inAir(
    new THREE.MeshLambertMaterial({
      color: 0x9a8672,
      flatShading: true,
      side: THREE.DoubleSide,
    }),
  );
  const dishes = new THREE.InstancedMesh(dishGeometry(), metal, spots.length);
  dishes.userData.dishes = spots.length;
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const k = MARS_DISH.scale;
  const lamps: Lamp[] = [];
  let n = 0;
  MARS_FIELDS.forEach((f, fi) => {
    for (let i = 0; i < f.rows * f.cols; i++) {
      const s = spots[n];
      q.setFromEuler(new THREE.Euler(0, fi * 1.3 + 0.08 * Math.sin(n * 3.1), 0));
      m.compose(new THREE.Vector3(...s), q, new THREE.Vector3(k, k, k));
      dishes.setMatrixAt(n, m);
      if (n % 3 === 0)
        lamps.push({
          at: [s[0], s[1] + (MARS_DISH.hub + 2) * k, s[2]],
          colour: '#ff4a2a',
          size: 11,
          blink: 2.6,
        });
      n++;
    }
  });
  // The huge orange moon, low ahead of the fight.
  add(marsMoon);
  // The cliff city, the crater city and the mesa towns (lib/art/mars-towns.ts).
  add(() => marsTowns(MARS_GROUND).group);
  // The copper crystals and the fallen meteorite (lib/art/space-crystals.ts).
  let crystals: ReturnType<typeof marsCrystals> | null = null;
  add(() => {
    crystals = marsCrystals(MARS_GROUND);
    return crystals.group;
  });
  // The high railway that joins them all (lib/art/mars-rail.ts).
  let rail: ReturnType<typeof marsRail> | null = null;
  stand(() => {
    rail = marsRail();
    return rail.group;
  });
  let city: MarsCityView | null = null;
  let lone: ReturnType<typeof loneBuildings> | null = null;
  lot('rallyLand', () => {
    add(farTown);
    // Cactuses stand on the desert, or on the race's own ground where that lies over it.
    add(() => {
      const plainSand = readDesert(sand[0]);
      const floor = (x: number, z: number) => MARS_GROUND + (rallyFloor(x, z) || plainSand(x, z).y);
      return marsCacti(MARS_CACTI, { floor });
    });
    // The Rebel city: the works, the towers in the dust and the dome city (lib/art/mars-city.ts).
    add(() => {
      city = marsCity(MARS_GROUND);
      return city.group;
    });
    stand(sulfurLakes);
    // The magma: fields, rivers, spouts and wells (lib/art/mars-magma.ts).
    stand(magma);
    // Far off, but over its horizon: the fallen ring, the dishes, two motherships that landed long ago
    // and became towns, the great rocks, and three buildings alone in the empty land
    // (lib/art/lone-buildings.ts).
    stand(fallenRing);
    add(() => dishes);
    add(() => lampField(lamps));
    for (const plan of MARS_SHIPS) stand(() => landedShip(plan));
    add(() => formations(MARS_GROUND));
    add(() => {
      lone = loneBuildings(MARS_GROUND);
      return lone.group;
    });
  });
  // The deep mine, and the terraces where its liquid is harvested (lib/art/deep-mine.ts).
  const deep: { update(t: number): void }[] = [];
  lot('canyonLand', () => {
    for (const make of [deepMine, harvestTerraces])
      stand(() => {
        const d = make();
        deep.push(d);
        return d.group;
      });
  });
  lot('wide', () => {
    // The mounds the aliens build (docs/specs/drive-mounds.md).
    add(moundField);
    // The oasis, out past the dome city (lib/art/mars-oasis.ts), and the clay town by its shore
    // (lib/art/desert-town.ts).
    add(() => marsOasis(MARS_GROUND));
    add(() => desertTown(MARS_GROUND));
  });
  const look = new THREE.Vector3();
  return {
    group,
    update(t, camera) {
      const now = worldTime();
      stepAir(t, nightAt(now), greenAt(now));
      if (camera) crystals?.update(t, camera);
      PULSE.value = t;
      (devils.userData.tick as (t: number) => void)(t);
      (wall.userData.tick as (t: number) => void)(t);
      (walkers.userData.tick as (t: number) => void)(t);
      eagles?.update(t);
      city?.update(t);
      rail?.update(t, camera);
      lone?.update(t);
      for (const d of deep) d.update(t);
    },
    arrive(t) {
      (walkers.userData.meet as (t: number) => void)(t);
    },
    haze(camera, out) {
      skyToward(camera.getWorldDirection(look), camera.position, out);
    },
  };
}
