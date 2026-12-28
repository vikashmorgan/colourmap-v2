/**
 * The mound as a place for a blade fight (docs/specs/drive-mounds.md): the foot of it in the Mars
 * sand, the hollow inside, the plugs of earth that fall from the way on when a room is won, the buds
 * the masons raise, and the roof that comes down when a full Force calls it. Loaded only when chosen.
 */

import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Place } from '@/components/blade/place';
import { floorSkin, floorState, freeAll, shaftOfLight, specks } from '@/components/space/arena-kit';
import { PULSE } from '@/components/space/copper';
import { NOISE } from '@/components/space/hull-skin';
import { inAir, marsSkyDome, skyToward, stepAir } from '@/components/space/mars-air';
import { SAND, SAND_GLSL } from '@/components/space/mars-dunes';
import { desert, mesas } from '@/components/space/mars-land';
import { lightMars } from '@/components/space/mars-night';
import { MARS_FOG, MARS_SKY, MARS_SUNLIGHT } from '@/components/space/mars-props';
import { later } from '@/components/space/slices';
import type { Vec2 } from '@/lib/art/blade-duel';
import { MARS_LIGHT } from '@/lib/art/mars-light';
import { greenAt, nightAt } from '@/lib/art/mars-night';
import {
  CAVE_IN,
  deep,
  keepInMound,
  MOUND_FIELD,
  MOUND_HUNT,
  ROOMS,
  roomAt,
  TUNNEL_R,
  TUNNELS,
} from '@/lib/art/mound-hunt';
import { inside, outside, SHAFTS, type Vec3 } from '@/lib/art/mound-shape';
import { worldTime } from '@/lib/art/super-clock';
import { type AlienKind, buildAlien } from './alien';
import { DEEP, innerEarth, innerMound, outerEarth, outerMound, YOU } from './earth';
import { moundField } from './field';
import { growth, lampsInside } from './growth';

/** Turned so the low sun comes over your right shoulder onto the mound. */
export const MOUND_YAW = 1.1;

/** Sand trodden into paths by many feet, all of them leading in. */
const GROUND = `
  float far = length(vAirP - cameraPosition);
  float wide = cFbm(vec3(vF * 0.16, 2.0)); float mid = cFbm(vec3(vF * 0.7, 5.0)); float fine = cFbm(vec3(vF * 3.1, 8.0));
  vec3 sand = marsSand(vAirP.xz, far) * (0.82 + 0.34 * fine);
  // Each path wanders out from the way in like the finger of a river.
  float path = 0.0; vec2 q = vF - vec2(0.0, -12.0); float d = length(q); float w = atan(q.x, q.y);
  for (int i = 0; i < 5; i++) { float at = -1.15 + float(i) * 0.56 + 0.22 * sin(d * 0.17 + float(i) * 2.0) * smoothstep(0.0, 20.0, d);
    path = max(path, smoothstep(0.9 + 0.02 * d, 0.2, abs(w - at) * d - 0.35)); }
  path *= smoothstep(58.0, 22.0, d + 10.0 * mid);
  float dug = smoothstep(0.42, 0.7, wide + 0.3 * (mid - 0.5));
  vec3 trod = mix(vec3(0.21, 0.085, 0.042), vec3(0.33, 0.15, 0.076), mid) * (0.75 + 0.45 * fine);
  diffuseColor.rgb = mix(sand, trod, max(0.8 * path, 0.45 * dug * smoothstep(34.0, 14.0, r)));
  float s = struck(vF); diffuseColor.rgb *= 1.0 + 0.35 * min(s, 1.5);
  fHigh = 0.05 * mid + 0.02 * fine - 0.05 * path;
  if (uForce.z >= 0.0) { float e = length(vF - uForce.xy); fGlow += vec3(1.0, 0.42, 0.12) * 0.55 * smoothstep(${CAVE_IN.r.toFixed(1)}, ${(CAVE_IN.r - 0.5).toFixed(1)}, e) * smoothstep(${(CAVE_IN.r - 1.6).toFixed(1)}, ${CAVE_IN.r.toFixed(1)}, e) * smoothstep(${CAVE_IN.land.toFixed(2)}, 0.2, uForce.z); }`;

/** A ground that lies level where you fight and sinks away into the dunes. */
function groundShape(): THREE.BufferGeometry {
  const g = new THREE.RingGeometry(0.01, 150, 96, 40).rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const r = Math.hypot(p.getX(i), p.getZ(i));
    p.setY(i, -0.02 - 16 * THREE.MathUtils.smoothstep(r, 105, 150));
  }
  g.computeVertexNormals();
  return g;
}

/** A lump of daubed earth. */
function lump(): THREE.BufferGeometry {
  const g = mergeVertices(
    new THREE.IcosahedronGeometry(1, 3).deleteAttribute('uv').deleteAttribute('normal'),
  );
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const k = 1 + 0.16 * Math.sin(x * 3.1 + y * 2) * Math.sin(z * 3.7 + 1) + 0.07 * Math.sin(y * 9);
    p.setXYZ(i, x * k, y * k * 0.86, z * k);
  }
  g.computeVertexNormals();
  return g;
}

/** Loose damp earth, for plugs, buds and what falls from the roof. */
function clay(lit = false): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(0.3, 0.135, 0.066),
    roughness: 0.95,
    metalness: 0,
    envMapIntensity: 0.25,
    fog: false,
  });
  mat.onBeforeCompile = (s) => {
    s.uniforms.uPulse = PULSE;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vOwn;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>\nvOwn = position;
        #ifdef USE_INSTANCING
          vOwn += instanceMatrix[3].xyz;
        #endif`,
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nvarying vec3 vOwn; uniform float uPulse;${NOISE}`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float grit = cFbm(vOwn * 2.6); float fine = cNoise(vOwn * 9.0);
        diffuseColor.rgb *= 0.45 + 0.85 * grit + 0.2 * fine;
        ${lit ? 'float course = vOwn.y * 2.4 + 2.0 * cNoise(vOwn * 0.7); float seam = pow(abs(fract(course) - 0.5) * 2.0, 5.0); diffuseColor.rgb *= 1.0 - 0.3 * seam; grit += 0.5 * cNoise(vec3(vOwn.xz * 1.7, floor(course) * 3.1)) - 0.3 * seam;' : ''}`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        '#include <normal_fragment_maps>\nnormal = bumped(normal, -vViewPosition, 0.16 * grit + 0.03 * fine);',
      );
    // What is behind it shines through its cracks.
    if (lit)
      s.fragmentShader = s.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        float crack = abs(cNoise(vOwn * 0.9 + 0.9 * cNoise(vOwn * 1.9)) - 0.5);
        totalEmissiveRadiance += vec3(1.0, 0.27, 0.035) * (1.5 * smoothstep(0.022, 0.0, crack) + 0.12 * exp(-crack * 26.0)) * (0.7 + 0.3 * sin(uPulse * 2.2));`,
      );
  };
  mat.customProgramCacheKey = () => `mound-clay${lit}`;
  return mat;
}

/** Earth that fills the way on until its room is won; then it falls out of the way. */
function plug(i: number, geo: THREE.BufferGeometry, mat: THREE.Material, wall: THREE.Material) {
  const path = TUNNELS[i];
  const [a, b] = [path[0], path[1]];
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const way: Vec2 = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
  // In the open it stands in the doorway itself.
  const at: Vec2 = [a[0] + way[0] * 3.4, a[1] + way[1] * 3.4];
  const bits: { p: THREE.Vector3; s: number; v: THREE.Vector3; w: number }[] = [];
  for (let y = 0.3; y < 5.4; y += 0.62)
    for (let x = -3.4; x <= 3.41; x += 0.68) {
      const off = x + 0.34 * Math.sin(y * 31.7 + x * 5.3);
      if (Math.hypot(off, (y - 1.2) * 0.84) > TUNNEL_R + 1.6) continue;
      const k = Math.abs(Math.sin(x * 12.9 + y * 78.2) * 43758.5) % 1;
      const out = (k - 0.5) * 0.5;
      bits.push({
        p: new THREE.Vector3(
          at[0] - way[1] * off + way[0] * out,
          y,
          at[1] + way[0] * off + way[1] * out,
        ),
        s: 0.5 + 0.3 * k,
        v: new THREE.Vector3(-way[0] * (1 + 3 * k), 1.5 * k, -way[1] * (1 + 3 * k)),
        w: k,
      });
    }
  // Until then it is one wall of daubed earth, bulging a little, its edge deep in the tunnel's.
  const whole = new THREE.RingGeometry(0.001, 1, 56, 22);
  const p = whole.attributes.position;
  for (let k = 0; k < p.count; k++) {
    const r = Math.hypot(p.getX(k), p.getY(k));
    const x = p.getX(k) * (TUNNEL_R + (i ? 2.1 : 3.3));
    const y = 1.2 + (p.getY(k) * (TUNNEL_R + (i ? 2.1 : 2.7))) / 0.84;
    const bulge = 1.3 * (1 - r * r) - 0.6 * r ** 6;
    const rough = 0.14 * Math.sin(x * 1.9 + y) * Math.sin(y * 2.3 + i);
    const out = bulge + rough;
    p.setXYZ(k, at[0] - way[1] * x - way[0] * out, y, at[1] + way[0] * x - way[1] * out);
  }
  whole.computeVertexNormals();
  const skin = new THREE.Mesh(whole, wall);
  skin.name = 'plug';
  const mesh = new THREE.InstancedMesh(geo, mat, bits.length);
  mesh.frustumCulled = false;
  const o = new THREE.Object3D();
  let shown = -1;
  const draw = (t: number) => {
    if (t === shown) return;
    shown = t;
    skin.visible = t <= 0;
    mesh.visible = t > 0 && t < 2.2;
    bits.forEach((c, k) => {
      // The top goes first.
      const u = Math.max(0, t - (5.4 - c.p.y) * 0.05 - c.w * 0.18);
      o.position.copy(c.p).addScaledVector(c.v, Math.min(u, 0.7));
      const floor = c.s * 0.4 - Math.max(0, u - 0.9) * 0.9;
      o.position.y = u > 0 ? Math.max(floor, c.p.y + c.v.y * u - 9 * u * u) : c.p.y;
      o.rotation.set(c.w * 6 + u * 3, c.w * 9, c.w * 4 + u * 2);
      o.scale.setScalar(c.s);
      o.updateMatrix();
      mesh.setMatrixAt(k, o.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
  draw(0);
  return { mesh, skin, draw };
}

/** The roof coming down on somebody. */
function caveIn(geo: THREE.BufferGeometry, mat: THREE.Material) {
  const n = 34;
  const mesh = new THREE.InstancedMesh(geo, mat, n);
  mesh.frustumCulled = false;
  mesh.visible = false;
  const o = new THREE.Object3D();
  return {
    mesh,
    draw(at: Vec2, age: number) {
      mesh.visible = age >= 0 && age < CAVE_IN.over;
      if (!mesh.visible) return;
      for (let i = 0; i < n; i++) {
        const k = (i * 0.618034) % 1;
        const a = i * 2.399963;
        const r = CAVE_IN.r * 0.92 * Math.sqrt((i + 0.5) / n);
        const s = 0.28 + 0.6 * k * k;
        // All of it lands within the moment it is dangerous.
        const lands = CAVE_IN.wind + (CAVE_IN.land - CAVE_IN.wind) * k;
        const u = age - lands;
        const y =
          u < 0 ? 15 * -u + 14 * u * u : Math.max(0, 0.5 * Math.sin(Math.min(1, u * 4) * Math.PI));
        const gone = THREE.MathUtils.smoothstep(age, CAVE_IN.over - 0.7, CAVE_IN.over);
        const slide = 1 + Math.max(0, Math.min(0.4, u)) * 0.8;
        o.position.set(
          at[0] + Math.sin(a) * r * slide,
          s * 0.55 + y - gone * 1.4,
          at[1] + Math.cos(a) * r * slide,
        );
        o.rotation.set(k * 9 + Math.min(0, u) * 5, k * 5, k * 7 + Math.min(0, u) * 4);
        o.scale.setScalar(age < 0.08 ? 0.001 : s);
        o.updateMatrix();
        mesh.setMatrixAt(i, o.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}

/** A bud: a small spire going up a mouthful at a time, warm light in it once it is nearly done. */
function budShape(): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 26; i++) {
    const u = i / 26;
    const r = 0.95 * (0.24 + 0.76 * Math.exp(-u * 2.6)) * Math.sqrt(1 - u ** 4);
    pts.push(new THREE.Vector2(Math.max(0.001, r * (1 + 0.09 * Math.sin(u * 40))), u * 2.5));
  }
  const g = new THREE.LatheGeometry(pts, 28);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getX(i), p.getZ(i));
    const k = 0.86 + 0.24 * Math.abs(Math.sin(a * 3 + p.getY(i) * 0.5));
    p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k);
  }
  g.computeVertexNormals();
  return g;
}

/** `light`: a coarser skin, for a phone. */
export function moundPlace(light: boolean): Place {
  const group = new THREE.Group();
  const stage = new THREE.Group();
  stage.position.set(MOUND_FIELD.x, MOUND_FIELD.y + 0.1, MOUND_FIELD.z);
  stage.rotation.y = MOUND_YAW;
  const open = new THREE.Group();
  const hollow = new THREE.Group();
  group.add(stage, open);
  stage.add(hollow);

  const local = new THREE.Vector3(...MARS_LIGHT).applyAxisAngle(
    new THREE.Vector3(0, 1, 0),
    -MOUND_YAW,
  );
  const sun: Vec3 = [local.x, local.y, local.z];

  // Outside: the mound itself, others behind it, the desert.
  const outer = new THREE.Group();
  stage.add(outer);
  // The slow shapes each wait their turn (slices.ts).
  const shaped = (into: THREE.Group, skin: THREE.Material, shape: () => THREE.BufferGeometry) => {
    const mesh = new THREE.Mesh(new THREE.BufferGeometry(), skin);
    into.add(mesh);
    later(() => {
      mesh.geometry = shape();
    });
  };
  shaped(outer, outerEarth(), () => outerMound(sun, light ? 1.4 : 1.1));
  const state = floorState();
  const ground = new THREE.Mesh(
    groundShape(),
    inAir(floorSkin('mounds', state, GROUND, SAND_GLSL), {
      key: 'mounds',
      ownSand: true,
      flat: true,
      uniforms: { uDunes: SAND.uDunes },
    }),
  );
  ground.receiveShadow = true;
  outer.add(ground);
  open.add(marsSkyDome());
  for (const far of [desert, mesas, () => moundField(false)]) later(() => open.add(far()));

  // Inside.
  const earth = innerEarth();
  shaped(hollow, earth, () => innerMound(lampsInside(), light ? 0.78 : 0.6));
  const life = growth();
  hollow.add(life.group);
  for (const s of SHAFTS)
    hollow.add(
      shaftOfLight(
        new THREE.Vector3(s.at[0] + 1.2, s.top, s.at[1] - 1),
        new THREE.Vector3(s.at[0], 0, s.at[1]),
        s.r * 0.7,
        s.r * 1.5,
        '#ffbe78',
        0.17,
      ),
    );
  ROOMS.forEach((room, i) => {
    if (!i) return;
    const dust = specks(light ? 90 : 170, {
      r: room.r + 1,
      high: Math.min(11, room.high),
      rise: 0.07,
    });
    dust.position.set(room.at[0], 0, room.at[1]);
    hollow.add(dust);
  });
  const bit = lump();
  const mud = clay();
  const wall = clay(true);
  wall.side = THREE.DoubleSide;
  const plugs = TUNNELS.map((_, i) => plug(i, bit, mud, wall));
  const roof = caveIn(bit, mud);
  hollow.add(...plugs.flatMap((p) => [p.mesh, p.skin]));
  stage.add(roof.mesh);

  // The buds.
  const budG = budShape();
  const buds = Array.from({ length: 3 }, () => {
    const mat = clay();
    mat.emissive.set('#ff7a24');
    mat.emissiveIntensity = 0;
    const m = new THREE.Mesh(budG, mat);
    m.name = 'bud';
    m.visible = false;
    stage.add(m);
    return { m, mat, at: new THREE.Vector2(), grown: 0, fall: 0, id: -1 };
  });

  const L = MARS_SUNLIGHT;
  const day = new THREE.DirectionalLight(L.sun, L.power);
  day.position.set(...MARS_LIGHT).multiplyScalar(100);
  const sky = new THREE.HemisphereLight(L.sky, L.sand, L.fill);
  // What the room you are in throws on you.
  const lamp = new THREE.PointLight('#ffa55c', 0, 34, 1.1);
  group.add(day, day.target, sky);
  stage.add(lamp);
  const skyIn = new THREE.Color('#a8623a');
  const sandIn = new THREE.Color('#4a2110');

  const fog = new THREE.FogExp2(MARS_SKY, MARS_FOG);
  const look = new THREE.Vector3();
  const eye = new THREE.Vector3();
  const opened = TUNNELS.map(() => 0);
  let into = 0;
  let you: Vec2 = [0, 7];

  return {
    group,
    stage,
    sunlit: true,
    far: 9000,
    power: CAVE_IN,
    floor: true,
    background: new THREE.Color(MARS_SKY),
    fog,
    quest: MOUND_HUNT,
    beasts: {
      cast: [
        ['mason', 5],
        ['warden', 2],
        ['queen', 1],
      ],
      build: (kind, env, n) => buildAlien(kind as AlienKind, env, n),
    },
    follow(d, dt) {
      you = d.you.pos;
      const open_ = d.wait >= 0 ? d.stage + 1 : d.stage;
      plugs.forEach((p, i) => {
        opened[i] = i < open_ ? opened[i] + dt : 0;
        p.draw(opened[i]);
      });
      for (const b of d.buds) {
        const slot = buds.find((s) => s.id === b.id) ?? buds.find((s) => s.id < 0);
        if (!slot) continue;
        slot.id = b.id;
        slot.at.set(...b.pos);
        slot.grown = b.grown;
        slot.fall = 0;
      }
      for (const s of buds) {
        if (s.id < 0) continue;
        if (!d.buds.some((b) => b.id === s.id)) s.fall += dt * 2.6;
        if (s.fall >= 1) s.id = -1;
        s.m.visible = s.id >= 0;
        const g = Math.max(0.06, s.grown);
        s.m.position.set(s.at.x, -s.fall * 1.2, s.at.y);
        s.m.scale.set(
          0.5 + 0.5 * g + s.fall * 0.5,
          g * (1 - s.fall * 0.7),
          0.5 + 0.5 * g + s.fall * 0.5,
        );
        s.mat.emissiveIntensity =
          Math.max(0, s.grown - 0.45) * (0.8 + 0.4 * Math.sin(PULSE.value * 14));
      }
    },
    eye(pos) {
      if (!roomAt(you)) {
        // Out in the open: never into the mound's foot.
        const [x, z] = keepInMound([pos.x, pos.z], 0, 7);
        return pos.set(x, pos.y, Math.max(z, -10.5));
      }
      // As far back from you as the hollow lets it see you.
      const from = look.set(you[0], 1.9, you[1]);
      let clear = 1;
      for (let i = 1; i <= 14; i++) {
        eye.lerpVectors(from, pos, i / 14);
        if (inside(eye.x, eye.y, eye.z) < -0.45 || outside(eye.x, eye.y, eye.z) > 0.6) continue;
        clear = Math.max(0.3, (i - 1) / 14);
        break;
      }
      return pos.lerpVectors(from, eye.copy(pos), clear);
    },
    step(t, dt, hits, camera) {
      const now = worldTime();
      stepAir(t, nightAt(now), greenAt(now));
      PULSE.value = t;
      life.time.value = t;
      into += (deep(you) - into) * Math.min(1, dt * 3);
      DEEP.value = into;
      lightMars(null, day, sky);
      day.intensity *= 1 - into;
      sky.color.lerp(skyIn, into);
      sky.groundColor.lerp(sandIn, into);
      sky.intensity += (0.24 - sky.intensity) * into;
      const room = ROOMS[Math.max(1, roomAt(you))];
      lamp.position.lerp(
        look.set(room.at[0], Math.min(6.5, room.high * 0.6), room.at[1]),
        Math.min(1, dt * 2.5),
      );
      lamp.intensity = 5 * into;
      state.uHits.value.forEach((h) => {
        h.z += dt;
      });
      for (const { at, power } of hits) {
        const oldest = state.uHits.value.reduce((a, b) => (b.z > a.z ? b : a));
        oldest.set(at[0], at[1], 0, power);
      }
      // Daylight and the desert are gone past the first bend; from far out the hollow is only a door.
      const outsideSeen = roomAt(you) < 2 && into < 0.97;
      open.visible = outsideSeen;
      outer.visible = outsideSeen;
      if (camera)
        skyToward(camera.getWorldDirection(look), camera.getWorldPosition(eye), fog.color);
    },
    force(at, age) {
      roof.draw(at, age);
      state.uForce.value.set(at[0], at[1], age < CAVE_IN.over ? age : -1);
    },
    near(away) {
      YOU.value = away;
    },
    dispose() {
      freeAll(group);
    },
  };
}
