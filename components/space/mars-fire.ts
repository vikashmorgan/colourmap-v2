/**
 * Fire on Mars (docs/specs/drive-towns.md, "Fire"): flames with a body, that you can walk round. Each
 * is gas followed through by the eye, thin red at its edge and white hot where there is much of it,
 * tearing into tongues as it climbs; embers fly off it and coals lie under it. It swells and sinks
 * with the planet's breath (lib/art/mars-breath.ts). All the fires of a place are one drawing, and
 * all their coals another.
 */

import * as THREE from 'three';
import { BREATH_GLSL } from '@/lib/art/mars-breath';
import { isPhone } from '@/lib/art/space-quality';
import { PULSE } from './copper';
import { AIR, AIR_GLSL } from './mars-air';
import { chance } from './mars-land';

export interface MarsFire {
  /** Its foot. All sizes are in the drawing's own, so a scaled fire keeps its shape. */
  at: [number, number, number];
  /** How wide it burns, and how high at a full breath (m). */
  r: number;
  high: number;
  /** How many seconds after the planet it breathes. */
  lag?: number;
  /** How wide a bed of coals lies under it (m); none without. */
  bed?: number;
}

/** Cards to a fire: its glow, its flames, and its embers. */
const EMBERS = 14;
const CARDS = 2 + EMBERS;

let noise: THREE.Data3DTexture | null = null;
/** Noise in a block that repeats: one look at it costs a phone far less than working it out. */
export function noiseBlock(): THREE.Data3DTexture {
  if (noise) return noise;
  const n = 32;
  const r = chance(451);
  const data = new Uint8Array(n * n * n * 4);
  for (let i = 0; i < data.length; i++) data[i] = r() * 255;
  noise = new THREE.Data3DTexture(data, n, n, n);
  noise.wrapS = noise.wrapT = noise.wrapR = THREE.RepeatWrapping;
  noise.minFilter = noise.magFilter = THREE.LinearFilter;
  noise.needsUpdate = true;
  return noise;
}

/** Burning gas, for any shape of fire: needs `uNoise`. */
export const GAS_GLSL = `
  vec4 block(vec3 p){ vec3 i = floor(p); vec3 f = fract(p); return texture(uNoise, (i + f * f * (3.0 - 2.0 * f) + 0.5) / 32.0); }
  /** How much gas there is at p, measured from the foot in widths, y in heights; and how hot. A
   * fire that runs along a line gives the way across it (x, z) and how far off it p is; a round one 0. */
  vec2 gas(vec3 p, float y, float rise, float seed, vec3 line){
    vec4 slow = block(vec3(p.x * 0.55 + seed, p.y * 0.35 - rise * 0.35, p.z * 0.55 - seed));
    // The higher, the more the air throws it about.
    vec2 blow = (slow.xy - 0.5) * (0.3 + 2.4 * y) * (line == vec3(0.0) ? 1.0 : 0.5); p.xz += blow;
    float off = line.x == 0.0 && line.y == 0.0 ? length(p.xz) : abs(line.z + dot(blow, line.xy));
    vec4 fast = block(vec3(p.x * 1.5 - seed, p.y * 0.95 - rise * 1.05, p.z * 1.5 + seed));
    vec4 lick = block(vec3(p.x * 3.7, p.y * 2.4 - rise * 2.5, p.z * 3.7 + seed) + fast.yzw * 1.3);
    float wide = (0.74 + 0.34 * smoothstep(0.0, 0.16, y)) * pow(max(1.0 - 0.94 * y, 0.0), 0.62);
    float tear = smoothstep(0.04, 0.6, y);
    // It billows: round heads outward, sharp creases between them.
    float heads = abs(2.0 * fast.x - 1.0) * 0.6 + abs(2.0 * lick.x - 1.0) * 0.4;
    float d = wide - off + (heads - 0.42) * mix(0.6, 1.5, tear) + (slow.z - 0.58) * 1.1 * tear;
    float body = smoothstep(0.0, 0.13, d) * smoothstep(1.12, 0.85, y);
    return vec2(body, (0.7 + 1.7 * smoothstep(0.05, 0.5, d)) * (0.45 + 1.1 * lick.y) * (1.3 - 0.75 * y));
  }
  /** What much or little of it looks like: orange where it is thin, nearly white where it is deep. */
  vec3 flameLight(float burnt){ return 1.0 - exp(-burnt * vec3(4.6, 1.35, 0.42)); }
`;

/**
 * How far gas has climbed, in widths. Big fires are slow, as real ones are. `high` must not change
 * with time, or the flames would race up and down; it starts over where all the noise repeats.
 */
export const climb = (high: string, wide: string) =>
  `mod(uPulse * 2.3 * sqrt(${high}) / ${wide}, 640.0)`;

/** How many looks into a fire close by: a phone does with fewer. */
const looks = () => (isPhone(window.matchMedia?.('(pointer: coarse)').matches ?? false) ? 20 : 36);

/** `blown`, four numbers to a fire: how far its tip is pushed over (x, z, in m) and how much it
 * flares (0 to 1). The caller writes them, and says so with needsUpdate. */
export function fires(spots: MarsFire[], blown?: THREE.InstancedBufferAttribute): THREE.Mesh {
  const at: number[] = [];
  const look: number[] = [];
  spots.forEach((s, i) => {
    const seed = (i * 0.618) % 1;
    for (let k = 0; k < CARDS; k++) {
      at.push(...s.at, s.lag ?? 0);
      // Kinds: 0 the glow, 1 the flames, 2 an ember.
      look.push(s.r, s.high, Math.min(k, 2), (seed + k * 0.271) % 1);
    }
  });
  const g = new THREE.InstancedBufferGeometry();
  const quad = new THREE.PlaneGeometry(1, 1);
  g.index = quad.index;
  g.setAttribute('position', quad.attributes.position);
  g.setAttribute('uv', quad.attributes.uv);
  g.setAttribute('aAt', new THREE.InstancedBufferAttribute(new Float32Array(at), 4));
  g.setAttribute('aLook', new THREE.InstancedBufferAttribute(new Float32Array(look), 4));
  if (blown) {
    blown.meshPerAttribute = CARDS;
    g.setAttribute('aBlown', blown);
  }
  g.instanceCount = look.length / 4;
  const m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      defines: blown ? { BLOWN: '' } : {},
      uniforms: {
        ...AIR,
        uPulse: PULSE,
        uNoise: { value: noiseBlock() },
        uMost: { value: looks() },
      },
      vertexShader: `attribute vec4 aAt; attribute vec4 aLook; uniform float uPulse; uniform float uMost;
        #ifdef BLOWN
          attribute vec4 aBlown;
        #endif
        varying vec2 vU; varying vec3 vW; varying float vLife;
        flat varying vec3 vFoot; flat varying vec4 vSize; flat varying vec3 vLean; flat varying float vKind; flat varying int vSteps; flat varying float vRise;
        ${BREATH_GLSL}
        vec3 flight(float u, float seed, float wide, float tall){
          vec2 way = sin(vec2(seed * 40.0, seed * 71.0) + u * vec2(7.0, 9.3)) + 0.5 * sin(vec2(seed * 97.0, seed * 53.0) + u * vec2(19.0, 15.0));
          return vec3(way.x * wide * (0.25 + 0.8 * u) - u * u * tall * 0.4, tall * (0.1 + 1.75 * u), way.y * wide * (0.25 + 0.8 * u));
        }
        void main(){
          vU = uv; vKind = aLook.z; vLife = 1.0; vSteps = 13; float seed = aLook.w;
          float big = length(modelMatrix[0].xyz);
          vLean = vec3(0.0);
          #ifdef BLOWN
            vLean = vec3(mat3(modelMatrix) * vec3(aBlown.x, 0.0, aBlown.y)).xzy; vLean.z = aBlown.z;
          #endif
          float full = marsBreath(uPulse, aAt.w + 0.5 * seed);
          float quick = 0.5 + 0.28 * sin(uPulse * 11.0 + seed * 40.0) + 0.22 * sin(uPulse * 17.3 + seed * 90.0);
          vec3 foot = (modelMatrix * vec4(aAt.xyz, 1.0)).xyz; vFoot = foot;
          vec3 side = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
          vec3 up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
          vec3 back = vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]);
          float wideR = aLook.x * big; float highR = aLook.y * big;
          float tall = highR * mix(0.62, 1.0, full) * (1.0 + 0.45 * vLean.z);
          vSize = vec4(wideR, tall, seed * 37.0, mix(0.8, 1.05, full) * (0.92 + 0.16 * quick));
          vRise = ${climb('highR', 'wideR')};
          float far = length(cameraPosition - foot);
          vec3 w; vec3 deep = foot;
          if (aLook.z < 0.5) {
            // The glow hangs round the whole fire, turned full to the eye.
            w = foot + vec3(0.0, tall * 0.38, 0.0) + (side * position.x + up * position.y) * (wideR * 2.0 + tall) * 2.4;
          } else if (aLook.z < 1.5) {
            // A window just large enough to see all of it through, from the side or from above.
            float reach = wideR * 1.75 + length(vLean.xy);
            float rise = abs(up.y); float lies = sqrt(max(0.0, 1.0 - rise * rise));
            w = foot + vec3(0.0, tall * 0.56, 0.0) + side * position.x * 2.0 * reach + up * position.y * (tall * 1.16 * rise + 2.0 * reach * lies);
            // It counts as being where the fire is, a little toward you: coals and rims do not cut it.
            deep = foot + vec3(0.0, uv.y * tall, 0.0) + back * wideR * 0.6;
            // The smaller it is in the picture, the fewer looks into it are needed.
            vSteps = int(mix(13.0, uMost, smoothstep(0.03, 0.55, tall * projectionMatrix[1][1] / max(far, 0.1))));
          } else {
            float u = fract(uPulse * (0.22 + 0.25 * fract(seed * 13.0)) + seed * 7.0); vLife = u;
            vec3 a = flight(u, seed, wideR, highR); vec3 go = flight(u + 0.012, seed, wideR, highR) - a;
            go -= back * dot(go, back); float l = max(length(go), 1e-4); go /= l;
            // Thin streaks, never thinner than the screen can show.
            float thin = max(0.022 * big + highR * 0.0045, far * 0.0011) * (0.6 + 0.8 * fract(seed * 29.0));
            w = foot + a + cross(go, back) * position.x * thin + go * position.y * (thin + l * 0.9);
          }
          vW = w; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
          if (aLook.z > 0.5 && aLook.z < 1.5) {
            vec4 d = projectionMatrix * viewMatrix * vec4(deep, 1.0);
            if (d.w > 0.3) gl_Position.z = d.z / d.w * gl_Position.w;
          }
        }`,
      fragmentShader: `precision highp sampler3D;
        uniform sampler3D uNoise; uniform float uPulse;
        varying vec2 vU; varying vec3 vW; varying float vLife;
        flat varying vec3 vFoot; flat varying vec4 vSize; flat varying vec3 vLean; flat varying float vKind; flat varying int vSteps; flat varying float vRise;
        ${AIR_GLSL}
        ${GAS_GLSL}
        void main(){
          vec2 q = vU - 0.5;
          if (vKind < 0.5) {
            float d = max(0.0, 1.0 - length(q) * 2.0); float a = d * d * d * 0.34 * vSize.w * (1.0 + vLean.z);
            // Thin smoke goes up through it, lit from below.
            vec3 m = (vW - vFoot) / (vSize.x + 0.25 * vSize.y); m.y -= uPulse * 0.55;
            float smoke = block(m * 0.8 + vSize.z).x * 0.6 + block(m * vec3(2.1, 1.5, 2.1) - vSize.z).y * 0.4;
            smoke = smoothstep(0.36, 0.72, smoke) * smoothstep(-0.05, 0.22, q.y) * smoothstep(0.42, 0.08, abs(q.x)) * d;
            float clear = 1.0 - 0.6 * marsHaze(vW);
            gl_FragColor = vec4((vec3(1.0, 0.36, 0.07) * a + vec3(0.62, 0.27, 0.09) * smoke * 0.5) * clear, smoke * 0.35 * clear);
            return;
          }
          if (vKind > 1.5) {
            float a = smoothstep(0.5, 0.0, abs(q.x)) * smoothstep(0.5, 0.2, abs(q.y)) * smoothstep(0.0, 0.08, vLife) * pow(1.0 - vLife, 0.8);
            a *= 0.7 + 0.3 * sin(vLife * 90.0);
            gl_FragColor = vec4(mix(vec3(1.0, 0.84, 0.48), vec3(1.0, 0.30, 0.05), smoothstep(0.05, 0.7, vLife)) * a, a * 0.6);
            return;
          }
          float r = vSize.x; float tall = vSize.y;
          vec3 from = cameraPosition - vFoot; vec3 way = normalize(vW - cameraPosition);
          // Where the look goes into the round space it burns in, and out of it.
          float reach = r * 1.75 + length(vLean.xy);
          float a2 = max(dot(way.xz, way.xz), 1e-5); float b = dot(from.xz, way.xz) / a2;
          float h = b * b - (dot(from.xz, from.xz) - reach * reach) / a2;
          if (h <= 0.0) discard;
          h = sqrt(h); float s0 = -b - h; float s1 = -b + h;
          float y0 = -from.y / way.y; float y1 = (tall * 1.12 - from.y) / way.y;
          if (abs(way.y) > 1e-4) { s0 = max(s0, min(y0, y1)); s1 = min(s1, max(y0, y1)); }
          s0 = max(s0, 0.0);
          if (s1 <= s0) discard;
          float ds = (s1 - s0) / float(vSteps);
          float s = s0 + ds * (0.2 + 0.6 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))));
          float burnt = 0.0; float soot = 0.0;
          for (int i = 0; i < vSteps; i++) {
            vec3 p = from + way * s; float y = p.y / tall;
            p.xz -= vLean.xy * pow(max(y, 0.0), 1.5);
            vec2 g = gas(p / r, y, vRise, vSize.z, vec3(0.0));
            burnt += g.x * g.y * ds; soot += g.x * min(1.0, 0.25 + g.y) * (1.0 - 0.75 * clamp(y, 0.0, 1.0)) * ds;
            // White already: what lies behind it does not show.
            if (burnt > 5.0 * r) break;
            s += ds;
          }
          burnt *= vSize.w * (1.0 + 0.5 * vLean.z) / r; soot /= r;
          vec3 c = flameLight(burnt);
          float a = 1.0 - exp(-soot * 2.4);
          c = mix(c, marsSky(normalize(vec3(way.x, max(way.y, 0.015), way.z))) * a, marsHaze(vFoot) * 0.55);
          if (a < 0.004) discard;
          gl_FragColor = vec4(c, a * 0.92);
        }`,
      transparent: true,
      // What it gives off is added; what stands behind it is partly hidden.
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      depthWrite: false,
      fog: false,
      toneMapped: false,
      side: THREE.DoubleSide,
    }),
  );
  m.frustumCulled = false;
  m.renderOrder = 6;
  m.userData.fires = spots.length;
  const beds = spots.filter((s) => s.bed);
  if (beds.length) m.add(coals(beds));
  return m;
}

const LUMPS = 30;
const LOGS = 5;

/** What burns: a heap of coals, and a few charred lengths leaning together over it. */
function coals(beds: MarsFire[]): THREE.InstancedMesh {
  const r = chance(233);
  const lump = new THREE.CylinderGeometry(0.42, 0.5, 1, 7, 3);
  const p = lump.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getZ(i), p.getX(i));
    const k = 1 + 0.16 * Math.sin(a * 3 + p.getY(i) * 5) + 0.1 * Math.sin(a * 2 - p.getY(i) * 9);
    p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k);
  }
  const m = new THREE.InstancedMesh(
    lump,
    new THREE.ShaderMaterial({
      uniforms: { ...AIR, uPulse: PULSE },
      vertexShader: `varying vec3 vP; varying vec3 vW; varying vec4 vHot; uniform float uPulse; ${BREATH_GLSL}
        attribute vec3 aHeat;
        void main(){
          vP = position + aHeat.x * 17.0; vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0); vW = w.xyz;
          vHot = vec4(aHeat.x, aHeat.y + aHeat.z * (position.y + 0.5), marsBreath(uPulse, aHeat.x), 0.0);
          gl_Position = projectionMatrix * viewMatrix * w;
        }`,
      fragmentShader: `varying vec3 vP; varying vec3 vW; varying vec4 vHot; uniform float uPulse; ${AIR_GLSL}
        void main(){
          vec3 n = normalize(cross(dFdx(vW), dFdy(vW)));
          float grain = airNoise(vP.xy * 7.0 + vP.z * 5.0) * 0.6 + airNoise(vP.zy * 15.0 + vP.x * 9.0) * 0.4;
          float crack = 1.0 - smoothstep(0.02, 0.20, abs(airNoise(vP.xy * 4.0 + vP.zz * 3.0) - 0.5));
          float draught = airNoise(vW.xz * 2.3 + uPulse * vec2(0.7, 0.4)) * 0.7 + 0.5 * vHot.z;
          float hot = clamp((1.0 - vHot.y) * (0.35 + 0.9 * draught) + crack * 0.3 * (1.15 - vHot.y) - 0.35 * max(n.y, 0.0) * grain, 0.0, 1.0);
          // Black, with grey ash lying on top, and the fire showing through.
          vec3 c = mix(vec3(0.045, 0.028, 0.022), vec3(0.25, 0.19, 0.16), max(n.y, 0.0) * smoothstep(0.45, 0.8, grain) * 0.7);
          c += (1.0 - exp(-hot * hot * vec3(3.6, 0.75, 0.09))) * (0.7 + 0.5 * grain);
          gl_FragColor = vec4(marsAir(c, vW), 1.0);
        }`,
      fog: false,
      toneMapped: false,
    }),
    beds.length * (LUMPS + LOGS),
  );
  const heat = new Float32Array(m.count * 3);
  const to = new THREE.Object3D();
  beds.forEach((s, b) => {
    const wide = s.bed as number;
    for (let i = 0; i < LUMPS + LOGS; i++) {
      const k = b * (LUMPS + LOGS) + i;
      const log = i >= LUMPS;
      const a = log ? ((i - LUMPS) / LOGS) * Math.PI * 2 + r() * 0.7 : i * 2.4;
      const off = log ? 0.42 : Math.sqrt((i + 0.5) / LUMPS) * 0.88;
      const size = wide * (log ? 0.13 : 0.2 + 0.13 * r());
      to.position.set(
        s.at[0] + Math.cos(a) * off * wide,
        s.at[1] + wide * (log ? 0.3 : 0.2 * (1 - off * off) - 0.02 + 0.05 * r()),
        s.at[2] + Math.sin(a) * off * wide,
      );
      // Logs lean in over the middle; coals lie as they fell.
      if (log) to.rotation.set(0, -a, 0.75 + 0.25 * r(), 'YXZ');
      else to.rotation.set(r() * 6, r() * 6, r() * 6);
      to.scale.set(size, log ? wide * (0.85 + 0.3 * r()) : size * (0.7 + 0.5 * r()), size);
      to.updateMatrix();
      m.setMatrixAt(k, to.matrix);
      // Its own number, how cool it is, and how much cooler its far end.
      heat.set([r(), log ? 0.25 : 0.1 + 0.55 * off * off + 0.2 * r(), log ? 0.7 : 0], k * 3);
    }
  });
  lump.setAttribute('aHeat', new THREE.InstancedBufferAttribute(heat, 3));
  m.frustumCulled = false;
  m.name = 'coals';
  return m;
}
