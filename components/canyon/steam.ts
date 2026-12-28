/**
 * The steam of one small chimney (docs/specs/drive-canyon-crew.md): soft puffs that swell, drift and
 * thin out, all in one drawing. Where each puff is follows from the time alone.
 */

import * as THREE from 'three';

/** How many puffs hang in the air at once, and how long each lasts (s). */
export const PUFFS = 26;
const LIFE = 3.4;

export interface Puff {
  at: THREE.Vector3;
  /** How wide it is (m), and how thick (0 to 1). */
  wide: number;
  thick: number;
}

const wave = (i: number, k: number) => {
  const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

/** Puff `i` at second `t`, from a chimney at 0, 0, 0. `drift` is the way the air moves (m/s). */
export function puffAt(i: number, t: number, drift: THREE.Vector3, out: Puff): Puff {
  const beat = t / LIFE + i / PUFFS;
  const age = (beat - Math.floor(beat)) * LIFE;
  const k = age / LIFE;
  const n = Math.floor(beat) * PUFFS + i;
  const [a, b, c] = [wave(n, 1) - 0.5, wave(n, 2) - 0.5, wave(n, 3) - 0.5];
  // Quick out of the pipe, then it goes with the air.
  const up = 0.34 * (1 - Math.exp(-age * 3.2)) + 0.1 * age;
  const go = age - 0.5 * (1 - Math.exp(-age * 2));
  out.at.set(a * 0.42 * k, up + b * 0.3 * k, c * 0.42 * k).addScaledVector(drift, go);
  out.wide = 0.1 + 0.62 * k ** 0.75 + 0.1 * a * k;
  out.thick = Math.min(1, age * 9) * (1 - k) ** 1.5;
  return out;
}

export interface Steam {
  points: THREE.Points;
  /** `more` is how hard it blows: 1 is at rest. */
  update(t: number, drift: THREE.Vector3, more: number): void;
}

export function steam(): Steam {
  const at = new Float32Array(PUFFS * 3);
  const look = new Float32Array(PUFFS * 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(at, 3));
  geo.setAttribute('look', new THREE.BufferAttribute(look, 3));
  const tall = { value: 800 };
  const points = new THREE.Points(
    geo,
    new THREE.ShaderMaterial({
      uniforms: { uTall: tall },
      vertexShader: `attribute vec3 look; uniform float uTall; varying vec2 vL;
        void main() {
          vec4 v = modelViewMatrix * vec4(position, 1.);
          gl_Position = projectionMatrix * v;
          float big = length(modelMatrix[0].xyz);
          gl_PointSize = min(uTall * .5 * projectionMatrix[1][1] * look.x * big / max(.1, -v.z), uTall);
          vL = look.yz;
        }`,
      fragmentShader: `varying vec2 vL;
        float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
          return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
        void main() {
          vec2 q = gl_PointCoord - .5;
          vec2 s = q * 5. + vL.y * 37.;
          float c = n(s) * .55 + n(s * 2.3) * .3 + n(s * 5.1) * .15;
          float r = length(q) * 2. + (.5 - c) * .75;
          float a = smoothstep(.95, .25, r) * smoothstep(1., .8, length(q) * 2.) * vL.x;
          // Lit from above, warm; brown in its folds.
          float up = clamp(.5 - q.y * .9 + (c - .5) * .9, 0., 1.);
          gl_FragColor = vec4(mix(vec3(.2, .125, .08), vec3(.84, .66, .48), up), a * .62);
          #include <colorspace_fragment>
        }`,
      transparent: true,
      depthWrite: false,
    }),
  );
  points.frustumCulled = false;
  points.renderOrder = 6;
  points.userData.moving = true;
  points.onBeforeRender = (r) => {
    tall.value = r.domElement.height;
  };
  const one: Puff = { at: new THREE.Vector3(), wide: 0, thick: 0 };
  return {
    points,
    update(t, drift, more) {
      for (let i = 0; i < PUFFS; i++) {
        puffAt(i, t, drift, one);
        one.at.toArray(at, i * 3);
        const thick = Math.min(1, one.thick * (0.55 + 0.45 * more));
        look.set([one.wide * (0.85 + 0.15 * more), thick, wave(i, 5)], i * 3);
      }
      geo.attributes.position.needsUpdate = true;
      geo.attributes.look.needsUpdate = true;
    },
  };
}
