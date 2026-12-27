/**
 * Bowls of fire round an arena's ring that lean and flare with the fight (lib/art/fire-bowls.ts). The
 * bowls stay under the camera's view; only the flames, which it can see through, stand up.
 */

import * as THREE from 'three';
import { type Flame, flame, type Mover, stepFlame } from '@/lib/art/fire-bowls';
import { type Hit, NOISE_ONLY } from './arena-kit';
import { PULSE } from './copper';
import { fires } from './mars-fire';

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
        void main(){ float r = length(vP.xz); float wear = cFbm(vP * 7.0); float scale = smoothstep(0.42, 0.56, cFbm(vP * 4.0 + 9.0));
          // Rust, with old black scale over it.
          vec3 c = mix(mix(vec3(0.075, 0.026, 0.012), vec3(0.235, 0.080, 0.028), wear), vec3(0.030, 0.017, 0.013) * (0.6 + wear), scale * 0.85);
          // Embers inside, and the rim caught by the fire.
          float in_ = smoothstep(0.54, 0.45, r) * smoothstep(0.50, 0.53, vP.y); float coal = cNoise(vec3(vP.xz * 11.0, uT * 0.25));
          c += in_ * mix(vec3(0.35, 0.05, 0.01), vec3(1.0, 0.42, 0.10), coal * coal);
          c += vec3(0.70, 0.22, 0.05) * 0.2 * smoothstep(0.62, 0.70, vP.y); 
          gl_FragColor = vec4(c, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }),
    n,
  );
  iron.name = 'bowls';

  const blown = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4);
  blown.setUsage(THREE.DynamicDrawUsage);
  const fire = fires(
    at.map(([x, z], i) => ({
      at: [x, RIM - 0.2, z],
      r: 0.4,
      high: TALL,
      lag: i * 1.3,
      bed: 0.34,
    })),
    blown,
  );
  fire.name = 'flames';
  fire.renderOrder = 8;
  const to = new THREE.Matrix4();
  at.forEach(([x, z], i) => {
    iron.setMatrixAt(i, to.makeTranslation(x, 0, z));
  });
  iron.frustumCulled = false;
  group.add(iron, fire);

  const show = () => {
    flames.forEach(({ lean, flare }, i) => {
      blown.setXYZW(i, lean[0], lean[1], flare, 0);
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
