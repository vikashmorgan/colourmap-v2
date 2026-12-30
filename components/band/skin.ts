/**
 * What the three musicians are dressed in (docs/specs/drive-band.md): the Mafia's cloth and metal, and
 * four of their own: a white jacket that has been slept in, purple flannel, a flower shirt, sacking.
 */

import type * as THREE from 'three';
import { M, mafiaSkin } from '@/components/mafia/skin';
import type { Coat } from '@/components/tower/smith';

export const B = {
  ...M,
  /** A dinner jacket, white once. */
  ivory: { colour: '#a89a7c', paint: 17 },
  /** The point's `rim` is how far round the cloth it lies, in metres. */
  flannel: { colour: '#4a1f66', paint: 18 },
  flowers: { colour: '#0f3a38', paint: 19 },
  linen: { colour: '#96866a', paint: 17 },
  brown: { colour: '#2e1a10', paint: 4 },
  rust: { colour: '#5a1f10', paint: 4 },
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
      // Flannel: wide checks, dark bands over purple, one thin line of ochre.
      vec2 q = vec2(vLook.y, vRest.y) / 0.062; vec2 f = abs(fract(q) - 0.5);
      float a = smoothstep(0.24, 0.27, f.x), b = smoothstep(0.24, 0.27, f.y);
      vec3 c = mix(own, own * 0.16, (a + b) * 0.46);
      c = mix(c, own * 2.6 + vec3(0.05, 0.0, 0.05), (1.0 - a) * (1.0 - b) * 0.3);
      float l = max(1.0 - smoothstep(0.018, 0.034, f.x), 1.0 - smoothstep(0.018, 0.034, f.y));
      c = mix(c, vec3(0.62, 0.3, 0.09), l * 0.55);
      diffuseColor.rgb = c * (0.78 + 0.4 * broad) * (0.85 + 0.3 * fine);
    } else {
      // Big soft flowers on dark green.
      vec2 q = vec2(vLook.y, vRest.y) / 0.082; vec3 c = own * (0.8 + 0.4 * broad);
      for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) {
        vec2 id = floor(q) + vec2(float(i), float(j));
        float r1 = fract(sin(dot(id, vec2(127.1, 311.7))) * 43758.5), r2 = fract(sin(dot(id, vec2(269.5, 183.3))) * 43758.5);
        vec2 d = q - id - 0.5 - (vec2(r1, r2) - 0.5) * 0.5; float a = atan(d.y, d.x) + r1 * 6.0; float r = length(d);
        float edge = (0.36 + 0.1 * r2) * (0.62 + 0.38 * abs(cos(a * 2.5)));
        float leaf = (0.52) * pow(abs(cos(a * 1.0 + 0.6)), 6.0);
        c = mix(c, vec3(0.05, 0.2, 0.09), 1.0 - smoothstep(leaf - 0.05, leaf, r));
        vec3 petal = r1 < 0.4 ? vec3(0.78, 0.2, 0.035) : r1 < 0.75 ? vec3(0.8, 0.52, 0.2) : vec3(0.62, 0.09, 0.16);
        c = mix(c, petal * (0.55 + 0.9 * r / edge * 0.6), 1.0 - smoothstep(edge - 0.035, edge, r));
        c = mix(c, vec3(0.75, 0.42, 0.05), 1.0 - smoothstep(0.075, 0.095, r));
      }
      diffuseColor.rgb = c * (0.9 + 0.16 * weave); mRough = 0.6;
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
