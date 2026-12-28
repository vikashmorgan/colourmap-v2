/**
 * The rows of orange lights of the Canyon Race, drawn (docs/specs/drive-canyon-race.md, "Fire and
 * lights that run ahead of you"): low iron posts, each with a lamp that flares as the run of light
 * passes it, always a little ahead of you. Where they stand: lib/art/space-canyon-rows.ts.
 */

import * as THREE from 'three';
import { MARS_GROUND } from '@/lib/art/space';
import { CANYON_LENGTH, canyonAt, onCanyon } from '@/lib/art/space-canyon-land';
import { LIGHT, LIGHT_LEAD, ROW_LIGHTS } from '@/lib/art/space-canyon-rows';
import { type Rally, yourRacer } from '@/lib/art/space-rally';
import { RUST, settle } from './canyon-mine';
import { Forge } from './copper';
import { AIR, AIR_GLSL } from './mars-air';
import { later } from './slices';

function posts(f: Forge) {
  for (const l of ROW_LIGHTS)
    f.at(...l.at, canyonAt(l.s).yaw, () => {
      f.shaft([0.42, 0.24, LIGHT.high + 1], [0, -1.4, 0], 'iron', { seg: 8 });
      f.shaft([0.62, 0.5, 0.3], [0, LIGHT.high - 0.55, 0], 'copper', { seg: 10 });
      f.shaft([0.5, 0.2, 0.25], [0, LIGHT.high + 0.42, 0], 'burnt', { seg: 10 });
    });
}

export function rowsView(): {
  group: THREE.Group;
  /** Runs the light ahead of you; without a race the lamps only burn low. */
  update(rally: Rally | null): void;
} {
  const group = new THREE.Group();
  group.position.y = MARS_GROUND;
  const quad = new THREE.PlaneGeometry(1, 1);
  const g = new THREE.InstancedBufferGeometry();
  g.index = quad.index;
  g.setAttribute('position', quad.attributes.position);
  g.setAttribute('uv', quad.attributes.uv);
  const at = ROW_LIGHTS.flatMap((l) => [l.at[0], l.at[1] + LIGHT.high, l.at[2], l.s]);
  g.setAttribute('aAt', new THREE.InstancedBufferAttribute(new Float32Array(at), 4));
  g.instanceCount = ROW_LIGHTS.length;
  const uniforms = { ...AIR, uS: { value: 0 }, uSpeed: { value: 0 } };
  const glow = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      uniforms,
      vertexShader: `attribute vec4 aAt; uniform float uS; uniform float uSpeed;
        varying vec2 vU; varying float vPop; varying vec3 vW;
        void main(){
          vU = uv - 0.5;
          // How far ahead of you it is, and how long ago the run passed it.
          float ahead = mod(aAt.w - uS + ${(CANYON_LENGTH / 2).toFixed(1)}, ${CANYON_LENGTH.toFixed(1)}) - ${(CANYON_LENGTH / 2).toFixed(1)};
          float age = ${LIGHT_LEAD.toFixed(2)} - ahead / max(uSpeed, 1.0);
          float on = step(20.0, uSpeed) * step(0.0, age);
          vPop = on * (0.75 * exp(-age * 7.0) + 0.45 * exp(-age * 1.1)) * smoothstep(1.0, 0.6, abs(age) / 3.0);
          vec3 w = (modelMatrix * vec4(aAt.xyz, 1.0)).xyz;
          vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
          vec3 up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
          w += (right * position.x + up * position.y) * (3.4 + 13.0 * vPop);
          vW = w; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
        }`,
      fragmentShader: `varying vec2 vU; varying float vPop; varying vec3 vW; ${AIR_GLSL}
        void main(){
          float d = length(vU) * 2.0; float soft = max(0.0, 1.0 - d);
          float core = smoothstep(0.42 / (1.0 + 3.0 * vPop), 0.0, d);
          vec3 c = vec3(1.0, 0.40, 0.07) * soft * soft * (0.30 + 1.0 * vPop) + vec3(1.0, 0.72, 0.36) * core * (0.55 + 0.9 * vPop);
          gl_FragColor = vec4(c * (1.0 - 0.7 * marsHaze(vW)), 1.0);
        }`,
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      fog: false,
      toneMapped: false,
    }),
  );
  glow.frustumCulled = false;
  glow.renderOrder = 5;
  glow.userData.lights = ROW_LIGHTS.length;
  group.add(glow);
  later(() => {
    const f = new Forge(false, RUST);
    posts(f);
    settle(group, f, 'light row');
  });
  return {
    group,
    update(rally) {
      const you = rally && rally.phase !== 'grid' ? yourRacer(rally) : null;
      uniforms.uSpeed.value = you?.speed ?? 0;
      if (you) uniforms.uS.value = onCanyon(you.pos[0], you.pos[2]).s;
    },
  };
}
