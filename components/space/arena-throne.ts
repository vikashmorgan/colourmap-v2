/**
 * Dalí's throne room as a place to fight (lib/art/duel-arenas.ts): the room is his own
 * (components/dali, docs/specs/drive-dali.md), unchanged, and he watches from his throne. You fight
 * on the still water before it, over the chequered floor, which shows both blades a second time.
 * The Force is a soft clock: it comes up out of the water under your rival, and time melts and stops.
 */

import * as THREE from 'three';
import { daliCloth } from '@/components/dali/cloth';
import { buildEmperor } from '@/components/dali/emperor';
import { buildRoom } from '@/components/dali/room';
import { daliSword } from '@/components/dali/sword';
import { buildThrone } from '@/components/dali/throne';
import { HOVER } from '@/components/dali/throne-scene';
import { ARENAS, FLOOR_R, FORCE } from '@/lib/art/duel-arenas';
import {
  type ArenaView,
  blows,
  FLOOR_GLSL,
  floorState,
  freeAll,
  heldFor,
  specks,
  V,
} from './arena-kit';

/** The share of the fur that shows in the water, where nobody can count the hairs. */
const MIRRORED = 0.12;
/** Great golden eggs far out over the water, so there is something to see every way you turn. */
const FAR_EGGS: [x: number, y: number, z: number, half: number][] = [
  [-46, 9, 34, 5],
  [-54, 4.5, 41, 1.6],
  [50, 12, 22, 6.5],
  [9, 8, 88, 5.5],
  [19, 4, 80, 1.9],
  [-4, 15, 96, 2.6],
];

/** What the water does under a fight: rings of light run out from a blow, and it knows the clock. */
function shine(state: ReturnType<typeof floorState>) {
  const { wind, land, over, r } = FORCE.throne;
  const mesh = new THREE.Mesh(
    new THREE.CircleGeometry(FLOOR_R + 1, 96).rotateX(-Math.PI / 2),
    new THREE.ShaderMaterial({
      uniforms: state,
      vertexShader:
        'varying vec2 vF; void main(){ vF = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying vec2 vF; ${FLOOR_GLSL}
        void main(){ float r = length(vF); float px = max(length(dFdx(vF)), length(dFdy(vF))) * 0.7;
          float s = struck(vF); float beat = floorBreath(r * 0.1);
          // Where the fight ends: one thin gold line lying in the water.
          vec3 c = vec3(1.0, 0.56, 0.20) * stroke(r - ${FLOOR_R.toFixed(1)}, 0.07, px) * (0.55 + 0.30 * beat + s);
          c += vec3(1.0, 0.50, 0.22) * 0.16 * s;
          if (uForce.z >= 0.0 && uForce.z < ${over.toFixed(2)}) {
            float d = length(vF - uForce.xy); float soon = clamp(uForce.z / ${wind.toFixed(2)}, 0.0, 1.0);
            float gone = smoothstep(${over.toFixed(2)}, ${land.toFixed(2)}, uForce.z);
            // Rings run in to where the clock will come up, and lie still when time does.
            float rings = pow(0.5 + 0.5 * cos((d + 5.0 * soon) * 5.0), 8.0) * exp(-abs(d - ${r.toFixed(1)}) * 0.55);
            c += vec3(1.0, 0.62, 0.28) * (0.45 * rings * soon + stroke(d - mix(5.0, ${r.toFixed(1)}, soon), 0.045, px) * soon * step(soon, 0.999)) * gone;
          }
          gl_FragColor = vec4(c, 1.0); }`,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }),
  );
  mesh.position.y = 0.008;
  mesh.name = 'floor';
  return mesh;
}

/** The soft clock: a gold rim that melts and runs, an ivory face, and hands that slow to a stop. */
function softClock() {
  const uUp = { value: 0 };
  const uTurn = { value: 0 };
  const uAge = { value: 0 };
  const { r } = FORCE.throne;
  const g = new THREE.RingGeometry(0.0001, r, 144, 40).rotateX(-Math.PI / 2);
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.45, side: THREE.DoubleSide });
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uUp, uTurn, uAge });
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uUp; uniform float uAge; varying vec2 vD;
        // Soft as cheese: it sags between its folds, and its rim hangs over and runs out in tongues.
        vec3 melted(vec2 p){
          float q = length(p) / ${r.toFixed(2)}; float a = atan(p.y, p.x); float hang = smoothstep(0.72, 1.0, q);
          float tongue = pow(0.5 + 0.5 * sin(a * 3.0 + 0.8), 3.0) * 0.8 + pow(0.5 + 0.5 * sin(a * 5.0 + 2.4), 4.0) * 0.5;
          float run = hang * tongue * min(uAge * 0.42, 1.0);
          float y = 0.30 + 0.07 * sin(a * 2.0 + uAge * 1.3) * q + 0.05 * sin(a * 3.0 - uAge) * q * q + 0.05 * (1.0 - q);
          y -= hang * hang * (0.24 + 0.2 * tongue);
          return vec3(p.x * (1.0 + 0.34 * run), y * uUp - 0.12 * (1.0 - uUp), p.y * (1.0 + 0.34 * run)); }`,
      )
      .replace(
        '#include <beginnormal_vertex>',
        `vec2 d0 = position.xz; vec3 m0 = melted(d0);
        vec3 objectNormal = normalize(cross(melted(d0 + vec2(0.0, 0.02)) - m0, melted(d0 + vec2(0.02, 0.0)) - m0));`,
      )
      .replace('#include <begin_vertex>', 'vec3 transformed = m0; vD = d0;');
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uTurn; uniform float uUp; varying vec2 vD;
        float hand(vec2 p, float a, float l, float w){ vec2 q = vec2(dot(p, vec2(sin(a), -cos(a))), dot(p, vec2(cos(a), sin(a))));
          float t = clamp(q.x / l, 0.0, 1.0); float px = fwidth(q.y) + 0.002;
          return smoothstep(w * (1.0 - 0.75 * t) + px, w * (1.0 - 0.75 * t) - px, abs(q.y)) * step(-0.22, q.x) * step(q.x, l); }`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float r = length(vD); float a = atan(vD.x, -vD.y); float px = fwidth(r) + 0.002;
        float rim = smoothstep(1.98 - px, 1.98 + px, r);
        vec3 face = vec3(0.34, 0.25, 0.155) * (1.0 - 0.32 * smoothstep(0.6, 2.0, r));
        // Twelve hours in strokes, three, six, nine and twelve in pairs; sixty fine marks outside them.
        float h = a / 6.2831853 * 12.0; float n = mod(floor(h + 0.5), 12.0); float off = (fract(h + 0.5) - 0.5) * 6.2831853 / 12.0 * r;
        float four = step(mod(n, 3.0), 0.5); float bar = abs(abs(off) - 0.055 * four);
        float ink = smoothstep(0.028 + px, 0.028 - px, bar) * smoothstep(1.32 - px, 1.32 + px, r) * smoothstep(1.72 + px, 1.72 - px, r);
        float f = a / 6.2831853 * 60.0; ink = max(ink, smoothstep(0.012 + px, 0.012 - px, abs((fract(f + 0.5) - 0.5) * 6.2831853 / 60.0 * r)) * step(1.80, r) * step(r, 1.88));
        ink = max(ink, max(hand(vD, uTurn, 1.55, 0.055), hand(vD, uTurn / 12.0 + 2.2, 1.05, 0.085))); ink = max(ink, smoothstep(0.13 + px, 0.13 - px, r));
        face = mix(face, vec3(0.035, 0.014, 0.012), ink);
        diffuseColor.rgb = mix(face, vec3(0.80, 0.42, 0.11), rim); diffuseColor.rgb *= 1.0 - 0.6 * smoothstep(0.05, 0.0, abs(r - 1.98));`,
      )
      .replace(
        '#include <metalnessmap_fragment>',
        '#include <metalnessmap_fragment>\nmetalnessFactor = 0.95 * rim; ',
      )
      .replace(
        '#include <roughnessmap_fragment>',
        '#include <roughnessmap_fragment>\nroughnessFactor = mix(0.5, 0.24, rim);',
      )
      .replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(1.0, 0.45, 0.12) * rim * 0.16 * uUp;',
      );
  };
  mat.customProgramCacheKey = () => 'soft-clock';
  const mesh = new THREE.Mesh(g, mat);
  mesh.frustumCulled = false;
  const light = new THREE.PointLight('#ffb060', 0, 12, 1.7);
  light.position.y = 1.3;
  const group = new THREE.Group();
  group.add(mesh, light);
  group.visible = false;
  return { group, uUp, uTurn, uAge, light };
}

/** How far the long hand has gone (radians): it races until time stops, then creeps to rest. */
export function clockTurn(age: number): number {
  const { wind } = FORCE.throne;
  const race = 15;
  if (age < wind) return race * Math.max(0, age);
  return race * wind + (race / 4) * (1 - Math.exp(-4 * (age - wind)));
}

export function throneArena(light = false): ArenaView {
  const group = new THREE.Group();
  const stage = new THREE.Group();
  stage.position.set(...ARENAS.throne.at);
  group.add(stage);

  const room = buildRoom(null, !light);
  const throne = buildThrone(null, !light);
  const emperor = buildEmperor(null, !light);
  emperor.group.scale.setScalar(1.32);
  emperor.group.position.set(0, -1.2, -0.06);
  const seat = new THREE.Group();
  const sword = daliSword(daliCloth(null));
  sword.scale.setScalar(1.25);
  sword.position.set(-1.45, 0.9, 0.5);
  sword.rotation.z = -0.12;
  seat.add(throne.group, emperor.group, sword);
  group.add(room.group, seat);
  const draw = room.floor.onBeforeRender;
  room.floor.onBeforeRender = (...args) => {
    emperor.thin(MIRRORED);
    draw.apply(room.floor, args);
    emperor.thin(1);
  };

  const gold = new THREE.MeshStandardMaterial({ color: '#d99a38', metalness: 1, roughness: 0.24 });
  const oval = new THREE.LatheGeometry(
    Array.from({ length: 33 }, (_, i) => {
      const a = (i / 32) * Math.PI;
      const wide = Math.sin(a) * 0.74 * (1 + 0.13 * Math.cos(a));
      return new THREE.Vector2(Math.max(0.0001, wide), -Math.cos(a));
    }),
    48,
  );
  const eggs = FAR_EGGS.map(([x, y, z, half], i) => {
    const o = new THREE.Mesh(oval, gold);
    o.scale.setScalar(half);
    o.position.set(x, y, z);
    o.rotation.set(0.12 * i, 0, 0.2 * Math.sin(i * 3));
    group.add(o);
    return o;
  });

  const state = floorState();
  const clock = softClock();
  // Warm light from over his throne on both fighters, and a rose one behind: the room's own dusk.
  const key = new THREE.SpotLight('#ffd2a0', 900, 60, 0.62, 0.8, 1.8);
  key.position.set(7, 17, 8);
  key.target.position.set(0, 1, 0);
  const dusk = new THREE.PointLight('#ff6a5a', 90, 40, 1.7);
  dusk.position.set(-9, 5, 11);
  const his = new THREE.SpotLight('#ffd9a8', 520, 40, 0.42, 0.6, 2);
  his.position.set(5, 11, 9);
  his.target = seat;
  const behind = new THREE.PointLight('#ff9a3a', 9, 9, 2);
  behind.position.set(0, 3.2, -1.6);
  seat.add(behind);
  stage.add(shine(state), clock.group, key, key.target, dusk);
  stage.add(specks(260, { r: 26, high: 12, colour: '#ffb080', rise: 0.05 }));
  group.add(his, new THREE.HemisphereLight('#8a627c', '#2a1420', 0.7));

  const beaten = blows(state);
  const { wind, land, over } = FORCE.throne;
  const eyes = V(0, 0, 0);
  return {
    id: 'throne',
    group,
    stage,
    step(t, hits) {
      beaten(t, hits);
      room.update(t);
      seat.position.y = HOVER + 0.06 * Math.sin(t * 0.9);
      seat.rotation.z = 0.012 * Math.sin(t * 0.7);
      eggs.forEach((o, i) => {
        o.position.y = FAR_EGGS[i][1] + 0.05 * FAR_EGGS[i][3] * Math.sin(t * 0.4 + i * 1.7);
        o.rotation.y = t * 0.06 + i;
      });
      // He follows the last blow with his eyes, slowly.
      const last = hits?.[hits.length - 1];
      if (last) eyes.x = Math.atan2(last.at[0], stage.position.z + last.at[1]);
      eyes.y += (eyes.x - eyes.y) * 0.03;
      emperor.update(
        t,
        [eyes.y, 0.14 + 0.02 * Math.sin(t * 0.5), 0.03 * Math.sin(t * 0.4)],
        t % 4.3 < 0.14 ? 1 : 0,
      );
    },
    force(at, age) {
      state.uForce.value.set(at[0], at[1], age);
      // Up out of the water just before it takes hold.
      const rise = wind * 0.45;
      const up =
        age < rise || age > over
          ? 0
          : heldFor(age - rise, wind - rise, land + 0.9 - rise, over - rise);
      clock.group.visible = up > 0;
      clock.group.position.set(at[0], 0, at[1]);
      clock.uUp.value = up;
      clock.uAge.value = Math.max(0, age - rise);
      clock.uTurn.value = clockTurn(age);
      clock.light.intensity = 26 * up;
    },
    dispose() {
      room.dispose();
      throne.dispose();
      emperor.dispose();
      freeAll(group);
    },
  };
}
