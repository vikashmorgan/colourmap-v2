/**
 * Morning over Jack's lake (docs/specs/drive-jack-yoga.md): a low gold sun, long clouds, the dunes of
 * Mars in the haze and the green water under it. No city and no houses. Colours here are as you see
 * them on the screen.
 */

import * as THREE from 'three';
import { SUN } from '@/lib/art/jack-yoga';
import type { Clock } from './house';
import { lakeSheet, PLAIN } from './water';

const way = new THREE.Vector3(...SUN).normalize();
const TO_SUN = `vec3(${way
  .toArray()
  .map((v) => v.toFixed(3))
  .join(',')})`;
/** What lies far off fades into this. */
export const HAZE = '#e3c096';

/** The air alone, for the sky and for what the water mirrors. */
const AIR = `
  vec3 air(vec3 d){
    float h = max(d.y, 0.0); vec2 s = normalize(${TO_SUN}.xz); float side = 0.5 + 0.5 * dot(normalize(d.xz + 1e-4), s);
    vec3 low = mix(vec3(0.86, 0.74, 0.60), vec3(1.0, 0.86, 0.63), side); vec3 mid = mix(vec3(0.58, 0.70, 0.74), vec3(0.76, 0.79, 0.73), side);
    vec3 c = mix(low, mid, smoothstep(0.0, 0.22, h)); c = mix(c, vec3(0.34, 0.55, 0.69), smoothstep(0.05, 0.50, h));
    float r = length(d - ${TO_SUN}); return c + vec3(1.0, 0.72, 0.36) * (exp(-r * 3.4) * 0.35 + exp(-r * 11.0) * 0.5);
  }
  // Heaps of cloud, lit from the sun's side, flat underneath.
  vec4 cloud(vec3 d, float t){
    float h = max(d.y, 0.0); vec3 p = vec3(d.x * 2.6 + t * 0.004, h * 6.4, d.z * 2.6); float n = cFbm(p) + 0.32 * (cFbm(p * 3.1 + 5.0) - 0.5);
    float toSun = cFbm(p + ${TO_SUN} * vec3(0.24, 0.5, 0.24)) + 0.32 * (cFbm((p + ${TO_SUN} * 0.14) * 3.1 + 5.0) - 0.5);
    float a = smoothstep(0.465, 0.60, n) * smoothstep(0.03, 0.10, h) * smoothstep(0.85, 0.4, h);
    float lit = clamp(0.55 + (n - toSun) * 4.0, 0.0, 1.0); return vec4(mix(vec3(0.66, 0.56, 0.52), vec3(1.0, 0.90, 0.70), lit), a * 0.92);
  }`;

export function morningSky(clock: Clock): THREE.Mesh {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: { uT: clock },
    vertexShader:
      'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0); gl_Position = p.xyww; }',
    fragmentShader: `varying vec3 vD; uniform float uT; ${PLAIN} ${AIR}
      float hill(float a, float s){ return cFbm(vec3(sin(a) * 4.0, cos(a) * 4.0, s)) * 0.7 + cFbm(vec3(sin(a) * 15.0, cos(a) * 15.0, s)) * 0.12; }
      void main(){
        vec3 d = normalize(vD); vec3 c = air(d); vec4 w = cloud(d, uT); c = mix(c, w.rgb, w.a);
        c = mix(c, vec3(1.0, 0.95, 0.80), smoothstep(0.052, 0.044, length(d - ${TO_SUN})) * (1.0 - 0.6 * w.a));
        float a = atan(d.x, -d.z); vec3 haze = air(vec3(d.x, 0.02, d.z));
        c = mix(c, mix(haze, vec3(0.66, 0.50, 0.40), 0.42), smoothstep(0.004, 0.0, d.y - hill(a, 2.0) * 0.17));
        c = mix(c, mix(haze, vec3(0.60, 0.38, 0.25), 0.62), smoothstep(0.003, 0.0, d.y - hill(a + 3.0, 8.0) * 0.085));
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), mat);
  m.frustumCulled = false;
  m.renderOrder = -5;
  m.name = 'sky';
  return m;
}

/** The same lake by day: green in its depth, gold where the sun lies on it, mist far out. */
export function morningWater(clock: Clock): THREE.Mesh {
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uT: clock },
    vertexShader:
      'varying vec3 vW; attribute float aShore; varying float vS; void main(){ vS = aShore; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying vec3 vW; varying float vS; uniform float uT; ${PLAIN} ${AIR}
      float swell(vec2 p){ return cNoise(vec3(p.x * 0.34, p.y * 0.62, uT * 0.25)) + 0.4 * cNoise(vec3(p * 1.25 + 4.0, uT * 0.45)); }
      void main(){
        vec2 p = vW.xz; vec3 v = vW - cameraPosition; float far = length(v); v /= far;
        float e = 0.08 + far * 0.004; float h = swell(p);
        vec2 s = vec2(swell(p + vec2(e, 0.0)) - h, swell(p + vec2(0.0, e)) - h) / e * 0.13 / (1.0 + far * 0.008);
        vec3 n = normalize(vec3(-s.x, 1.0, -s.y)); float g = max(dot(-v, n), 0.0); float fr = 0.04 + 0.96 * pow(1.0 - g, 3.6);
        vec3 up = reflect(v, n); up.y = abs(up.y); vec3 sky = air(up); vec4 w = cloud(up, uT); sky = mix(sky, w.rgb, w.a * 0.7);
        float murk = cFbm(vec3(p * 0.05, 2.0)); vec3 c = mix(vec3(0.045, 0.20, 0.155), vec3(0.11, 0.335, 0.235), murk + 0.25 * h);
        c = mix(c, vec3(0.42, 0.40, 0.25), smoothstep(6.0, 0.0, vS) * 0.65);
        c = mix(c, sky, fr * 0.82);
        c += vec3(1.0, 0.80, 0.46) * (pow(max(dot(up, ${TO_SUN}), 0.0), 160.0) * 1.2 + pow(max(dot(up, ${TO_SUN}), 0.0), 14.0) * 0.16);
        float foam = smoothstep(0.9, 0.2, abs(vS - 0.7 - 0.5 * sin(uT * 0.6 + p.x * 0.25))) * smoothstep(0.4, 0.7, cNoise(vec3(p * 1.4, uT * 0.2)));
        c += vec3(0.30, 0.26, 0.18) * foam;
        float mist = smoothstep(30.0, 175.0, far) * (0.35 + 0.65 * cFbm(vec3(p * 0.022 + uT * 0.012, uT * 0.01)));
        c = mix(c, air(vec3(v.x, 0.02, v.z)), mist * 0.75);
        gl_FragColor = vec4(c, smoothstep(-0.2, 2.2, vS) * 0.96);
      }`,
  });
  const m = new THREE.Mesh(lakeSheet(), mat);
  m.renderOrder = 4;
  m.name = 'water';
  return m;
}

/** A few birds going over, far out. */
export class Birds {
  readonly mesh: THREE.InstancedMesh;
  private at = new THREE.Object3D();

  constructor(private count = 9) {
    // Two wings and a body, drawn flat; the beat is only how high the wings are.
    const g = new THREE.BufferGeometry();
    g.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(
        [0, 0, 0.5, 0, 0, -0.35, 1.5, 1, -0.3, 0, 0, 0.5, -1.5, 1, -0.3, 0, 0, -0.35],
        3,
      ),
    );
    g.setIndex([0, 1, 2, 3, 4, 5]);
    this.mesh = new THREE.InstancedMesh(
      g,
      new THREE.MeshBasicMaterial({ color: '#5c4636', side: THREE.DoubleSide, fog: false }),
      count,
    );
    this.mesh.frustumCulled = false;
    this.update(0);
  }

  update(t: number) {
    for (let i = 0; i < this.count; i++) {
      const row = Math.ceil(i / 2);
      const s = i % 2 ? 1 : -1;
      const u = ((t * 3.2 + 60) % 260) - 130;
      this.at.position.set(
        u - row * 2.4,
        36 + row * 0.4 + Math.sin(t + i),
        -110 - s * row * 2.6 - u * 0.2,
      );
      this.at.rotation.set(0, Math.PI / 2 - 0.2, 0);
      const beat = Math.sin(t * 5 + i * 1.7) * smoothBeat(t * 0.23 + i * 0.1);
      this.at.scale.set(0.9, 0.12 + 0.75 * beat, 0.9);
      this.at.updateMatrix();
      this.mesh.setMatrixAt(i, this.at.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
/** They beat their wings, then sail a while. */
const smoothBeat = (u: number) =>
  Math.min(1, Math.max(0.12, 1.6 * Math.sin(u * Math.PI * 2) + 0.6));
