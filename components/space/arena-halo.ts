/**
 * The Red Halo: the place in the picture of the main menu, as a place to fight (lib/art/duel-arenas.ts).
 * Night on the dunes; a dark planet stands on the horizon inside one great ring of red light, and that
 * ring is the only lamp: everything has a lit edge, and its long shadow falls toward you. The Force
 * is nightfall: the ring goes out from its top down to the sand, only the blades are left to see by,
 * and nobody knows where you are.
 */

import * as THREE from 'three';
import { FLOOR_R, FORCE, HALO } from '@/lib/art/duel-arenas';
import type { Mover } from '@/lib/art/fire-bowls';
import {
  type ArenaView,
  blows,
  floorSkin,
  floorState,
  freeAll,
  heldFor,
  specks,
} from './arena-kit';
import { PULSE } from './copper';
import { NOISE } from './hull-skin';

/** How far the sand runs (m), and how far off the sky hangs. */
const FAR = 2600;
const SKY = 7000;
/** This many fighters throw a shadow. */
const WHO = 6;

/** Stones the wind has left standing: x, z, how wide, how high (m). Never before the halo. */
const STONES: [x: number, z: number, wide: number, high: number][] = [
  [-39, -46, 6.5, 19],
  [-52, -34, 4.4, 10],
  [47, -62, 5, 13],
  [58, -20, 7.5, 22],
  [-58, 24, 8, 17],
  [30, 52, 6, 15],
  [-16, 66, 9, 24],
];
/** Far tables of rock, only outlines against the glow: x, z, wide, high (m). */
const TABLES: [x: number, z: number, wide: number, high: number][] = [
  [-420, -560, 105, 92],
  [-610, -470, 80, 62],
  [560, -760, 120, 78],
  [760, -300, 150, 120],
  [-700, 420, 160, 110],
  [240, 820, 170, 96],
];

const f = (n: number) => n.toFixed(4);

/** What the sky and the sand both know: where the halo stands and how much of it burns. */
const HALO_GLSL = `
  uniform float uDark; uniform float uT;
  const vec3 HALO = vec3(0.0, ${f(Math.sin(HALO.up))}, ${f(-Math.cos(HALO.up))});
  const vec3 HALO_UP = vec3(0.0, ${f(Math.cos(HALO.up))}, ${f(Math.sin(HALO.up))});
  const float HALO_R = ${f(HALO.r)};
  // 0 at the ring's top, 1 at its foot: it goes out from the top down, and wakes from the sand up.
  float burns(vec3 d){
    float a = abs(atan(d.x, dot(d, HALO_UP))) / 3.14159;
    float edge = uDark - 0.22;
    return smoothstep(edge, edge + 0.22, a) * (1.0 - smoothstep(0.96, 1.0, uDark));
  }
  float haloAt(vec3 d){ return acos(clamp(dot(d, HALO), -1.0, 1.0)); }
  // The red air: close round the ring, and thicker where it lies on the land.
  vec3 redAir(vec3 d){
    float off = haloAt(d) - HALO_R;
    float low = exp(-max(d.y, 0.0) * 7.0);
    float air = 0.55 * exp(-off * off * 900.0) + 0.26 * exp(-(off < 0.0 ? -off * 30.0 : off * 12.0)) + (0.030 + 0.055 * low) * exp(-max(off, 0.0) * 1.5);
    vec3 dim = mix(vec3(0.0035, 0.0012, 0.0022), vec3(0.0165, 0.0058, 0.0044), low);
    return dim * (1.0 - 0.6 * uDark) + vec3(0.70, 0.105, 0.052) * air * mix(burns(d), 1.0 - uDark, 0.35);
  }`;

function sky(uniforms: Record<string, THREE.IUniform>, light: boolean) {
  const mat = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader:
      'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 vD; ${NOISE}${HALO_GLSL}
      void main(){
        vec3 d = normalize(vD);
        float ang = haloAt(d); float px = 0.7 * (length(dFdx(d)) + length(dFdy(d)));
        vec3 c = redAir(d);
        // Long thin clouds, lit from behind where they pass the ring.
        vec3 q = vec3(d.x * 2.2, d.y * 8.5, d.z * 2.2) + vec3(uT * 0.004, 0.0, 0.0);
        float cloud = smoothstep(0.42, 0.78, ${light ? 'cNoise(q * 1.7) * 0.7 + cNoise(q * 4.6) * 0.3' : 'cFbm(q * 1.6 + 0.6 * cNoise(q * 2.3))'}) * smoothstep(-0.02, 0.10, d.y);
        c *= 1.0 - 0.62 * cloud;
        // The planet: its night side is toward us, and the ring behind it lights only its edge.
        float r = ang / (HALO_R * ${f(HALO.planet)});
        float disc = smoothstep(1.0 + px * 6.0, 1.0 - px * 6.0, r);
        if (disc > 0.0) {
          vec3 n = normalize(vec3(d.x, dot(d, HALO_UP), 0.0) / (HALO_R * ${f(HALO.planet)}) + vec3(0.0, 0.0, sqrt(max(0.0, 1.0 - r * r))));
          float land = cFbm(n * 2.4 + 3.0); float fine = cFbm(n * 9.0);
          vec3 night = vec3(0.032, 0.0085, 0.0062) * (0.15 + 2.2 * land * land + 0.8 * fine * land);
          float rim = 0.45 * pow(clamp(r, 0.0, 1.0), 12.0) + 1.5 * pow(clamp(r, 0.0, 1.0), 60.0);
          vec3 p = night * (1.0 - 0.75 * uDark) + vec3(0.58, 0.085, 0.042) * rim * (0.35 + 0.65 * fine) * mix(burns(d), 0.05, uDark * 0.5);
          // The dust of the land hangs before its foot.
          p = mix(p, redAir(vec3(d.x, 0.004, d.z)), smoothstep(0.075, -0.004, d.y));
          c = mix(c, p, disc);
        }
        // The ring itself.
        float tube = smoothstep(${f(HALO.tube)} + px, ${f(HALO.tube)} - px, abs(ang - HALO_R));
        c += vec3(1.4, 0.66, 0.46) * tube * burns(d) * (0.95 + 0.05 * sin(uT * 0.7)) * (1.0 - 0.35 * cloud) + vec3(0.042, 0.007, 0.004) * tube * uDark;
        c += (cHash(floor(gl_FragCoord.xyx)) - 0.5) * 0.0012;
        gl_FragColor = vec4(max(c, 0.0), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(SKY, 32, 24), mat);
  m.name = 'sky';
  m.renderOrder = -10;
  return m;
}

/** How high the sand lies outside the floor (m): flat under the fight, then dunes across the light. */
export function dune(x: number, z: number): number {
  const r = Math.hypot(x, z);
  const out = THREE.MathUtils.smoothstep(r, 24, 120);
  const w = z + 9 * Math.sin(x * 0.021) + 5 * Math.sin(x * 0.053 + 1.3);
  const crest = (k: number) => (0.5 + 0.5 * Math.sin(k)) ** 1.6;
  const high = 3.4 * crest(w * 0.052) + 1.3 * crest(w * 0.13 + x * 0.02) - 1.2;
  // Farther out they stand higher, and their crests cut the glow.
  const far = 1 + 1.6 * THREE.MathUtils.smoothstep(r, 160, 700);
  return far * out * high * (1 - 0.55 * Math.exp(-((x / 60) ** 2)) * (z < 0 ? 1 : 0));
}

/** The sand: one round sheet, fine under the fight and coarser outward. */
function sandSheet(light: boolean) {
  const rings = light ? 90 : 130;
  const round = light ? 120 : 180;
  const at = [0, 0, 0];
  const index: number[] = [];
  for (let i = 1; i <= rings; i++) {
    const u = i / rings;
    const r = 20 * u + (FAR - 20) * u ** 4.2;
    for (let j = 0; j < round; j++) {
      const a = (j / round) * Math.PI * 2;
      const [x, z] = [r * Math.sin(a), r * Math.cos(a)];
      at.push(x, dune(x, z), z);
      const [p, q] = [1 + (i - 1) * round + j, 1 + (i - 1) * round + ((j + 1) % round)];
      if (i === 1) index.push(0, p, q);
      else index.push(p - round, p, q, p - round, q, q - round);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

const SAND_PARS = `${HALO_GLSL}
  uniform vec4 uWho[${WHO}];
  // Everybody's shadow, as long as the light is low: two legs, a body, a head, softer as it runs.
  float shadows(vec2 p){
    float s = 0.0;
    for (int i = 0; i < ${WHO}; i++) {
      float tall = uWho[i].w; if (tall <= 0.0) continue;
      vec2 q = p - uWho[i].xy;
      float h = (q.y / ${f(HALO.shadow)} - uWho[i].z) / tall; if (h < -0.06 || h > 1.2) continue;
      float x = abs(q.x) / tall; float soft = 0.022 + 0.075 * clamp(h, 0.0, 1.0);
      float legs = abs(x - mix(0.13, 0.05, clamp(h / 0.48, 0.0, 1.0))) - 0.045;
      float body = x - mix(0.10, 0.155, smoothstep(0.46, 0.78, h)) * smoothstep(0.90, 0.80, h);
      float head = length(vec2(x, (h - 0.92) * 0.9)) - 0.075;
      float shape = h < 0.47 ? legs : min(body, head);
      s = max(s, smoothstep(soft, -soft, shape) * smoothstep(-0.05, 0.02, h) * (1.0 - 0.45 * clamp(h, 0.0, 1.0)));
    }
    return s;
  }
  float stoneShadow(vec2 p){
    float s = 0.0;
    ${STONES.map(([x, z, w, h]) => `{ vec2 q = p - vec2(${f(x)}, ${f(z)}); float k = q.y / ${f(h * HALO.shadow * 1.4)}; float soft = 0.3 + 3.0 * max(k, 0.0); s = max(s, smoothstep(soft, -soft, abs(q.x - 0.5 * sin(q.y * 0.4)) - ${f(w * 0.8)} * (1.0 - 0.5 * k)) * step(0.0, k) * smoothstep(1.0, 0.7, k)); }`).join('\n')}
    return s;
  }`;

const SAND_LOOK = `
  vec3 eye = cameraPosition; vec2 to = vF - eye.xz; float far = length(to);
  vec3 way = normalize(vec3(to.x, 0.004, to.y));
  float day = 1.0 - uDark;
  // Wind-combed sand: long ripples across the light, broken by slow bends.
  float slow = cNoise(vec3(vF * 0.045, 1.0)); float mid = cNoise(vec3(vF * 0.35, 4.0));
  float lines = vF.y * 5.2 + 5.0 * slow + 2.2 * mid + 0.7 * sin(vF.x * 0.6);
  float ripple = 0.5 + 0.5 * sin(lines); ripple = ripple * ripple * (0.55 + 0.45 * mid);
  float grain = cNoise(vec3(vF * 26.0, 2.0));
  float trod = smoothstep(${f(FLOOR_R + 0.3)}, ${f(FLOOR_R - 2.5)}, r);
  fHigh = 0.020 * ripple * (1.0 - 0.62 * trod) + 0.0016 * grain;
  diffuseColor.rgb = mix(vec3(0.075, 0.030, 0.020), vec3(0.150, 0.062, 0.038), smoothstep(0.25, 0.8, slow * 0.6 + mid * 0.4));
  diffuseColor.rgb *= 0.78 + 0.30 * grain + 0.20 * ripple;
  fRough = 0.94;
  // The red path the halo lays over the sand, from the horizon to your feet.
  float side = abs(atan(to.x, -to.y));
  float path = exp(-side * side / 0.030) + 0.20 * exp(-side * side / 0.30);
  float graze = smoothstep(0.55, 0.0, eye.y / max(far, 0.1));
  float lit = path * (0.25 + 0.75 * graze) * (0.35 + 0.95 * ripple * smoothstep(0.10, 0.02, px) + 0.40 * smoothstep(0.02, 0.10, px));
  // Sand running over the ground on the wind.
  float run = smoothstep(0.58, 0.88, cNoise(vec3(vF.x * 0.10 - uT * 0.55, vF.y * 0.55 + 2.0 * slow, uT * 0.05)));
  float shade = max(shadows(vF), stoneShadow(vF)) * day;
  float open = 1.0 - 0.86 * shade;
  fGlow = vec3(0.215, 0.044, 0.021) * lit * day * open;
  fGlow += vec3(0.042, 0.0085, 0.0046) * run * day * open * (0.3 + path);
  diffuseColor.rgb *= (1.0 - 0.72 * shade) * mix(mix(0.5, 1.0, min(path, 1.0)), 1.0, uDark);
  // Where the fight ends: the halo once more, a thin line of its light lying in a groove.
  float groove = smoothstep(0.32, 0.0, abs(r - ${f(FLOOR_R)}));
  diffuseColor.rgb *= 1.0 - 0.55 * groove; fHigh -= 0.03 * groove;
  float beat = floorBreath(0.0); float s = struck(vF);
  fGlow += vec3(0.52, 0.110, 0.060) * stroke(r - ${f(FLOOR_R)}, 0.040, px) * (0.70 + 0.25 * beat + 1.2 * s) * (0.10 + 0.90 * day) * open;
  fGlow += vec3(0.24, 0.045, 0.022) * s * (0.35 + 0.65 * ripple);
  // Far off the land goes over into the air.
  float haze = 1.0 - exp(-max(far - 40.0, 0.0) / 620.0);
  diffuseColor.rgb *= 1.0 - haze;
  fGlow = mix(fGlow, redAir(way), haze);`;

/** A stone worn by the wind: broad ledges, hollow under each, its foot sunk in the sand. */
function stone(wide: number, high: number, seed: number, table: boolean, light: boolean) {
  const [n, round] = light ? [34, 40] : [64, 72];
  const g = new THREE.CylinderGeometry(1, 1, 1, round, n, false);
  const p = g.attributes.position;
  const wave = (a: number, k: number, s: number) => Math.sin(a * k + s * 2.7) * 0.5;
  for (let i = 0; i < p.count; i++) {
    const [x, y0, z] = [p.getX(i), p.getY(i) + 0.5, p.getZ(i)];
    const q = Math.hypot(x, z);
    const a = Math.atan2(x, z);
    const ledge = y0 * (table ? 4 : 5) + 0.22 * wave(a, 2, seed);
    const step = ledge - Math.floor(ledge);
    const worn =
      0.045 * Math.sin(step * Math.PI) ** 0.4 - 0.075 * Math.floor(ledge) * (table ? 0.7 : 0.5);
    const foot = (table ? 1.1 : 0.6) * (1 - y0) ** (table ? 4 : 6);
    const lump =
      0.16 * wave(a, 2, seed) +
      0.1 * wave(a, 3, seed * 1.7) +
      0.07 * wave(a, 7, seed + y0 * 3) +
      0.05 * Math.abs(wave(a, 9, seed)) +
      0.05 * wave(a, 19, seed + y0);
    const w = wide * q * (0.82 + worn + foot + lump);
    const top = high * (y0 + 0.05 * y0 * (wave(a, 1, seed) + wave(a, 4, seed)) * q);
    const lean = table ? 0 : 0.1 * high * y0 * y0;
    p.setXYZ(i, Math.sin(a) * w + lean * Math.sin(seed), top - 1.5, Math.cos(a) * w * 0.8);
  }
  g.computeVertexNormals();
  return g;
}

function rockSkin(uniforms: Record<string, THREE.IUniform>) {
  const mat = new THREE.MeshStandardMaterial({ color: '#3e2018', roughness: 0.95 });
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vW;')
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvW = (modelMatrix * vec4(position, 1.0)).xyz;',
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nvarying vec3 vW; float rHigh; ${NOISE}${HALO_GLSL}`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float far = length(vW - cameraPosition); float px = far * 0.002;
        float bed = cNoise(vec3(vW.x * 0.12, vW.y * 2.6, vW.z * 0.12)); float bits = cFbm(vW * 1.3);
        diffuseColor.rgb *= 0.45 + 0.55 * bed + 0.45 * bits;
        rHigh = (0.16 * bed + 0.20 * bits) * smoothstep(0.5, 0.1, px);`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        '#include <normal_fragment_maps>\nnormal = bumped(normal, -vViewPosition, rHigh);',
      )
      .replace(
        '#include <opaque_fragment>',
        `vec3 seen = vW - cameraPosition; float haze = 1.0 - exp(-max(length(seen) - 40.0, 0.0) / 620.0);
        outgoingLight = mix(outgoingLight, redAir(normalize(seen)), haze);
        #include <opaque_fragment>`,
      );
  };
  mat.customProgramCacheKey = () => 'halo-rock';
  return mat;
}

/** The room light the fighters' metal shows is not out here: the land has the halo and the blades. */
function atNight(mat: THREE.MeshStandardMaterial) {
  const [paint, key] = [mat.onBeforeCompile, mat.customProgramCacheKey()];
  mat.onBeforeCompile = (s, r) => {
    paint.call(mat, s, r);
    s.fragmentShader = s.fragmentShader.replace(
      '#include <lights_fragment_maps>',
      `#include <lights_fragment_maps>
      irradiance *= 0.28; iblIrradiance *= 0.0; radiance *= 0.0;`,
    );
  };
  mat.customProgramCacheKey = () => `${key}-night`;
  return mat;
}

/** Stars: a few faint ones always, away from the halo; the rest come out when it goes dark. */
function stars(n: number, faint = false) {
  const at = new Float32Array(n * 3);
  const c = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const up = ((i * 0.7548777) % 1) ** 1.3;
    const a = i * 2.399963;
    const r = Math.sqrt(1 - up * up);
    const z = faint ? Math.abs(Math.sin(a)) : Math.sin(a);
    at.set(
      [Math.cos(a) * r, up + 0.03, z * r].map((v) => v * SKY * 0.9),
      i * 3,
    );
    // None before the planet, which is nearer.
    const planet = Math.hypot(at[i * 3], at[i * 3 + 1] - SKY * 0.9 * HALO.up) < SKY * 0.9 * HALO.r;
    const k = planet && z < 0 ? 0 : 0.25 + 0.75 * ((i * 0.618034) % 1) ** 4;
    c.set([k, k * 0.86, k * 0.78], i * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(at, 3));
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  const mat = new THREE.PointsMaterial({
    size: 2,
    sizeAttenuation: false,
    vertexColors: true,
    transparent: true,
    opacity: faint ? 0.4 : 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
  });
  const m = new THREE.Points(g, mat);
  m.frustumCulled = false;
  m.renderOrder = -9;
  return m;
}

export function haloArena(light = false): ArenaView {
  const group = new THREE.Group();
  const stage = new THREE.Group();
  group.add(stage);
  const uDark = { value: 0 };
  const uT = PULSE;
  const who = Array.from({ length: WHO }, () => new THREE.Vector4(0, 0, 0, 0));
  const state = { ...floorState(), uDark, uT, uWho: { value: who } };

  const sand = new THREE.Mesh(
    sandSheet(light),
    atNight(floorSkin('halo', state, SAND_LOOK, SAND_PARS)),
  );
  sand.name = 'floor';
  sand.frustumCulled = false;
  const rock = atNight(rockSkin({ uDark, uT }));
  const rocks = [
    ...STONES.map((s, i) => ({ s, i, table: false })),
    ...TABLES.map((s, i) => ({ s, i: i + 9, table: true })),
  ].map(({ s: [x, z, wide, high], i, table }) => {
    const m = new THREE.Mesh(stone(wide, high, i * 1.9 + 1, table, light), rock);
    m.position.set(x, dune(x, z), z);
    return m;
  });
  const night = stars(900);
  night.visible = false;

  // The one lamp stands where the halo does; a little of it comes back off the sand.
  const ring = new THREE.DirectionalLight('#ff6a44', 1);
  ring.position.set(0, 0.24, -1).multiplyScalar(60);
  const back = new THREE.HemisphereLight('#36150f', '#40190f', 1);
  stage.add(
    sky({ uDark, uT }, light),
    night,
    stars(260, true),
    sand,
    ...rocks,
    ring,
    ring.target,
    back,
  );
  stage.add(
    specks(light ? 160 : 320, { r: 26, high: 9, colour: '#ff6e44', rise: 0.03, glow: 0.5 }),
  );

  const beaten = blows(state);
  const { wind, land, over } = FORCE.halo;
  const shine = (dark: number) => {
    uDark.value = dark;
    ring.intensity = 4.2 * (1 - 0.97 * dark);
    back.intensity = 1 - 0.6 * dark;
  };
  shine(0);
  return {
    id: 'halo',
    group,
    stage,
    step(t, hits) {
      beaten(t, hits);
    },
    feel(movers: Mover[]) {
      who.forEach((w, i) => {
        const m = movers[i];
        if (m) w.set(m.at[0], m.at[1], m.up ?? 0, m.tall ?? 0);
        else w.w = 0;
      });
    },
    force(_at, age) {
      const dark = heldFor(age, wind, land, over);
      shine(dark);
      night.visible = dark > 0;
      (night.material as THREE.PointsMaterial).opacity = dark * dark;
    },
    dispose() {
      freeAll(group);
    },
  };
}
