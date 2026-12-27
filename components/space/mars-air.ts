/**
 * The air over Mars (docs/specs/drive-space.md, "Mars: the air, the land and the lights"): one sky,
 * written once in GLSL, that the sky dome paints and every building, dune and mesa fades into. So
 * far things take the colour of the sky right behind them: gold toward the low sun, deep umber away
 * from it. The dust lies thick on the ground and thins as you climb, and a storm thickens it behind
 * its front. Everything that stands on Mars also gets the same warm rim where the sun is behind it,
 * and the same sand on its foot and its ledges (Round 30, "one world").
 */

import * as THREE from 'three';
import { MARS_SUN, MARS_WIND, marsStorm, stormFront } from '@/lib/art/mars-light';
import { MARS_GROUND } from '@/lib/art/space';

/** Shared by everything over Mars: the sun, how thick the dust is, where its front stands, and the
 * time. */
export const AIR = {
  uSun: { value: new THREE.Vector3(...MARS_SUN) },
  uStorm: { value: 0 },
  uFront: { value: 0 },
  uAirT: { value: 0 },
  /** 0 in the long gold afternoon everywhere, up to 1 at dusk: only the story lets it fall. */
  uLate: { value: 0 },
  /** The evening over the Rebel town and the red smoke over the Pirate one, 0 to 1 (setMood). */
  uDusk: { value: 0 },
  uGloom: { value: 0 },
};

export function stepAir(t: number) {
  AIR.uAirT.value = t;
  AIR.uStorm.value = marsStorm(t);
  AIR.uFront.value = stormFront(t).at;
}

/** Each town has a sky of its own (docs/specs/drive-towns.md); null is the open desert's. */
export function setMood(side: 'rebel' | 'pirate' | 'outpost' | null) {
  AIR.uDusk.value = side === 'rebel' || side === 'outpost' ? 1 : 0;
  AIR.uGloom.value = side === 'pirate' ? 1 : 0;
}

/** The sky's colour low down, toward the sun and away from it, as shown on screen. */
const HORIZON = { sun: [0.98, 0.69, 0.38], away: [0.47, 0.245, 0.165] } as const;
const STORM = { sun: [0.8, 0.5, 0.27], away: [0.4, 0.215, 0.14] } as const;
const glsl = (c: readonly number[]) => `vec3(${c.map((v) => v.toFixed(3)).join(', ')})`;
/** Settled sand, lit by the scene's own light. */
const SAND = [0.46, 0.225, 0.105] as const;
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

/** How thick the storm is where you are: nothing until its front has passed you. */
export function stormHere(x: number, z: number): number {
  const up = -(x * MARS_WIND[0] + z * MARS_WIND[1]) - AIR.uFront.value;
  return AIR.uStorm.value * THREE.MathUtils.smoothstep(up, -500, 900);
}

/** The colour ships fade into when you look along `d` from `at`: the low sky that way. */
export function skyToward(d: THREE.Vector3, at: THREE.Vector3, out: THREE.Color): THREE.Color {
  const flat = Math.hypot(d.x, d.z) || 1;
  const s = AIR.uSun.value;
  const az = (0.5 + (0.5 * (d.x * s.x + d.z * s.z)) / (flat * Math.hypot(s.x, s.z))) ** 2;
  const storm = stormHere(at.x, at.z) * 0.75;
  const [r, g, b] = [0, 1, 2].map((i) =>
    mix(mix(HORIZON.away[i], HORIZON.sun[i], az), mix(STORM.away[i], STORM.sun[i], az), storm),
  );
  // Fog is laid on after the screen's own curve, so the numbers go in as they are.
  return out.setRGB(r, g, b, THREE.LinearSRGBColorSpace);
}

/** Colours here are the screen's own (after tone mapping), so sky and haze always meet. */
export const AIR_GLSL = `
  uniform vec3 uSun; uniform float uStorm; uniform float uAirT; uniform float uFront; uniform float uDusk; uniform float uGloom; uniform float uLate;
  float stormHere(){ return uStorm * smoothstep(-500.0, 900.0, -dot(cameraPosition.xz, vec2(${MARS_WIND[0]}, ${MARS_WIND[1]})) - uFront); }
  float airHash(vec2 p){ p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
  float airNoise(vec2 p){ vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(airHash(i), airHash(i + vec2(1.0, 0.0)), f.x), mix(airHash(i + vec2(0.0, 1.0)), airHash(i + vec2(1.0)), f.x), f.y); }
  // The city breathes: one slow wave of light goes out from the works, on the ore's own beat.
  float cityBreath(vec2 p){
    float k = 0.5 + 0.5 * cos(6.2832 * (uAirT * 0.16 - distance(p, vec2(950.0, 0.0)) / 2600.0));
    return 0.72 + 0.5 * k * k;
  }
  vec3 marsSky(vec3 d){
    float h = max(d.y, 0.0);
    float s = max(dot(d, uSun), 0.0);
    float az = 0.5 + 0.5 * dot(normalize(d.xz + 1e-5), normalize(uSun.xz));
    az *= az;
    vec3 hor = mix(${glsl(HORIZON.away)}, ${glsl(HORIZON.sun)}, az);
    vec3 mid = mix(vec3(0.27, 0.125, 0.095), vec3(0.64, 0.315, 0.175), az);
    vec3 zen = mix(vec3(0.085, 0.045, 0.045), vec3(0.17, 0.08, 0.065), az);
    vec3 c = mix(hor, mid, smoothstep(0.0, 0.26, h));
    c = mix(c, zen, smoothstep(0.12, 0.85, h));
    // Gold round the sun, wide and soft, then close and bright.
    c += vec3(0.50, 0.29, 0.11) * pow(s, 9.0) * 0.45;
    c = mix(c, vec3(1.0, 0.86, 0.60), 0.75 * pow(s, 90.0));
    vec3 storm = mix(${glsl(STORM.away)}, ${glsl(STORM.sun)}, az);
    c = mix(c, storm, stormHere() * 0.75 * exp(-h * 1.6));
    // At dusk the gold goes to embers near the sun, and to wine and violet away from it.
    vec3 late = c * mix(vec3(0.42, 0.27, 0.40), vec3(0.80, 0.42, 0.34), az) + vec3(0.012, 0.004, 0.030);
    c = mix(c, late, uLate);
    // The towns' own skies cost nothing out in the open desert.
    if (uDusk + uGloom <= 0.0) return c;
    // Evening over the Rebels: embers along the horizon, and plum dark coming down from above.
    vec3 dusk = mix(mix(vec3(0.40, 0.185, 0.145), vec3(0.96, 0.52, 0.20), az), mix(vec3(0.15, 0.082, 0.105), vec3(0.34, 0.145, 0.115), az), smoothstep(0.0, 0.30, h));
    dusk = mix(dusk, vec3(0.055, 0.036, 0.058), smoothstep(0.16, 0.75, h)) + vec3(0.55, 0.30, 0.10) * pow(s, 14.0) * 0.6;
    c = mix(c, dusk, uDusk);
    // Smoke over the Pirates, black above and lit red from under by their fires.
    float roll = airNoise(d.xz / (h + 0.22) * 1.5 + vec2(uAirT * 0.02, 0.0)) * 0.65 + airNoise(d.xz / (h + 0.22) * 4.1) * 0.35;
    vec3 smoke = mix(vec3(0.245, 0.062, 0.042), vec3(0.045, 0.026, 0.027), smoothstep(0.0, 0.42, h));
    smoke += vec3(0.20, 0.040, 0.022) * smoothstep(0.45, 0.85, roll) * smoothstep(0.02, 0.2, h) * exp(-h * 1.8);
    // Their furnaces burn beyond the town, north of its gate: it stands black against them.
    smoke += vec3(0.62, 0.17, 0.055) * pow(max(-normalize(d.xz + 1e-5).y, 0.0), 7.0) * exp(-h * 5.5) * (0.72 + 0.5 * roll);
    return mix(c, smoke, uGloom);
  }
  // How much air lies between the eye and a point: a thin even haze, and dust pooled on the ground.
  float marsHaze(vec3 wp){
    vec3 v = wp - cameraPosition;
    float l = length(v);
    float H = 95.0;
    // Below the floor (in the mine) the dust is no thicker than on it.
    float dy = (max(wp.y - (${MARS_GROUND.toFixed(1)}), 0.0) - max(cameraPosition.y - (${MARS_GROUND.toFixed(1)}), 0.0)) / max(l, 1e-3);
    float y0 = max(cameraPosition.y - (${MARS_GROUND.toFixed(1)}), 0.0);
    float k = l * dy / H;
    float pool = abs(k) < 1e-3 ? l : l * (1.0 - exp(-k)) / k;
    // Clear for the first few hundred metres, so what is near stays crisp; then it builds.
    float far = l * l / (l + 700.0);
    float st = stormHere();
    float od = far * (0.00024 + 0.00016 * st) + 0.0007 * (1.0 + 1.6 * st) * exp(-y0 / H) * pool * far / max(l, 1.0);
    return 1.0 - exp(-od);
  }
  vec3 marsAir(vec3 col, vec3 wp){
    vec3 d = normalize(wp - cameraPosition);
    d.y = max(d.y, 0.015);
    return mix(col, marsSky(normalize(d)), marsHaze(wp));
  }
`;

/** Sand on whatever stands on Mars: banked against its foot, thinner on its ledges and roofs. */
const SETTLE = `
  {
    vec3 up = normalize(cross(dFdx(vAirP), dFdy(vAirP)));
    float high = vAirP.y - (${MARS_GROUND.toFixed(1)});
    float n = airNoise(vAirP.xz * 0.05 + vAirP.y * 0.03) * 0.65 + airNoise(vAirP.xz * 0.21) * 0.35;
    float foot = smoothstep(4.0 + 34.0 * n, 1.0, high);
    float lie = smoothstep(0.6, 0.97, up.y) * smoothstep(420.0, 60.0, high) * (0.25 + 0.6 * n);
    settled = clamp(max(foot * 0.92, lie * 0.8), 0.0, 1.0);
    diffuseColor.rgb = mix(diffuseColor.rgb, ${glsl(SAND)} * (0.82 + 0.3 * n), settled);
  }`;

/** The one warm rim: the edge of anything with the sun behind it burns gold. Sand takes none. */
const RIM = `
  {
    vec3 toEye = normalize(vViewPosition);
    vec3 sunV = normalize((viewMatrix * vec4(uSun, 0.0)).xyz);
    float edge = pow(1.0 - clamp(dot(normalize(normal), toEye), 0.0, 1.0), 3.0);
    float behind = 0.25 + 0.75 * pow(max(dot(-toEye, sunV), 0.0), 1.5);
    float side = smoothstep(-0.35, 0.5, dot(normalize(normal), sunV));
    reflectedLight.directDiffuse += vec3(1.0, 0.55, 0.22) * edge * behind * side * 1.1 * (1.0 - settled) * (1.0 - 0.7 * stormHere()) * (1.0 - 0.9 * uGloom);
  }`;

/** GLSL for a point's place in the world, for patched three.js materials. */
const WORLD_POS = `
  vec4 airP = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
    airP = instanceMatrix * airP;
  #endif
  vAirP = (modelMatrix * airP).xyz;`;

/**
 * Puts a three.js material in the Mars air instead of the scene's plain fog. `extra` may add its
 * own GLSL: to the surface's colour (diffuseColor), its own light (totalEmissiveRadiance), or the
 * light falling on it.
 */
export function inAir<M extends THREE.Material>(
  mat: M,
  extra: {
    key?: string;
    pars?: string;
    colour?: string;
    emissive?: string;
    light?: string;
    uniforms?: Record<string, THREE.IUniform>;
    /** It is sand itself, or lays its own sand: none is added. */
    ownSand?: boolean;
    /** Flat ground: seen edge-on everywhere, so it takes no rim. */
    flat?: boolean;
  } = {},
): M {
  mat.userData.air = true;
  // A material that already patches its own shader keeps that, under the air.
  const own = Object.hasOwn(mat, 'onBeforeCompile') ? mat.onBeforeCompile : null;
  const ownKey = own ? mat.customProgramCacheKey() : '';
  const shaded =
    mat instanceof THREE.MeshLambertMaterial || mat instanceof THREE.MeshStandardMaterial;
  // Glass stays clean, and rock carries sand of its own.
  const sandy = shaded && !extra.ownSand && !mat.transparent && !ownKey.includes('rock');
  mat.customProgramCacheKey = () => `mars-air-${extra.key ?? ''}${ownKey}${sandy ? '-sand' : ''}`;
  mat.onBeforeCompile = (s, renderer) => {
    own?.(s, renderer);
    Object.assign(s.uniforms, AIR, extra.uniforms);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vAirP;')
      .replace('#include <project_vertex>', `#include <project_vertex>\n${WORLD_POS}`);
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nvarying vec3 vAirP;\n${AIR_GLSL}\nfloat settled = 0.0;\n${extra.pars ?? ''}`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>\n${extra.colour ?? ''}\n${sandy ? SETTLE : ''}`,
      )
      // Sand is neither shiny nor metal, whatever it lies on.
      .replace(
        '#include <lights_physical_fragment>',
        `metalnessFactor *= 1.0 - settled; roughnessFactor = mix(roughnessFactor, 0.96, settled);
        #include <lights_physical_fragment>`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>\n${extra.emissive ?? ''}`,
      )
      .replace(
        '#include <lights_fragment_end>',
        `#include <lights_fragment_end>
        reflectedLight.directSpecular *= 1.0 - settled; reflectedLight.indirectSpecular *= 1.0 - settled;
        ${extra.light ?? ''}\n${shaded && !extra.flat ? RIM : ''}`,
      )
      .replace('#include <fog_fragment>', 'gl_FragColor.rgb = marsAir(gl_FragColor.rgb, vAirP);');
  };
  return mat;
}

/** The sky: the gradient, the golden sun, ranks of far mountains going pale into the dust, long
 * bands of high dust and a few stars straight up. */
export function marsSkyDome(): THREE.Mesh {
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...AIR },
    vertexShader: `varying vec3 vD;
      void main(){ vD = position;
        vec4 p = projectionMatrix * viewMatrix * vec4(position * 100.0 + cameraPosition, 1.0);
        gl_Position = p.xyww; }`,
    fragmentShader: `varying vec3 vD; ${AIR_GLSL}
      // One rank of mountains: how high its skyline stands that way (as a slope).
      float skyline(vec2 way, float f, float seed){
        vec2 q = way * f + seed;
        float n = airNoise(q) * 0.6 + airNoise(q * 2.7) * 0.28 + airNoise(q * 7.1) * 0.12;
        // Flat tops here and there, as mesas have.
        return mix(n, smoothstep(0.42, 0.56, n) * 0.5 + 0.22, 0.45);
      }
      void main(){
        vec3 d = normalize(vD);
        vec3 c = marsSky(d);
        float h = max(d.y, 0.0);
        float s = max(dot(d, uSun), 0.0);
        // High dust in long torn bands, lit from under on the sun's side.
        vec2 q = d.xz / (h + 0.16);
        float n = airNoise(q * vec2(0.8, 2.2) + uAirT * 0.006) * 0.6
                + airNoise(q * vec2(2.1, 5.5) - uAirT * 0.009) * 0.3
                + airNoise(q * vec2(5.0, 13.0)) * 0.1;
        float band = smoothstep(0.46, 0.78, n) * smoothstep(0.02, 0.16, h) * smoothstep(0.95, 0.35, h);
        c = mix(c, c * 1.12 + vec3(0.10, 0.055, 0.03) * (0.35 + 1.6 * pow(s, 3.0)), band * 0.8 * (1.0 - 0.8 * uGloom));
        // The disc: low, broad and golden.
        float st = stormHere();
        float disc = smoothstep(0.99925, 0.99945, dot(d, uSun));
        c = mix(c, vec3(1.0, 0.93, 0.74), disc * (1.0 - 0.65 * st) * (1.0 - 0.94 * uGloom));
        // Ranks of mountains, each nearer one a shade deeper: all of them more dust than rock.
        if (d.y < 0.13) {
          vec2 way = normalize(d.xz);
          vec3 low = marsSky(normalize(vec3(d.x, 0.02, d.z)));
          float px = fwidth(d.y) + 0.0006;
          for (int i = 0; i < 3; i++) {
            float k = float(i);
            float top = 0.026 + (0.092 - 0.027 * k) * skyline(way, 3.0 + 2.6 * k, 11.0 + 17.0 * k);
            // Clear of the sun, so it sets over open desert.
            top *= mix(1.0, 0.35, smoothstep(0.93, 0.99, dot(way, normalize(uSun.xz))));
            float on = smoothstep(px, -px, d.y - top);
            // Dust pools at each one's foot.
            vec3 body = mix(low * vec3(0.60, 0.53, 0.52), low, 0.74 - 0.17 * k + 0.3 * smoothstep(top, 0.0, d.y));
            c = mix(c, mix(body, low, 0.8 * st), on);
          }
        }
        // Stars, only where the air is thin.
        vec2 g = d.xz / (h + 0.4) * 90.0;
        vec2 f = fract(g) - 0.5;
        float star = step(0.985, airHash(floor(g))) * smoothstep(0.16, 0.02, length(f));
        c += vec3(0.75, 0.68, 0.58) * star * smoothstep(mix(0.45, 0.14, uDusk), mix(0.9, 0.5, uDusk), h) * (1.0 - st) * (1.0 - uGloom);
        gl_FragColor = vec4(c + (airHash(gl_FragCoord.xy) - 0.5) / 160.0, 1.0);
      }`,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    toneMapped: false,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), mat);
  m.frustumCulled = false;
  // Last of the solid things: only the sky you can really see is painted.
  m.renderOrder = 3;
  m.userData.sky = true;
  return m;
}
