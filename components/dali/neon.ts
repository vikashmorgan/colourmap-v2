/**
 * Neon tubes for the throne room (docs/specs/drive-dali.md): bright glass with a soft glow round it.
 * All of them are one light: they go slowly from pink to yellow and back, together.
 */

import * as THREE from 'three';

const PINK = new THREE.Color('#ff2f8e');
const YELLOW = new THREE.Color('#ffb21e');
/** Seconds from pink to yellow and back to pink. */
export const GLOW_ROUND = 48;
/** The colour every tube has now. A lamp that shines with them takes this very colour as its own. */
export const GLOW = { value: PINK.clone() };
/** Lets time pass for all of them; it stays a while at pink and at yellow. */
export function glowAt(t: number) {
  const k = 0.5 - 0.5 * Math.cos((t / GLOW_ROUND) * Math.PI * 2);
  GLOW.value.lerpColors(PINK, YELLOW, k * k * (3 - 2 * k));
}

const VERTEX = `
  varying vec3 vNormal; varying vec3 vView;
  void main() {
    vec4 q = modelViewMatrix * vec4(position, 1.0);
    vView = -q.xyz;
    vNormal = normalMatrix * normal;
    gl_Position = projectionMatrix * q;
  }`;
/** Brightest along its middle, and gone at its rim. */
const FRAGMENT = `
  uniform vec3 uGlow; uniform float uStrong; uniform float uSoft; varying vec3 vNormal; varying vec3 vView;
  void main() {
    float k = abs(dot(normalize(vNormal), normalize(vView)));
    gl_FragColor = vec4(uGlow * uStrong * pow(k, uSoft), 1.0);
  }`;
/** The tube itself: nearly white. */
const CORE = `
  uniform vec3 uGlow; uniform float uStrong;
  void main() {
    gl_FragColor = vec4(mix(uGlow, vec3(1.0), 0.45) * uStrong, 1.0);
    #include <colorspace_fragment>
  }`;

export interface Tube {
  /** How thick its glass is (m). */
  r: number;
  closed?: boolean;
  bright?: number;
}

export function neon(
  line: THREE.Vector3[],
  { r, closed = false, bright = 1.75 }: Tube,
  fine = true,
): THREE.Group {
  const curve = new THREE.CatmullRomCurve3(line, closed, 'centripetal');
  const steps = fine ? Math.min(240, line.length * 4) : Math.min(120, line.length * 2);
  const tube = (k: number, round: number) =>
    new THREE.TubeGeometry(curve, steps, r * k, round, closed);
  const group = new THREE.Group();
  const light = new THREE.ShaderMaterial({
    uniforms: { uGlow: GLOW, uStrong: { value: bright } },
    vertexShader: VERTEX,
    fragmentShader: CORE,
    toneMapped: false,
  });
  group.add(new THREE.Mesh(tube(0.55, 6), light));
  for (const [wide, strong, soft] of [
    [1, 0.7, 1],
    [5.5, 0.3, 3.2],
  ])
    group.add(
      new THREE.Mesh(
        tube(wide, fine ? 12 : 8),
        new THREE.ShaderMaterial({
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          uniforms: {
            uGlow: GLOW,
            uStrong: { value: bright * strong },
            uSoft: { value: soft },
          },
          vertexShader: VERTEX,
          fragmentShader: FRAGMENT,
        }),
      ),
    );
  return group;
}
