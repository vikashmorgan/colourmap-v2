/**
 * What the two old-school mafiosi are covered in (docs/specs/drive-mafia-made-men.md): black iron,
 * blued steel, gold, striped black wool, felt, silk and walnut. One skin, so each is one drawing.
 */

import * as THREE from 'three';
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
} as const satisfies Record<string, Coat>;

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
        float mRough; float mMetal; float mHigh; ${NOISE}`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        {
          float k = floor(vLook.x + 0.5); vec3 own = diffuseColor.rgb;
          float fine = cFbm(vRest * 60.0); float broad = cFbm(vRest * 5.0 + 3.0); float mid = cFbm(vRest * 17.0 + 8.0);
          float px = 1.0 - smoothstep(0.001, 0.004, length(fwidth(vRest)));
          mMetal = 0.0; mHigh = 0.0;
          if (k < 0.5) {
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
          } else { mRough = 0.05; mMetal = 0.1; }
        }`,
      )
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mRough;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = mMetal;')
      .replace(
        '#include <normal_fragment_maps>',
        '#include <normal_fragment_maps>\nif (mHigh != 0.0) normal = bumped(normal, -vViewPosition, mHigh);',
      );
  };
  mat.customProgramCacheKey = () => 'mafia-made-men';
  return mat;
}
