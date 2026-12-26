/**
 * Bowls of fire round an arena's ring that lean and flare with the fight (lib/art/fire-bowls.ts). The
 * bowls stay under the camera's view; only the flames, which it can see through, stand up.
 */

import * as THREE from 'three';
import { type Flame, flame, type Mover, stepFlame } from '@/lib/art/fire-bowls';
import { type Hit, NOISE_ONLY } from './arena-kit';
import { PULSE } from './copper';

/** How high a bowl's rim is. */
const RIM = 0.7;
const TALL = 2.3;

export interface FireView {
  group: THREE.Group;
  flames: Flame[];
  step(movers: Mover[], hits: Hit[], dt: number): void;
}

export function fireBowls(at: [number, number][]): FireView {
  const group = new THREE.Group();
  const flames = at.map(flame);
  const n = at.length;

  const bowl = new THREE.LatheGeometry(
    [
      [0.34, 0],
      [0.38, 0.06],
      [0.17, 0.16],
      [0.15, 0.3],
      [0.46, 0.5],
      [0.58, RIM],
      [0.53, RIM],
      [0.4, 0.56],
      [0, 0.52],
    ].map(([x, y]) => new THREE.Vector2(x, y)),
    18,
  );
  const iron = new THREE.InstancedMesh(
    bowl,
    new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      uniforms: { uT: PULSE },
      vertexShader: `varying vec3 vP; varying vec3 vN; void main(){ vP = position; vN = normal; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }`,
      fragmentShader: `varying vec3 vP; varying vec3 vN; uniform float uT; ${NOISE_ONLY}
        void main(){ float r = length(vP.xz); float wear = cFbm(vP * 7.0);
          vec3 c = mix(vec3(0.030, 0.017, 0.012), vec3(0.115, 0.055, 0.028), wear);
          // Embers inside, and the rim caught by the fire.
          float in_ = smoothstep(0.54, 0.45, r) * smoothstep(0.50, 0.53, vP.y); float coal = cNoise(vec3(vP.xz * 11.0, uT * 0.25));
          c += in_ * mix(vec3(0.35, 0.05, 0.01), vec3(1.0, 0.42, 0.10), coal * coal);
          c += vec3(0.75, 0.32, 0.10) * 0.5 * smoothstep(0.62, 0.70, vP.y); 
          gl_FragColor = vec4(c, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }),
    n,
  );
  iron.name = 'bowls';

  // Each flame a sheet that turns to the camera about the upright.
  const sheet = new THREE.PlaneGeometry(1, 1, 6, 12).translate(0, 0.5, 0);
  const blown = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4);
  blown.setUsage(THREE.DynamicDrawUsage);
  sheet.setAttribute('aBlown', blown);
  const fire = new THREE.InstancedMesh(
    sheet,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      toneMapped: false,
      uniforms: { uT: PULSE },
      vertexShader: `attribute vec4 aBlown; varying vec2 vU; varying float vFlare; varying float vId;
        void main(){ vU = uv; vFlare = aBlown.z; vId = aBlown.w;
          vec4 foot = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
          vec3 to = cameraPosition - foot.xyz; vec3 side = normalize(vec3(to.z, 0.0, -to.x));
          float y = position.y; float high = ${TALL.toFixed(2)} * (0.72 + 0.65 * aBlown.z);
          // The tip goes with the wind, the foot stays in the bowl; what leans is shorter.
          vec3 lean = mat3(modelMatrix) * vec3(aBlown.x, 0.0, aBlown.y); float far = length(lean);
          vec3 p = foot.xyz + side * position.x * (2.1 + 0.4 * aBlown.z) + vec3(0.0, y * high * (1.0 - 0.22 * far), 0.0) + lean * pow(y, 1.5);
          gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
      fragmentShader: `varying vec2 vU; varying float vFlare; varying float vId; uniform float uT; ${NOISE_ONLY}
        void main(){ float t = uT * 1.0 + vId * 13.0; float y = vU.y; float x = (vU.x - 0.5) * 3.2;
          // Tongues that rise, split and let go, narrower to the top.
          x += (cNoise(vec3(vU.x * 1.4, y * 1.8 - t * 1.7, vId)) - 0.5) * 0.9 * y + (cNoise(vec3(vU.x * 4.0, y * 5.0 - t * 3.1, vId + 2.0)) - 0.5) * 0.55 * y;
          float tongue = cFbm(vec3(x * 2.6, y * 2.0 - t * 2.4, t * 0.35 + vId)); float lick = cNoise(vec3(x * 6.5, y * 3.4 - t * 4.0, vId + 4.0));
          float wide = 0.74 * pow(max(1.0 - y, 0.0), 0.62) + 0.02;
          float body = pow(max(1.0 - abs(x) / wide, 0.0), 0.65) * smoothstep(0.0, 0.07, y);
          float f = clamp(body * (0.95 + 0.9 * (tongue - 0.5) + 0.5 * (lick - 0.5)) - (0.10 + 1.15 * y) * (0.35 + 1.1 * (1.0 - tongue)) + 0.10, 0.0, 1.0);
          vec3 c = mix(vec3(0.50, 0.050, 0.008), vec3(0.98, 0.28, 0.045), smoothstep(0.04, 0.34, f)); c = mix(c, vec3(1.0, 0.70, 0.30), smoothstep(0.36, 0.72, f));
          // Its glow in the dusty air, and a few sparks let go.
          float air = exp(-dot(vec2(x * 1.3, (y - 0.22) * 2.4), vec2(x * 1.3, (y - 0.22) * 2.4)) * 2.2) * (1.0 - smoothstep(0.75, 1.0, abs(vU.x - 0.5) * 2.0)) * (1.0 - smoothstep(0.7, 1.0, y)) * smoothstep(0.0, 0.1, y);
          vec2 q = vec2(vU.x * 9.0, y * 11.0 - t * (2.2 + vFlare)); vec2 id = floor(q); float spark = step(0.90 - 0.16 * vFlare, cHash(vec3(id, vId))) * smoothstep(0.16, 0.03, length(fract(q) - 0.5)) * smoothstep(1.0, 0.45, y) * smoothstep(0.25, 0.5, y);
          gl_FragColor = vec4(c * smoothstep(0.0, 0.32, f) * (0.72 + 0.28 * vFlare) + vec3(0.42, 0.135, 0.032) * air * (0.55 + 0.45 * vFlare) + vec3(1.0, 0.42, 0.10) * spark, 1.0); }`,
    }),
    n,
  );
  fire.name = 'flames';
  fire.renderOrder = 8;
  const to = new THREE.Matrix4();
  at.forEach(([x, z], i) => {
    iron.setMatrixAt(i, to.makeTranslation(x, 0, z));
    fire.setMatrixAt(i, to.makeTranslation(x, RIM - 0.16, z));
  });
  for (const m of [iron, fire]) m.frustumCulled = false;
  group.add(iron, fire);

  const show = () => {
    flames.forEach(({ lean, flare }, i) => {
      blown.setXYZW(i, lean[0], lean[1], flare, i);
    });
    blown.needsUpdate = true;
  };
  show();
  return {
    group,
    flames,
    step(movers, hits, dt) {
      for (const f of flames) stepFlame(f, movers, hits, dt);
      show();
    },
  };
}
