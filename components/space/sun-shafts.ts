/**
 * Sunlight standing in the dust of the canyon's tunnels (docs/specs/drive-canyon-race.md): one slanting
 * shaft from every round window the sun falls through. Used by the abandoned passage and the broken
 * ship, which each say where their windows are.
 */

import * as THREE from 'three';
import { MARS_GROUND } from '@/lib/art/space';
import { CANYON_SUN } from './canyon-land';
import { AIR, AIR_GLSL } from './mars-air';
import { chance } from './mars-land';

const f1 = (n: number) => n.toFixed(3);

/** What a bike leaves in the dust behind it: where it is and how strongly it pulls, and which way it
 * goes (canyon-dust.ts sets them). */
export const WAKE = {
  uWake: { value: new THREE.Vector4(0, 0, 0, 0) },
  uWakeTo: { value: new THREE.Vector3(0, 0, 1) },
};
/** `wake` is how much of it a place feels; `whirl` how far it is carried, round the way you went. */
export const WAKE_GLSL = `
  uniform vec4 uWake; uniform vec3 uWakeTo;
  float wake(vec3 p){
    vec3 q = p - uWake.xyz; float back = -dot(q, uWakeTo);
    float r = length(q + uWakeTo * back);
    return uWake.w * smoothstep(-6.0, 4.0, back) * exp(-max(back, 0.0) / 34.0) * exp(-r * r / (40.0 + 2.0 * max(back, 0.0)));
  }
  vec3 whirl(vec3 p){
    vec3 q = p - uWake.xyz; float back = -dot(q, uWakeTo); vec3 out1 = q + uWakeTo * back;
    float turn = back * 0.22;
    vec3 round1 = cross(uWakeTo, out1);
    return wake(p) * (0.7 * round1 * cos(turn) + 0.5 * out1 + vec3(0.0, 1.2, 0.0));
  }`;

/** A round window: its middle over the desert floor, two directions across it, half its width, and
 * how far its light goes before it lands (m). */
export interface SunHole {
  at: THREE.Vector3;
  across: THREE.Vector3;
  up: THREE.Vector3;
  r: number;
  far: number;
}

/** Light added over what is there, in the Mars air. */
export const additive = (vertex: string, fragment: string) =>
  new THREE.ShaderMaterial({
    uniforms: { ...AIR },
    vertexShader: vertex,
    fragmentShader: fragment,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: false,
    toneMapped: false,
  });

/** Grains drifting in the shafts, lit while they are in them. */
export function shaftGrains(holes: SunHole[], each = 26): THREE.Points {
  const c = chance(31);
  const [pos, own]: number[][] = [[], []];
  for (const h of holes)
    for (let i = 0; i < each; i++) {
      const [a, r, v] = [c() * Math.PI * 2, Math.sqrt(c()) * h.r * 0.92, 0.06 + 0.86 * c()];
      const p = h.at
        .clone()
        .addScaledVector(h.across, Math.cos(a) * r)
        .addScaledVector(h.up, Math.sin(a) * r)
        .addScaledVector(CANYON_SUN, -h.far * v);
      pos.push(p.x, p.y, p.z);
      own.push(c(), Math.sin(v * Math.PI));
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aOwn', new THREE.Float32BufferAttribute(own, 2));
  const mat = additive(
    `attribute vec2 aOwn; varying float vA; ${AIR_GLSL} ${WAKE_GLSL}
     void main(){
       vec4 w = modelMatrix * vec4(position, 1.0); float t = uAirT * (0.35 + 0.5 * aOwn.x) + aOwn.x * 60.0;
       w.xyz += vec3(sin(t), 0.7 * sin(t * 0.7 + 2.0), cos(t * 0.8)) * 0.9 + whirl(w.xyz);
       vec4 v = viewMatrix * w; float d = -v.z;
       // They turn in the light and blink.
       float blink = 0.45 + 0.55 * sin(t * 3.1 + aOwn.x * 20.0);
       vA = aOwn.y * blink * smoothstep(1.0, 5.0, d) * smoothstep(120.0, 40.0, d);
       gl_PointSize = clamp((70.0 + 60.0 * aOwn.x) / max(d, 1.0), 1.0, 8.0);
       gl_Position = projectionMatrix * v;
     }`,
    `varying float vA; ${AIR_GLSL}
     void main(){
       float a = smoothstep(0.5, 0.0, length(gl_PointCoord - 0.5)) * vA;
       if (a < 0.004) discard;
       gl_FragColor = vec4(marsLit(vec3(1.0, 0.84, 0.58)) * a, 1.0);
     }`,
  );
  Object.assign(mat.uniforms, WAKE);
  const m = new THREE.Points(g, mat);
  m.renderOrder = 7;
  m.userData.grains = holes.length * each;
  return m;
}

export function sunShafts(holes: SunHole[]): THREE.Mesh {
  const [pos, nor, uv, mid, index]: number[][] = [[], [], [], [], []];
  const around = 30;
  holes.forEach((h, k) => {
    const from = pos.length / 3;
    for (const v of [0, 1])
      for (let i = 0; i <= around; i++) {
        const a = (i / around) * Math.PI * 2;
        const out = h.across.clone().multiplyScalar(Math.cos(a)).addScaledVector(h.up, Math.sin(a));
        const p = h.at
          .clone()
          .addScaledVector(out, h.r * (1 + 0.06 * v))
          .addScaledVector(CANYON_SUN, -h.far * v);
        const flat = out.addScaledVector(CANYON_SUN, -out.dot(CANYON_SUN)).normalize();
        pos.push(p.x, p.y, p.z);
        nor.push(flat.x, flat.y, flat.z);
        uv.push(k * 5.3, v);
        mid.push(h.at.x, h.at.y + MARS_GROUND, h.at.z);
        if (i === around || v) continue;
        const q = from + i;
        index.push(q, q + 1, q + around + 1, q + 1, q + around + 2, q + around + 1);
      }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('aMid', new THREE.Float32BufferAttribute(mid, 3));
  g.setIndex(index);
  const m = new THREE.Mesh(
    g,
    additive(
      `attribute vec3 aMid; varying vec3 vMid; varying vec2 vU; varying vec3 vP; varying vec3 vN;
       void main(){ vU = uv; vN = normal; vMid = aMid; vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      `varying vec3 vMid; varying vec2 vU; varying vec3 vP; varying vec3 vN; ${AIR_GLSL}
       void main(){
         vec3 v = vP - cameraPosition; float d = length(v); v /= d;
         vec3 axis = vec3(${CANYON_SUN.toArray().map(f1).join(', ')});
         vec3 across = normalize(v - axis * dot(v, axis) + 1e-5);
         float body = pow(abs(dot(normalize(vN), across)), 1.6);
         float side = dot(vP - vMid, normalize(cross(axis, v) + 1e-5));
         float strand = 0.55 + 0.9 * airNoise(vec2(side * 0.45, vU.x)) * mix(0.6, airNoise(vec2(side * 1.6, vU.x + 3.0)) + 0.4, smoothstep(90.0, 25.0, d));
         float smoke = 0.55 + 0.9 * airNoise(vec2(side * 0.12 + uAirT * 0.14, vP.y * 0.09 - uAirT * 0.22 + vU.x));
         // Clouds high up pass before the sun, slowly.
         float breath = 0.74 + 0.42 * airNoise(vec2(uAirT * 0.22 + vU.x * 0.35, vU.x * 0.11));
         float a = 0.30 * breath * body * strand * smoke * smoothstep(3.0, 20.0, d) * (0.10 + 0.90 * exp(-max(0.0, d - 40.0) / 45.0)) * smoothstep(420.0, 200.0, d) * mix(1.0, 0.6, vU.y) * smoothstep(1.0, 0.62, vU.y);
         gl_FragColor = vec4(marsLit(vec3(1.0, 0.78, 0.50)) * a, 1.0);
       }`,
    ),
  );
  m.renderOrder = 6;
  m.userData.shafts = holes.length;
  return m;
}
