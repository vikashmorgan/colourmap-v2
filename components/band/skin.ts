/**
 * What the three musicians are dressed in (docs/specs/drive-band.md): the Mafia's cloth and metal, and
 * four of their own: a white jacket that has been slept in, purple red suede, a flower shirt, sacking.
 */

import type * as THREE from 'three';
import { M, mafiaSkin } from '@/components/mafia/skin';
import type { Coat } from '@/components/tower/smith';

export const B = {
  ...M,
  /** A dinner jacket, white once. */
  ivory: { colour: '#a89a7c', paint: 17 },
  /** Suede with the soft shine of velvet, purple red. */
  velvet: { colour: '#430535', paint: 18 },
  /** The point's `rim` is how far round the cloth it lies, in metres. */
  flowers: { colour: '#8a5512', paint: 19 },
  linen: { colour: '#96866a', paint: 17 },
  brown: { colour: '#2e1a10', paint: 4 },
  tan: { colour: '#7a5230', paint: 4 },
  strap: { colour: '#2a1409', paint: 7 },
} as const satisfies Record<string, Coat>;

const CLOTH = `
  if (vLook.x > 16.5 && vLook.x < 19.5) {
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
      // Suede: brushed one way and the other, dark straight on, light where it turns away.
      float nap = smoothstep(0.35, 0.65, cFbm(vRest * vec3(7.0, 4.0, 7.0) + 5.0 + mid * 0.5));
      float edge = 1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition)));
      vec3 c = own * (0.55 + 0.7 * nap) * (0.94 + 0.12 * fine);
      diffuseColor.rgb = c + (own * 1.6 + vec3(0.012, 0.001, 0.007)) * pow(edge, 3.0);
      mRough = 1.0;
      mHigh = cFbm(vec3(vRest.x * 7.0, vRest.y * 9.0, vRest.z * 7.0)) * 0.014 + fine * 0.0006;
    } else {
      // Big soft flowers on mustard, in three warm colours.
      vec2 q = vec2(vLook.y, vRest.y) / 0.115; vec3 c = own * (0.8 + 0.4 * broad);
      for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) {
        vec2 id = floor(q) + vec2(float(i), float(j));
        float r1 = fract(sin(dot(id, vec2(127.1, 311.7))) * 43758.5), r2 = fract(sin(dot(id, vec2(269.5, 183.3))) * 43758.5);
        vec2 d = q - id - 0.5 - (vec2(r1, r2) - 0.5) * 0.5; float a = atan(d.y, d.x) + r1 * 6.0; float r = length(d);
        float edge = (0.36 + 0.1 * r2) * (0.62 + 0.38 * abs(cos(a * 2.5)));
        float leaf = (0.52) * pow(abs(cos(a * 1.0 + 0.6)), 6.0);
        c = mix(c, vec3(0.2, 0.09, 0.02), 1.0 - smoothstep(leaf - 0.05, leaf, r));
        vec3 petal = r1 < 0.45 ? vec3(0.5, 0.09, 0.02) : r1 < 0.8 ? vec3(0.8, 0.6, 0.32) : vec3(0.3, 0.03, 0.08);
        c = mix(c, petal * (0.55 + 0.9 * r / edge * 0.6), 1.0 - smoothstep(edge - 0.035, edge, r));
        c = mix(c, vec3(0.75, 0.42, 0.05), 1.0 - smoothstep(0.075, 0.095, r));
      }
      diffuseColor.rgb = c * (0.9 + 0.16 * weave); mRough = 0.6; mHigh *= 0.35;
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
