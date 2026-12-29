/**
 * The fire of the racers of Mars (docs/specs/drive-race-start.md, "The go"): a tail of burning gas
 * behind each engine for the whole race, the explosion that throws them off the grid, and the columns of
 * fire along both sides at the go. When and how strong: lib/art/space-race-launch.ts. The gas is the one
 * of the fires by the track (rally-fire.ts), so all fire of a race is of one kind.
 */

import * as THREE from 'three';
import { MARS_LIGHT } from '@/lib/art/mars-light';
import type { RaceTrack } from '@/lib/art/race-track';
import { MARS_GROUND } from '@/lib/art/space';
import { bangAt, columnsAt, columnsOn } from '@/lib/art/space-race-launch';
import type { Rally } from '@/lib/art/space-rally';
import { copperSkin, Forge } from './copper';
import { AIR, AIR_GLSL } from './mars-air';
import { chance } from './mars-land';
import { lightsView } from './race-lights';
import { BURNS, blasts, fireMouth, PUFF_GLSL, squares } from './rally-fire';

/** Where the fire leaves a racer, in its own space (it looks along +z). */
export interface Plume {
  group: THREE.Object3D;
  at: THREE.Vector3;
  /** Half the way between its two mouths, 0 for one; and how big its fire is, 1 for a bike. */
  spread: number;
  size: number;
}

/** Racers at most, and the cards of each: balls of gas in the tail, in the explosion, its sparks and
 * its smoke; beside them the glow at the mouth and the light on the sand. */
const RACERS_MAX = 6;
export const CARDS = {
  desk: { tail: 22, bang: 34, sparks: 22, smoke: 12 },
  phone: { tail: 12, bang: 16, sparks: 8, smoke: 6 },
};

export interface LaunchView {
  group: THREE.Group;
  /** What goes off this step, for the sound and the shake. */
  heard: 'count' | 'go' | null;
  /** `burning` tells for each racer where its fire leaves it and how hard it burns, 0 to 1. */
  update(rally: Rally | null, t: number, burning: { plume: Plume | null; heat: number }[]): void;
}

function gas(phone: boolean) {
  const c = phone ? CARDS.phone : CARDS.desk;
  // Kinds: 0 the light on the sand, 1 the glow at the mouth, 2 the tail, 3 the explosion, 4 a spark, 5 smoke.
  const cards = [1, 1, c.tail, c.bang, c.sparks, c.smoke].flatMap((many, kind) =>
    Array.from({ length: many }, (_, i) => [kind, (i + 0.5) / many]),
  );
  // Smoke first, so the fire is drawn over it.
  cards.sort((a, b) => (b[0] === 5 ? 1 : 0) - (a[0] === 5 ? 1 : 0));
  const r = chance(4021);
  const look = Array.from({ length: RACERS_MAX }, (_, i) =>
    cards.map(([kind, phase]) => [i, kind, phase, r()]),
  ).flat();
  const g = squares(look.length);
  g.setAttribute('aLook', new THREE.InstancedBufferAttribute(new Float32Array(look.flat()), 4));
  const four = () => Array.from({ length: RACERS_MAX }, () => new THREE.Vector4());
  const uniforms = {
    ...AIR,
    uT: { value: 0 },
    uSince: { value: -1 },
    /** The mouth and the spread; the way the fire blows and its size; where it stood at the go and its
     * size; how hard it burns, and which way it stood. */
    uAt: { value: four() },
    uBack: { value: four() },
    uFrom: { value: four() },
    uHow: { value: four() },
  };
  const mesh = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      uniforms,
      vertexShader: `attribute vec4 aLook; uniform float uT; uniform float uSince;
        uniform vec4 uAt[${RACERS_MAX}]; uniform vec4 uBack[${RACERS_MAX}]; uniform vec4 uFrom[${RACERS_MAX}]; uniform vec4 uHow[${RACERS_MAX}];
        varying vec2 vU; varying float vKind; varying float vSeed; varying float vK; varying float vA; varying vec3 vW;
        void main(){
          int i = int(aLook.x + 0.5); vKind = aLook.y; float phase = aLook.z; float seed = aLook.w; vSeed = seed; vU = uv - 0.5;
          vec4 at = uAt[i]; vec4 back = uBack[i]; vec4 from = uFrom[i]; float heat = uHow[i].x; float size = back.w;
          vec3 side = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
          vec3 up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
          vec2 a = vec2(cos(seed * 211.0), sin(seed * 211.0)) * sqrt(fract(seed * 37.0));
          float s = fract(seed * 91.0) < 0.5 ? -1.0 : 1.0;
          vec3 across = normalize(vec3(back.z, 0.0, -back.x) + 1e-5);
          vec3 gone = vec3(uHow[i].z, 0.0, uHow[i].w); vec3 beside = vec3(gone.z, 0.0, -gone.x);
          vec3 w = at.xyz; vec3 p; float k = 0.0; float big = 0.0; float near = 1.0; vA = 0.0;
          float since = uSince;
          if (vKind < 0.5) {
            // The sand lights up under the explosion.
            float hot = since < 0.0 ? 0.0 : smoothstep(0.0, 0.08, since) * exp(-2.2 * since);
            vA = 0.85 * hot; w = from.xyz + vec3(position.x, 0.0, position.y) * 24.0 * from.w * step(0.004, hot);
          } else if (vKind < 1.5) {
            vA = 0.55 * min(1.0, heat) * uHow[i].y; big = size * (1.6 + 3.2 * heat);
            w = at.xyz + back.xyz * 0.3 * size + (side * position.x + up * position.y) * big * step(0.004, vA);
          } else if (vKind < 2.5) {
            k = fract(uT * (3.1 + 0.8 * seed) + phase);
            float far = size * (0.7 + 6.6 * heat) * pow(k, 0.85);
            p = at.xyz + across * at.w * s + back.xyz * far + (across * a.x + vec3(0.0, a.y, 0.0)) * size * (0.05 + 0.42 * k) + vec3(0.0, 0.5 * k * k * size, 0.0);
            big = size * (0.42 + 1.25 * k) * (0.45 + 0.75 * heat);
            vA = uHow[i].y * smoothstep(0.0, 0.05, k) * (1.0 - k) * smoothstep(0.02, 0.45, heat) * 0.8;
            near = smoothstep(1.0, 3.5, length(cameraPosition - p));
          } else if (since >= 0.0) {
            float strong = from.w;
            // Out behind and to both sides, like a wave: whoever looks from behind sees between them.
            float turn = s * (0.35 + 1.15 * fract(seed * 53.0));
            vec3 way = gone * -cos(turn) + beside * sin(turn);
            if (vKind < 3.5) {
              float t = since - phase * 0.38; k = t / (0.55 + 0.55 * seed);
              float out1 = 1.0 - pow(1.0 - clamp(k, 0.0, 1.0), 2.6);
              p = from.xyz + way * strong * (1.2 + 11.0 * fract(seed * 17.0)) * out1 + vec3(0.0, strong * (0.7 + 6.5 * fract(seed * 31.0) * out1 * out1), 0.0);
              big = strong * (1.5 + 5.2 * clamp(k, 0.0, 1.0)); vA = smoothstep(0.0, 0.07, k) * pow(max(1.0 - k, 0.0), 0.9);
              near = smoothstep(4.0, 11.0, length(cameraPosition - p));
            } else if (vKind < 4.5) {
              float t = since - phase * 0.3; k = t / (0.7 + 0.9 * seed); float f = max(t, 0.0);
              vec3 v = (way * (10.0 + 20.0 * fract(seed * 71.0)) + vec3(0.0, 6.0 + 13.0 * fract(seed * 29.0), 0.0)) * strong;
              p = from.xyz + vec3(0.0, 0.6, 0.0) + v * f - vec3(0.0, 8.0 * f * f, 0.0); v.y -= 16.0 * f;
              vec3 eye = cameraPosition - p; float thin = max(0.09, length(eye) * 0.0014);
              vA = step(0.0, t) * max(1.0 - k, 0.0) * step(from.y, p.y);
              w = p + (normalize(cross(v, eye)) * position.x * thin * 2.0 + v * position.y * 0.06) * step(0.004, vA);
            } else {
              float t = since - 0.25 - phase * 0.6; k = t / (1.7 + 0.8 * seed);
              float out1 = 1.0 - pow(1.0 - clamp(k, 0.0, 1.0), 2.2);
              p = from.xyz + way * strong * (3.0 + 13.0 * fract(seed * 17.0)) * out1 + vec3(0.0, strong * (1.0 + 8.0 * k), 0.0);
              big = strong * (3.0 + 8.0 * clamp(k, 0.0, 1.0)); vA = smoothstep(0.0, 0.2, k) * max(1.0 - k, 0.0) * 0.5;
              near = smoothstep(7.0, 18.0, length(cameraPosition - p));
            }
          }
          if (vKind > 0.5 && (k < 0.0 || k >= 1.0)) vA = 0.0;
          vA *= near;
          if (vKind > 1.5 && (vKind < 3.5 || vKind > 4.5) && vA > 0.004) w = p + (side * position.x + up * position.y) * big;
          vK = clamp(k, 0.0, 1.0); vW = w; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
          // The light lies on the sand, over its small rises.
          if (vKind < 0.5) gl_Position.z -= 0.0025 * gl_Position.w;
          if (vA < 0.004) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
        }`,
      fragmentShader: `varying vec2 vU; varying float vKind; varying float vSeed; varying float vK; varying float vA; varying vec3 vW;
        uniform float uT; ${AIR_GLSL}
        ${PUFF_GLSL}
        void main(){
          float clear = 1.0 - 0.6 * marsHaze(vW);
          if (vKind < 1.5) {
            float d = max(0.0, 1.0 - length(vU) * 2.0);
            gl_FragColor = vec4(vec3(1.0, 0.42, 0.10) * d * d * vA * clear, 0.0);
          } else if (vKind < 3.5) {
            gl_FragColor = burning(vK, puff(vU, vK, vSeed, uT) * vA) * clear;
          } else if (vKind < 4.5) {
            float a = smoothstep(0.5, 0.0, abs(vU.x)) * smoothstep(0.5, 0.2, abs(vU.y)) * vA;
            gl_FragColor = vec4(mix(vec3(2.4, 1.7, 0.7), vec3(1.8, 0.5, 0.08), vK) * a, a * 0.5) * clear;
          } else {
            float a = puff(vU, 0.5 + 0.5 * vK, vSeed, uT * 0.3) * vA;
            vec3 dark = mix(vec3(0.62, 0.22, 0.07), vec3(0.20, 0.12, 0.09), smoothstep(0.0, 0.35, vK));
            gl_FragColor = vec4(marsAir(marsLit(dark * (0.8 + 0.5 * vU.y)), vW) * a, a);
          }
        }`,
      ...BURNS,
    }),
  );
  mesh.name = 'racers fire';
  mesh.frustumCulled = false;
  mesh.renderOrder = 8;
  return { mesh, uniforms };
}

export function launchView(track: RaceTrack, phone = false): LaunchView {
  const group = new THREE.Group();
  group.name = 'launch';
  const line = track.gates[0];
  const mouths = columnsAt(track.id).map(({ along, left }) => {
    const c = track.at(line.s + along);
    const [x, z] = [c.x + Math.cos(c.yaw) * left, c.z - Math.sin(c.yaw) * left];
    return { x, y: track.floor(x, z), z, yaw: c.yaw };
  });
  const clock = { value: 0 };
  const columns = blasts(clock, phone, mouths);
  const f = new Forge();
  for (const m of mouths) f.at(m.x, m.y, m.z, m.yaw, () => fireMouth(f));
  const sides = new THREE.Group();
  sides.position.y = MARS_GROUND;
  sides.add(columns.mesh, f.finish(new THREE.Vector3(...MARS_LIGHT), [], [], copperSkin()));
  const { mesh, uniforms: u } = gas(phone);
  const lights = lightsView(track, phone);
  group.add(sides, mesh, lights.group);

  const turn = new THREE.Quaternion();
  const way = new THREE.Vector3();
  let count = 0;
  let race: Rally | null = null;
  const view: LaunchView = {
    group,
    heard: null,
    update(rally, t, burning) {
      clock.value = u.uT.value = t;
      view.heard = null;
      mesh.visible = !!rally;
      lights.update(rally, t);
      if (!rally) {
        race = null;
        return;
      }
      if (rally !== race) {
        race = rally;
        // The number that stands there while the drone still films has been called by nobody yet.
        count = rally.phase === 'grid' ? Math.ceil(rally.count) + 1 : 0;
      }
      const now = rally.phase === 'grid' ? Math.ceil(rally.count) : 0;
      if (now < count) {
        // A number is called once the clock runs.
        const waits = rally.phase === 'grid' && now === rally.count;
        if (!waits) {
          for (const { column, after, strong } of columnsOn(now))
            columns.set(column, t + after, strong);
          lights.call(now, t);
          view.heard = now ? 'count' : 'go';
          count = now;
        }
      }
      u.uSince.value = bangAt(rally);
      for (let i = 0; i < RACERS_MAX; i++) {
        const c = rally.racers[i];
        const how = u.uHow.value[i];
        const { plume = null, heat = 0 } = burning[i] ?? {};
        how.y = c && plume ? 1 : 0;
        how.x = heat;
        u.uFrom.value[i].w = c ? u.uFrom.value[i].w : 0;
        if (!c) continue;
        if (rally.phase === 'grid') {
          how.z = Math.sin(c.yaw);
          how.w = Math.cos(c.yaw);
          const [x, z] = [c.pos[0] - 1.6 * how.z, c.pos[2] - 1.6 * how.w];
          u.uFrom.value[i].set(
            x,
            MARS_GROUND + track.floor(x, z) + 0.15,
            z,
            c.id === 'ox' ? 1.35 : 1,
          );
        }
        if (!plume) continue;
        turn.setFromEuler(plume.group.rotation);
        way.copy(plume.at).applyQuaternion(turn).add(plume.group.position);
        u.uAt.value[i].set(way.x, way.y, way.z, plume.spread);
        way.set(0, 0, -1).applyQuaternion(turn);
        u.uBack.value[i].set(way.x, way.y, way.z, plume.size);
      }
    },
  };
  return view;
}
