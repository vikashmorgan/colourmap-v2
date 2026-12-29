/**
 * The fire of the Mars Rally, drawn (docs/specs/drive-space.md, "Round 50: fire in the rally, and
 * nothing flat over the track"): copper mouths that blast in a run ahead of you, the arch that
 * bursts into a wall of fire and opens for you, fire peeling back off your ship's nose, and sparks
 * flying past. When each goes off is lib/art/space-rally-fire.ts. Four drawings in all, beside the
 * copper of the mouths.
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

/** The colours of a flame by its heat, from smoky red to a pale gold core. */
const HEAT_GLSL = `const vec3 RED = vec3(0.72, 0.10, 0.02); const vec3 ORANGE = vec3(1.0, 0.40, 0.06); const vec3 GOLD = vec3(1.0, 0.76, 0.32);
  vec3 fireOf(float h){
    vec3 c = mix(vec3(0.26, 0.05, 0.025), RED, smoothstep(0.0, 0.22, h));
    c = mix(c, ORANGE, smoothstep(0.18, 0.50, h)); c = mix(c, GOLD, smoothstep(0.55, 0.92, h));
    return mix(c, vec3(1.0, 0.92, 0.66), smoothstep(0.90, 1.12, h));
  }
`;
/** Noise pulled into thin bright threads, the way burning gas is. */
const LICKS_GLSL = `float ridge(vec2 p){ return 1.0 - abs(2.0 * airNoise(p) - 1.0); }
  float licks(vec2 p, float t){
    vec2 q = p + 1.1 * (vec2(airNoise(p * 0.8 - vec2(0.0, t * 0.6)), airNoise(p * 0.8 + vec2(5.2, -t * 0.7))) - 0.5);
    return ridge(q - vec2(0.0, t)) * 0.50 + ridge(q * 2.1 + vec2(3.7, -t * 1.6)) * 0.32 + ridge(q * vec2(4.9, 3.6) - vec2(1.3, t * 2.4)) * 0.18;
  }`;

/** How high a mouth stands, how high its flame goes at top speed (m), and how long a blast lasts (s). */
export const MOUTH = { lip: 4.6, high: 52, life: 1.8 };
/** Cards to a mouth: the light on the sand, the glow, its flames, and its sparks. */
const CARDS = { desk: { flames: 3, sparks: 7 }, phone: { flames: 2, sparks: 4 } };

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
): Blasts {
  const { flames, sparks } = phone ? CARDS.phone : CARDS.desk;
  const each = 2 + flames + sparks;
  const n = mouths.length * each;
  const at = new Float32Array(n * 4);
  const look = new Float32Array(n * 2);
  const lit = new Float32Array(n * 2);
  mouths.forEach((m, i) => {
    for (let k = 0; k < each; k++) {
      const j = i * each + k;
      at.set([m.x, m.y + MOUTH.lip - 0.8, m.z, m.yaw], j * 4);
      // Kinds: 0 the light on the sand, 1 the glow, 2 a flame, 3 a spark.
      look.set([k < 2 ? k : k < 2 + flames ? 2 : 3, (i * 0.618 + k * 0.271) % 1], j * 2);
      lit.set([-99, 0], j * 2);
    }
  });
  const g = new THREE.InstancedBufferGeometry();
  const quad = new THREE.PlaneGeometry(1, 1);
  g.index = quad.index;
  g.setAttribute('position', quad.attributes.position);
  g.setAttribute('uv', quad.attributes.uv);
  g.setAttribute('aAt', new THREE.InstancedBufferAttribute(at, 4));
  g.setAttribute('aLook', new THREE.InstancedBufferAttribute(look, 2));
  const live = new THREE.InstancedBufferAttribute(lit, 2);
  live.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('aLit', live);
  g.instanceCount = n;
  const mesh = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      uniforms: { ...AIR, uT: time },
      vertexShader: `attribute vec4 aAt; attribute vec2 aLook; attribute vec2 aLit; uniform float uT;
        varying vec2 vU; varying vec2 vLook; varying float vAge; varying float vHot; varying vec3 vW;
        void main(){
          vU = uv; vLook = aLook; float seed = aLook.y;
          float age = (uT - aLit.x) / ${MOUTH.life.toFixed(2)}; vAge = clamp(age, 0.0, 1.0);
          // Up in a rush, then it lets go of the mouth and burns out climbing.
          float on = age < 0.0 || age > 1.0 ? 0.0 : aLit.y;
          float rush = 1.0 - pow(1.0 - clamp(age / 0.30, 0.0, 1.0), 3.0);
          float high = on * ${MOUTH.high.toFixed(1)} * rush * (0.86 + 0.14 * vAge);
          float dying = 1.0 - smoothstep(0.35, 1.0, vAge);
          vHot = on * rush * dying;
          vec3 foot = (modelMatrix * vec4(aAt.xyz, 1.0)).xyz;
          vec3 go = vec3(sin(aAt.w), 0.0, cos(aAt.w));
          vec3 side = normalize(vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]));
          vec3 up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
          vec3 w;
          if (aLook.x < 0.5) {
            float r = 2.0 * (4.0 + 30.0 * vHot);
            w = foot + vec3(position.x * r, ${(-MOUTH.lip + 1.6).toFixed(1)}, position.y * r);
          } else if (aLook.x < 1.5) {
            float r = 7.0 + high * 1.5;
            w = foot + vec3(0.0, 1.0 + high * 0.45, 0.0) + (side * position.x + up * position.y) * r;
          } else if (aLook.x < 2.5) {
            // A pilot flame always burns in the bowl.
            float tall = 4.2 + high * (0.72 + 0.28 * seed);
            float wide = 4.4 + high * 0.62;
            // It leans the way you race, more the higher it goes.
            w = foot + side * (position.x + (seed - 0.5) * 0.25) * wide + vec3(0.0, uv.y * tall, 0.0);
            w += go * uv.y * uv.y * high * 0.42;
          } else {
            float k = vAge; vec2 a = sin(vec2(seed * 61.0, seed * 97.0));
            float far = on * (1.0 - pow(1.0 - k, 2.0));
            w = foot + vec3(a.x, 0.0, a.y) * 17.0 * far + go * 22.0 * far;
            w.y += far * ${(MOUTH.high * 1.15).toFixed(1)} * (0.45 + 0.55 * seed) - 16.0 * k * k * on;
            w += (side * position.x + up * position.y) * (0.5 + 0.7 * seed) * step(0.001, on);
          }
          vW = w; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
        }`,
      fragmentShader: `varying vec2 vU; varying vec2 vLook; varying float vAge; varying float vHot; varying vec3 vW;
        uniform float uT; ${AIR_GLSL}
        ${HEAT_GLSL}
        ${LICKS_GLSL}
        void main(){
          vec3 c; float a; vec2 q = vU - 0.5; float s = vLook.y * 37.0;
          if (vLook.x < 1.5) {
            float d = max(0.0, 1.0 - length(q) * 2.0);
            c = mix(RED, ORANGE, d); a = d * d * (vLook.x < 0.5 ? 0.10 + 0.62 * vHot : 0.10 + 0.42 * vHot);
          } else if (vLook.x < 2.5) {
            float y = vU.y; float gone = smoothstep(0.30, 1.0, vAge) * step(0.001, vHot);
            float n = licks(vec2(q.x * 3.4 + s, y * 1.7), uT * 2.3);
            float sway = (airNoise(vec2(y * 2.3 - uT * 2.1, s)) - 0.5) * 0.42 * y;
            // A jet: narrow where it leaves the mouth, full above, torn to threads at the top.
            float wide = 0.10 + 0.34 * smoothstep(0.0, 0.5, y) * (1.0 - 0.45 * y);
            float d = 1.0 - abs(q.x - sway * smoothstep(0.0, 0.4, y)) / wide;
            // Burning out, its foot lets go of the mouth.
            d -= 1.5 * gone * (1.0 - y) + 0.55 * gone;
            float dens = d + (n - 0.62) * (1.1 + 1.5 * y) - 0.75 * y * y;
            a = smoothstep(0.0, 0.34, dens) * smoothstep(1.0, 0.82, y);
            float heat = clamp(dens * (0.62 - 0.12 * y) + (n - 0.60) * 1.5 - 0.40 * gone + 0.20, 0.0, 1.05);
            c = fireOf(heat);
          } else {
            a = smoothstep(0.5, 0.1, length(q)) * smoothstep(1.0, 0.5, vAge) * smoothstep(0.0, 0.06, vAge); c = mix(ORANGE, GOLD, vLook.y);
          }
          if (a < 0.004) discard;
          gl_FragColor = vec4(mix(marsAir(c, vW), c, 0.55), a);
        }`,
      transparent: true,
      depthWrite: false,
      fog: false,
      toneMapped: false,
      side: THREE.DoubleSide,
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

/** How far the fire reaches past the arch, to the sides and over the top (m). */
const PAST = { side: 16, top: 30 };

function wallOfFire(time: { value: number }) {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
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
      vertexShader: `varying vec2 vP; varying vec3 vW; uniform float uHalf;
        void main(){
          vP = vec2(position.x * 2.0 * (uHalf + ${PAST.side.toFixed(1)}), uv.y * ${(ARCH + PAST.top).toFixed(1)} - 2.0);
          vec4 w = modelMatrix * vec4(vP, 0.0, 1.0); vW = w.xyz;
          gl_Position = projectionMatrix * viewMatrix * w;
        }`,
      fragmentShader: `varying vec2 vP; varying vec3 vW; uniform float uT; uniform float uHalf; uniform float uAge;
        uniform float uThrough; uniform float uOpen; uniform float uOn; ${AIR_GLSL}
        ${HEAT_GLSL}
        ${LICKS_GLSL}
        void main(){
          float u = abs(vP.x) / uHalf; float in1 = min(u, 1.0);
          float crown = ${ARCH.toFixed(1)} * (1.0 - pow(in1, 2.6));
          float steep = ${(ARCH * 2.6).toFixed(1)} * pow(in1, 1.6) / uHalf;
          float n = licks(vP * vec2(0.060, 0.030), uT * 1.7);
          // It runs up both legs and meets at the crown, then falls in to fill the gate.
          float ran = smoothstep(0.0, 0.25, uAge * 3.4 - (1.0 - in1));
          float full = smoothstep(0.12, 0.55, uAge - 0.18 * (1.0 - in1));
          float over = (vP.y - crown) / sqrt(1.0 + steep * steep) + max(0.0, u - 1.0) * uHalf;
          float tongue = (3.0 + 34.0 * n * n) * ran;
          float rim = smoothstep(-2.4, 0.2, over) * smoothstep(tongue, tongue * 0.3, over) * ran;
          float y = vP.y / max(crown, 1.0);
          float thick = 0.62 + (n - 0.55) * 2.1 + 0.30 * (1.0 - y) + 0.35 * smoothstep(-12.0, 0.0, over) - 1.3 * (1.0 - full);
          float sheet = step(over, 0.0) * smoothstep(0.0, 0.40, thick);
          // It opens where you come through, burning brightest round the hole.
          float r = length((vP - vec2(uThrough, 9.0)) * vec2(1.0, 1.35)) - uOpen * uHalf * 1.25;
          float torn = r + (0.6 - n) * 30.0;
          float hole = smoothstep(0.0, 5.0, torn);
          float lip = hole * smoothstep(16.0, 2.0, torn) * step(0.01, uOpen);
          sheet = max(sheet * hole, lip * full * step(over, 0.0));
          float a = max(rim, sheet * 0.94) * uOn;
          if (a < 0.004) discard;
          float heat = max(rim * (0.80 - 0.7 * over / max(tongue, 1.0) + (n - 0.6)), step(over, 0.0) * (0.30 + 0.26 * thick * n + (n - 0.62) * 1.6 + 0.28 * lip));
          vec3 c = fireOf(clamp(heat, 0.0, 1.05)) ;
          gl_FragColor = vec4(mix(marsAir(c, vW), c, 0.6), a);
        }`,
      transparent: true,
      depthWrite: false,
      fog: false,
      toneMapped: false,
      side: THREE.DoubleSide,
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
/** Tongues of fire that peel off the front of your ship: how many, and how long at the hottest (m). */
const TONGUES = { n: 16, long: 5.5 };
/** Sparks round you at top speed. */
export const SPARKS = { desk: 90, phone: 45 };
/** The box of air they hang in, round your ship (m). */
const BOX = [74, 30, 130] as const;

/** Fire torn back off the nose and the front of both wings, out and up past them: the ship itself
 * stays clear. */
function peel(time: { value: number }) {
  const g = new THREE.InstancedBufferGeometry();
  const quad = new THREE.PlaneGeometry(1, 1);
  g.index = quad.index;
  g.setAttribute('position', quad.attributes.position);
  g.setAttribute('uv', quad.attributes.uv);
  // Out along the wing, -1 to 1, and a seed.
  const from = Float32Array.from({ length: TONGUES.n * 2 }, (_, i) => {
    const k = Math.floor(i / 2);
    return i % 2 ? (k * 0.618) % 1 : ((k + 0.5) / TONGUES.n) * 2 - 1;
  });
  g.setAttribute('aFrom', new THREE.InstancedBufferAttribute(from, 2));
  g.instanceCount = TONGUES.n;
  const mesh = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      uniforms: { ...AIR, uT: time, uHeat: { value: 0 } },
      vertexShader: `attribute vec2 aFrom; uniform float uHeat; uniform float uT;
        varying vec2 vU; varying float vSeed; varying float vOut;
        void main(){
          vU = uv; vSeed = aFrom.y; float out1 = abs(aFrom.x); vOut = out1;
          float beat = 0.75 + 0.25 * sin(uT * (17.0 + 9.0 * aFrom.y) + aFrom.y * 50.0);
          float long1 = ${TONGUES.long.toFixed(1)} * uHeat * beat * (0.45 + 0.75 * out1);
          vec3 a = vec3(aFrom.x * 2.5, 0.1 + 0.35 * (1.0 - out1), 2.4 - 2.6 * out1);
          vec3 go = normalize(vec3(aFrom.x * 0.20, 0.10 + 0.16 * (1.0 - out1), -1.0));
          vec3 w = (modelMatrix * vec4(a + go * uv.y * long1, 1.0)).xyz;
          vec3 way = normalize(mat3(modelMatrix) * go);
          vec3 across = normalize(cross(way, cameraPosition - w));
          w += across * position.x * (0.35 + 0.55 * uv.y) * (0.6 + uHeat);
          gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
        }`,
      fragmentShader: `varying vec2 vU; varying float vSeed; varying float vOut; uniform float uT; uniform float uHeat; ${AIR_GLSL}
        ${HEAT_GLSL}
        ${LICKS_GLSL}
        void main(){
          float x = abs(vU.x - 0.5) * 2.0;
          float n = licks(vec2(vU.x * 1.6 + vSeed * 31.0, vU.y * 1.4), uT * 5.0);
          float dens = 1.0 - x + (n - 0.62) * 1.7 - 0.8 * vU.y * vU.y;
          float a = smoothstep(0.05, 0.55, dens) * smoothstep(0.0, 0.10, vU.y) * smoothstep(1.0, 0.7, vU.y) * uHeat * mix(0.35, 0.95, vOut);
          if (a < 0.004) discard;
          gl_FragColor = vec4(fireOf(clamp(0.45 + 0.4 * dens - 0.45 * vU.y + (n - 0.6), 0.0, 1.0)), a);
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
        ${HEAT_GLSL}
        void main(){
          float a = vA * (1.0 - abs(vU.x - 0.5) * 2.0) * smoothstep(0.0, 0.8, vU.y) * smoothstep(1.0, 0.93, vU.y);
          if (a < 0.004) discard;
          gl_FragColor = vec4(mix(ORANGE, GOLD, vS * vU.y), a);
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
  const wall = wallOfFire(time);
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
