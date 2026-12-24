/**
 * The air over Mars (docs/specs/drive-space.md, "Mars: the air, the land and the lights"): one sky,
 * written once in GLSL, that the sky dome paints and every building, dune and mesa fades into. So
 * far things take the colour of the sky right behind them: pale gold toward the low sun, dark rust
 * away from it. The dust lies thick on the ground and thins as you climb, and a storm thickens it.
 */

import * as THREE from 'three';
import { MARS_SUN, marsStorm } from '@/lib/art/mars-light';
import { MARS_GROUND } from '@/lib/art/space';

/** Shared by everything over Mars: the sun, how thick the dust is, and the time. */
export const AIR = {
  uSun: { value: new THREE.Vector3(...MARS_SUN) },
  uStorm: { value: 0 },
  uAirT: { value: 0 },
};

export function stepAir(t: number) {
  AIR.uAirT.value = t;
  AIR.uStorm.value = marsStorm(t);
}

/** Colours here are the screen's own (after tone mapping), so sky and haze always meet. */
export const AIR_GLSL = `
  uniform vec3 uSun; uniform float uStorm; uniform float uAirT;
  float airHash(vec2 p){ p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
  float airNoise(vec2 p){ vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(airHash(i), airHash(i + vec2(1.0, 0.0)), f.x), mix(airHash(i + vec2(0.0, 1.0)), airHash(i + vec2(1.0)), f.x), f.y); }
  vec3 marsSky(vec3 d){
    float h = max(d.y, 0.0);
    float s = max(dot(d, uSun), 0.0);
    float az = 0.5 + 0.5 * dot(normalize(d.xz + 1e-5), normalize(uSun.xz));
    az *= az;
    vec3 hor = mix(vec3(0.43, 0.225, 0.145), vec3(0.86, 0.55, 0.32), az);
    vec3 zen = mix(vec3(0.13, 0.065, 0.055), vec3(0.24, 0.125, 0.09), az);
    vec3 c = mix(hor, zen, 1.0 - exp(-h * 2.8));
    c += vec3(0.42, 0.27, 0.13) * pow(s, 7.0) * 0.5;
    // Mars's own sunset: the fine dust leaves a cool, pale halo right round the sun.
    c = mix(c, vec3(0.86, 0.84, 0.80), 0.6 * pow(s, 70.0));
    vec3 storm = mix(vec3(0.36, 0.19, 0.12), vec3(0.72, 0.43, 0.24), az);
    return mix(c, storm, uStorm * 0.75 * exp(-h * 1.6));
  }
  // How much air lies between the eye and a point: a thin even haze, and dust pooled on the ground.
  float marsHaze(vec3 wp){
    vec3 v = wp - cameraPosition;
    float l = length(v);
    float H = 95.0;
    float dy = v.y / max(l, 1e-3);
    float y0 = max(cameraPosition.y - (${MARS_GROUND.toFixed(1)}), 0.0);
    float k = l * dy / H;
    float pool = abs(k) < 1e-3 ? l : l * (1.0 - exp(-k)) / k;
    float od = l * (0.00017 + 0.00016 * uStorm) + 0.0008 * (1.0 + 1.3 * uStorm) * exp(-y0 / H) * pool;
    return 1.0 - exp(-od);
  }
  vec3 marsAir(vec3 col, vec3 wp){
    vec3 d = normalize(wp - cameraPosition);
    d.y = max(d.y, 0.015);
    return mix(col, marsSky(normalize(d)), marsHaze(wp));
  }
`;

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
  } = {},
): M {
  mat.userData.air = true;
  // A material that already patches its own shader keeps that, under the air.
  const own = Object.hasOwn(mat, 'onBeforeCompile') ? mat.onBeforeCompile : null;
  const ownKey = own ? mat.customProgramCacheKey() : '';
  mat.customProgramCacheKey = () => `mars-air-${extra.key ?? ''}${ownKey}`;
  mat.onBeforeCompile = (s, renderer) => {
    own?.(s, renderer);
    Object.assign(s.uniforms, AIR, extra.uniforms);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vAirP;')
      .replace('#include <project_vertex>', `#include <project_vertex>\n${WORLD_POS}`);
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nvarying vec3 vAirP;\n${AIR_GLSL}\n${extra.pars ?? ''}`,
      )
      .replace('#include <color_fragment>', `#include <color_fragment>\n${extra.colour ?? ''}`)
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>\n${extra.emissive ?? ''}`,
      )
      .replace(
        '#include <lights_fragment_end>',
        `#include <lights_fragment_end>\n${extra.light ?? ''}`,
      )
      .replace('#include <fog_fragment>', 'gl_FragColor.rgb = marsAir(gl_FragColor.rgb, vAirP);');
  };
  return mat;
}

/** The sky: the gradient, the sun and its halo, long bands of dust and a few stars straight up. */
export function marsSkyDome(): THREE.Mesh {
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...AIR },
    vertexShader: `varying vec3 vD;
      void main(){ vD = position;
        vec4 p = projectionMatrix * viewMatrix * vec4(position * 100.0 + cameraPosition, 1.0);
        gl_Position = p.xyww; }`,
    fragmentShader: `varying vec3 vD; ${AIR_GLSL}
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
        c = mix(c, c * 1.12 + vec3(0.10, 0.055, 0.03) * (0.35 + 1.6 * pow(s, 3.0)), band * 0.8);
        // The disc: small and pale, as the sun is from here.
        float disc = smoothstep(0.99978, 0.99990, dot(d, uSun));
        c = mix(c, vec3(1.0, 0.98, 0.93), disc * (1.0 - 0.6 * uStorm));
        // Stars, only where the air is thin.
        vec2 g = d.xz / (h + 0.4) * 90.0;
        vec2 f = fract(g) - 0.5;
        float star = step(0.985, airHash(floor(g))) * smoothstep(0.16, 0.02, length(f));
        c += vec3(0.75, 0.68, 0.58) * star * smoothstep(0.45, 0.9, h) * (1.0 - uStorm);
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
