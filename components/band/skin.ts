/**
 * What the three musicians are dressed in (docs/specs/drive-band.md): the Mafia's cloth and metal, and
 * four of their own: a white jacket that has been slept in, purple velvet, a groovy shirt, sacking.
 */

import type * as THREE from 'three';
import { M, mafiaSkin } from '@/components/mafia/skin';
import type { Coat } from '@/components/tower/smith';

export const B = {
  ...M,
  /** A dinner jacket, white once. */
  ivory: { colour: '#a89a7c', paint: 17 },
  /** A dressing gown of purple velvet, and the satin on its edges. */
  velvet: { colour: '#3b0d78', paint: 18 },
  satin: { colour: '#4a0c34', paint: 19 },
  /** The point's `rim` is how far round the cloth it lies, in metres. */
  flowers: { colour: '#c9a888', paint: 20 },
  linen: { colour: '#96866a', paint: 17 },
  brown: { colour: '#2e1a10', paint: 4 },
  wine: { colour: '#5e1420', paint: 4 },
  strap: { colour: '#2a1409', paint: 7 },
} as const satisfies Record<string, Coat>;

const CLOTH = `
  if (vLook.x > 16.5 && vLook.x < 20.5) {
    float k = floor(vLook.x + 0.5); vec3 own = vColor.rgb; mMetal = 0.0; mLit = 0.0; mRough = 0.93;
    float broad = cFbm(vRest * 5.0 + 3.0); float mid = cFbm(vRest * 17.0 + 8.0); float fine = cFbm(vRest * 60.0);
    float px = 1.0 - smoothstep(0.001, 0.004, length(fwidth(vRest)));
    float weave = 0.5 + 0.25 * (sin((vRest.x + vRest.z) * 1100.0) + sin(vRest.y * 1100.0)) * px;
    mHigh = cFbm(vec3(vRest.x * 9.0, vRest.y * 14.0 + vRest.x * 8.0, vRest.z * 9.0)) * 0.026 + pow(1.0 - abs(2.0 * cNoise(vec3(vRest.x * 11.0 + vRest.y * 6.0, vRest.y * 23.0 + broad * 5.0, vRest.z * 11.0)) - 1.0), 3.0) * 0.007 + weave * 0.0003 * px;
    if (k < 17.5) {
      // Dust in the folds, and rings where a glass was put down on it.
      vec3 c = own * (0.8 + 0.34 * broad) * (0.94 + 0.1 * weave);
      float dirt = smoothstep(0.5, 0.75, broad * 0.6 + mid * 0.5);
      c = mix(c, vec3(0.24, 0.13, 0.065), dirt * 0.6);
      float low = smoothstep(0.12, -0.36, vRest.y) * 0.5 * smoothstep(0.35, 0.6, mid);
      diffuseColor.rgb = mix(c, vec3(0.2, 0.085, 0.04), low);
    } else if (k < 18.5) {
      // Velvet: brushed one way and the other, dark straight on, light where it turns away.
      float nap = smoothstep(0.35, 0.65, cFbm(vRest * vec3(7.0, 4.0, 7.0) + 5.0 + mid * 0.5));
      float edge = 1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition)));
      vec3 c = own * (0.74 + 0.36 * nap) * (0.94 + 0.12 * fine);
      diffuseColor.rgb = c + (own * 1.6 + vec3(0.012, 0.001, 0.007)) * pow(edge, 3.0);
      mRough = 1.0;
      mHigh = cFbm(vec3(vRest.x * 7.0, vRest.y * 9.0, vRest.z * 7.0)) * 0.014 + fine * 0.0006;
    } else if (k < 19.5) {
      // Satin: smooth, with soft long lights.
      diffuseColor.rgb = own * (0.8 + 0.4 * broad); mRough = 0.36; mHigh *= 0.3;
    } else {
      // Big slow waves, one inside the other, in cream, coral, pink and blue green.
      vec2 q = vec2(vLook.y, vRest.y);
      q += 0.045 * vec2(sin(q.y * 17.0 + 1.0), sin(q.x * 21.0)) + 0.02 * vec2(sin(q.y * 39.0 + q.x * 9.0), 0.0);
      float w = fract(length(vec2(fract(q.x * 4.2 + 0.25) - 0.5, (fract(q.y * 3.1 + 0.42 + 0.5 * floor(q.x * 4.2 + 0.25)) - 0.5) * 1.3)) * 3.1) * 4.0;
      vec3 c = w < 1.0 ? own : w < 2.0 ? vec3(0.55, 0.07, 0.025) : w < 3.0 ? vec3(0.01, 0.13, 0.16) : vec3(0.4, 0.02, 0.12);
      diffuseColor.rgb = c * (0.82 + 0.25 * broad) * (0.92 + 0.14 * weave); mRough = 0.55; mHigh *= 0.35;
    }
  }`;

export function bandSkin(
  env: THREE.Texture | null,
  heart: { value: number },
): THREE.MeshStandardMaterial {
  const mat = mafiaSkin(env, heart);
  const base = mat.onBeforeCompile;
  mat.onBeforeCompile = (s, r) => {
    base.call(mat, s, r);
    s.fragmentShader = s.fragmentShader.replace(
      'float roughnessFactor = mRough;',
      `${CLOTH}\nfloat roughnessFactor = mRough;`,
    );
  };
  mat.customProgramCacheKey = () => 'band';
  return mat;
}
