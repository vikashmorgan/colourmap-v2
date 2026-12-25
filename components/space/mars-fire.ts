/**
 * Fire on Mars: big slow flames that swell and sink with the planet's breath (lib/art/mars-breath.ts),
 * with the glow round them and sparks going up. All the fires of a place are one drawing.
 */

import * as THREE from 'three';
import { BREATH_GLSL } from '@/lib/art/mars-breath';
import { PULSE } from './copper';
import { AIR, AIR_GLSL } from './mars-air';

export interface MarsFire {
  /** Its foot. All three are in the drawing's own size, so a scaled fire keeps its shape. */
  at: [number, number, number];
  /** How wide it burns, and how high at a full breath (m). */
  r: number;
  high: number;
  /** How many seconds after the planet it breathes. */
  lag?: number;
}

/** Cards to a fire: its glow, two flames one in the other, and its sparks. */
const SPARKS = 5;

export function fires(spots: MarsFire[]): THREE.Mesh {
  const at: number[] = [];
  const look: number[] = [];
  spots.forEach((s, i) => {
    const seed = (i * 0.618) % 1;
    for (let k = 0; k < 3 + SPARKS; k++) {
      at.push(...s.at, s.lag ?? 0);
      // Kinds: 0 the glow, 1 and 2 the flames, 3 and up a spark.
      look.push(s.r, s.high, Math.min(k, 3), (seed + k * 0.271) % 1);
    }
  });
  const g = new THREE.InstancedBufferGeometry();
  const quad = new THREE.PlaneGeometry(1, 1);
  g.index = quad.index;
  g.setAttribute('position', quad.attributes.position);
  g.setAttribute('uv', quad.attributes.uv);
  g.setAttribute('aAt', new THREE.InstancedBufferAttribute(new Float32Array(at), 4));
  g.setAttribute('aLook', new THREE.InstancedBufferAttribute(new Float32Array(look), 4));
  g.instanceCount = look.length / 4;
  const m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      uniforms: { ...AIR, uPulse: PULSE },
      vertexShader: `attribute vec4 aAt; attribute vec4 aLook; uniform float uPulse;
        varying vec2 vU; varying vec4 vLook; varying float vFull; varying vec3 vW; varying float vLife;
        ${BREATH_GLSL}
        void main(){
          vU = uv; vLook = aLook; float seed = aLook.w;
          float big = length(modelMatrix[0].xyz);
          vFull = marsBreath(uPulse, aAt.w + 0.5 * seed);
          vLife = 1.0;
          vec3 foot = (modelMatrix * vec4(aAt.xyz, 1.0)).xyz;
          vec3 side = normalize(vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]));
          vec3 up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
          float wideR = aLook.x * big; float highR = aLook.y * big; float tall = highR * mix(0.42, 1.0, vFull);
          vec3 w;
          if (aLook.z < 0.5) {
            // The glow hangs round the whole fire, turned full to the eye.
            float s = (wideR * 2.2 + tall) * 1.7;
            w = foot + vec3(0.0, tall * 0.42, 0.0) + (side * position.x + up * position.y) * s;
          } else if (aLook.z < 2.5) {
            float inner = aLook.z - 1.0;
            float wide = wideR * mix(3.0, 1.9, inner) * mix(0.85, 1.1, vFull);
            w = foot + side * position.x * wide + vec3(0.0, uv.y * tall * mix(1.0, 0.66, inner), 0.0);
          } else {
            float u = fract(uPulse * 0.22 + seed * 7.0); vLife = u;
            vec2 drift = sin(vec2(seed * 40.0, seed * 71.0) + u * vec2(5.0, 6.3)) * wideR * (0.4 + 1.4 * u);
            w = foot + vec3(drift.x - u * highR * 0.35, highR * (0.25 + 1.5 * u), drift.y);
            w += (side * position.x + up * position.y) * (0.6 * big + highR * 0.022);
          }
          vW = w; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
        }`,
      fragmentShader: `varying vec2 vU; varying vec4 vLook; varying float vFull; varying vec3 vW; varying float vLife;
        uniform float uPulse; ${AIR_GLSL}
        void main(){
          vec3 c; float a; vec2 q = vU - 0.5;
          vec3 red = vec3(0.80, 0.13, 0.025); vec3 orange = vec3(1.0, 0.42, 0.07); vec3 gold = vec3(1.0, 0.76, 0.32);
          if (vLook.z < 0.5) {
            float d = max(0.0, 1.0 - length(q) * 2.0);
            c = mix(red, orange, d); a = d * d * mix(0.14, 0.42, vFull);
          } else if (vLook.z < 2.5) {
            float inner = vLook.z - 1.0; float y = vU.y; float t = uPulse; float s = vLook.w * 37.0;
            // Tongues: noise that climbs, pulling the edge about more the higher it gets.
            vec2 p = vec2(q.x * 3.2 + s, y * 2.3 - t * 1.15);
            float n = airNoise(p + vec2(0.0, 0.7 * airNoise(p * 0.7 + s))) * 0.6 + airNoise(p * 2.6 + vec2(0.0, -t * 0.9)) * 0.4;
            float sway = (airNoise(vec2(y * 1.7 - t * 0.8, s)) - 0.5) * 0.55 * y;
            float body = pow(1.0 - y, 0.65) * smoothstep(0.0, 0.10, y + 0.03) * 0.40;
            float edge = body * (0.45 + 1.05 * n) - abs(q.x - sway);
            float heat = clamp(edge / 0.20 + 0.25 * inner - 0.35 * y, 0.0, 1.0);
            a = smoothstep(0.0, 0.07, edge) * smoothstep(1.0, 0.72, y + 0.35 * (0.5 - n)) * mix(0.82, 0.95, inner);
            c = mix(red, orange, smoothstep(0.08, 0.55, heat)); c = mix(c, gold, smoothstep(0.55, 1.0, heat) * mix(0.55, 1.0, inner));
            c *= mix(0.85, 1.12, vFull);
          } else {
            a = smoothstep(0.5, 0.15, length(q)) * smoothstep(0.0, 0.1, vLife) * (1.0 - vLife); c = orange;
          }
          if (a < 0.004) discard;
          // Fire shows through the dust better than anything else does.
          gl_FragColor = vec4(mix(marsAir(c, vW), c, 0.45), a);
        }`,
      transparent: true,
      depthWrite: false,
      fog: false,
      toneMapped: false,
      side: THREE.DoubleSide,
    }),
  );
  m.frustumCulled = false;
  m.renderOrder = 6;
  m.userData.fires = spots.length;
  return m;
}
