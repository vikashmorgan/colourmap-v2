/**
 * The water of Jack's lake, the night over it and what is liquid in his house
 * (docs/specs/drive-jack-lake.md). The lake is lit green from under the house. What it mirrors is
 * worked out, not drawn a second time: the house as a warm ring, the moon, the sky.
 */

import * as THREE from 'three';
import { NOISE } from '@/components/space/hull-skin';
import { DECK, HOUSE, REACH, sandAt, shoreAt } from '@/lib/art/jack-lake';
import type { Clock } from './house';

/** Only the noise itself: a sky has no bumps. */
export const PLAIN = NOISE.replace(/vec3 bumped[\s\S]*$/, '');
const n1 = (v: number) => v.toFixed(2);
/** The way to the moon, low over the far shore. */
export const MOON = new THREE.Vector3(-0.3, 0.34, -0.89).normalize();

const NIGHT = `
  vec3 night(vec3 d){
    float h = max(d.y, 0.0); float m = smoothstep(0.0, 0.5, h);
    vec3 c = mix(vec3(0.115, 0.090, 0.060), vec3(0.012, 0.020, 0.026), pow(m, 0.6));
    float a = atan(d.x, -d.z);
    c += vec3(0.05, 0.036, 0.022) * smoothstep(0.42, 0.8, cFbm(vec3(d.x * 3.0, h * 13.0, d.z * 3.0))) * (1.0 - m);
    float r = length(d - vec3(${MOON.toArray().map(n1).join(',')}));
    return c + vec3(0.42, 0.29, 0.15) * exp(-r * 8.0) * 0.5;
  }`;

export function nightSky(): THREE.Mesh {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader:
      'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0); gl_Position = p.xyww; }',
    fragmentShader: `varying vec3 vD; ${PLAIN} ${NIGHT}
      float hill(float a, float s){ return cFbm(vec3(sin(a) * 5.0, cos(a) * 5.0, s)) * 0.6 + cFbm(vec3(sin(a) * 14.0, cos(a) * 14.0, s)) * 0.16; }
      void main(){
        vec3 d = normalize(vD); vec3 c = night(d); float a = atan(d.x, -d.z);
        vec3 mo = vec3(${MOON.toArray().map(n1).join(',')}); float r = length(d - normalize(mo));
        c = mix(c, vec3(1.0, 0.80, 0.52) * (0.8 + 0.3 * cFbm(d * 34.0)), smoothstep(0.041, 0.038, r));
        vec2 u = vec2(a, d.y) * 150.0; float k = cHash(vec3(floor(u), 7.0));
        c += step(0.996, k) * smoothstep(0.35, 0.05, length(fract(u) - 0.5)) * smoothstep(0.1, 0.4, d.y) * 0.4;
        c = mix(c, vec3(0.052, 0.045, 0.034), smoothstep(0.004, 0.0, d.y - hill(a, 2.0) * 0.15));
        c = mix(c, vec3(0.026, 0.025, 0.019), smoothstep(0.003, 0.0, d.y - hill(a + 3.0, 8.0) * 0.08));
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), mat);
  m.frustumCulled = false;
  m.renderOrder = -5;
  return m;
}

/** The lake's face. Where you look down you see into it, where you look along it is a mirror. */
export function lakeWater(clock: Clock): THREE.Mesh {
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uT: clock },
    vertexShader:
      'varying vec3 vW; attribute float aShore; varying float vS; void main(){ vS = aShore; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying vec3 vW; varying float vS; uniform float uT; ${PLAIN} ${NIGHT}
      float swell(vec2 p){ return cNoise(vec3(p.x * 0.34, p.y * 0.62, uT * 0.22)) + 0.4 * cNoise(vec3(p * 1.25 + 4.0, uT * 0.4)); }
      void main(){
        vec2 p = vW.xz; vec3 v = vW - cameraPosition; float far = length(v); v /= far;
        float e = 0.08 + far * 0.004; float h = swell(p);
        vec2 s = vec2(swell(p + vec2(e, 0.0)) - h, swell(p + vec2(0.0, e)) - h) / e * 0.10 / (1.0 + far * 0.012);
        vec3 n = normalize(vec3(-s.x, 1.0, -s.y));
        float g = max(dot(-v, n), 0.0); float fr = 0.03 + 0.97 * pow(1.0 - g, 4.2);
        vec3 up = reflect(v, n); up.y = abs(up.y);
        vec3 m = night(up);
        float r = length(up - vec3(${MOON.toArray().map(n1).join(',')}));
        m += vec3(1.0, 0.78, 0.48) * smoothstep(0.10, 0.03, r) * 0.8;
        // The house in it: its lit rooms, the lamps of the eaves and of the terrace, the dark roof.
        vec2 q = up.xz; float qq = dot(q, q);
        float R = ${n1(DECK.r)}; float b = dot(p, q); float disc = b * b - qq * (dot(p, p) - R * R);
        float inside = step(dot(p, p), R * R);
        if (disc > 0.0 && b < 0.0 && inside < 0.5) {
          float t = (-b - sqrt(disc)) / max(qq, 1e-4); float y = up.y * t; vec2 at = p + q * t;
          float edge = smoothstep(0.0, 40.0, disc / max(qq, 1e-4)); float a = atan(at.x, at.y);
          float post = smoothstep(0.05, 0.12, abs(fract(a * ${n1(HOUSE.columns / (Math.PI * 2))}) - 0.5));
          vec3 room = mix(vec3(0.10, 0.045, 0.015), vec3(0.62, 0.27, 0.07), post) * smoothstep(${n1(DECK.y)}, ${n1(DECK.y + 0.8)}, y);
          float roof = smoothstep(${n1(DECK.y + HOUSE.high)}, ${n1(DECK.y + HOUSE.high + 0.5)}, y);
          room = mix(room, vec3(0.07, 0.032, 0.014), roof);
          room += vec3(1.0, 0.66, 0.26) * (exp(-pow((y - ${n1(DECK.y - 0.2)}) * 2.6, 2.0)) + 0.8 * exp(-pow((y - ${n1(DECK.y + HOUSE.high)}) * 2.2, 2.0))) * (0.35 + 0.65 * smoothstep(0.2, 0.0, abs(fract(a * 11.0) - 0.5)));
          m = mix(m, room, edge * smoothstep(${n1(DECK.y + HOUSE.high + 5)}, ${n1(DECK.y + HOUSE.high + 2)}, y));
        }
        // Green from under the terrace, with light playing in it.
        float d = length(p); float under = exp(-max(d - ${n1(DECK.r - 2)}, 0.0) * 0.055);
        float cloud = cFbm(vec3(p * 0.16, uT * 0.05));
        float net = pow(1.0 - abs(2.0 * cNoise(vec3(p * 0.6 + cloud * 2.2, uT * 0.25)) - 1.0), 7.0);
        vec3 c = mix(vec3(0.006, 0.030, 0.019), vec3(0.040, 0.29, 0.135), under * (0.45 + 0.9 * cloud));
        c += vec3(0.11, 0.36, 0.14) * net * under * 0.5;
        float shallow = smoothstep(7.0, 0.0, vS); c = mix(c, vec3(0.055, 0.085, 0.045), shallow * 0.6);
        float foam = smoothstep(0.9, 0.2, abs(vS - 0.7 - 0.5 * sin(uT * 0.6 + p.x * 0.25))) * smoothstep(0.4, 0.7, cNoise(vec3(p * 1.4, uT * 0.2)));
        c += vec3(0.10, 0.085, 0.055) * foam;
        float deep = mix(0.34, 0.74, smoothstep(0.75, 0.15, g)) * smoothstep(-0.2, 3.0, vS);
        gl_FragColor = vec4(mix(c, m, fr * 0.9), max(deep, fr * smoothstep(0.0, 1.0, vS)));
      }`,
  });
  const m = new THREE.Mesh(lakeSheet(), mat);
  m.renderOrder = 4;
  m.name = 'water';
  return m;
}

/** The lake's face as a flat sheet that knows how far off its shore is. */
export function lakeSheet(): THREE.BufferGeometry {
  // Rings, so that the shore is known close to it.
  const [rings, seg] = [24, 120];
  const at: number[] = [];
  const shore: number[] = [];
  const index: number[] = [];
  for (let k = 0; k <= rings; k++)
    for (let i = 0; i <= seg; i++) {
      const a = (i / seg) * Math.PI * 2;
      const d = 118 * (1 - (1 - k / rings) ** 1.6);
      const [x, z] = [Math.cos(a) * d, -32 + Math.sin(a) * d];
      at.push(x, 0, z);
      shore.push(shoreAt(x, z));
      if (k < rings && i < seg) {
        const c = k * (seg + 1) + i;
        index.push(c, c + 1, c + seg + 1, c + 1, c + seg + 2, c + seg + 1);
      }
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setAttribute('aShore', new THREE.Float32BufferAttribute(shore, 1));
  g.setIndex(index);
  return g;
}

/** The sand round the lake, and its bed. */
export function shoreSand(): THREE.Mesh {
  const [rings, seg] = [56, 150];
  const at: number[] = [];
  const colour: number[] = [];
  const index: number[] = [];
  const [dry, wet, bed] = ['#4f3320', '#25190f', '#0a1a12'].map((c) => new THREE.Color(c));
  for (let k = 0; k <= rings; k++)
    for (let i = 0; i <= seg; i++) {
      const a = (i / seg) * Math.PI * 2;
      const u = k / rings;
      const d =
        u < 0.1 ? 600 * u : u < 0.7 ? 60 + 150 * (u - 0.1) : 150 + 260 * ((u - 0.7) / 0.3) ** 1.6;
      const [x, z] = [Math.cos(a) * d, -32 + Math.sin(a) * d];
      const s = shoreAt(x, z);
      at.push(x, sandAt(x, z), z);
      const c = wet.clone().lerp(s > 0 ? bed : dry, Math.min(1, Math.abs(s) / (s > 0 ? 5 : 4)));
      colour.push(c.r, c.g, c.b);
      if (k < rings && i < seg) {
        const q = k * (seg + 1) + i;
        index.push(q, q + 1, q + seg + 1, q + 1, q + seg + 2, q + seg + 1);
      }
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colour, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 });
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vIn;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvIn = position;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vIn; ${PLAIN}`)
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float big = cFbm(vec3(vIn.xz * 0.06, 1.0));
        float near = smoothstep(60.0, 8.0, length(vViewPosition));
        float ripple = sin(vIn.z * 2.1 + vIn.x * 0.5 + big * 16.0);
        diffuseColor.rgb *= (0.7 + 0.6 * big) * (1.0 + 0.13 * ripple * near) * (0.88 + 0.24 * mix(0.5, cNoise(vIn * 9.0), near));`,
      );
  };
  mat.customProgramCacheKey = () => 'lake-sand';
  const m = new THREE.Mesh(g, mat);
  m.name = 'sand';
  m.userData.reach = REACH;
  return m;
}

const SIDES =
  'varying vec3 vP; varying vec3 vN; varying vec2 vU; void main(){ vU = uv; vP = position; vN = normalMatrix * normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';

/** Golden juice, climbing slowly in its pipes; `uv.x` runs along a pipe, `y` up a column. */
export function juice(clock: Clock, along: boolean): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { uT: clock },
    vertexShader: SIDES,
    fragmentShader: `varying vec3 vP; varying vec3 vN; varying vec2 vU; uniform float uT; ${PLAIN}
      void main(){
        float f = abs(normalize(vN).z);
        vec3 p = ${along ? 'vec3(vP.x * 0.9 + uT * 0.5, vP.y * 0.9 - uT * 0.4, vP.z * 0.9)' : 'vec3(vP.x * 1.4, vP.y * 0.7 - uT * 0.55, vP.z * 1.4)'};
        float n = cFbm(p); float b = cFbm(p * 2.7 + 5.0);
        float s = smoothstep(0.35, 0.8, n) + 0.6 * smoothstep(0.55, 0.75, b);
        vec3 c = mix(vec3(0.55, 0.13, 0.005), vec3(1.0, 0.45, 0.05), s) * (0.35 + 0.9 * f * f) + vec3(1.0, 0.75, 0.3) * smoothstep(0.7, 0.85, b) * 0.8;
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
}

/** The green water of his fish tank, seen from outside. */
export function tankWater(clock: Clock, low: number, high: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: { uT: clock },
    vertexShader: SIDES,
    fragmentShader: `varying vec3 vP; varying vec3 vN; varying vec2 vU; uniform float uT; ${PLAIN}
      void main(){
        float y = (vP.y - ${n1(low)}) / ${n1(high - low)}; float n = cFbm(vec3(vP.x * 0.8, vP.y * 0.5 - uT * 0.1, vP.z * 0.8));
        float ray = smoothstep(0.5, 0.85, cNoise(vec3(vP.x * 1.6 - vP.y * 0.3, uT * 0.12, 9.0))) * y;
        gl_FragColor = vec4(mix(vec3(0.008, 0.075, 0.038), vec3(0.055, 0.38, 0.18), y * 0.7 + 0.5 * n * n) + vec3(0.12, 0.36, 0.15) * ray * 0.5, 1.0);
      }`,
  });
}
