/**
 * Living lizard skin (docs/specs/drive-blade.md, "The living lizard men"): small round scales that grow
 * into plates along the back, broad smooth ones across the belly, and the sand of the desert in between.
 * Laid from where a point is on the body at rest, so it stretches and folds with it and has no seams.
 */

import * as THREE from 'three';
import { NOISE } from '@/components/space/hull-skin';

/** The two who fight, and the one who races (components/riders/lizard-racer.ts). */
export type LancerKind = 'hunter' | 'stalker';
export type ScaleKind = LancerKind | 'racer';

interface Tones {
  back: string;
  dark: string;
  belly: string;
  warm: string;
  /** How strong its bands are. */
  bands: number;
}
/** The hunter is olive and ochre, like the rocks; the stalker burnt red, with bands; the racer sand. */
export const TONES: Record<ScaleKind, Tones> = {
  hunter: { back: '#7c6f42', dark: '#453a22', belly: '#a5855a', warm: '#b8743a', bands: 0.35 },
  stalker: { back: '#8f4c2e', dark: '#3d1f16', belly: '#a87a50', warm: '#b9743c', bands: 0.95 },
  racer: { back: '#a97f49', dark: '#4a2f1c', belly: '#cda670', warm: '#bd6a2c', bands: 0.8 },
};

const SCALES = /* glsl */ `
varying vec3 vRest; varying vec3 vSkin;
uniform vec3 uBack; uniform vec3 uDark; uniform vec3 uBelly; uniform vec3 uWarm; uniform float uBands;
float sHigh; float sRough; float sGap;
${NOISE}
vec3 sJit(vec3 p){ return vec3(cHash(p), cHash(p + 17.3), cHash(p + 41.7)); }
// The nearest scale, the gap to the one beside it, and its own number.
vec3 scales(vec3 p){
  vec3 b = floor(p - 0.5); float d1 = 9.0; float d2 = 9.0; float own = 0.0;
  for (int i = 0; i < 27; i++) {
    vec3 c = b + vec3(float(i - (i / 3) * 3), float(i / 3 - (i / 9) * 3), float(i / 9));
    vec3 q = c + 0.5 + (sJit(c) - 0.5) * 0.62 - p;
    float d = dot(q, q);
    if (d < d1) { d2 = d1; d1 = d; own = cHash(c + 5.5); } else if (d < d2) d2 = d;
  }
  return vec3(sqrt(d1), sqrt(d2) - sqrt(d1), own);
}`;

const PAINT = /* glsl */ `
  float belly = vSkin.x; float ridge = vSkin.y; float mouth = vSkin.z;
  float size = mix(0.0165, 0.027, ridge);
  vec3 sp = vRest / size;
  float wide = length(fwidth(sp));
  float close = 1.0 - smoothstep(0.35, 1.0, wide);
  vec3 s = scales(sp);
  float dome = smoothstep(0.0, 0.34, s.y);
  // Across the belly they are broad plates, one row lapping the next.
  float rowAt = vRest.y / 0.036 + 0.35 * abs(vRest.x) / 0.1;
  float row = fract(rowAt); float rw = fwidth(rowAt);
  float lap = smoothstep(0.0, 0.1 + rw, row) * (1.0 - 0.35 * row);
  float flat1 = smoothstep(0.45, 0.62, belly);
  dome = mix(dome, lap, flat1);
  float blot = cFbm(vRest * 7.0 + 3.0);
  float fine = cFbm(vRest * 31.0);
  float along = vRest.y * 9.0 - vRest.z * 9.0 + (blot - 0.5) * 3.4;
  float band = smoothstep(0.32, 0.72, 0.5 + 0.5 * sin(along * 2.0));
  vec3 skin = mix(uBack, uDark, max(band * uBands, smoothstep(0.56, 0.72, blot) * 0.62));
  skin = mix(skin, uWarm, smoothstep(0.6, 0.78, cFbm(vRest * 5.0 + 19.0)) * 0.6);
  skin = mix(skin, uDark, ridge * 0.35);
  skin = mix(skin, uBelly * (0.82 + 0.3 * row) * (0.8 + 0.4 * blot), smoothstep(0.2, 0.9, belly + (fine - 0.5) * 0.7));
  // No two scales quite the same colour; between them dust and dark.
  skin *= 1.0 + close * (1.0 - flat1) * (s.z - 0.5) * 0.5;
  sGap = (1.0 - dome) * close;
  skin = mix(skin, skin * vec3(0.45, 0.37, 0.32), sGap * 0.8);
  skin = mix(skin, uBelly * 0.8, smoothstep(0.5, 0.8, fine) * 0.16);
  skin = mix(skin, vec3(0.34, 0.09, 0.07) * (0.7 + 0.5 * fine), mouth);
  sHigh = (dome * close + fine * 0.25) * size * 0.42 * (1.0 - mouth * 0.7);
  sRough = mix(0.56, 0.86, clamp(sGap + (fine - 0.5) * 0.7, 0.0, 1.0));
  sRough = mix(sRough, 0.3, mouth);
  diffuseColor.rgb = skin;`;

/** The skin of one of them. A geometry may carry `aSkin`: belly, back plates, inside of the mouth. */
export function scaleSkin(kind: ScaleKind, env: THREE.Texture | null) {
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.6, metalness: 0, envMap: env });
  const t = TONES[kind];
  mat.onBeforeCompile = (s) => {
    for (const [name, c] of [
      ['uBack', t.back],
      ['uDark', t.dark],
      ['uBelly', t.belly],
      ['uWarm', t.warm],
    ])
      s.uniforms[name] = { value: new THREE.Color(c) };
    s.uniforms.uBands = { value: t.bands };
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nattribute vec3 aSkin; varying vec3 vRest; varying vec3 vSkin;',
      )
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvRest = position; vSkin = aSkin;',
      );
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\n${SCALES}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${PAINT}`)
      .replace(
        '#include <roughnessmap_fragment>',
        '#include <roughnessmap_fragment>\nroughnessFactor = sRough;',
      )
      .replace(
        '#include <normal_fragment_maps>',
        '#include <normal_fragment_maps>\nnormal = bumped(normal, -vViewPosition, sHigh);',
      );
  };
  mat.userData.living = true;
  mat.customProgramCacheKey = () => 'living-scales';
  return mat;
}
