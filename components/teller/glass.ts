/**
 * The fortune teller's glass (docs/specs/drive-towns.md, "The fortune teller"): the eye of a great ship,
 * once. Smoke turns in it all the time. When she reads, the smoke opens and a picture is drawn in it in
 * light.
 */

import * as THREE from 'three';
import { AIR, AIR_GLSL } from '@/components/space/mars-air';
import { VISION_SIZE, VISIONS, type Vision, visionMap } from '@/lib/art/fortune';
import { TENT_LIGHT } from './light';

export interface GlassView {
  mesh: THREE.Mesh;
  show(v: Vision, clear: number): void;
}

/** A ball of glass `r` big. */
export function glassBall(r: number, fine: boolean): GlassView {
  const map = new THREE.DataTexture(
    visionMap(),
    VISION_SIZE * VISIONS.length,
    VISION_SIZE,
    THREE.RedFormat,
  );
  map.magFilter = map.minFilter = THREE.LinearFilter;
  map.needsUpdate = true;
  const own = {
    uShows: { value: map },
    uWhich: { value: 0 },
    uClear: { value: 0 },
    uSize: { value: r },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...AIR, ...TENT_LIGHT, ...own },
    vertexShader: `varying vec3 vAt; varying vec3 vMid; varying vec3 vRight; varying vec3 vUp;
      void main(){
        vec4 w = modelMatrix * vec4(position, 1.0); vAt = w.xyz; vMid = modelMatrix[3].xyz;
        vRight = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
        vUp = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
        gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `
      varying vec3 vAt; varying vec3 vMid; varying vec3 vRight; varying vec3 vUp;
      uniform sampler2D uShows; uniform float uWhich; uniform float uClear; uniform float uSize;
      uniform vec3 uLantern; uniform vec3 uHue; uniform float uShine; uniform float uFlame;
      ${AIR_GLSL}
      float smoke(vec3 p){
        float t = uAirT * 0.11;
        // It turns, faster toward the middle.
        float a = t * 1.6 + 1.5 * exp(-dot(p.xz, p.xz) * 2.0); float c = cos(a), s = sin(a);
        p.xz = mat2(c, -s, s, c) * p.xz;
        float n = airNoise(p.xy * 2.1 + vec2(p.z * 1.7 + t, 3.0)) * airNoise(p.zy * 2.3 + vec2(7.0, p.x * 1.6 - t));
        n += 0.45 * airNoise(p.xz * 5.2 + p.y * 3.1 + t * 2.0) * airNoise(p.zy * 6.1 + p.x * 2.0 + 5.0);
        return smoothstep(0.24, 0.62, n);
      }
      void main(){
        vec3 n = normalize(vAt - vMid) * (gl_FrontFacing ? 1.0 : -1.0);
        vec3 d = normalize(vAt - cameraPosition);
        float look = max(-dot(d, n), 0.0); float edge = pow(1.0 - look, 3.0);
        // Bent as glass bends it, then through the ball in steps, front to back.
        vec3 in_ = refract(d, n, 1.0 / 1.22); vec3 p = (vAt - vMid) / uSize;
        float far = max(-2.0 * dot(p, in_), 0.0);
        vec3 sum = vec3(0.0); float left = 1.0; const int STEPS = ${fine ? 14 : 7};
        vec3 warm = mix(vec3(1.0, 0.62, 0.26), uHue, 0.5); vec3 cool = vec3(0.20, 0.11, 0.12);
        for (int i = 0; i < STEPS; i++) {
          vec3 q = p + in_ * far * (float(i) + 0.5) / float(STEPS);
          float r = length(q);
          float thick = smoke(q) * smoothstep(1.0, 0.72, r);
          // It draws back to the glass and leaves the middle clear.
          thick *= mix(1.0, 0.16 + 1.1 * smoothstep(0.42, 0.92, r), uClear);
          float a = 1.0 - exp(-thick * ${(fine ? 0.62 : 1.2).toFixed(2)});
          vec3 lit = mix(cool, warm, smoothstep(0.95, 0.15, r + 0.35 * q.y)) * (0.12 + 1.25 * uShine * exp(-r * 1.9)) * (1.0 - 0.55 * uClear);
          sum += left * a * lit; left *= 1.0 - a;
        }
        float heart = exp(-pow(length((vAt - vMid) - d * dot(vAt - vMid, d)) / uSize, 2.0) * 3.2);
        sum += warm * heart * 0.42 * uShine * (1.0 - 0.75 * uClear);
        // The picture stands in the middle of it, facing you.
        vec3 on = (vAt - vMid) + d * max(dot(vMid - vAt, d), 0.0);
        vec2 uv = vec2(dot(on, vRight), dot(on, vUp)) / uSize / 0.86;
        uv += 0.03 * (vec2(airNoise(uv * 2.0 + uAirT * 0.5), airNoise(uv * 2.0 + 9.0 - uAirT * 0.4)) - 0.5);
        if (max(abs(uv.x), abs(uv.y)) < 0.98) {
          float near = texture2D(uShows, vec2((uWhich + uv.x * 0.5 + 0.5) / ${VISIONS.length.toFixed(1)}, uv.y * 0.5 + 0.5)).r;
          float line = smoothstep(0.80, 0.93, near); float halo = near * near * near;
          // Drawn from left to right as the smoke opens.
          float drawn = smoothstep(uv.x * 0.5 + 0.5 - 0.12, uv.x * 0.5 + 0.62, uClear * 1.25);
          sum += (vec3(1.0, 0.70, 0.36) * line * 3.4 + vec3(1.0, 0.50, 0.16) * halo * 1.3) * drawn * uClear * left;
        }
        // What the glass mirrors: the lantern, small and sharp, its window upside down, and the dark tent.
        vec3 back = reflect(d, n); vec3 l = normalize(uLantern - vAt);
        float hot = pow(max(dot(back, l), 0.0), 900.0) * 9.0 + pow(max(dot(back, l), 0.0), 40.0) * 0.16;
        vec3 ghost = refract(d, n, 1.0 / 1.5); hot += pow(max(dot(normalize(ghost - 1.1 * n), -l), 0.0), 160.0) * 0.25;
        sum += vec3(1.0, 0.72, 0.42) * hot * uFlame;
        float door = smoothstep(0.1, 0.9, back.y * 0.5 + 0.5);
        sum += mix(vec3(0.05, 0.02, 0.012), vec3(0.30, 0.15, 0.08), door) * (0.06 + 0.9 * edge);
        float alpha = clamp(1.0 - left * 0.3 + edge + hot, 0.0, 1.0);
        gl_FragColor = vec4(sum, max(alpha, 0.62 + 0.3 * uClear));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    transparent: true,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, fine ? 64 : 36, fine ? 40 : 24), mat);
  mesh.name = 'glass';
  mesh.renderOrder = 6;
  return {
    mesh,
    show(v, clear) {
      own.uWhich.value = VISIONS.indexOf(v);
      own.uClear.value = clear;
    },
  };
}
