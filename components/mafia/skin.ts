/**
 * What the two old-school mafiosi are covered in (docs/specs/drive-mafia-made-men.md): black iron,
 * blued steel, gold, striped black wool, felt, silk and walnut. One skin, so each is one drawing.
 */

import * as THREE from 'three';
import { FLESH_GLSL } from '@/components/aliens/flesh';
import { NOISE } from '@/components/space/hull-skin';
import type { Coat } from '@/components/tower/smith';

/** `paint` is which metal or cloth the skin draws there. */
export const M = {
  /** The robots themselves. */
  iron: { colour: '#1c1b1e', paint: 0 },
  blued: { colour: '#23242a', paint: 1 },
  steel: { colour: '#8f8880', paint: 1 },
  gold: { colour: '#e0a040', paint: 2 },
  brass: { colour: '#a87a3c', paint: 2 },
  /** Striped wool: the point's `rim` is how far round the cloth it lies, in metres. */
  suit: { colour: '#070607', paint: 3 },
  shirt: { colour: '#b3a68e', paint: 4 },
  /** The hats, the overcoat, the gunman's trousers. */
  black: { colour: '#080708', paint: 4 },
  ribbon: { colour: '#0c0a0a', paint: 5 },
  oxblood: { colour: '#520a10', paint: 5 },
  walnut: { colour: '#3c190a', paint: 6 },
  shoe: { colour: '#0d0a09', paint: 7 },
  spat: { colour: '#c8b794', paint: 7 },
  glass: { colour: '#050404', paint: 8 },
  rubber: { colour: '#121010', paint: 4 },
  /** From here on, the Miami crew's (docs/specs/drive-miami-crew.md): old enamel, linen, and prints. */
  enamel: { colour: '#c9bfa8', paint: 9 },
  linen: { colour: '#d8cfbc', paint: 10 },
  palms: { colour: '#e2d3b4', paint: 11 },
  sunset: { colour: '#16121c', paint: 12 },
  bandana: { colour: '#9c1c16', paint: 13 },
  deco: { colour: '#123b3c', paint: 14 },
  scales: { colour: '#5f7d2c', paint: 15 },
  juice: { colour: '#ff8a1a', paint: 16 },
} as const satisfies Record<string, Coat>;

/** The prints of the Miami crew: one idea each, in two or three colours, the rest of the cloth plain. */
const PRINTS = `
  vec2 mRnd(vec2 g, float s){ return vec2(cHash(vec3(g, s)), cHash(vec3(g, s + 11.7))); }
  vec2 mFlat(vec3 p){ vec3 n = abs(cross(dFdx(p), dFdy(p))); return n.x > n.y && n.x > n.z ? p.zy : n.y > n.z ? p.xz + 5.3 : p.xy; }
  // Fan palms, some dark and some coral, far apart.
  vec3 mPalms(vec2 at, vec3 own){ vec3 col = own; vec2 p = at / 0.135; vec2 n = floor(p);
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
      vec2 g = n + vec2(float(i), float(j)); vec2 h = mRnd(g, 3.0); vec2 q = p - g - 0.5 - (h - 0.5) * 0.36;
      float a = (h.x - 0.5) * 2.4; q = mat2(cos(a), -sin(a), sin(a), cos(a)) * q; float r = length(q); float t = atan(q.x, q.y);
      float fan = abs(t) < 2.0 ? (0.52 + 0.1 * h.y) * (0.3 + 0.7 * pow(abs(cos(t * 3.9)), 0.7)) * (1.0 - 0.1 * abs(t)) : 0.0;
      float stalk = step(abs(q.x + q.y * q.y * 0.3), 0.022) * step(-0.5, q.y) * step(q.y, 0.0);
      vec3 ink = h.y < 0.58 ? vec3(0.012, 0.115, 0.11) : vec3(0.62, 0.11, 0.055);
      if (r < fan || stalk > 0.5) col = ink * (r < 0.07 ? 1.6 : 1.0); }
    return col; }
  // One sun going down across the chest, cut into bars.
  vec3 mSunset(vec3 p, vec3 own){ vec2 q = vec2(p.x, p.y - 0.2); float r = length(q);
    float bars = step(0.0, q.y) + step(fract(q.y / 0.026) , 0.62 + q.y * 3.2);
    if (r < 0.118 && bars > 0.5) return mix(vec3(0.62, 0.05, 0.13), vec3(0.85, 0.36, 0.05), smoothstep(-0.1, 0.1, q.y));
    return own; }
  // A cowboy's handkerchief: small white rings and drops, in rows.
  vec3 mPaisley(vec2 at, vec3 own){ vec2 p = at / 0.034; float odd = mod(floor(p.y), 2.0); p.x += odd * 0.5; vec2 q = fract(p) - 0.5;
    float r = length(q); float t = atan(q.y, q.x); float ring = step(abs(r - 0.33), 0.045); float bud = step(r, 0.17 * (0.6 + 0.4 * abs(cos(t * 2.0))));
    vec2 c = abs(fract(p + 0.5) - 0.5); float dot_ = step(length(c), 0.09);
    float px = smoothstep(0.7, 0.25, length(fwidth(at / 0.034))); return mix(own, vec3(0.72, 0.66, 0.54), max(max(ring, bud), dot_) * px * 0.92 + 0.22 * (1.0 - px)); }
  // Fans of the old beach hotels, in thin gold lines.
  vec3 mDeco(vec2 at, vec3 own){ vec2 p = at / vec2(0.074, 0.037); float best = 0.0; float row = floor(p.y);
    for (int j = 1; j >= 0; j--) { float y = row - float(j); vec2 c = vec2(floor(p.x + 0.5 * mod(y, 2.0)) + 0.5 - 0.5 * mod(y, 2.0), y);
      vec2 q = (p - c) * vec2(1.0, 0.5); float r = length(q); if (r < 0.5) { best = step(0.44, r) + step(abs(r - 0.3), 0.022) + step(abs(r - 0.16), 0.02); } }
    return mix(own, vec3(0.60, 0.36, 0.11), clamp(best, 0.0, 1.0)); }
  // How far to the groove round the nearest scale, that scale's own number, and how far out on it.
  vec3 mScale(vec3 x){ vec3 n = floor(x); vec3 f = x - n; float a = 9.0; float b = 9.0; float id = 0.0;
    for (int k = -1; k <= 1; k++) for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
      vec3 g = vec3(float(i), float(j), float(k)); vec3 h = vec3(cHash(n + g), cHash(n + g + 17.3), cHash(n + g + 41.7)); vec3 r = g + 0.5 + (h - 0.5) * 0.72 - f;
      float d = length(r); if (d < a) { b = a; a = d; id = h.x; } else b = min(b, d); }
    return vec3(b - a, id, a); }`;

export function mafiaSkin(
  env: THREE.Texture | null,
  heart: { value: number },
): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    metalness: 1,
    roughness: 1,
    envMap: env,
    side: THREE.DoubleSide,
  });
  mat.onBeforeCompile = (s) => {
    s.uniforms.uHeart = heart;
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nattribute vec3 aLook; varying vec3 vLook; varying vec3 vRest;',
      )
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvLook = aLook; vRest = position;',
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vLook; varying vec3 vRest; uniform float uHeart;
        float mRough; float mMetal; float mHigh; float mLit; ${NOISE} ${PRINTS} ${FLESH_GLSL}`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        {
          float k = floor(vLook.x + 0.5); vec3 own = diffuseColor.rgb;
          float fine = cFbm(vRest * 60.0); float broad = cFbm(vRest * 5.0 + 3.0); float mid = cFbm(vRest * 17.0 + 8.0);
          float px = 1.0 - smoothstep(0.001, 0.004, length(fwidth(vRest)));
          mMetal = 0.0; mHigh = 0.0; mLit = 0.0;
          // The aliens' own skin (components/aliens/flesh.ts).
          if (k > 19.5) { diffuseColor.rgb = fleshAt(vLook, vRest, own, mRough, mMetal, mHigh, mLit);
          } else if (k < 0.5) {
            // Blackened iron, oiled: dark brushed steel, and a little bronze where it has rubbed.
            float worn = smoothstep(0.62, 0.74, mid * 0.65 + broad * 0.42);
            diffuseColor.rgb = mix(own, vec3(0.13, 0.065, 0.03), worn * 0.5);
            float brush = cNoise(vec3(vRest.x * 50.0, vRest.y * 900.0, vRest.z * 50.0)); diffuseColor.rgb *= 0.85 + 0.3 * mix(0.5, brush, px);
            mRough = 0.25 + 0.16 * broad + 0.15 * worn; mMetal = 0.95; mHigh = fine * 0.0003;
          } else if (k < 1.5) {
            float worn = smoothstep(0.56, 0.72, mid * 0.7 + broad * 0.4);
            diffuseColor.rgb = mix(own, vec3(0.34, 0.31, 0.29), worn * 0.35) * (0.85 + 0.3 * fine);
            mRough = 0.27 + 0.18 * broad; mMetal = 1.0; mHigh = fine * 0.0003;
          } else if (k < 2.5) {
            diffuseColor.rgb = own * (0.8 + 0.3 * broad); mRough = 0.17 + 0.18 * broad; mMetal = 1.0; mHigh = fine * 0.0003;
          } else if (k < 4.5) {
            // Good heavy cloth: a weave close to, soft folds, and the chalk line down it.
            float weave = 0.5 + 0.25 * (sin((vRest.x + vRest.z) * 900.0) + sin(vRest.y * 900.0)) * px;
            vec3 cloth = own * (0.72 + 0.5 * broad) * (0.93 + 0.14 * weave) * (0.85 + 0.3 * fine);
            if (k < 3.5) {
              float gap = 0.04; float d = abs(fract(vLook.y / gap) - 0.5) * gap; float w = fwidth(vLook.y);
              float line = 1.0 - smoothstep(0.0006, 0.0014 + w, d); line *= 0.72 + 0.4 * fine;
              cloth = mix(cloth, vec3(0.36, 0.31, 0.26), clamp(line, 0.0, 1.0) * 0.08 * (1.0 - smoothstep(0.006, 0.016, w)));
            }
            diffuseColor.rgb = cloth; mRough = 0.95;
            mHigh = cFbm(vec3(vRest.x * 8.0, vRest.y * 12.0 + vRest.x * 7.0, vRest.z * 8.0)) * 0.016 + weave * 0.0003 * px;
          } else if (k < 5.5) {
            float rib = 0.5 + 0.5 * sin((vRest.y + vRest.x) * 700.0) * px;
            diffuseColor.rgb = own * (0.8 + 0.3 * rib); mRough = 0.36; mHigh = cFbm(vRest * vec3(16.0, 6.0, 16.0)) * 0.006;
          } else if (k < 6.5) {
            // Walnut: long dark grain down the piece, oiled by hands.
            vec3 q = vec3(vRest.x * 60.0, vRest.y * 60.0, vRest.z * 7.0); float grain = cFbm(q + cFbm(vRest * 14.0) * 4.0);
            diffuseColor.rgb = own * mix(0.32, 1.7, smoothstep(0.28, 0.72, grain)); mRough = 0.26 + 0.16 * fine; mHigh = grain * 0.0006;
          } else if (k < 7.5) { diffuseColor.rgb = own * (0.8 + 0.3 * broad); mRough = 0.2 + 0.18 * mid; mHigh = fine * 0.0004;
          } else if (k < 8.5) { mRough = 0.05; mMetal = 0.1;
          } else if (k < 9.5) {
            // Enamel of an old car: worn matt in places, chipped to dark iron where hands have been.
            float chip = smoothstep(0.66, 0.69, mid * 0.62 + broad * 0.3 + fine * 0.14);
            diffuseColor.rgb = mix(own * (0.8 + 0.34 * broad), vec3(0.07, 0.045, 0.035), chip);
            mRough = mix(0.26 + 0.22 * broad, 0.6, chip); mMetal = 0.5 * chip; mHigh = (1.0 - chip) * 0.0012 + fine * 0.0002;
          } else if (k < 10.5) {
            // Linen: a thick thread here and there, and the creases of a long night.
            float slub = 0.5 + 0.5 * cNoise(vec3(vRest.x * 40.0, vRest.y * 700.0, vRest.z * 40.0)) * px;
            float fold = cNoise(vec3(vRest.x * 10.0, vRest.y * 13.0 + vRest.x * 7.0, vRest.z * 10.0)) * 0.8 + 0.2 * cNoise(vRest * 24.0);
            diffuseColor.rgb = own * (0.82 + 0.24 * smoothstep(0.2, 0.75, fold)) * (0.92 + 0.12 * slub);
            mRough = 0.86; mHigh = fold * 0.012 + slub * 0.0003 * px;
          } else if (k < 14.5) {
            vec2 p = vec2(atan(vRest.x, vRest.z) * 0.17, vRest.y);
            diffuseColor.rgb = (k < 11.5 ? mPalms(p, own) : k < 12.5 ? mSunset(vRest, own) : k < 13.5 ? mPaisley(mFlat(vRest), own) : mDeco(p, own)) * (0.82 + 0.3 * broad);
            mRough = k < 12.5 || k > 13.5 ? 0.6 : 0.85; mHigh = cFbm(vec3(vRest.x * 9.0, vRest.y * 7.0, vRest.z * 9.0)) * 0.016;
          } else if (k < 15.5) {
            // A crocodile's scales; vLook.y is how great they are.
            float size = mix(0.0125, 0.046, vLook.y); vec3 c = mScale(vRest / size); float w = length(fwidth(vRest / size));
            float seen = 1.0 - smoothstep(0.35, 1.1, w); float plate = smoothstep(0.0, 0.16 + w * 0.6, c.x);
            vec3 hide = own * (0.62 + 0.75 * c.y) * (0.7 + 0.6 * broad);
            diffuseColor.rgb = mix(hide, hide * mix(vec3(0.34, 0.33, 0.24), vec3(1.0), plate), seen);
            mRough = mix(0.72, 0.36 + 0.16 * fine, plate); mHigh = (plate * 0.12 + 0.10 * (1.0 - smoothstep(0.0, 0.7, c.z))) * size * seen;
          } else { mRough = 0.08; mLit = 0.35; }
        }`,
      )
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mRough;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = mMetal;')
      .replace(
        '#include <normal_fragment_maps>',
        '#include <normal_fragment_maps>\nif (mHigh != 0.0) normal = bumped(normal, -vViewPosition, mHigh);',
      )
      .replace(
        '#include <emissivemap_fragment>',
        'totalEmissiveRadiance += (vLook.x > 19.5 ? diffuseColor.rgb : vColor.rgb) * mLit;',
      );
  };
  mat.customProgramCacheKey = () => 'mafia-made-men';
  return mat;
}
