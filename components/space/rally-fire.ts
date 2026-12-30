/**
 * The fire of the Mars Rally, drawn (docs/specs/drive-space.md, "Round 50: fire in the rally, and
 * nothing flat over the track"): copper mouths that blast in a run ahead of you, the arch that
 * bursts into a ring of fire and opens for you, fire peeling back off your ship's nose, and sparks
 * flying past. When each goes off is lib/art/space-rally-fire.ts. Four drawings in all, beside the
 * copper of the mouths.
 *
 * It is made the way the Golden Track's fire is (components/drive/track-view.ts, stage-fire.ts): many
 * soft balls of burning gas shot out of a nozzle, white at the mouth, then orange, then a thin red.
 */

import * as THREE from 'three';
import { MARS_LIGHT } from '@/lib/art/mars-light';
import { MARS_GROUND } from '@/lib/art/space';
import { type Rally, yourRacer } from '@/lib/art/space-rally';
import {
  AVENUES,
  type FireSound,
  lightFires,
  MOUTHS,
  type Mouth,
  newFires,
} from '@/lib/art/space-rally-fire';
import { GATES, gateFeet } from '@/lib/art/space-rally-land';
import { RALLY_PACE } from '@/lib/art/space-rally-ship';
import { copperSkin, Forge } from './copper';
import { AIR, AIR_GLSL } from './mars-air';
import { chance } from './mars-land';
import { ARCH } from './rally-way';

/** The colours of the fire, from the nozzle out, and one ball of burning gas: `k` is its age, 0 to 1. */
export const PUFF_GLSL = `const vec3 CORE = vec3(2.4, 2.0, 1.1); const vec3 ORANGE = vec3(2.1, 0.68, 0.10); const vec3 RED = vec3(0.85, 0.11, 0.02);
  vec3 fireOf(float k){ return k < 0.26 ? mix(CORE, ORANGE, k / 0.26) : mix(ORANGE, RED, (k - 0.26) / 0.74); }
  /** How much of it there is at q (-0.5 to 0.5): round and soft, its edge torn more the older it is. */
  float puff(vec2 q, float k, float seed, float t){
    vec2 p = q * (2.2 + 1.6 * k) + seed * 57.0 - vec2(0.0, t * 1.2);
    float n = airNoise(p) * 0.62 + airNoise(p * 2.7 + 9.1) * 0.38;
    return smoothstep(1.0, 0.12, length(q) * 2.0 + (n - 0.38) * (0.35 + 1.1 * k));
  }
  /** Mostly light, but it covers what stands behind it a little: it must show against a bright sky too. */
  vec4 burning(float k, float a){ return vec4(fireOf(k) * a, a * mix(0.62, 0.42, k)); }
`;
/** Fire adds its light and hides a little of what is behind it. */
export const BURNS = {
  transparent: true,
  blending: THREE.CustomBlending,
  blendSrc: THREE.OneFactor,
  blendDst: THREE.OneMinusSrcAlphaFactor,
  depthWrite: false,
  fog: false,
  toneMapped: false,
  side: THREE.DoubleSide,
} as const;

/** A square for each of `n` cards. */
export function squares(n: number) {
  const g = new THREE.InstancedBufferGeometry();
  const quad = new THREE.PlaneGeometry(1, 1);
  g.index = quad.index;
  g.setAttribute('position', quad.attributes.position);
  g.setAttribute('uv', quad.attributes.uv);
  g.instanceCount = n;
  return g;
}

/** How high a mouth stands, how high its flame goes at top speed (m), and how long a blast lasts (s). */
export const MOUTH = { lip: 4.6, high: 52, life: 1.9 };
/** Cards to a mouth beside the light on the sand and the glow: the small flame that always burns, the
 * shot straight up, the ball that bursts at its foot, and the sparks. */
const CARDS = {
  desk: { pilot: 6, shot: 40, ball: 10, sparks: 12 },
  phone: { pilot: 4, shot: 20, ball: 5, sparks: 5 },
};

/* ── The mouths ────────────────────────────────────────────── */

/** One mouth: a round copper foot, a bowl on a neck, and a ring of light under its lip. */
export function fireMouth(f: Forge) {
  f.turned(
    [
      [3.4, -2],
      [3.2, 0.6],
      [3.2, 0.6],
      [1.5, 1.4],
      [1.2, 2.4],
      [2.7, MOUTH.lip - 0.5],
      [2.9, MOUTH.lip],
      [2.9, MOUTH.lip],
      [2.3, MOUTH.lip],
      [1.2, MOUTH.lip - 1.2],
      [0.01, MOUTH.lip - 1.4],
    ],
    [0, 0, 0],
    'copper',
    { seg: 20, plate: 3 },
  );
  f.hoop(2.95, 0.16, MOUTH.lip - 0.1, 'sand', 0, Math.PI * 2, 20);
  f.hoop(1.75, 0.14, 2.9, 'neon', 0, Math.PI * 2, 20);
}

/** A run's copper: its mouths, and the low pipe along each edge that feeds them. */
function run(f: Forge, mouths: Mouth[]) {
  for (const m of mouths) f.at(m.x, m.y, m.z, m.yaw, () => fireMouth(f));
  for (const side of [-1, 1]) {
    const line = mouths.filter((m) => m.side === side);
    if (line.length > 1)
      f.pipe(
        line.map((m): [number, number, number] => [m.x, m.y + 0.9, m.z]),
        0.55,
        'burnt',
        7,
      );
  }
}

interface Blasts {
  mesh: THREE.Mesh;
  /** When each mouth last went off, and how strongly. */
  set(i: number, at: number, strong: number): void;
}

export function blasts(
  time: { value: number },
  phone: boolean,
  mouths: readonly Pick<Mouth, 'x' | 'y' | 'z' | 'yaw'>[] = MOUTHS,
  /** Without the small flame and the glow that always burn. */
  { pilot = true } = {},
): Blasts {
  // Kinds: 0 the light on the sand, 1 the glow, 2 the small flame, 3 the shot, 4 the ball, 5 a spark.
  const c = phone ? CARDS.phone : CARDS.desk;
  const cards = [1, 1, c.pilot, c.shot, c.ball, c.sparks].flatMap((many, kind) =>
    Array.from({ length: many }, (_, i) => [kind, i / many]),
  );
  const each = cards.length;
  const n = mouths.length * each;
  const at = new Float32Array(n * 4);
  const look = new Float32Array(n * 3);
  const lit = new Float32Array(n * 2);
  const r = chance(613);
  mouths.forEach((m, i) => {
    cards.forEach(([kind, phase], k) => {
      const j = i * each + k;
      at.set([m.x, m.y + MOUTH.lip - 0.8, m.z, m.yaw], j * 4);
      look.set([kind, phase, r()], j * 3);
      lit.set([-99, 0], j * 2);
    });
  });
  const g = squares(n);
  g.setAttribute('aAt', new THREE.InstancedBufferAttribute(at, 4));
  g.setAttribute('aLook', new THREE.InstancedBufferAttribute(look, 3));
  const live = new THREE.InstancedBufferAttribute(lit, 2);
  live.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('aLit', live);
  const mesh = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      uniforms: { ...AIR, uT: time, uPilot: { value: pilot ? 1 : 0 } },
      vertexShader: `attribute vec4 aAt; attribute vec3 aLook; attribute vec2 aLit; uniform float uT; uniform float uPilot;
        varying vec2 vU; varying float vKind; varying float vSeed; varying float vK; varying float vA; varying vec3 vW;
        void main(){
          vU = uv - 0.5; vKind = aLook.x; float phase = aLook.y; float seed = aLook.z; vSeed = seed;
          float t = uT - aLit.x; float on = t < 0.0 || t > ${MOUTH.life.toFixed(2)} ? 0.0 : aLit.y;
          float high = on * ${MOUTH.high.toFixed(1)};
          // The whole of it: up at once, then it fades.
          float hot = on * smoothstep(0.0, 0.10, t) * (1.0 - smoothstep(0.55, ${(MOUTH.life * 0.92).toFixed(2)}, t));
          vec3 foot = (modelMatrix * vec4(aAt.xyz, 1.0)).xyz;
          vec3 go = vec3(sin(aAt.w), 0.0, cos(aAt.w));
          vec3 side = normalize(vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]));
          vec3 up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
          vec2 a = vec2(cos(seed * 211.0), sin(seed * 211.0)) * sqrt(fract(seed * 37.0));
          vec3 w; float k = 0.0; vA = 1.0; float big; float tall = 1.0;
          if (vKind < 0.5) {
            float r = 2.0 * (4.0 + 34.0 * hot); vA = 0.10 * uPilot + 0.55 * hot;
            w = foot + vec3(position.x * r, ${(-MOUTH.lip + 1.6).toFixed(1)}, position.y * r);
          } else if (vKind < 1.5) {
            float r = 8.0 + 78.0 * hot; vA = 0.10 * uPilot + 0.30 * hot;
            w = foot + vec3(0.0, 1.0 + 18.0 * hot, 0.0) + (side * position.x + up * position.y) * r;
          } else {
            vec3 p = foot;
            if (vKind < 2.5) {
              k = fract(uT * 1.5 + phase);
              p += vec3(a.x, 0.0, a.y) * (1.3 - 0.8 * k) + vec3(0.0, 4.6 * k, 0.0);
              big = 1.7 + 1.6 * k; tall = 1.5; vA = smoothstep(0.0, 0.12, k) * (1.0 - k) * 0.8 * uPilot;
            } else if (vKind < 3.5) {
              // A shot of gas: it leaves fast, the air stops it, and it swells as it burns out.
              k = (t - phase * 0.95) / (0.50 + 0.38 * seed);
              float rise = 1.0 - pow(1.0 - clamp(k, 0.0, 1.0), 2.2);
              float reach = high * mix(1.0, 0.72, phase) * (0.62 + 0.38 * fract(seed * 17.0));
              float curl = sin(uT * 5.0 + seed * 40.0 + k * 5.0) * 0.045 * high * k;
              p += vec3(0.0, reach * rise, 0.0) + vec3(a.x, 0.0, a.y) * high * (0.025 + 0.15 * k) + side * curl;
              p += go * reach * rise * rise * 0.34;
              big = 1.6 + high * (0.075 + 0.21 * k); tall = 1.9 - 0.7 * k;
              vA = smoothstep(0.0, 0.05, k) * pow(max(1.0 - k, 0.0), 0.85);
            } else if (vKind < 4.5) {
              // The bang: a ball of fire that rolls out over the lip.
              k = t / (0.45 + 0.35 * seed);
              float out1 = 1.0 - pow(1.0 - clamp(k, 0.0, 1.0), 3.0);
              p += vec3(a.x, 0.25 + 0.65 * phase, a.y) * high * 0.26 * out1;
              big = 2.0 + high * (0.10 + 0.17 * k); vA = smoothstep(0.0, 0.08, k) * pow(max(1.0 - k, 0.0), 1.3);
            } else {
              float far = max(t - phase * 0.25, 0.0); k = far / 1.6;
              vec3 v = vec3(a.x * 17.0, 26.0 + 26.0 * fract(seed * 71.0), a.y * 17.0) * (0.35 + 0.65 * on) + go * 16.0;
              p += v * far - vec3(0.0, 15.0 * far * far, 0.0);
              v.y -= 30.0 * far;
              // A streak along its way, never thinner than the screen can show.
              vec3 eye = cameraPosition - p; vec3 across = normalize(cross(v, eye));
              float thin = max(0.22, length(eye) * 0.0016);
              w = p + across * position.x * thin * 2.0 + v * position.y * 0.055;
              vA = (1.0 - k) * step(0.001, t); big = 0.0;
            }
            if (k <= 0.0 || k >= 1.0 || (vKind > 2.5 && on <= 0.0)) { vA = 0.0; big = 0.0; w = foot; }
            else if (vKind < 4.5) w = p + (side * position.x + up * position.y * tall) * big;
          }
          vK = clamp(k, 0.0, 1.0); vW = w; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
        }`,
      fragmentShader: `varying vec2 vU; varying float vKind; varying float vSeed; varying float vK; varying float vA; varying vec3 vW;
        uniform float uT; ${AIR_GLSL}
        ${PUFF_GLSL}
        void main(){
          if (vA < 0.004) discard;
          float clear = 1.0 - 0.6 * marsHaze(vW);
          if (vKind < 1.5) {
            float d = max(0.0, 1.0 - length(vU) * 2.0);
            gl_FragColor = vec4(vec3(1.0, 0.40, 0.08) * d * d * vA * clear, 0.0);
          } else if (vKind < 4.5) {
            gl_FragColor = burning(vK, puff(vU, vK, vSeed, uT) * vA * 0.85) * clear;
          } else {
            float a = smoothstep(0.5, 0.0, abs(vU.x)) * smoothstep(0.5, 0.2, abs(vU.y)) * vA;
            gl_FragColor = vec4(mix(vec3(2.4, 1.7, 0.7), vec3(1.8, 0.5, 0.08), vK) * a, a * 0.5) * clear;
          }
        }`,
      ...BURNS,
    }),
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = 6;
  mesh.userData.mouths = mouths.length;
  return {
    mesh,
    set(i, when, strong) {
      if (lit[i * each * 2] === when) return;
      for (let k = 0; k < each; k++) lit.set([when, strong], (i * each + k) * 2);
      live.needsUpdate = true;
    },
  };
}

/* ── The arch on fire ──────────────────────────────────────── */

/** Burners round a burning arch, the balls of gas each shoots, and how far they go (m). */
const RING = { burners: 30, desk: 18, phone: 9, out: 34 };

/** Burners all round the arch, shooting out of it and in toward its middle, where you come through. */
function ringOfFire(time: { value: number }, phone: boolean) {
  const each = phone ? RING.phone : RING.desk;
  const n = RING.burners * each;
  const g = squares(n);
  const r = chance(907);
  // Where along the arch (-1 to 1), its place in the stream, a seed, and out (1) or in (-1).
  const from = Array.from({ length: n }, (_, i) => [
    ((Math.floor(i / each) + 0.5) / RING.burners) * 2 - 1,
    ((i % each) + r()) / each,
    r(),
    Math.floor(i / each) % 3 < 2 ? 1 : -1,
  ]);
  g.setAttribute('aFrom', new THREE.InstancedBufferAttribute(new Float32Array(from.flat()), 4));
  const mesh = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      uniforms: {
        ...AIR,
        uT: time,
        /** Half the arch's width, how long it burns, where you go through, how wide it opens, 0..1 alight. */
        uHalf: { value: 80 },
        uAge: { value: 0 },
        uThrough: { value: 0 },
        uOpen: { value: 0 },
        uOn: { value: 0 },
      },
      vertexShader: `attribute vec4 aFrom; uniform float uT; uniform float uHalf; uniform float uAge; uniform float uThrough; uniform float uOpen; uniform float uOn;
        varying vec2 vU; varying float vSeed; varying float vK; varying float vA; varying vec3 vW;
        void main(){
          vU = uv - 0.5; vSeed = aFrom.z; float u = abs(aFrom.x);
          float k = fract(uT * 1.5 + aFrom.y); vK = k;
          vec2 at = vec2(aFrom.x * uHalf, ${ARCH.toFixed(1)} * (1.0 - pow(u, 2.6)));
          vec2 out1 = normalize(vec2(sign(aFrom.x) * ${(ARCH * 2.6).toFixed(1)} * pow(u, 1.6) / uHalf, 1.0));
          // It runs up both legs and meets at the crown.
          float ran = smoothstep(0.0, 0.25, uAge * 3.4 - (1.0 - u));
          float rise = 1.0 - pow(1.0 - k, 1.9);
          vec2 way = out1 * ${RING.out.toFixed(1)} * (0.7 + 0.45 * fract(aFrom.z * 13.0));
          // The ring closes in, and draws back where you come through.
          if (aFrom.w < 0.0) way = (vec2(uThrough, 9.0) - at) * 0.72 * smoothstep(0.1, 0.5, uAge) * (1.0 - 0.72 * uOpen);
          vec2 a = vec2(cos(aFrom.z * 211.0), sin(aFrom.z * 211.0));
          vec2 p = at + way * rise * ran + a * (0.6 + 6.0 * k) + vec2(0.0, 7.0 * k * k);
          vec3 w = (modelMatrix * vec4(p, a.x * 4.0 * k, 1.0)).xyz;
          vec3 side = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
          vec3 up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
          vA = ran * uOn * smoothstep(0.0, 0.05, k) * pow(1.0 - k, 0.9);
          w += (side * position.x + up * position.y * 1.25) * (6.5 + 13.0 * k) * step(0.004, vA);
          vW = w; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
        }`,
      fragmentShader: `varying vec2 vU; varying float vSeed; varying float vK; varying float vA; varying vec3 vW; uniform float uT; ${AIR_GLSL}
        ${PUFF_GLSL}
        void main(){
          if (vA < 0.004) discard;
          gl_FragColor = burning(vK, puff(vU, vK, vSeed, uT) * vA * 0.85) * (1.0 - 0.6 * marsHaze(vW));
        }`,
      ...BURNS,
    }),
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = 6;
  mesh.visible = false;
  return mesh;
}

/* ── Fire as you move ──────────────────────────────────────── */

/** From this speed fire peels off the nose, and at the second it is full (m/s). */
export const PEEL = { from: 128, full: 165 };
/** Balls of fire that peel off the front of your ship: how many, and how far back at the hottest (m). */
const TONGUES = { n: 72, long: 6.5 };
/** Sparks round you at top speed. */
export const SPARKS = { desk: 90, phone: 45 };
/** The box of air they hang in, round your ship (m). */
const BOX = [74, 30, 130] as const;

/** Fire torn back off the nose and the front of both wings, out and up past them: the ship itself
 * stays clear. */
function peel(time: { value: number }) {
  const g = squares(TONGUES.n);
  // Out along the wing, -1 to 1, a seed, and its place in the stream.
  const r = chance(389);
  const from = Array.from({ length: TONGUES.n }, (_, i) => [
    // Three to a wing.
    [-1, -0.8, -0.6, 0.6, 0.8, 1][i % 6],
    r(),
    (Math.floor(i / 6) + r()) / (TONGUES.n / 6),
  ]);
  g.setAttribute('aFrom', new THREE.InstancedBufferAttribute(new Float32Array(from.flat()), 3));
  const mesh = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      uniforms: { ...AIR, uT: time, uHeat: { value: 0 } },
      vertexShader: `attribute vec3 aFrom; uniform float uHeat; uniform float uT;
        varying vec2 vU; varying float vSeed; varying float vK; varying float vA;
        void main(){
          vU = uv - 0.5; vSeed = aFrom.y; float out1 = abs(aFrom.x);
          float k = fract(uT * 4.0 + aFrom.z); vK = 0.16 + 0.84 * k;
          float long1 = ${TONGUES.long.toFixed(1)} * uHeat * (0.45 + 0.75 * out1);
          vec3 a = vec3(aFrom.x * 2.5, 0.1 + 0.35 * (1.0 - out1), 2.4 - 2.6 * out1);
          vec3 go = normalize(vec3(aFrom.x * 0.20, 0.10 + 0.16 * (1.0 - out1), -1.0));
          vec3 p = a + go * k * long1 + vec3(cos(aFrom.y * 97.0), sin(aFrom.y * 97.0), 0.0) * 0.3 * k;
          vec3 w = (modelMatrix * vec4(p, 1.0)).xyz;
          vec3 side = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
          vec3 up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
          w += (side * position.x + up * position.y) * (0.75 + 0.95 * k) * (0.5 + 0.5 * uHeat);
          vA = uHeat * smoothstep(0.0, 0.1, k) * (1.0 - k) * 0.55;
          gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
        }`,
      fragmentShader: `varying vec2 vU; varying float vSeed; varying float vK; varying float vA; uniform float uT; ${AIR_GLSL}
        ${PUFF_GLSL}
        void main(){
          if (vA < 0.004) discard;
          gl_FragColor = burning(vK, puff(vU, vK, vSeed, uT) * vA);
        }`,
      ...BURNS,
    }),
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = 7;
  mesh.visible = false;
  return mesh;
}

/** Sparks that hang in the air round you, drawn out along your way as you rush past them. */
function rushing(time: { value: number }, phone: boolean) {
  const n = phone ? SPARKS.phone : SPARKS.desk;
  const g = new THREE.InstancedBufferGeometry();
  const quad = new THREE.PlaneGeometry(1, 1);
  g.index = quad.index;
  g.setAttribute('position', quad.attributes.position);
  g.setAttribute('uv', quad.attributes.uv);
  const seeds = Float32Array.from({ length: n * 3 }, chance(271));
  g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 3));
  g.instanceCount = n;
  const box = BOX.map((v) => v.toFixed(1)).join(', ');
  const mesh = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      uniforms: {
        uT: time,
        uHeat: { value: 0 },
        uAt: { value: new THREE.Vector3() },
        uGo: { value: new THREE.Vector3(0, 0, 1) },
      },
      vertexShader: `attribute vec3 aSeed; uniform float uT; uniform float uHeat; uniform vec3 uAt; uniform vec3 uGo;
        varying vec2 vU; varying float vA; varying float vS;
        void main(){
          vU = uv; vS = aSeed.y; vec3 box = vec3(${box});
          vec3 mid = uAt + uGo * 34.0 + vec3(0.0, 11.0, 0.0);
          vec3 drift = vec3(sin(uT * 0.7 + aSeed.x * 40.0), uT * 1.4, cos(uT * 0.6 + aSeed.z * 40.0)) * 1.5;
          vec3 off = fract(aSeed + (drift - mid) / box) - 0.5;
          vec3 p = mid + off * box; vec3 eye = cameraPosition - p; float far = length(eye);
          vec3 across = normalize(cross(uGo, eye));
          p += uGo * position.y * (1.5 + 6.0 * uHeat) * (0.4 + aSeed.x) + across * position.x * (0.07 + far * 0.0035);
          vec3 e = abs(off) * 2.0; vA = uHeat * (1.0 - smoothstep(0.75, 1.0, max(e.x, max(e.y, e.z)))) * smoothstep(5.0, 14.0, far);
          gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: `varying vec2 vU; varying float vA; varying float vS;
        void main(){
          float a = vA * (1.0 - abs(vU.x - 0.5) * 2.0) * smoothstep(0.0, 0.8, vU.y) * smoothstep(1.0, 0.93, vU.y);
          if (a < 0.004) discard;
          gl_FragColor = vec4(mix(vec3(1.0, 0.40, 0.06), vec3(1.0, 0.76, 0.32), vS * vU.y), a);
        }`,
      transparent: true,
      depthWrite: false,
      fog: false,
      toneMapped: false,
      side: THREE.DoubleSide,
    }),
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = 7;
  mesh.visible = false;
  return mesh;
}

/* ── All of it ─────────────────────────────────────────────── */

export interface FireView {
  group: THREE.Group;
  /** Moves every fire on to time `t`; answers with what you hear of it. */
  update(rally: Rally | null, t: number, dt: number): FireSound[];
}

const smooth = (a: number, b: number, v: number) => {
  const u = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return u * u * (3 - 2 * u);
};

/** The copper of the mouths: a drawing for each run, so those behind you cost nothing. */
export function mouthsCopper(): THREE.Group {
  const group = new THREE.Group();
  const metal = copperSkin();
  const sun = new THREE.Vector3(...MARS_LIGHT);
  for (const k of AVENUES) {
    const f = new Forge();
    run(
      f,
      MOUTHS.filter((m) => {
        const before = GATES[k].s - m.s;
        return (before > 0 && before < 300) || (k === 0 && m.s > GATES[9].s);
      }),
    );
    group.add(f.finish(sun, [], [], metal));
  }
  group.position.y = MARS_GROUND;
  return group;
}

export function fireView(phone = false): FireView {
  const group = new THREE.Group();
  const time = { value: 0 };
  const jets = blasts(time, phone);
  jets.mesh.position.y = MARS_GROUND;
  const wall = ringOfFire(time, phone);
  const nose = peel(time);
  const past = rushing(time, phone);
  group.add(jets.mesh, wall, nose, past);
  group.userData.rallyFire = true;
  let fires = newFires();
  let heat = 0;
  let racing = false;
  return {
    group,
    update(rally, t, dt) {
      time.value = t;
      const on = !!rally && rally.phase !== 'grid';
      if (on !== racing) {
        racing = on;
        fires = newFires();
        heat = 0;
      }
      const heard = rally && on ? lightFires(fires, rally.racers, t) : [];
      fires.mouths.forEach((b, i) => {
        jets.set(i, b.at, b.strong);
      });

      const w = fires.wall;
      wall.visible = !!w;
      if (w) {
        const g = GATES[w.gate];
        const feet = gateFeet(g);
        const u = (wall.material as THREE.ShaderMaterial).uniforms;
        wall.position.set(g.x, MARS_GROUND + Math.min(feet[0][1], feet[1][1]), g.z);
        wall.rotation.y = g.yaw;
        u.uHalf.value = Math.hypot(feet[1][0] - feet[0][0], feet[1][2] - feet[0][2]) / 2;
        u.uAge.value = t - w.at;
        u.uThrough.value = w.off;
        u.uOpen.value = 1 - smooth(-0.1, 0.55, w.left);
        u.uOn.value = smooth(-1.5, -0.3, w.left) * (1 - smooth(3, 4, t - w.at));
      }

      const you = rally && on ? yourRacer(rally) : null;
      const hot = you ? smooth(PEEL.from, PEEL.full, you.speed / RALLY_PACE) : 0;
      heat += (hot - heat) * Math.min(1, dt * 3);
      nose.visible = past.visible = !!you && heat > 0.02;
      if (you && nose.visible) {
        nose.position.set(...you.pos);
        nose.rotation.set(-you.pitch, you.yaw, you.roll, 'YXZ');
        (nose.material as THREE.ShaderMaterial).uniforms.uHeat.value = heat;
        const u = (past.material as THREE.ShaderMaterial).uniforms;
        u.uHeat.value = heat;
        u.uAt.value.set(...you.pos);
        u.uGo.value.set(Math.sin(you.heading), 0, Math.cos(you.heading));
      }
      return heard;
    },
  };
}
