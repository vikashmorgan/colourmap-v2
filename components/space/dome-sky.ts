/**
 * The sky in the Golden Dome's great window (lib/art/duel-arenas.ts). Asked 2026-12-25: "just a window
 * to space … I need to be able to see the stars, and I need to be able to see the planet as we have,
 * but with Saturn rings around it". Clear stars of many sizes, thickest along one soft band of far
 * light, and Saturn hanging in the middle.
 */

import * as THREE from 'three';
import { rng } from '@/lib/art/space';
import { PULSE } from './copper';
import { NOISE } from './hull-skin';
import { JUPITER_DIR, paintPlanet, planet, turnPlanet } from './planet';

const STARS = 5200;
/** The stars lie behind everything, Saturn's far ring too. */
export const STARS_FAR = 7000;
/** The band's own axle: it climbs across the window from the lower left to the upper right. */
export const BAND = new THREE.Vector3(0.62, 0.7, -0.36).normalize();
/** Where Saturn hangs: the middle of the window, over the two fighters. */
export const SATURN_DIR = JUPITER_DIR.clone();
/** Small enough that a phone held upright sees all of it in a fight. */
const SATURN_SIZE = 0.62;

function stars(): THREE.Points {
  const r = rng(29);
  const at = new Float32Array(STARS * 3);
  // How big, how warm, and when it twinkles.
  const look = new Float32Array(STARS * 3);
  const d = new THREE.Vector3();
  for (let i = 0; i < STARS; i++) {
    const u = r() * 2 - 1;
    const a = r() * Math.PI * 2;
    const s = Math.sqrt(1 - u * u);
    d.set(Math.cos(a) * s, u, Math.sin(a) * s);
    // Almost half of them gather along the band.
    if (r() < 0.45) d.addScaledVector(BAND, -d.dot(BAND) * (0.75 + 0.25 * r())).normalize();
    at.set([d.x * STARS_FAR, d.y * STARS_FAR, d.z * STARS_FAR], i * 3);
    // Many small, a few great ones.
    look.set([1.5 + 1.3 * r() + 5.5 * r() ** 22, r(), r()], i * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(at, 3));
  g.setAttribute('aLook', new THREE.BufferAttribute(look, 3));
  const m = new THREE.Points(
    g,
    new THREE.ShaderMaterial({
      uniforms: { uT: PULSE, uPx: { value: 1 } },
      vertexShader: `attribute vec3 aLook; uniform float uT; uniform float uPx; varying vec3 vC; varying float vBig;
        void main(){ vBig = smoothstep(2.9, 6.0, aLook.x); float tw = 0.86 + 0.14 * sin(uT * (0.7 + 1.6 * aLook.z) + aLook.z * 90.0);
          vC = mix(vec3(1.0, 0.72, 0.46), vec3(1.0, 0.95, 0.88), aLook.y) * tw * mix(0.42 + 0.5 * aLook.z * aLook.z, 1.0, vBig);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_PointSize = aLook.x * mix(1.0, 1.7, vBig) * uPx; }`,
      fragmentShader: `varying vec3 vC; varying float vBig;
        void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; if (d > 1.0) discard;
          // A small star is a dot; a great one is a dot in its own soft glow.
          float dot_ = smoothstep(1.0, 0.35, d); float glow = smoothstep(0.36, 0.16, d) + 0.22 * pow(1.0 - d, 3.4);
          gl_FragColor = vec4(vC * mix(dot_, glow, vBig), 1.0);
          #include <colorspace_fragment>
        }`,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  // Points are counted in the screen's own pixels: on a sharp phone they must be drawn bigger.
  m.onBeforeRender = (renderer) => {
    (m.material as THREE.ShaderMaterial).uniforms.uPx.value = renderer.getPixelRatio();
  };
  m.name = 'stars';
  m.frustumCulled = false;
  m.renderOrder = -3;
  return m;
}

/** The band: far dust lit from inside, copper at its edges, dark lanes running through it. */
function band(): THREE.Mesh {
  const m = new THREE.Mesh(
    new THREE.SphereGeometry(STARS_FAR + 200, 48, 32),
    new THREE.ShaderMaterial({
      uniforms: { uBand: { value: BAND } },
      vertexShader: `varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform vec3 uBand; varying vec3 vD; ${NOISE}
        void main(){ vec3 d = normalize(vD); float cloud = cFbm(d * 3.2 + 4.0); float fine = cFbm(d * 9.0 + 1.7);
          float off = dot(d, uBand) + 0.20 * (cloud - 0.5); float body = exp(-off * off * 26.0);
          float lane = smoothstep(0.075, 0.0, abs(off + 0.10 * (fine - 0.5))) * smoothstep(0.36, 0.62, fine);
          float a = body * (0.25 + 1.0 * smoothstep(0.32, 0.75, cloud * 0.6 + fine * 0.4)) * (1.0 - 0.75 * lane);
          vec3 c = mix(vec3(0.024, 0.0085, 0.004), vec3(0.044, 0.025, 0.014), body * fine * 1.4);
          gl_FragColor = vec4(c * a, 1.0);
          #include <colorspace_fragment>
        }`,
      side: THREE.BackSide,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  m.name = 'band';
  m.renderOrder = -4;
  return m;
}

export interface DomeSky {
  group: THREE.Group;
  update(t: number, camera: THREE.Camera): void;
}

export function domeSky(renderer: THREE.WebGLRenderer): DomeSky {
  const group = new THREE.Group();
  const saturn = planet('saturn', SATURN_SIZE);
  saturn.name = 'saturn';
  paintPlanet(saturn, renderer);
  group.add(band(), stars(), saturn);
  return {
    group,
    update(t, camera) {
      // The whole sky rides with the eye, as it does in flight.
      camera.getWorldPosition(group.position);
      turnPlanet(saturn, t);
    },
  };
}
