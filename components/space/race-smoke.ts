/**
 * The red smoke of the fans (docs/specs/drive-race-start.md). Asked 2026-12-29: "fans with the red
 * smoke like tifosi on the soccer stadiums". Every torch burns white-red at its tip and pours out
 * smoke that swells, leans with the wind and thins. One drawing for all of them, moved on the graphics
 * card: only where the torches are changes.
 */

import * as THREE from 'three';
import { MARS_WIND } from '@/lib/art/mars-light';
import { AIR, AIR_GLSL } from './mars-air';

/** Puffs one torch has in the air. */
export const PUFFS = { desk: 20, phone: 11 };
/** How long a puff lives (s). */
const LIFE = 5.2;

export interface Torch {
  at: THREE.Vector3;
  /** 1 in a hand; the pots on the ground are bigger. */
  size: number;
}

export interface SmokeView {
  mesh: THREE.Mesh;
  /** Where the torches are now, and how hard they burn (0 out, 1 full). */
  update(burn: number): void;
}

export function redSmoke(torches: Torch[], phone = false): SmokeView {
  // One more for each torch: its flame.
  const each = (phone ? PUFFS.phone : PUFFS.desk) + 1;
  const many = torches.length * each;
  const quad = new THREE.PlaneGeometry(1, 1);
  const g = new THREE.InstancedBufferGeometry();
  g.index = quad.index;
  g.setAttribute('position', quad.attributes.position);
  g.setAttribute('uv', quad.attributes.uv);
  const at = new THREE.InstancedBufferAttribute(new Float32Array(many * 3), 3);
  at.setUsage(THREE.DynamicDrawUsage);
  // When in its life it starts, its own chance, how big, and flame (1) or smoke (0).
  const own = new Float32Array(many * 4);
  torches.forEach((torch, i) => {
    for (let k = 0; k < each; k++)
      own.set(
        [
          (k + 0.7 * ((i * 0.618) % 1)) / (each - 1),
          (i * 0.377 + k * 0.713) % 1,
          torch.size,
          k === each - 1 ? 1 : 0,
        ],
        (i * each + k) * 4,
      );
  });
  g.setAttribute('aAt', at);
  g.setAttribute('aOwn', new THREE.InstancedBufferAttribute(own, 4));
  g.instanceCount = many;
  const uBurn = { value: 1 };
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...AIR, uBurn },
    vertexShader: `attribute vec3 aAt; attribute vec4 aOwn; uniform float uBurn;
      varying vec2 vU; varying float vAge; varying float vSeed; varying float vFlame; varying vec3 vP; varying float vNear; ${AIR_GLSL}
      void main(){
        float turn = uAirT / ${LIFE.toFixed(1)} + aOwn.x;
        float u = fract(turn); float seed = fract(aOwn.y + floor(turn) * 0.37);
        vU = uv - 0.5; vSeed = seed; vFlame = aOwn.w;
        vec3 p = aAt; float size;
        if (aOwn.w > 0.5) {
          u = 0.0;
          size = aOwn.z * (1.9 + 0.7 * sin(uAirT * 31.0 + aOwn.y * 60.0) * sin(uAirT * 17.0 + aOwn.y * 20.0));
        } else {
          float age = u * ${LIFE.toFixed(1)};
          float side = (seed - 0.5) * 2.0;
          // It shoots up out of the torch, the air stops it, and the wind takes it.
          p.y += aOwn.z * (3.6 * (1.0 - exp(-age * 1.5)) + 1.25 * age);
          p.xz += vec2(${MARS_WIND[0]}, ${MARS_WIND[1]}) * aOwn.z * (0.35 * age + 0.36 * age * age);
          p.xz += aOwn.z * vec2(sin(seed * 40.0 + age * 0.9), cos(seed * 23.0 + age * 0.8)) * 0.55 * age;
          size = aOwn.z * (0.7 + 6.4 * pow(u, 0.72)) * (0.8 + 0.4 * seed);
          p.y += side * 0.2;
        }
        size *= uBurn > 0.01 ? 0.55 + 0.45 * uBurn : 0.0;
        vAge = u;
        vec3 w = (modelMatrix * vec4(p, 1.0)).xyz;
        float far = distance(w, cameraPosition);
        // Too close to the eye it would fill the screen: it thins out instead.
        vNear = smoothstep(0.35 * size, 1.5 * size + 1.0, far);
        vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
        vec3 up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
        w += (right * position.x + up * position.y) * size;
        vP = w; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
      }`,
    fragmentShader: `varying vec2 vU; varying float vAge; varying float vSeed; varying float vFlame; varying vec3 vP; varying float vNear;
      uniform float uBurn; ${AIR_GLSL}
      void main(){
        float r = length(vU) * 2.0;
        if (r > 1.0) discard;
        float clear = 1.0 - marsHaze(vP);
        if (vFlame > 0.5) {
          // The tip of the torch only adds light.
          float soft = (1.0 - r) * (1.0 - r);
          vec3 c = vec3(1.0, 0.10, 0.05) * soft * 1.1 + vec3(1.0, 0.72, 0.55) * smoothstep(0.26, 0.05, r) * 1.4;
          gl_FragColor = vec4(c * uBurn * clear * vNear, 0.0);
          return;
        }
        float n = airNoise(vU * 3.4 + vSeed * 31.0 + vAge * 0.8) * 0.62 + airNoise(vU * 8.6 + vSeed * 17.0 - vAge) * 0.38;
        float body = smoothstep(1.0, 0.15, r + (n - 0.5) * 0.9);
        float a = body * pow(1.0 - vAge, 1.25) * smoothstep(0.0, 0.05, vAge) * mix(0.95, 0.62, vAge) * uBurn * vNear;
        // Lit from above and by its own fire below; a deep red, never pink.
        float lit = clamp(0.5 + vU.y * 0.9 + (n - 0.5) * 1.1, 0.0, 1.0);
        vec3 c = marsLit(mix(vec3(0.30, 0.018, 0.022), vec3(0.86, 0.095, 0.070), lit));
        c += vec3(1.0, 0.20, 0.09) * pow(1.0 - vAge, 9.0) * 0.9;
        // At night its own torches light it, less the higher it has gone.
        c += vec3(0.62, 0.045, 0.03) * uNight * (0.35 + 0.65 * n) * pow(1.0 - vAge, 1.6);
        gl_FragColor = vec4(marsAir(c, vP) * a, a);
      }`,
    transparent: true,
    depthWrite: false,
    fog: false,
    toneMapped: false,
    // Colours carry their own share, so one drawing both covers and adds light.
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
  });
  const mesh = new THREE.Mesh(g, mat);
  mesh.name = 'red smoke';
  mesh.frustumCulled = false;
  mesh.renderOrder = 6;
  mesh.userData.torches = torches.length;
  return {
    mesh,
    update(burn) {
      uBurn.value = burn;
      mesh.visible = burn > 0.01 && many > 0;
      if (!mesh.visible) return;
      torches.forEach((torch, i) => {
        for (let k = 0; k < each; k++) at.setXYZ(i * each + k, torch.at.x, torch.at.y, torch.at.z);
      });
      at.needsUpdate = true;
    },
  };
}
