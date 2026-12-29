/**
 * What Crocodile Jack is covered in (docs/specs/drive-crocodile-jack.md): his scales, his fur, his
 * green shirt, his boots and all his gold. One skin, so the whole of him is a single drawing.
 */

import * as THREE from 'three';
import { NOISE } from '@/components/space/hull-skin';
import type { Coat } from '@/components/tower/smith';

/** `paint` is which cloth, hide or metal the skin draws there. */
export const JACK = {
  scales: { colour: '#5f7d2c', paint: 0 },
  fur: { colour: '#14110f', paint: 1 },
  shirt: { colour: '#143520', paint: 2 },
  wool: { colour: '#1c1917', paint: 3 },
  boot: { colour: '#120d0b', paint: 4 },
  gold: { colour: '#e8a83c', paint: 5 },
  shade: { colour: '#050404', paint: 6 },
  tooth: { colour: '#e6d9b8', paint: 7 },
  gum: { colour: '#5e1712', paint: 8 },
  leaf: { colour: '#4a2613', paint: 9 },
  ember: { colour: '#ff5a10', paint: 10 },
  juice: { colour: '#e07a08', paint: 11 },
  /** For his mornings (docs/specs/drive-jack-yoga.md): a print of big flowers, white linen, and the
   * band sewn along it, whose colour is worked out from where it is on the band. */
  print: { colour: '#14231c', paint: 12 },
  linen: { colour: '#e9dfc9', paint: 13 },
  trim: { colour: '#7a2a1c', paint: 14 },
  /** A bath robe: the same print, small and blue on white. */
  robe: { colour: '#dcd8cc', paint: 15 },
  tongue: { colour: '#c4504a', paint: 16 },
  iris: { colour: '#c9a028', paint: 17 },
} as const satisfies Record<string, Coat>;

export function jackSkin(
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
        float jRough; float jMetal; float jHigh; float jLit; ${NOISE}
        vec3 jHash(vec3 p){ return vec3(cHash(p), cHash(p + 17.3), cHash(p + 41.7)); }
        // How far to the groove round the nearest scale, that scale's own number, and how far out on it.
        vec3 jScale(vec3 x){ vec3 n = floor(x); vec3 f = x - n; float a = 9.0; float b = 9.0; float id = 0.0;
          for (int k = -1; k <= 1; k++) for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
            vec3 g = vec3(float(i), float(j), float(k)); vec3 h = jHash(n + g); vec3 r = g + 0.5 + (h - 0.5) * 0.72 - f;
            float d = length(r); if (d < a) { b = a; a = d; id = h.x; } else b = min(b, d); }
          return vec3(b - a, id, a); }
        // Flowers woven into the cloth, 0 to 1: petals, a heart, and two leaves behind them.
        float jBloom(vec2 p){ float best = 0.0; vec2 n = floor(p);
          for (int layer = 0; layer < 2; layer++) for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
            vec2 c = n + vec2(float(i), float(j)); vec3 h = jHash(vec3(c, 3.0)); vec2 q = p - c - 0.5 - (h.xy - 0.5) * 0.5;
            float t = atan(q.y, q.x) + h.z * 6.28; float r = length(q); float big = 0.34 + 0.18 * h.y;
            if (layer == 0) { float leaf = big * 1.65 * pow(abs(cos(t * 1.5)), 5.0); if (r < leaf) best = 0.3; }
            else if (h.x > 0.18) { float w = abs(cos(t * 2.5)); float petal = big * (0.42 + 0.58 * pow(w, 0.55));
              if (r < petal) best = r < big * 0.2 ? 0.45 : 0.55 + 0.45 * smoothstep(0.1, 0.9, r / big) * smoothstep(0.0, 0.3, w); } }
          return best; }
        // One flat side of the cloth to draw on, whichever way it faces there.
        vec2 jFlat(vec3 p){ vec3 n = abs(cross(dFdx(p), dFdy(p))); return n.x > n.y && n.x > n.z ? p.zy : n.y > n.z ? p.xz + 5.3 : p.xy; }
        // Flowers of the picture: five to seven round petals with a dark line round them, over leaves.
        vec3 jPrint(vec2 p, vec3 ground, vec3 a, vec3 b, vec3 c, vec3 leafy){ vec3 col = ground; vec2 n = floor(p); float top = -1.0;
          for (int layer = 0; layer < 2; layer++) for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
            vec2 g = n + vec2(float(i), float(j)); vec3 h = jHash(vec3(g, 9.0 + float(layer))); vec2 q = p - g - 0.5 - (h.xy - 0.5) * 0.55;
            float t = atan(q.y, q.x) + h.z * 6.28; float r = length(q);
            if (layer == 0) { float f = 0.68 * pow(abs(cos(t * 2.0)), 3.0); if (r < f) col = leafy * (0.55 + 0.9 * h.x) * (0.75 + 0.4 * step(0.03, abs(sin(t * 2.0) * r))); }
            else if (h.y > top) { float many = 2.5 + floor(h.x * 2.99) * 0.5; float w = abs(cos(t * many)); float f = (0.36 + 0.16 * h.y) * (0.52 + 0.48 * pow(w, 0.5));
              if (r < f + 0.025) { top = h.y; vec3 own = h.z < 0.42 ? a : h.z < 0.76 ? b : c; float u = r / f;
                col = r > f ? own * 0.25 : u < 0.2 ? vec3(0.72, 0.45, 0.12) : u < 0.26 ? own * 0.3 : own * (0.45 + 0.65 * u) * (0.8 + 0.25 * smoothstep(0.0, 0.5, w)); } } }
          return col; }`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        {
          float k = floor(vLook.x + 0.5); vec3 own = diffuseColor.rgb;
          float fine = cFbm(vRest * 60.0); float broad = cFbm(vRest * 5.0 + 3.0); jMetal = 0.0; jLit = 0.0; jHigh = 0.0;
          if (k < 0.5) {
            // Scales: small on the snout and fingers, great plates on the back; aLook.y is how great.
            float size = mix(0.0125, 0.046, vLook.y); vec3 c = jScale(vRest / size); float px = length(fwidth(vRest / size));
            float seen = 1.0 - smoothstep(0.35, 1.1, px); float plate = smoothstep(0.0, 0.16 + px * 0.6, c.x);
            vec3 skin = own * (0.62 + 0.75 * c.y) * (0.7 + 0.6 * broad); skin = mix(skin, skin * vec3(0.55, 0.62, 0.5), smoothstep(0.52, 0.75, broad) * 0.8);
            diffuseColor.rgb = mix(skin, skin * mix(vec3(0.34, 0.33, 0.24), vec3(1.0), plate), seen);
            jRough = mix(0.72, 0.36 + 0.16 * fine, plate); jHigh = (plate * 0.12 + 0.10 * (1.0 - smoothstep(0.0, 0.7, c.z))) * size * seen + fine * 0.0004;
          } else if (k < 1.5) { jRough = 0.62; jMetal = 0.0;
          } else if (k < 2.5) {
            // One dark green; the flowers are the same thread, a breath lighter and shinier.
            float b = jBloom(vRest.xy / 0.118); diffuseColor.rgb = own * (1.0 + 0.7 * b) * (0.9 + 0.2 * fine); jRough = 0.62 - 0.12 * b;
            jHigh = cFbm(vec3(vRest.x * 9.0, vRest.y * 5.0, vRest.z * 9.0)) * 0.012;
          } else if (k < 3.5) {
            diffuseColor.rgb = own * (0.7 + 0.6 * fine); jRough = 0.86; float fold = cFbm(vec3(vRest.x * 9.0, vRest.y * 15.0 + vRest.x * 9.0, vRest.z * 9.0)); jHigh = fold * 0.03 + fine * 0.0003;
          } else if (k < 4.5) {
            vec3 c = jScale(vRest / vec3(0.042, 0.032, 0.042)); float plate = smoothstep(0.02, 0.22, c.x); diffuseColor.rgb = own * mix(0.3, 0.8 + 0.7 * c.y, plate);
            jRough = mix(0.6, 0.2, plate); jHigh = (plate * 0.3 + 0.25 * (1.0 - c.z)) * 0.012;
          } else if (k < 5.5) { diffuseColor.rgb = own * (0.85 + 0.25 * broad); jRough = 0.17 + 0.16 * broad; jMetal = 1.0; jHigh = fine * 0.0003;
          } else if (k < 6.5) { jRough = 0.07; jMetal = 0.0;
          } else if (k < 7.5) { diffuseColor.rgb = own * mix(vec3(0.62, 0.46, 0.28), vec3(1.0), vLook.y) * (0.9 + 0.2 * fine); jRough = 0.24;
          } else if (k < 8.5) { diffuseColor.rgb = own * (0.6 + 0.8 * broad); jRough = 0.25; jHigh = fine * 0.001;
          } else if (k < 9.5) { diffuseColor.rgb = own * (0.6 + 0.8 * cFbm(vRest * vec3(40.0, 40.0, 40.0))); jRough = 0.75; jHigh = fine * 0.002;
          } else if (k < 10.5) { jRough = 1.0; jLit = 1.6 * (0.5 + fine);
          } else if (k < 11.5) { diffuseColor.rgb *= 0.55; jRough = 0.12; jLit = 0.3;
          } else if (k < 12.5) {
            diffuseColor.rgb = jPrint(jFlat(vRest) / 0.15, own, vec3(0.36, 0.075, 0.032), vec3(0.42, 0.155, 0.04), vec3(0.40, 0.32, 0.20), vec3(0.055, 0.125, 0.085)) * (0.8 + 0.4 * fine);
            jRough = 0.74; jHigh = cFbm(vec3(vRest.x * 9.0, vRest.y * 5.0, vRest.z * 9.0)) * 0.02;
          } else if (k < 13.5) {
            float fold = cFbm(vec3(vRest.x * 11.0, vRest.y * 9.0 + vRest.z * 7.0, vRest.z * 11.0));
            diffuseColor.rgb = own * (0.72 + 0.36 * smoothstep(0.25, 0.7, fold)) * (0.94 + 0.12 * fine); jRough = 0.9; jHigh = fold * 0.034 + fine * 0.0004;
          } else if (k < 14.5) {
            // Across the band in own.r, along it (m) in aLook.y.
            float v = abs(own.r - 0.5) * 2.0; float u = vLook.y / 0.045; float cell = abs(fract(u) - 0.5) * 2.0; float d = v * 0.9 + cell;
            vec3 c = v > 0.84 ? vec3(0.32, 0.045, 0.025) : v > 0.7 ? vec3(0.55, 0.32, 0.08) : d < 0.35 ? vec3(0.55, 0.33, 0.09) : d < 0.75 ? vec3(0.36, 0.06, 0.03) : d < 0.95 ? vec3(0.55, 0.42, 0.22) : vec3(0.02, 0.075, 0.07);
            diffuseColor.rgb = c * (0.75 + 0.5 * fine); jRough = 0.8; jHigh = fine * 0.0008;
          } else if (k < 15.5) {
            diffuseColor.rgb = jPrint(jFlat(vRest) / 0.075, own, vec3(0.13, 0.22, 0.38), vec3(0.20, 0.32, 0.46), vec3(0.42, 0.36, 0.26), vec3(0.30, 0.40, 0.46)) * (0.86 + 0.28 * fine);
            jRough = 0.86; jHigh = cFbm(vec3(vRest.x * 10.0, vRest.y * 2.5, vRest.z * 10.0)) * 0.05;
          } else if (k < 16.5) { diffuseColor.rgb = own * (0.75 + 0.5 * broad); jRough = 0.3; jHigh = fine * 0.0009;
          } else { diffuseColor.rgb = own * (0.6 + 0.8 * fine); jRough = 0.06; }
        }`,
      )
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = jRough;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = jMetal;')
      // Hair is lit the same from both sides.
      .replace(
        '#include <normal_fragment_begin>',
        `#include <normal_fragment_begin>
        if (abs(vLook.x - 1.0) < 0.5) { normal = normalize(vNormal); nonPerturbedNormal = normal; }`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        '#include <normal_fragment_maps>\nif (jHigh != 0.0) normal = bumped(normal, -vViewPosition, jHigh);',
      )
      .replace(
        '#include <emissivemap_fragment>',
        'totalEmissiveRadiance += vColor.rgb * jLit * uHeart;',
      );
  };
  mat.customProgramCacheKey = () => 'crocodile-jack';
  return mat;
}
