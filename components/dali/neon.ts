/** Neon tubes for the throne room (docs/specs/drive-dali.md): bright glass with a soft glow round it. */

import * as THREE from 'three';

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
  uniform vec3 uColour; uniform float uSoft; varying vec3 vNormal; varying vec3 vView;
  void main() {
    float k = abs(dot(normalize(vNormal), normalize(vView)));
    gl_FragColor = vec4(uColour * pow(k, uSoft), 1.0);
  }`;

export interface Tube {
  colour: string;
  /** How thick its glass is (m). */
  r: number;
  closed?: boolean;
  bright?: number;
}

export function neon(
  line: THREE.Vector3[],
  { colour, r, closed = false, bright = 1.75 }: Tube,
  fine = true,
): THREE.Group {
  const curve = new THREE.CatmullRomCurve3(line, closed, 'centripetal');
  const steps = fine ? Math.min(240, line.length * 4) : Math.min(120, line.length * 2);
  const tube = (k: number, round: number) =>
    new THREE.TubeGeometry(curve, steps, r * k, round, closed);
  const group = new THREE.Group();
  const core = new THREE.Color(colour).lerp(new THREE.Color('#ffffff'), 0.45);
  const light = new THREE.MeshBasicMaterial({ color: core.multiplyScalar(bright) });
  light.toneMapped = false;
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
            uColour: { value: new THREE.Color(colour).multiplyScalar(bright * strong) },
            uSoft: { value: soft },
          },
          vertexShader: VERTEX,
          fragmentShader: FRAGMENT,
        }),
      ),
    );
  return group;
}
