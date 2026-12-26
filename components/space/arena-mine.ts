/**
 * The Miners' Market: a fight at the bottom of a dead mine's round shaft (lib/art/miners-pit.ts), in a
 * dusty ring with stone seats round it, people on them, and a market under cloth and iron behind. One
 * patch of sun falls on the ring; one thread of the red still runs down a slot in the far wall. The
 * Force cracks the ring open and the red shoots up through it.
 */

import * as THREE from 'three';
import { ARENAS, FLOOR_R, FORCE } from '@/lib/art/duel-arenas';
import { BOWLS, chance, SHAFT, TUNNEL, WAY } from '@/lib/art/miners-pit';
import {
  type ArenaView,
  blows,
  floorMesh,
  floorSkin,
  floorState,
  freeAll,
  heldFor,
  NEAR,
  NEAR_GLSL,
  NOISE_ONLY,
  shaftOfLight,
  specks,
  TAU,
  V,
} from './arena-kit';
import { PULSE } from './copper';
import { LIQUID } from './deep-mine-skin';
import { fireBowls } from './fire-bowls';
import { NOISE } from './hull-skin';
import { PIT_BEAM, PIT_LIGHT, PIT_SUN } from './pit-kit';
import { pitMarket } from './pit-market';
import { TALL, trueSize } from './true-size';

const { wind, land, over, r: JET } = FORCE.mine;
const num = (v: number) => v.toFixed(3);

/** Trodden dust over old slabs, an iron plate in the middle, and the mine's rails up to the ring. */
const LOOK = `
  float wide = cFbm(vec3(vF * 0.22, 3.0)); float fine = cFbm(vec3(vF * 1.7, 6.0)); float grit = cNoise(vec3(vF * 14.0, 1.0));
  // Slabs in rings, showing only where feet have swept the dust off them.
  float ring = r / 2.6; float k = floor(ring); float n = max(1.0, k * 6.0); float s = a / 6.2832 * n + 0.37 * k;
  float jr = min(fract(ring), 1.0 - fract(ring)) * 2.6; float js = k < 1.0 ? 9.0 : min(fract(s), 1.0 - fract(s)) * 6.2832 * r / n;
  float joint = smoothstep(0.03 + px, 0.008, min(jr, js));
  vec3 slab = mix(vec3(0.060, 0.040, 0.031), vec3(0.145, 0.096, 0.071), 0.55 * wide + 0.45 * fine) * (0.86 + 0.28 * cHash(vec3(k, floor(s), 1.0)));
  // The dust itself: swept round by the fights, thick against the kerb.
  float sweep = cFbm(vec3(r * 1.5, a * 2.2 + 0.25 * r, 9.0)); float dust = smoothstep(0.27, 0.58, 0.55 * wide + 0.45 * sweep + 0.22 * smoothstep(8.0, 14.0, r) - 0.05);
  vec3 sand = mix(vec3(0.150, 0.088, 0.054), vec3(0.265, 0.165, 0.104), 0.6 * sweep + 0.4 * fine) * (0.92 + 0.16 * grit);
  vec3 c = mix(slab * (1.0 - 0.6 * joint), sand, 0.88 * dust); float crack = joint * (1.0 - 0.75 * dust);
  // The plate the lift once stood on, riveted iron, rubbed bright by feet.
  float plate = smoothstep(2.42 + px, 2.42 - px, r); float rivet = smoothstep(0.07, 0.045, length(vec2((fract(a * 16.0 / 6.2832) - 0.5) * r * 0.3927, r - 2.2)));
  float seam = stroke(r - 2.42, 0.05, px); float cross_ = min(abs(vF.x), abs(vF.y)); float split = smoothstep(0.03 + px, 0.012, cross_) * plate;
  vec3 iron = mix(vec3(0.050, 0.033, 0.026), vec3(0.150, 0.088, 0.058), fine); c = mix(c, iron, plate * (1.0 - 0.45 * dust)); c *= 1.0 + 0.8 * rivet * plate; crack = max(crack * (1.0 - plate), max(seam, split));
  // Where the fight ends: one worn copper line.
  float line = stroke(r - ${num(FLOOR_R - 0.35)}, 0.055, px); c = mix(c, vec3(0.62, 0.34, 0.17), line * (0.55 + 0.45 * (1.0 - dust)));
  // Outside the ring: rails on their sleepers, up both ways.
  float x = abs(vF.x); float out_ = smoothstep(${num(TUNNEL.railsStop)}, ${num(TUNNEL.railsStop + 0.1)}, abs(vF.y));
  float tie = smoothstep(0.12, 0.09, abs(fract(vF.y / 0.7) - 0.5) * 0.7) * smoothstep(0.68, 0.65, x) * out_; c = mix(c, vec3(0.078, 0.050, 0.034) * (0.6 + 0.8 * fine), 0.8 * tie);
  float rail = smoothstep(0.045 + px, 0.03, abs(x - ${num(TUNNEL.gauge / 2)})) * out_; c = mix(c, vec3(0.36, 0.215, 0.14), rail);
  // The seats shade what lies under them, and lamps warm the ways.
  c *= 1.0 - 0.5 * smoothstep(17.0, 27.0, r);
  diffuseColor.rgb = c * (1.0 - 0.6 * crack); fMetal = clamp(0.8 * rail + 0.6 * line + 0.55 * plate * (1.0 - dust), 0.0, 0.85); fRough = mix(0.92, 0.5, max(max(line, rail), plate * 0.7));
  fHigh = 0.005 * fine + 0.003 * grit * dust + 0.012 * rivet * plate - 0.012 * crack + 0.02 * rail;
  // A blow lights the cracks: the red is still down there.
  float sun = sunAt(vec3(vF.x, 0.0, vF.y)); c = diffuseColor.rgb;
  float hit = struck(vF); float beat = floorBreath(r * 0.09); float inside = smoothstep(${num(FLOOR_R + 0.4)}, ${num(FLOOR_R)}, r);
  fGlow = mix(uBody, uHot, clamp(0.2 + 0.5 * hit, 0.0, 1.0)) * crack * inside * (0.05 + 0.10 * beat + 2.2 * hit) + uHot * line * (0.05 + 0.8 * hit) + uBody * 0.10 * hit * inside;
  // The bowls light the dust round them, never quite still.
  float fires = 0.0; for (int i = 0; i < ${BOWLS.length}; i++) { vec2 q = vF - uFlare[i].xy; fires += (0.75 + 0.9 * uFlare[i].z + 0.18 * cNoise(vec3(uPulse * 3.1, float(i) * 5.0, 1.0))) / (0.8 + 0.7 * dot(q, q)); }
  fGlow += c * vec3(1.9, 0.78, 0.24) * fires;
  fGlow += c * vec3(1.4, 0.90, 0.53) * sun * (1.0 - 0.7 * fMetal);
  if (uForce.z >= 0.0 && uForce.z < ${num(over)}) {
    float d = length(vF - uForce.xy); float soon = smoothstep(0.0, ${num(wind)}, uForce.z) * smoothstep(${num(over)}, ${num(land)}, uForce.z);
    // The ground splits: the cracks nearby fill first, then the hole opens.
    float ragged = d + 0.5 * (cFbm(vec3((vF - uForce.xy) * 2.2, 4.0)) - 0.5); float hole = smoothstep(${num(JET)} * soon + px, ${num(JET)} * soon - px, ragged);
    float vein = smoothstep(0.035, 0.0, abs(cNoise(vec3(vF * 1.6, 7.0)) - 0.5)) * exp(-max(d - ${num(JET)}, 0.0) * 1.0);
    diffuseColor.rgb *= 1.0 - hole; fMetal *= 1.0 - hole;
    fGlow += uHot * (1.7 * hole + stroke(d - ${num(JET)}, 0.07, px) * 1.6 + (1.3 * vein + 0.30 * exp(-max(d - ${num(JET)}, 0.0) * 1.1)) * soon);
  }`;

const LIQUID_PARS = `uniform vec3 uFlare[${BOWLS.length}]; uniform vec3 uBody; uniform vec3 uHot; ${PIT_LIGHT}`;

/** The shaft's wall, cut by hand, with a ledge winding up it, and the slot in its far side. */
function wall(fine: number): THREE.Mesh {
  const { r, pitch, turns, step } = SHAFT;
  const across = Math.round(220 * fine);
  const rows: number[] = [];
  for (let k = 0; k <= turns; k++)
    for (const f of [0, 0.02, 0.04, 0.35, 0.7, 0.985]) rows.push(k + f);
  const at: number[] = [];
  const foot: number[] = [];
  const index: number[] = [];
  for (let i = 0; i <= across; i++) {
    const s = i / across;
    const a = -Math.PI / 2 + s * TAU;
    for (const q of rows) {
      const k = Math.floor(q);
      const f = q - k;
      const ledge = k > 0 && f < 0.02;
      const out = r + k * step - (ledge ? step : 0);
      const y = Math.max(-0.3, (k + Math.max(0, f - 0.04) / 0.96 - 1 + s) * pitch);
      at.push(Math.cos(a) * out, y, Math.sin(a) * out);
      foot.push(f < 0.04 ? 0 : f);
    }
  }
  const n = rows.length;
  for (let i = 0; i < across; i++)
    for (let j = 0; j < n - 1; j++) {
      const p = i * n + j;
      index.push(p, p + 1, p + n, p + n, p + 1, p + n + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setAttribute('aFoot', new THREE.Float32BufferAttribute(foot, 1));
  g.setIndex(index);
  const m = new THREE.Mesh(g, rock(false));
  m.name = 'wall';
  return m;
}

/** The stone of the shaft: `slot` paints the two sides of the slot, else the round wall. */
function rock(slot: boolean) {
  const { r, turns, pitch, slot: half, slotHigh } = SHAFT;
  const { wide, high } = TUNNEL;
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { uT: PULSE },
    vertexShader: `attribute float aFoot; varying float vFoot; varying vec3 vP; varying vec3 vEye;
      void main(){ vFoot = aFoot; vP = position; vEye = (inverse(modelViewMatrix) * vec4(0.0, 0.0, 0.0, 1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `varying float vFoot; varying vec3 vP; varying vec3 vEye; uniform float uT; ${NOISE_ONLY} ${PIT_LIGHT}
      void main(){ vec3 p = vP;
        ${slot ? '' : `if (abs(p.x) < ${num(half)} && p.z < 0.0 && p.y < ${num(slotHigh)}) discard;`}
        vec3 n = normalize(cross(dFdx(p), dFdy(p))); if (dot(n, vEye - p) < 0.0) n = -n;
        float up = smoothstep(0.7, 0.95, n.y); float a = atan(p.z, p.x); float far = length(p - vEye); float w = a * ${num(r)};
        // Beds of stone, and rows of short slanting strokes where the picks went in.
        float bed = cNoise(vec3(p.y * 0.55 + 0.8 * cNoise(p * 0.12), 2.0, 5.0)); float mid = cFbm(p * 0.35); float fine = cFbm(p * 1.9);
        float course = p.y * 0.8 + 0.5 * cNoise(p * 0.25); float row = floor(course); 
        float cut = cNoise(vec3((w + 0.5 * p.y) * 2.2, p.y * 0.35, 3.0)); cut = mix(0.5, cut, smoothstep(75.0, 22.0, far));
        float shelf = smoothstep(0.44, 0.49, abs(fract(course) - 0.5));
        vec3 c = mix(vec3(0.078, 0.047, 0.034), vec3(0.205, 0.130, 0.093), 0.45 * bed + 0.35 * mid + 0.2 * fine);
        c *= (0.93 + 0.14 * cut) * (0.88 + 0.24 * cHash(vec3(row, 3.0, 1.0))) * (1.0 - 0.15 * shelf);
        c = mix(c, vec3(0.30, 0.18, 0.11), up * 0.6);
        float high = clamp(p.y / ${num((turns - 1) * pitch)}, 0.0, 1.0); float sky = mix(0.05, 0.62, high * high) * mix(0.55, 1.5, up);
        if (up < 0.5) sky *= 0.45 + 0.55 * smoothstep(0.0, 0.32, vFoot);
        vec3 lit = vec3(0.80, 0.60, 0.50) * sky + vec3(3.4, 2.2, 1.28) * sunAt(p) * max(dot(n, SUN), 0.0) * (0.85 + 0.3 * cut);
        lit += vec3(0.34, 0.2, 0.115) * 0.4 * exp(-p.y * 0.075);
        // The market's lamps on the rock behind it.
        lit += vec3(0.95, 0.46, 0.17) * 0.6 * exp(-pow((p.y - 8.6) * 0.27, 2.0)) * (0.35 + 0.65 * pow(0.5 + 0.5 * cos((a + 1.5708) * 26.0), 2.0)) * smoothstep(3.0, 7.0, abs(p.x));
        float red = ${slot ? '1.0' : `(p.z < 0.0 ? exp(-max(abs(p.x) - ${num(half)}, 0.0) * 0.4) : 0.0)`};
        lit += vec3(1.0, 0.13, 0.03) * red * (0.55 + 0.12 * sin(uT * 0.8)) * smoothstep(${num(slotHigh + 8)}, 0.0, p.y) * ${slot ? '1.6' : '0.6'};
        ${
          slot
            ? ''
            : `// The tunnel's mouth, black inside its timbers.
        if (p.z > 0.0) { float in_ = smoothstep(${num(wide / 2 + 0.05)}, ${num(wide / 2 - 0.2)}, abs(p.x)) * smoothstep(${num(high + 0.05)}, ${num(high - 0.2)}, p.y); c *= 1.0 - 0.97 * in_; }`
        }
        gl_FragColor = vec4(dusty(c * lit, p, vEye), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

/** The slot: two sides of rock, and deep in it the last thread of the red, still falling. */
function thread(): THREE.Object3D[] {
  const { r, slot: x, slotHigh: h } = SHAFT;
  const [z0, z1] = [-r + 0.6, -r - 24];
  const at: number[] = [];
  for (const s of [-x, x])
    for (const [y, z] of [
      [-1, z0],
      [-1, z1],
      [h, z1],
      [-1, z0],
      [h, z1],
      [h, z0],
    ])
      at.push(s, y, z);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setAttribute('aFoot', new THREE.Float32BufferAttribute(new Array(12).fill(0.6), 1));
  const run = new THREE.Mesh(
    new THREE.PlaneGeometry(x * 2, h + 1).translate(0, h / 2 - 0.5, -r - 8),
    new THREE.ShaderMaterial({
      uniforms: { uT: PULSE },
      toneMapped: false,
      vertexShader: `varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `varying vec2 vP; uniform float uT; ${NOISE_ONLY}
        void main(){ float x = vP.x + 0.10 * (cNoise(vec3(vP.y * 0.25 + uT * 1.6, 1.0, uT * 0.2)) - 0.5);
          float run = cNoise(vec3(x * 7.0, vP.y * 0.5 + uT * 5.0, 2.0)); float w = 0.17 + 0.05 * run; float core = smoothstep(w, w - 0.09, abs(x));
          vec3 c = vec3(0.035, 0.010, 0.006) + vec3(0.28, 0.038, 0.010) * exp(-abs(x) * 1.9) + vec3(0.52, 0.09, 0.02) * exp(-max(vP.y, 0.0) * 0.55);
          c = mix(c, mix(vec3(0.74, 0.17, 0.045), vec3(0.95, 0.52, 0.24), smoothstep(0.35, 0.8, run)), core);
          gl_FragColor = vec4(c, 1.0); }`,
    }),
  );
  return [new THREE.Mesh(g, rock(true)), run];
}

/** The jet: a column of the lake that shoots up, holds, and drops back; and the drops off its head. */
function redJet() {
  const uUp = { value: 0 };
  const uAge = { value: 0 };
  const uniforms = { uUp, uAge, uT: PULSE, uBody: LIQUID.uBody, uHot: LIQUID.uHot, uNear: NEAR };
  const g = new THREE.CylinderGeometry(1, 1, 1, 40, 40, true).translate(0, 0.5, 0);
  const column = (r: number, inner: number) => {
    const mesh = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        uniforms,
        vertexShader: `uniform float uUp; uniform float uT; varying vec2 vU; varying vec3 vN; varying vec3 vE; ${NOISE_ONLY}
          void main(){ vU = uv; float y = uv.y; vec3 n = vec3(position.x, 0.0, position.z);
            // Tight where it leaves the plate, opening at its head, always wrung by its own speed.
            float wide = ${r.toFixed(2)} * (0.72 + 0.35 * exp(-y * 9.0) + 0.75 * pow(y, 5.0));
            wide *= 1.0 + 0.34 * (cNoise(vec3(n.xz * 1.6, y * 5.0 - uT * 6.0)) - 0.5);
            vec3 p = n * wide; p.y = y * 10.5 * uUp * (0.9 + 0.2 * cNoise(vec3(n.xz * 2.2, uT * 3.0)));
            vec4 v = modelViewMatrix * vec4(p, 1.0); vN = normalMatrix * n; vE = -v.xyz; gl_Position = projectionMatrix * v; }`,
        fragmentShader: `uniform float uUp; uniform float uT; uniform vec3 uBody; uniform vec3 uHot; varying vec2 vU; varying vec3 vN; varying vec3 vE; ${NOISE} ${NEAR_GLSL}
          void main(){ float e = abs(dot(normalize(vN), normalize(vE))); vec2 c = vec2(cos(vU.x * 6.2832), sin(vU.x * 6.2832));
            float n = cNoise(vec3(c * 2.0, vU.y * 7.0 - uT * 7.0)) * 0.6 + cNoise(vec3(c * 5.0, vU.y * 15.0 - uT * 11.0)) * 0.4;
            float a = smoothstep(1.0, 0.62, vU.y + 0.5 * (0.55 - n)) * smoothstep(0.0, 0.1, uUp);
            float heat = clamp(e * 1.1 + 0.8 * (n - 0.45) - 0.5 * vU.y + ${inner.toFixed(2)}, 0.0, 1.2);
            vec3 col = mix(uBody * 0.7, uHot, heat) + vec3(1.0, 0.55, 0.16) * smoothstep(0.75, 1.2, heat) * 0.8;
            gl_FragColor = vec4(pow(col, vec3(0.62)), a * veil() * ${inner > 0 ? '1.0' : '0.72'}); }`,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        toneMapped: false,
        fog: false,
      }),
    );
    mesh.renderOrder = inner > 0 ? 5 : 6;
    mesh.frustumCulled = false;
    return mesh;
  };
  const n = 260;
  const seeds = new Float32Array(n * 3).map((_, i) => (Math.sin(i * 91.7) * 43758.5453) % 1);
  const pg = new THREE.BufferGeometry();
  pg.setAttribute('position', new THREE.BufferAttribute(seeds, 3));
  const drops = new THREE.Points(
    pg,
    new THREE.ShaderMaterial({
      uniforms,
      vertexShader: `uniform float uAge; uniform float uUp; ${TALL} varying float vL;
        void main(){ vec3 s = abs(position); float born = ${FORCE.mine.wind.toFixed(2)} * 0.8 + s.x * 1.1; float t = uAge - born; vL = t / 1.5;
          float a = position.y * 6.2832; float out_ = (1.2 + 3.4 * s.z); float v = 3.0 + 4.0 * s.y;
          vec3 p = vec3(cos(a) * out_ * t, 6.0 + 4.0 * s.x + v * t - 9.0 * t * t, sin(a) * out_ * t);
          if (t < 0.0 || p.y < 0.0) vL = 2.0;
          vec4 e = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * e; gl_PointSize = clamp((0.05 + 0.13 * s.z) * projectionMatrix[1][1] * 0.5 / max(-e.z, 0.5), 0.0009, 0.0204) * uTall; }`,
      fragmentShader: `uniform vec3 uHot; varying float vL;
        void main(){ if (vL > 1.0) discard; float d = length(gl_PointCoord - 0.5) * 2.0; if (d > 1.0) discard;
          gl_FragColor = vec4(mix(vec3(1.0, 0.72, 0.30), vec3(0.85, 0.16, 0.03), vL + 0.4 * d), 1.0 - d * d); }`,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
      fog: false,
    }),
  );
  drops.frustumCulled = false;
  drops.renderOrder = 6;
  trueSize(drops);
  const light = new THREE.PointLight('#ff5a1c', 0, 26, 1.6);
  light.position.y = 3.2;
  const group = new THREE.Group();
  group.add(column(0.82, 0.3), column(1.15, 0), drops, light);
  group.visible = false;
  return { group, uUp, uAge, light };
}

/** The dust in the sun: blades of light side by side down the gap, none like the next. */
function beams(n: number): THREE.Object3D[] {
  const [x, z] = PIT_BEAM.to;
  return Array.from({ length: n }, (_, i) => {
    const along = PIT_BEAM.from + 3 + (i / (n - 1)) * 27;
    const across = (chance(i, 31) - 0.5) * 6;
    const foot = V(x * along - z * across, 0, z * along + x * across);
    const r = 1.5 + 2.2 * chance(i, 32);
    const from = PIT_SUN.clone().multiplyScalar(48).add(foot);
    return shaftOfLight(from, foot, r, r * 1.15, '#ffcf9a', 0.08 + 0.09 * chance(i, 33));
  });
}

/** `lightly`: the copy for a phone. */
export function mineArena(lightly = false): ArenaView {
  const group = new THREE.Group();
  const stage = new THREE.Group();
  stage.position.set(...ARENAS.mine.at);
  stage.rotation.y = ARENAS.mine.yaw;
  group.add(stage);

  const state = floorState();
  // Where the bowls are, and how high each flares.
  const flares = { value: BOWLS.map(([x, z]) => new THREE.Vector3(x, z, 0)) };
  const floor = floorMesh(
    floorSkin(
      'mine',
      { ...state, uBody: LIQUID.uBody, uHot: LIQUID.uHot, uFlare: flares },
      LOOK,
      LIQUID_PARS,
    ),
    SHAFT.r + 0.5,
  );
  const market = pitMarket(lightly);
  const jet = redJet();
  const fires = fireBowls(BOWLS);
  // The light of the bowl you are nearest to: out where one hands over to the next.
  const glow = new THREE.PointLight('#ff8a3c', 0, 9, 1.6);

  // The patch of sun on the ring, what the sky gives, and the red at the slot's foot.
  const sun = new THREE.SpotLight('#ffdfbd', 420, 130, 0.262, 0.4, 1.7);
  sun.position.copy(PIT_SUN).multiplyScalar(52);
  sun.target.position.set(0, 0, 0);
  const red = new THREE.PointLight('#ff4a1e', 170, 42, 1.7);
  red.position.set(0, 3.5, -SHAFT.r + 1);
  const back = new THREE.PointLight('#ffb060', 60, 30, 1.7);
  back.position.set(0, 4, SHAFT.r - WAY);
  stage.add(
    floor,
    wall(lightly ? 0.6 : 1),
    ...thread(),
    market.group,
    jet.group,
    fires.group,
    glow,
    sun,
    sun.target,
    red,
    back,
    new THREE.HemisphereLight('#c9a184', '#3a1d12', 0.2),
    ...beams(lightly ? 4 : 7),
    specks(lightly ? 200 : 420, { r: 18, high: 16, colour: '#ffd9ac', rise: -0.04, glow: 0.5 }),
  );

  const beaten = blows(state);
  let last: number | null = null;
  return {
    id: 'mine',
    group,
    stage,
    step(t, hits = []) {
      beaten(t, hits);
      // The crowd jumps up at a blow and sits down again, slowly.
      const dt = last === null ? 0 : Math.max(0, t - last);
      last = t;
      market.cheer.value = Math.max(
        market.cheer.value * Math.exp(-dt * 0.9),
        ...hits.map((h) => h.power),
      );
    },
    feel(movers, hits, dt) {
      fires.step(movers, hits, dt);
      fires.flames.forEach(({ flare }, i) => {
        flares.value[i].z = flare;
      });
      const [me] = movers;
      if (!me) return;
      const away = ({ at }: { at: [number, number] }) =>
        Math.hypot(at[0] - me.at[0], at[1] - me.at[1]);
      const by = fires.flames.reduce((a, b) => (away(a) < away(b) ? a : b));
      glow.position.set(by.at[0], 1.7, by.at[1]);
      glow.intensity = 26 * (1 + by.flare) * (1 - THREE.MathUtils.smoothstep(away(by), 2, 7.2));
    },
    force(at, age) {
      state.uForce.value.set(at[0], at[1], age);
      // Nothing until it lands, then all of it at once, and a slower fall.
      const up =
        age < wind * 0.92 || age > over
          ? 0
          : heldFor(age - wind * 0.92, 0.16, land - wind, over - wind);
      jet.uUp.value = up;
      jet.uAge.value = age;
      jet.group.visible = up > 0;
      jet.group.position.set(at[0], 0, at[1]);
      jet.light.intensity = 280 * up;
      if (up > 0) market.cheer.value = 1;
    },
    dispose: () => freeAll(group),
  };
}
