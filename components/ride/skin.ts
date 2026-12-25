/**
 * The robot lizard's metal (docs/specs/drive-lizard.md): the worn sand copper of the Mars domes, at
 * an animal's size. Plates with dark seams and small rivets, long stains, sand settled on the back,
 * and bright bare copper where the edges rub. It belongs to each piece, so it never slides as the
 * lizard moves.
 */

import * as THREE from 'three';
import { NOISE } from '@/components/space/hull-skin';
import { inAir } from '@/components/space/mars-air';

/**
 * Every piece needs two attributes: `aSeed`, a number that makes its wear its own, and `aPlate`,
 * where a point lies on its plate (one unit a plate; a piece all of one plate keeps to 0.5, 0.5).
 */
export function lizardSkin(env: THREE.Texture | null): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    metalness: 0.8,
    roughness: 0.42,
    envMap: env,
    envMapIntensity: 1.15,
  });
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        attribute float aSeed; attribute vec2 aPlate; varying vec3 vOwn; varying vec2 vPlate; varying float vTop;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vOwn = position + aSeed * vec3(3.7, 1.9, 5.3); vPlate = aPlate; vTop = normal.y;`,
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vOwn; varying vec2 vPlate; varying float vTop; float lRough; float lMetal; float lHigh;
        ${NOISE}`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        vec2 pw = fwidth(vPlate); float px = max(pw.x, pw.y);
        float near = 1.0 - smoothstep(0.08, 0.3, px);
        vec2 pe = min(fract(vPlate), 1.0 - fract(vPlate)); float edge = min(pe.x, pe.y);
        float seam = (1.0 - smoothstep(0.012, 0.012 + max(px, 0.008) * 1.3, pe.x)) * near;
        vec2 rv = vec2(fract(vPlate.x * 4.0) - 0.5, (fract(vPlate.y) - 0.17) * 3.0);
        float rivet = (1.0 - smoothstep(0.10, 0.16, length(rv))) * near * (1.0 - smoothstep(0.02, 0.05, px));
        float tone = cHash(vec3(floor(vPlate), 3.0 + floor(vOwn.x * 0.001)));
        float broad = cFbm(vOwn * 0.9); float fine = cFbm(vOwn * 6.0);
        float streak = cNoise(vec3(vOwn.x * 9.0, vOwn.y * 1.2, vOwn.z * 9.0));
        float pale = 0.1 + 0.9 * smoothstep(0.03, 0.16, dot(diffuseColor.rgb, vec3(0.33)));
        vec3 base = diffuseColor.rgb * mix(1.0, 0.84 + 0.3 * tone, near) * (0.86 + 0.3 * broad);
        base *= 1.0 - 0.34 * smoothstep(0.52, 0.85, streak * 0.55 + fine * 0.45);
        float sand = smoothstep(0.46, 0.7, broad * 0.75 + fine * 0.3) * pale * (0.25 + 0.75 * smoothstep(0.0, 0.8, vTop));
        base = mix(base, vec3(0.60, 0.38, 0.21), sand * 0.6);
        float worn = smoothstep(0.13, 0.0, edge) * smoothstep(0.42, 0.6, fine) * near * pale;
        base = mix(base, vec3(0.95, 0.60, 0.33), worn * 0.7);
        base = mix(base, vec3(0.90, 0.56, 0.30), rivet * 0.6);
        diffuseColor.rgb = base * (1.0 - 0.7 * seam);
        lRough = clamp(0.34 + 0.1 * tone + 0.34 * sand + 0.14 * fine - 0.1 * worn, 0.24, 1.0);
        lMetal = clamp(0.86 - 0.55 * sand, 0.1, 0.9);
        lHigh = (fine * 0.006 + rivet * 0.012 - seam * 0.012) * near;`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        '#include <roughnessmap_fragment>\nroughnessFactor = lRough;',
      )
      .replace(
        '#include <metalnessmap_fragment>',
        '#include <metalnessmap_fragment>\nmetalnessFactor = lMetal;',
      )
      .replace(
        '#include <normal_fragment_maps>',
        '#include <normal_fragment_maps>\nnormal = bumped(normal, -vViewPosition, lHigh);',
      );
  };
  mat.customProgramCacheKey = () => 'lizard';
  // The Mars air and its gold rim, but none of the sand that buries what stands on the ground.
  return inAir(mat, { ownSand: true });
}

/** Light seen through a gap or a round window: warm, even, never a white spot. */
export const warmLight = (colour: string, k: number) =>
  inAir(
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(colour).multiplyScalar(k),
      toneMapped: false,
    }),
    { key: 'glow' },
  );
