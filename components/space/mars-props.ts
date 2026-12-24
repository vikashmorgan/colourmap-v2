/**
 * The fight over Mars (docs/specs/drive-space.md, asked 2026-12-20: "a portal to Mars and another
 * space fight above Mars landscape … with those satellite fields on Mars"): the gate between the
 * two places, and the Mars below: the desert floor, mesas on the horizon, the radio-dish fields,
 * two Rebel carriers landed in the sand and the huge orange moon. The rules are lib/art/space.ts.
 */

import * as THREE from 'three';
import { dishGeometry } from '@/components/drive/rebel-world-view';
import { glowSprite } from '@/components/drive/vehicles';
import { MARS_SHIPS } from '@/lib/art/mars-ships';
import { MARS_DISH, MARS_FIELDS, MARS_GROUND, marsDishSpots, type Place } from '@/lib/art/space';
import { PULSE } from './copper';
import { marsCrystals } from './crystal-land';
import { deepMine } from './deep-mine';
import { desertTown, farTown } from './desert-town';
import { fallenRing } from './fallen-ring';
import { formations } from './formations';
import { harvestTerraces } from './harvest-terraces';
import { HULL, hullSkin } from './hull-skin';
import { landedShip } from './landed-ship';
import { magma } from './magma';
import { inAir, marsSkyDome, skyToward, stepAir } from './mars-air';
import { marsCity } from './mars-city';
import { boulders, desert, marsMoon, mesas } from './mars-land';
import { dustDevils, type Lamp, lampField } from './mars-life';
import { marsRail } from './mars-rail';
import { marsTowns } from './mars-towns';
import { spindrift, stormWall } from './mars-weather';
import { marsOasis } from './oasis';
import { cutPortal } from './rings';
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
  /** The colour of the haze where the camera looks, for the ships' own fog. */
  haze(camera: THREE.Camera, out: THREE.Color): void;
}

/** Everything below and around the fight over Mars. */
export function marsWorld(): MarsWorldView {
  const group = new THREE.Group();
  const devils = dustDevils();
  group.add(marsSkyDome(), desert(), mesas(), boulders(), farTown(), devils);
  const wall = stormWall();
  group.add(wall, spindrift());
  const ring = fallenRing();
  ring.position.y += MARS_GROUND;
  group.add(ring);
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
  group.add(dishes, lampField(lamps));
  // Two motherships that landed long ago and became towns.
  for (const plan of MARS_SHIPS) {
    const ship = landedShip(plan);
    ship.position.y = MARS_GROUND;
    group.add(ship);
  }
  // The huge orange moon, low ahead of the fight.
  const moon = marsMoon();
  moon.position.set(-2600, 1300, 7600);
  group.add(moon);
  // The Rebel city: the works, the towers in the dust and the dome city (lib/art/mars-city.ts).
  const city = marsCity(MARS_GROUND);
  group.add(city.group);
  // The cliff city, the crater city and the mesa towns (lib/art/mars-towns.ts).
  group.add(marsTowns(MARS_GROUND).group);
  group.add(formations(MARS_GROUND));
  // The copper crystals and the fallen meteorite (lib/art/space-crystals.ts).
  const crystals = marsCrystals(MARS_GROUND);
  group.add(crystals.group);
  const lakes = sulfurLakes();
  lakes.position.y = MARS_GROUND;
  group.add(lakes);
  // The magma: fields, rivers, spouts and wells (lib/art/mars-magma.ts).
  const fire = magma();
  fire.position.y = MARS_GROUND;
  group.add(fire);
  // The deep mine, and the terraces where its liquid is harvested (lib/art/deep-mine.ts).
  const deep = [deepMine(), harvestTerraces()];
  for (const d of deep) {
    d.group.position.y = MARS_GROUND;
    group.add(d.group);
  }
  // The oasis, out past the dome city (lib/art/mars-oasis.ts).
  group.add(marsOasis(MARS_GROUND));
  // The high railway that joins them all (lib/art/mars-rail.ts).
  const rail = marsRail();
  rail.group.position.y = MARS_GROUND;
  group.add(rail.group);
  // The clay town by its shore (lib/art/desert-town.ts).
  group.add(desertTown(MARS_GROUND));
  const look = new THREE.Vector3();
  return {
    group,
    update(t, camera) {
      stepAir(t);
      if (camera) crystals.update(t, camera);
      PULSE.value = t;
      (devils.userData.tick as (t: number) => void)(t);
      (wall.userData.tick as (t: number) => void)(t);
      city.update(t);
      rail.update(t, camera);
      for (const d of deep) d.update(t);
    },
    haze(camera, out) {
      skyToward(camera.getWorldDirection(look), camera.position, out);
    },
  };
}

export interface TunnelView {
  group: THREE.Group;
  /** t: seconds; fade: 0 (gone) to 1 (fills the view). */
  update(t: number, fade: number): void;
}

/** How long the ride through the tunnel lasts, and when (in it) the other place is swapped in. */
/**
 * The ride: long and calm enough to feel deep inside it (asked 2026-12-21: "like going through
 * some kind of an ocean … at speed … it doesn't have to be too fast").
 */
export const TUNNEL_TIME = 3.2;
export const TUNNEL_SWAP = 0.6;
const TUNNEL_IN = 0.5;
const TUNNEL_OUT = 0.7;

/**
 * The warp tunnel to Mars and back (his picture, 2026-12-21: "these kind of like tunnels with that
 * distant like halo ring into it … it should be orange"): you rush down a tube of torn orange
 * light toward a glowing halo ring round a dark centre far ahead. Held in front of the camera,
 * drawn over everything while it shows.
 */
export function warpTunnel(): TunnelView {
  const group = new THREE.Group();
  const L = 900;
  const wallMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uFade: { value: 0 } },
    vertexShader: `varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    // His vortex picture, in his amber: layer on layer of torn shelves, lit on their edges, turning
    // slowly as they stream past, darker toward the ring far ahead.
    fragmentShader: `uniform float uTime; uniform float uFade; varying vec2 vU;
      // Noise that wraps round the tube (period P in x), so no seam and no spokes.
      const float P = 8.0;
      float hash(vec2 p){ p.x = mod(p.x, P); return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      float noise(vec2 p){ vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0)), f.x), f.y); }
      void main(){
        float d = 1.0 - vU.y;
        float a = vU.x * P + d * 1.5 + uTime * 0.08;
        float z = d * 6.0 - uTime * 0.7;
        float f = noise(vec2(a, z)) * 0.6 + noise(vec2(a * 2.0, z * 2.0) + 3.1) * 0.3 + noise(vec2(a * 4.0, z * 4.0) + 7.3) * 0.1;
        // Ring on ring of torn shelves streaming toward you, each lit on its leading edge.
        // Spaced by the log of depth, so the rings sit evenly on screen from the rim to the ring.
        float shelf = fract(log(1.0 + d * 60.0) * 4.2 - uTime * 0.45 + f * 0.8);
        float fine = fract(log(1.0 + d * 60.0) * 11.0 - uTime * 0.6 + f * 1.6);
        float edge = pow(1.0 - shelf, 9.0) + 0.35 * pow(1.0 - shelf, 3.0) + 0.18 * pow(1.0 - fine, 6.0);
        vec3 deep = vec3(0.10, 0.035, 0.01);
        vec3 body = vec3(0.85, 0.45, 0.12);
        vec3 rim = vec3(0.95, 0.67, 0.23);
        vec3 col = mix(deep, body * 0.6, 0.25 + 0.5 * f);
        col = mix(col, rim * 1.4, clamp(edge * (0.35 + 0.65 * f), 0.0, 1.0));
        col *= mix(1.0, 0.3, smoothstep(0.6, 1.0, d));
        gl_FragColor = vec4(col, uFade);
      }`,
    side: THREE.BackSide,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    fog: false,
  });
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(40, 14, L, 48, 1, true), wallMat);
  // Its wide mouth round you, narrowing far ahead (-z).
  wall.rotation.x = Math.PI / 2;
  wall.position.z = -L / 2 + 20;
  wall.renderOrder = 1000;
  group.add(wall);
  const coreMat = new THREE.MeshBasicMaterial({
    color: 0x0b0704,
    transparent: true,
    depthTest: false,
    fog: false,
  });
  const core = new THREE.Mesh(new THREE.CircleGeometry(14.5, 40), coreMat);
  core.position.z = -L + 30;
  core.renderOrder = 1001;
  group.add(core);
  const haloMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#f2ac3a').multiplyScalar(2.2),
    transparent: true,
    depthTest: false,
    toneMapped: false,
    fog: false,
  });
  const halo = new THREE.Mesh(new THREE.TorusGeometry(15, 1.4, 8, 64), haloMat);
  halo.position.z = -L + 29;
  halo.renderOrder = 1002;
  halo.userData.halo = true;
  group.add(halo);
  const glow = glowSprite('#d9741f', 90, 0.8);
  const glowMat = glow.material as THREE.SpriteMaterial;
  glowMat.depthTest = false;
  glowMat.fog = false;
  glow.position.z = -L + 32;
  glow.renderOrder = 1003;
  group.add(glow);
  group.visible = false;
  group.userData.tunnel = true;
  return {
    group,
    update(t, fade) {
      group.visible = fade > 0.001;
      wallMat.uniforms.uTime.value = t;
      wallMat.uniforms.uFade.value = fade;
      coreMat.opacity = fade;
      haloMat.opacity = fade;
      glowMat.opacity = 0.8 * fade;
      halo.scale.setScalar(1 + 0.06 * Math.sin(t * 6));
    },
  };
}

/** The tunnel's cover over the view at a moment of the ride: in fast, held, out gently. */
export function tunnelFade(u: number): number {
  if (u <= 0 || u >= TUNNEL_TIME) return 0;
  if (u < TUNNEL_IN) return u / TUNNEL_IN;
  if (u < TUNNEL_TIME - TUNNEL_OUT) return 1;
  return (TUNNEL_TIME - u) / TUNNEL_OUT;
}
