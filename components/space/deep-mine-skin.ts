/**
 * What the Deep Mine and the harvest terraces are made of: ground that turns from sand to ore, the
 * liquid, and the glass it runs through. The liquid's colour is one set of numbers shared by all of
 * them (LIQUID), so the pools, the tubes, the veins and the light they throw always match.
 */

import * as THREE from 'three';
import { MINE, POOL } from '@/lib/art/deep-mine';
import { BREATH_GLSL, BREATH_SPEED } from '@/lib/art/mars-breath';
import { MARS_LIGHT } from '@/lib/art/mars-light';
import { MARS_GROUND } from '@/lib/art/space';
import { PULSE } from './copper';
import { NOISE } from './hull-skin';
import { AIR, AIR_GLSL, inAir } from './mars-air';
import { SAND, SAND_GLSL } from './mars-dunes';

/** The liquids to choose from, thin to hot (linear red, green, blue), and how crusted it lies. */
export const LIQUIDS = {
  alien: {
    deep: [0.001, 0.034, 0.034],
    body: [0.002, 0.17, 0.125],
    hot: [0.1, 0.72, 0.42],
    crust: 0,
  },
  amber: {
    deep: [0.07, 0.014, 0.001],
    body: [0.52, 0.118, 0.006],
    hot: [1.0, 0.42, 0.06],
    crust: 0,
  },
  lava: {
    deep: [0.05, 0.006, 0.001],
    body: [0.62, 0.042, 0.003],
    hot: [1.0, 0.17, 0.012],
    crust: 1,
  },
} as const;
export type Liquid = keyof typeof LIQUIDS;

export const LIQUID = {
  uDeep: { value: new THREE.Vector3() },
  uBody: { value: new THREE.Vector3() },
  uHot: { value: new THREE.Vector3() },
  uCrust: { value: 0 },
  uPulse: PULSE,
};
export function pour(name: Liquid) {
  const l = LIQUIDS[name];
  LIQUID.uDeep.value.fromArray(l.deep);
  LIQUID.uBody.value.fromArray(l.body);
  LIQUID.uHot.value.fromArray(l.hot);
  LIQUID.uCrust.value = l.crust;
}
pour('lava');

const num = (v: number) => v.toFixed(2);
const flat = Math.hypot(MARS_LIGHT[0], MARS_LIGHT[2]);

/** The light in the pit: how much sun and sky reach a point, and what the pool throws up at it. */
export const PIT_GLSL = `
  uniform vec3 uDeep; uniform vec3 uBody; uniform vec3 uHot; uniform float uCrust;
  const vec2 PIT = vec2(${num(MINE.x)}, ${num(MINE.z)});
  float below(vec3 p){ return p.y - (${num(MARS_GROUND)}); }
  // 1 in the sun: where the way to it clears the far rim.
  float pitSun(vec3 p){
    float y = below(p); vec2 q = p.xz - PIT;
    if (y > 4.0 || dot(q, q) > ${num((MINE.r * 1.12) ** 2)}) return 1.0;
    vec2 d = vec2(${(MARS_LIGHT[0] / flat).toFixed(4)}, ${(MARS_LIGHT[2] / flat).toFixed(4)});
    float b = dot(q, d);
    float t = -b + sqrt(max(b * b - (dot(q, q) - ${num(MINE.r ** 2)}), 0.0));
    vec2 rim = q + d * t;
    return smoothstep(-20.0, 20.0, y + t * ${(MARS_LIGHT[1] / flat).toFixed(4)} + 40.0 * (airNoise(rim * 0.012) - 0.5) - 8.0);
  }
  float pitSky(vec3 p){
    vec2 q = p.xz - PIT;
    return dot(q, q) > ${num((MINE.r * 1.12) ** 2)} ? 1.0 : mix(0.3, 1.0, exp(min(below(p), 0.0) / 210.0));
  }
  // The planet's breath leaves the pool and goes out through the rock, one band behind another.
  ${BREATH_GLSL}
  float climb(float far){ return marsBreath(uPulseM, far / ${num(BREATH_SPEED)}); }
  vec3 poolLight(vec3 p, vec3 n){
    vec3 to = vec3(PIT.x, ${num(MARS_GROUND + POOL.y)}, PIT.y) - p;
    float l = length(to);
    if (l > 900.0 || below(p) > 60.0) return vec3(0.0);
    float face = 0.3 + 0.7 * max(dot(n, to / l), 0.0);
    float k = ${num((POOL.r * 1.05) ** 2)} / (l * l + ${num((POOL.r * 0.75) ** 2)});
    return mix(uBody, uHot, 0.35) * k * face * (0.55 + 0.95 * marsBreath(uPulseM, 0.0) + 0.35 * climb(l)) * smoothstep(60.0, -40.0, below(p));
  }
`;
/** To the screen, with the colour kept full (these are drawn without the scene's own tone curve). */
const SHOWN_GLSL = `
  vec3 shown(vec3 c){ c = max(mix(vec3(dot(c, vec3(0.3, 0.55, 0.15))), c, 1.28), 0.0); return pow(c / (0.85 + c * 0.5), vec3(1.0 / 2.0)); }`;
const pit = { ...LIQUID, uPulseM: PULSE };
const PULSE_M = 'uniform float uPulseM;\n';

/** The liquid's surface, seen from `v` (toward the eye): `rich` 0 (thin) to 1 (ready to draw). */
const LIQUID_GLSL = `
  vec3 liquid(vec2 p, vec3 v, float rich, float near, float beat, float crust, out vec3 n){
    float t = uAirT;
    vec2 w = vec2(airNoise(p * 0.21 + t * 0.35) - airNoise(p * 0.21 + vec2(3.1, 0.0) - t * 0.3), airNoise(p * 0.2 + 9.0 - t * 0.3) - airNoise(p * 0.23 + 4.0 + t * 0.32));
    n = normalize(vec3(w.x * 0.10, 1.0, w.y * 0.10));
    float swirl = airNoise(p * 0.035 + vec2(t * 0.05, 0.0) + 2.0 * airNoise(p * 0.017 - t * 0.03));
    float fine = airNoise(p * 0.13 + swirl * 4.0);
    float heat = clamp(rich * 0.8 + (swirl - 0.5) * 0.55 + 0.25 * beat, 0.0, 1.3);
    vec3 c = mix(uDeep, uBody, smoothstep(0.05, 0.6, heat));
    c = mix(c, uHot, 0.6 * smoothstep(0.62, 1.35, heat + 0.2 * fine));
    // Lava: a dark skin of plates, bright only where it splits.
    if (crust > 0.5) {
      vec2 q = p * 0.036 + 0.6 * vec2(fine, swirl) + t * 0.006;
      vec2 i = floor(q); float a = 9.0; float b = 9.0;
      for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) {
        vec2 o = i + vec2(float(x), float(y)); vec2 at = o + 0.2 + 0.6 * vec2(airHash(o), airHash(o + 7.7));
        float d = distance(q, at); if (d < a) { b = a; a = d; } else b = min(b, d); }
      // The plates drift in rafts, with open melt between them, redder as it cools.
      float raft = smoothstep(0.46, 0.74, airNoise(p * 0.028 + 7.0 - t * 0.012) + 0.22 * (1.0 - rich));
      float skin = smoothstep(0.04, 0.34, b - a) * raft;
      vec3 melt = mix(uBody, uHot, clamp(0.9 * (swirl - 0.3) * rich + 0.3 * beat, 0.0, 1.0));
      c = mix(melt, vec3(0.07, 0.012, 0.006) + uBody * 0.22 * (0.4 + beat) * smoothstep(0.5, 0.1, b - a), skin);
    }
    float fres = 0.03 + 0.97 * pow(1.0 - max(dot(n, v), 0.0), 5.0);
    vec3 r = reflect(-v, n); r.y = abs(r.y);
    vec3 sky = marsSky(normalize(r)); sky *= sky;
    c = mix(c, sky, min(fres, 0.72) * (1.0 - 0.75 * crust));
    c += vec3(1.0, 0.72, 0.4) * pow(max(dot(r, uSun), 0.0), 420.0) * mix(2.2, 0.5, uCrust) * (1.0 - crust);
    return c;
  }`;

/**
 * The ground of both places. aA: how much of it is ore, blown sand, liquid, and how open it lies to
 * the sky; aB: how rich the liquid is, how high in the beds of stone it lies, and 1 on open ground.
 */
export function mineGround(): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, metalness: 0 });
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nattribute vec4 aA; attribute vec3 aB; varying vec4 vA; varying vec3 vB;',
      )
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvA = aA; vB = aB;');
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <roughnessmap_fragment>',
        '#include <roughnessmap_fragment>\nroughnessFactor = gRough;',
      )
      .replace(
        '#include <metalnessmap_fragment>',
        '#include <metalnessmap_fragment>\nmetalnessFactor = gMetal;',
      )
      // Sand has no shine, as the desert round it has none.
      .replace(
        '#include <lights_fragment_maps>',
        `#include <lights_fragment_maps>
        #ifdef USE_ENVMAP
          radiance *= 1.0 - gSand;
        #endif`,
      );
  };
  mat.customProgramCacheKey = () => 'mine-ground-rock';
  return inAir(mat, {
    key: 'mine-ground',
    ownSand: true,
    uniforms: { ...pit, uDunes: SAND.uDunes },
    pars: `${PULSE_M}varying vec4 vA; varying vec3 vB; float gRough; float gMetal; float gHigh; vec3 gGlow; float gWet; float gSand;
      ${NOISE}${SAND_GLSL}${PIT_GLSL}${LIQUID_GLSL}`,
    colour: `
      vec3 p = vAirP; float far = length(p - cameraPosition); float near = smoothstep(900.0, 120.0, far);
      vec3 face = normalize(cross(dFdx(p), dFdy(p))); face *= sign(dot(face, cameraPosition - p));
      float ore = vA.x; float y = below(p);
      float mid = cFbm(p * 0.045); float fine = cFbm(p * 0.21 + 5.0); float grit = cNoise(p * 1.3);
      vec3 sandC = marsSand(p.xz, far);

      // Stone in long beds from end to end: pale at the top, red below, iron and copper at the foot.
      float deep = clamp(-vB.y / ${num(MINE.deep)}, 0.0, 1.0);
      float bed = vB.y + 9.0 * (cNoise(vec3(p.xz * 0.006, 1.0)) - 0.5) + 3.0 * (mid - 0.5);
      float broad = airNoise(vec2(bed * 0.055, 3.0)); float thin = airNoise(vec2(bed * 0.24, 11.0));
      float hair = mix(0.5, airNoise(vec2(bed * 0.95, mid * 2.0)), near);
      float v = broad * 0.5 + thin * 0.32 + hair * 0.18;
      vec3 pale = mix(vec3(0.30, 0.115, 0.055), vec3(0.62, 0.36, 0.20), smoothstep(0.3, 0.68, v));
      vec3 red = mix(vec3(0.13, 0.038, 0.022), vec3(0.42, 0.15, 0.065), smoothstep(0.3, 0.7, v));
      vec3 metal = mix(vec3(0.105, 0.024, 0.012), vec3(0.50, 0.165, 0.055), smoothstep(0.36, 0.74, v));
      vec3 stone = mix(pale, red, smoothstep(0.06, 0.34, deep + 0.12 * (mid - 0.5)));
      float iron = smoothstep(0.35, 0.72, deep + 0.22 * (mid - 0.5));
      stone = mix(stone, metal, iron) * (0.84 + 0.32 * fine);
      gMetal = 0.72 * iron * smoothstep(0.4, 0.7, v); gRough = mix(0.95, 0.48, gMetal);

      // On the open ground the ore comes up through the sand: first copper threads lying in the
      // ripples, then dark heavy grains, then whole plates of it, worn bright on their edges.
      vec2 w = windward(p.xz + 6.0 * sin(p.zx * 0.013));
      float lines = abs(fract(w.x / 13.0 + 1.6 * airNoise(w * 0.021) + 0.5 * airNoise(p.xz * 0.06)) - 0.5) * 2.0;
      float patchy = airNoise(p.xz * 0.011 + 3.0) * 0.65 + airNoise(p.xz * 0.034) * 0.35;
      float thread = smoothstep(0.13 + 0.2 * ore, 0.0, lines) * smoothstep(0.02, 0.4, ore + 0.55 * (patchy - 0.5));
      float grains = smoothstep(0.25, 0.75, ore + 0.9 * (patchy - 0.5) + 0.25 * (lines - 0.5) * near);
      // Long plates, all lying the way the wind has worn them, like the scales of one fish.
      vec2 q = vec2(w.x * 0.036 + 0.9 * airNoise(w * 0.012), w.y * 0.0125 + 0.7 * airNoise(w * 0.017 + 5.0));
      vec2 qi = floor(q); float d1 = 9.0; float d2 = 9.0; float id = 0.0;
      for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) {
        vec2 o = qi + vec2(float(i), float(j)); vec2 at = o + 0.12 + 0.76 * vec2(airHash(o), airHash(o + 3.3));
        float d = distance(q, at); if (d < d1) { d2 = d1; d1 = d; id = airHash(o + 9.1); } else d2 = min(d2, d); }
      float gap = d2 - d1;
      float plate = smoothstep(0.0, 0.18, ore * 1.5 - 0.5 - id * 0.62 + 0.25 * (patchy - 0.5)) * smoothstep(0.05, 0.15, gap + 0.08 * (fine - 0.5));
      vec3 ground = mix(sandC, vec3(0.75, 0.36, 0.15), 0.6 * thread);
      ground = mix(ground, vec3(0.10, 0.052, 0.036) * (0.7 + 0.6 * fine), 0.8 * grains * (1.0 - 0.7 * thread));
      vec3 slab = mix(vec3(0.17, 0.082, 0.05), vec3(0.42, 0.215, 0.115), 0.55 * id + 0.6 * (fine - 0.3));
      slab = mix(slab, vec3(0.56, 0.29, 0.145), 0.42 * smoothstep(0.2, 0.08, gap) * smoothstep(0.42, 0.62, fine) * near);
      ground = mix(ground, slab, plate);
      float openMetal = max(0.42 * plate, 0.4 * thread); float openRough = mix(mix(0.95, 0.62, grains * 0.6), 0.74, max(plate, 0.6 * thread));

      float ledge = smoothstep(0.72, 0.93, face.y);
      // Roads and ledges: trodden sand, thinner the deeper you go.
      float blown = clamp(max(vA.y, ledge * (1.0 - 0.75 * deep) * smoothstep(0.25, 0.6, mid + 0.25)), 0.0, 1.0);
      float openland = step(0.5, vB.z);
      vec3 sandLow = sandC * mix(1.0, 0.7, deep);
      vec3 under = mix(stone, sandLow, blown);
      gMetal *= 1.0 - blown; gRough = mix(gRough, 0.96, blown);
      // The river of sand: long streaks running down to the pool.
      float run = atan(p.z - PIT.y, p.x - PIT.x) * 60.0 + 3.0 * mid;
      float streak = airNoise(vec2(run, y * 0.012 + uAirT * 0.22)) * 0.6 + airNoise(vec2(run * 3.1, y * 0.03 + uAirT * 0.5)) * 0.4;
      under *= mix(1.0, 0.62 + 0.8 * streak, vA.y * (1.0 - openland));
      diffuseColor.rgb = mix(under, ground, openland);
      gMetal = mix(gMetal, openMetal, openland); gRough = mix(gRough, openRough, openland);
      gSand = mix(blown, (1.0 - grains * 0.6) * (1.0 - plate), openland);

      // Veins of the liquid in the rock, more of them the deeper it lies, lit by the climbing pulse.
      vec3 vp = p * vec3(1.0, 1.5, 1.0);
      float v1 = abs(cFbm(vp * 0.0115 + 2.0) - 0.5); float v2 = abs(cFbm(vp * 0.034 + 9.0) - 0.5);
      float px = clamp(far / 1500.0, 0.0, 1.0);
      float rich = smoothstep(0.08, 0.75, deep + 0.35 * (mid - 0.5)) * (1.0 - openland) + openland * 0.8 * smoothstep(0.72, 1.0, ore) * plate;
      float vein = (smoothstep(0.0085 + 0.004 * px, 0.0005, v1) + 0.4 * smoothstep(0.005 + 0.003 * px, 0.0, v2) * smoothstep(0.07, 0.01, v1)) * smoothstep(0.36, 0.56, cNoise(p * 0.011 + 31.0));
      float hug = smoothstep(0.055, 0.0, v1);
      float beat = climb(length(p - vec3(PIT.x, ${num(MARS_GROUND + POOL.y)}, PIT.y)) + 160.0 * (mid - 0.5));
      // Softer in some parts than in others, and stronger the deeper it goes.
      beat *= mix(0.45, 1.15, smoothstep(0.3, 0.65, airNoise(p.xz * 0.004 + 3.0))) * mix(0.7, 1.25, deep);
      // (None on the terraces: there the liquid lies in the open.)
      rich *= mix(1.0, openland, step(0.0, y));
      rich *= (1.0 - 0.9 * blown) * (1.0 - vA.y);
      gGlow = rich * (mix(uBody, uHot, 0.15 + 0.45 * beat) * vein * (0.6 + 1.3 * beat) + uBody * hug * hug * (0.03 + 0.22 * beat));
      // Whole beds of ore light up as it goes by, layer under layer, all the way down.
      float seam = smoothstep(0.60, 0.78, broad * 0.6 + thin * 0.4) * (1.0 - openland) * (1.0 - vA.y) * (1.0 - 0.8 * blown) * step(y, 0.0);
      gGlow += mix(uBody, uHot, 0.4 * beat) * seam * beat * beat * mix(0.10, 0.62, smoothstep(0.05, 0.7, deep));
      // Out on the open ground it shows in the gaps between the plates, further and further off.
      float gapGlow = smoothstep(0.11, 0.01, gap + 0.05 * (fine - 0.5)) * smoothstep(0.35, 0.8, ore) * openland * step(vA.z, 0.01);
      gGlow += mix(uBody, uHot, 0.5 * beat) * gapGlow * (0.05 + 0.75 * beat) * (0.4 + 0.6 * smoothstep(0.0, 0.7, vB.x));
      // And one crack burns all the way round the rim.
      float ringD = abs(vB.x - ${(1 - 30 / 230).toFixed(3)} + 0.03 * (mid - 0.5) + 0.018 * (fine - 0.5));
      float ringOn = openland * step(0.01, vB.x) * smoothstep(0.35, 0.6, ore);
      gGlow += ringOn * (mix(uBody, uHot, 0.55 + 0.45 * beat) * smoothstep(0.016, 0.004, ringD) * (0.7 + 0.9 * beat) + uBody * exp(-ringD * 26.0) * (0.10 + 0.32 * beat));
      diffuseColor.rgb *= 1.0 - 0.6 * ringOn * smoothstep(0.04, 0.012, ringD);
      // The foot of the pit is warm all through, hottest along its beds of ore.
      gGlow += uBody * smoothstep(0.55, 1.0, deep) * (0.05 + 0.16 * smoothstep(0.45, 0.75, v)) * (1.0 - openland) * step(y, 0.0);
      gHigh = (mid * 5.0 + fine * mix(0.5, 1.5, step(y, 0.0)) + 0.12 * grit * near + 1.5 * plate * openland) * (1.0 - 0.85 * gSand);
      gWet = vA.z;
      // Mud and salt round every pool: a pale crust the liquid leaves as it dries.
      float shore = smoothstep(0.02, 0.35, gWet) * (1.0 - smoothstep(0.5, 0.75, gWet));
      diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.60, 0.36, 0.20), uBody + 0.12, 0.22) , 0.5 * shore);
      gWet = smoothstep(0.5, 0.62, gWet);`,
    emissive: `
      normal = normalize(mix(normal, normalize((viewMatrix * vec4(face, 0.0)).xyz), 0.55 * (1.0 - gSand)));
      vec3 rippled = normalize((viewMatrix * vec4(marsDunes(p.xz, 1.0), 0.0)).xyz);
      normal = normalize(mix(normal, rippled, gSand * smoothstep(0.9, 0.99, face.y) * openland));
      normal = bumped(normal, -vViewPosition, gHigh * smoothstep(1200.0, 200.0, far) * (1.0 - gWet));
      settled = gSand * (1.0 - gWet);
      vec3 wn = normalize((vec4(normal, 0.0) * viewMatrix).xyz);
      totalEmissiveRadiance += gGlow + (diffuseColor.rgb * 0.9 + 0.05) * poolLight(p, wn) * vA.w;
      if (gWet > 0.001) {
        vec3 ln; vec3 lc = liquid(p.xz, normalize(cameraPosition - p), vB.x, near, 0.6 * climb(dot(p.xz - PIT, vec2(0.35, 0.94))), 0.0, ln);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.0), gWet);
        totalEmissiveRadiance = mix(totalEmissiveRadiance, lc, gWet);
      }`,
    light: `
      float open = vA.w * pitSky(vAirP);
      float sunny = pitSun(vAirP) * mix(0.55, 1.0, vA.w);
      reflectedLight.directDiffuse *= sunny * (1.0 - gWet); reflectedLight.directSpecular *= sunny * (1.0 - gWet);
      reflectedLight.indirectDiffuse *= open; reflectedLight.indirectSpecular *= open * (1.0 - gWet);`,
  });
}

/**
 * Puts a metal into the pit's own light: out of the sun, and lit from under by the pool. `dust`: how
 * much of the desert's sand lies on it.
 */
export function inPit<M extends THREE.Material>(m: M, dust = 1): M {
  return inAir(m, {
    key: dust === 1 ? 'pit' : `pit-${num(dust)}`,
    ownSand: true,
    uniforms: pit,
    pars: PULSE_M + PIT_GLSL,
    emissive: `
      vec3 wn = normalize((vec4(normal, 0.0) * viewMatrix).xyz);
      float lie = smoothstep(0.75, 0.97, wn.y) * (0.35 + 0.5 * airNoise(vAirP.xz * 0.11)) * ${num(dust)};
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.46, 0.225, 0.105), lie * 0.8); settled = lie * 0.8;
      totalEmissiveRadiance += (diffuseColor.rgb + 0.04) * poolLight(vAirP, wn);`,
    light: `
      float sunny = pitSun(vAirP); float open = pitSky(vAirP);
      reflectedLight.directDiffuse *= sunny; reflectedLight.directSpecular *= sunny;
      reflectedLight.indirectDiffuse *= open; reflectedLight.indirectSpecular *= open;`,
  });
}

/** The great pool at the bottom of the pit. */
export function poolSkin(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { ...AIR, ...pit },
    vertexShader: `varying vec3 vP; varying vec2 vR; void main(){ vR = position.xz; vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `varying vec3 vP; varying vec2 vR; ${PULSE_M}${AIR_GLSL} ${PIT_GLSL}${LIQUID_GLSL}${SHOWN_GLSL}
      void main(){
        float r = length(vR) / ${num(POOL.r)};
        float beat = marsBreath(uPulseM, r * 1.6);
        vec3 n; float swirl = airNoise(vec2(r * 7.0 - uAirT * 0.25, atan(vR.y, vR.x) * 1.27 + r * 3.0 + uAirT * 0.12));
        vec3 c = liquid(vR * 0.8 + 6.0 * swirl, normalize(cameraPosition - vP), 1.15 - 0.75 * r + 0.35 * (swirl - 0.5), 1.0, beat, uCrust, n);
        c *= 1.1 + 0.7 * beat;
        gl_FragColor = vec4(shown(c * 1.3), 1.0);
        gl_FragColor.rgb = marsAir(gl_FragColor.rgb, vP);
      }`,
    toneMapped: false,
    fog: false,
  });
}

/** Where along a tube (in metres) the liquid runs hottest: long stretches that stay put, breathing. */
const HOT_GLSL = `
  float hotAt(float x){ return smoothstep(0.55, 0.7, airNoise(vec2(x * 0.0125, 5.0))) * (0.8 + 0.2 * sin(uPulseM * 0.9 - x * 0.02)); }`;

/**
 * Glass with the liquid in it. uv.x runs along it in metres. `level` makes it a standing tank, full
 * to a level that rises and falls; otherwise the liquid runs through it in long slugs with bubbles.
 */
export function glassSkin(tank = false): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { ...AIR, ...pit },
    vertexShader: `attribute vec2 aRun; varying vec3 vP; varying vec3 vN; varying vec2 vU; varying vec2 vRun;
      void main(){ vU = uv; vRun = aRun; vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `varying vec3 vP; varying vec3 vN; varying vec2 vU; varying vec2 vRun; ${PULSE_M}${AIR_GLSL} ${PIT_GLSL}${HOT_GLSL}${SHOWN_GLSL}
      void main(){
        vec3 v = normalize(cameraPosition - vP); vec3 n = normalize(vN); float f = clamp(dot(n, v), 0.0, 1.0);
        float t = uPulseM; float x = vU.x; float far = distance(cameraPosition, vP);
        ${
          tank
            ? `float full = 0.70 + 0.12 * sin(t * 0.8 + vRun.x * 2.4);
        float h = x / vRun.y; float wave = 0.012 * sin(vU.y * 25.0 + t * 2.0);
        float wet = smoothstep(full + 0.006, full - 0.006, h + wave);
        float top = smoothstep(0.03, 0.0, abs(h + wave - full));
        float beat = 0.35 + 0.5 * exp(-fract(t * 0.16 + vRun.x * 0.17) * 4.0); float slow = 0.10; float grid = 7.0;`
            : `float wander = airNoise(vec2(x * 0.02 - t * 0.5, 3.0)) * 10.0;
        float slug = fract((x + wander) / 190.0 - t * 0.115);
        float wet = smoothstep(0.0, 0.012, slug) * smoothstep(0.86, 0.845, slug);
        float top = smoothstep(0.03, 0.0, abs(slug - 0.852)) + smoothstep(0.03, 0.0, slug);
        float beat = pow(slug / 0.86, 3.0) * wet; float slow = 0.5; float grid = 5.0;
        float hot = hotAt(x); wet = max(wet, hot); beat = max(beat, hot);`
        }
        // Bubbles riding along in it.
        vec2 g = vec2(x / grid - t * slow * 2.2, vU.y * 8.0); vec2 i = floor(g); vec2 o = fract(g) - 0.5;
        float rnd = airHash(i + 5.0); o += (vec2(airHash(i), airHash(i + 2.0)) - 0.5) * 0.5;
        float bub = step(0.62, rnd) * smoothstep(0.26 * rnd, 0.1 * rnd, length(o)) * smoothstep(1100.0, 250.0, far);
        float swirl = airNoise(vec2(x * 0.09 - t * 1.6, vU.y * 5.0));
        vec3 c = mix(uDeep * 1.5 + uBody * 0.25, uBody, smoothstep(0.1, 0.75, f + 0.35 * (swirl - 0.5)));
        c = mix(c, uHot, clamp(0.35 * pow(f, 3.0) * (0.3 + beat) + 0.75 * beat * f * f + 0.5 * bub, 0.0, 1.0));
        ${tank ? '' : 'c = mix(c, uHot * (1.0 + 0.35 * f) + vec3(0.12, 0.10, 0.01) * f * f, 0.85 * hot * smoothstep(0.1, 0.8, f));'}
        vec3 empty = mix(vec3(0.16, 0.09, 0.06), uBody * 0.5, 0.35);
        c = mix(empty, c, wet) + uHot * top * 0.5 * f;
        // The glass itself: dark at its edge, then a clear line of sky, and the sun down one side.
        vec3 r = reflect(-v, n); vec3 sky = marsSky(normalize(vec3(r.x, abs(r.y) + 0.02, r.z)));
        float rim = pow(1.0 - f, 3.0);
        c *= mix(1.0, 0.32, smoothstep(0.62, 0.16, f));
        c = c * 0.8 + sky * sky * (0.02 + 0.6 * rim) * mix(0.35, 1.0, pitSky(vP));
        c += vec3(1.0, 0.8, 0.55) * smoothstep(0.93, 0.985, dot(r, uSun)) * 0.8 * pitSun(vP);
        // A long soft shine from the sky, as every round glass has.
        c += vec3(0.9, 0.7, 0.5) * smoothstep(0.86, 0.97, dot(n, normalize(v + vec3(0.0, 0.9, 0.0)))) * 0.22;
        float a = mix(0.36 + 0.5 * rim, 0.97, wet);
        c = shown(c * 1.25);
        gl_FragColor = vec4(marsAir(c, vP), a);
      }`,
    transparent: true,
    toneMapped: false,
    fog: false,
  });
}

/** The light that hangs round a tube where the liquid in it runs hottest. */
export function glowSkin(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { ...AIR, ...pit },
    vertexShader: `varying vec3 vP; varying vec3 vN; varying float vX;
      void main(){ vX = uv.x; vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `varying vec3 vP; varying vec3 vN; varying float vX; ${PULSE_M}${AIR_GLSL} ${PIT_GLSL}${HOT_GLSL}
      void main(){
        float f = abs(dot(normalize(vN), normalize(cameraPosition - vP)));
        float k = hotAt(vX) * f * f * f * exp(-distance(cameraPosition, vP) / 2600.0);
        if (k < 0.004) discard;
        gl_FragColor = vec4(sqrt(mix(uBody, uHot, 0.35)) * k * 0.62, 1.0);
      }`,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
    fog: false,
  });
}

/** Light standing in the dusty air: a hollow cone, brightest at its foot. */
export function shaftSkin(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { ...AIR, ...pit },
    vertexShader: `attribute vec2 aRay; varying vec2 vU; varying vec3 vP; varying vec3 vN; varying vec2 vRay;
      void main(){ vU = uv; vRay = aRay; vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`,
    // aRay.x: 0 the light over the lake, 1 a lamp's beam; aRay.y: how strong.
    fragmentShader: `varying vec2 vU; varying vec3 vP; varying vec3 vN; varying vec2 vRay; ${PULSE_M}${AIR_GLSL} ${PIT_GLSL}
      void main(){
        float f = abs(dot(normalize(vN), normalize(cameraPosition - vP)));
        float up = vU.y; float a; vec3 c;
        float mote = airNoise(vP.xz * 0.03 + vec2(uPulseM * 0.3, vP.y * 0.02)) * 0.6 + airNoise(vP.xy * 0.07 - uPulseM * 0.4) * 0.4;
        if (vRay.x < 0.5) {
          float ray = airNoise(vec2(vU.x * 46.0 + uPulseM * 0.10, 2.0)) * 0.6 + airNoise(vec2(vU.x * 17.0 - uPulseM * 0.06, 8.0)) * 0.4;
          float wave = climb(up * 520.0);
          a = pow(1.0 - up, 1.7) * smoothstep(0.28, 0.72, ray) * (0.30 + 0.85 * wave) * smoothstep(0.0, 0.35, f);
          c = mix(sqrt(uBody), sqrt(uHot), 0.35 + 0.5 * wave);
        } else {
          a = pow(1.0 - up, 1.25) * f * f * (0.45 + 0.75 * mote); c = vec3(1.0, 0.60, 0.27);
        }
        a *= vRay.y * (0.55 + 0.7 * mote) * smoothstep(20.0, 160.0, distance(cameraPosition, vP));
        gl_FragColor = vec4(c * a, 1.0);
      }`,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
    fog: false,
  });
}

/** Lamps that take the planet's breath, one after another: aAt is a place and its lag, aSize metres. */
export function breathLamps(spots: { at: [number, number, number]; lag: number; size: number }[]) {
  const g = new THREE.InstancedBufferGeometry();
  const quad = new THREE.PlaneGeometry(1, 1);
  g.index = quad.index;
  g.setAttribute('position', quad.attributes.position);
  g.setAttribute('uv', quad.attributes.uv);
  const at = new Float32Array(spots.flatMap((s) => [...s.at, s.lag]));
  g.setAttribute('aAt', new THREE.InstancedBufferAttribute(at, 4));
  const size = new Float32Array(spots.map((s) => s.size));
  g.setAttribute('aSize', new THREE.InstancedBufferAttribute(size, 1));
  g.instanceCount = spots.length;
  const m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      uniforms: { ...pit },
      vertexShader: `attribute vec4 aAt; attribute float aSize; uniform float uPulseM; varying vec2 vU; varying float vOn; ${BREATH_GLSL}
        void main(){
          vU = uv - 0.5; vOn = marsBreath(uPulseM, aAt.w);
          vec4 v = modelViewMatrix * vec4(aAt.xyz, 1.0);
          v.xy += position.xy * max(aSize * (0.55 + 0.75 * vOn), -v.z * 0.004); v.z += 3.0;
          gl_Position = projectionMatrix * v;
        }`,
      fragmentShader: `uniform vec3 uHot; varying vec2 vU; varying float vOn;
        void main(){
          float r = min(length(vU) * 2.0, 1.0);
          float a = pow(1.0 - r, 3.0) * 0.5 + smoothstep(0.16, 0.0, r) * 0.6;
          gl_FragColor = vec4(mix(sqrt(uHot), vec3(1.0, 0.72, 0.38), 0.45) * a * (0.22 + 0.95 * vOn), 1.0);
        }`,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
      fog: false,
    }),
  );
  m.frustumCulled = false;
  m.renderOrder = 6;
  return m;
}

/** Clear glass, for tubes that carry things rather than liquid: a bright edge and a line of sky. */
export function clearGlass(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { ...AIR, ...pit },
    vertexShader: `varying vec3 vP; varying vec3 vN; varying float vX;
      void main(){ vX = uv.x; vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `varying vec3 vP; varying vec3 vN; varying float vX; ${PULSE_M}${AIR_GLSL} ${PIT_GLSL}
      void main(){
        vec3 v = normalize(cameraPosition - vP); vec3 n = normalize(vN); float f = abs(dot(n, v));
        float rim = pow(1.0 - f, 2.2);
        vec3 r = reflect(-v, n); vec3 c = marsSky(normalize(vec3(r.x, abs(r.y) + 0.02, r.z))) * 0.5 + vec3(0.9, 0.5, 0.25) * rim;
        c += vec3(1.0, 0.8, 0.55) * smoothstep(0.93, 0.985, dot(r, uSun)) * 0.8;
        gl_FragColor = vec4(marsAir(c * 1.25, vP), 0.14 + 0.8 * rim);
      }`,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    fog: false,
  });
}
