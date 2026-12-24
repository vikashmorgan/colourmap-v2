/**
 * The copper hull of the big ships in the sky (docs/specs/drive-space.md, "Round 24"). Asked
 * 2026-12-24: "all the other like motherships around to be in those tones of color and not like
 * flat gray". The same plates, stains and settled sand as the copper domes (copper.ts), but laid
 * from where a point is on its piece, so ships that were never given plates of their own wear them.
 */

import * as THREE from 'three';

/** Shared by the domes, the rock and the hulls: soft noise, and bumps from a height. */
export const NOISE = `
  float cHash(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float cNoise(vec3 x){ vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(cHash(i), cHash(i + vec3(1,0,0)), f.x), mix(cHash(i + vec3(0,1,0)), cHash(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(cHash(i + vec3(0,0,1)), cHash(i + vec3(1,0,1)), f.x), mix(cHash(i + vec3(0,1,1)), cHash(i + vec3(1,1,1)), f.x), f.y), f.z); }
  float cFbm(vec3 p){ return cNoise(p) * 0.53 + cNoise(p * 2.13 + 7.1) * 0.28 + cNoise(p * 4.41 + 3.7) * 0.19; }
  vec3 bumped(vec3 n, vec3 p, float h){ vec3 dx = dFdx(p); vec3 dy = dFdy(p); vec3 r1 = cross(dy, n); vec3 r2 = cross(n, dx);
    float det = dot(dx, r1); vec3 g = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2); return normalize(abs(det) * n - g); }`;

/** The ships' metals, from pale sand to deep umber: one family, no grey. */
export const HULL = {
  sand: 0xdcb98c,
  copper: 0xcc9a6c,
  rust: 0x9a6846,
  bronze: 0x54362a,
  umber: 0x3a261b,
} as const;

/**
 * A plated hull in one of those metals. `plate` is a plate's width (m, in the piece's own size);
 * `glow` is how much it lights itself, so the shadow side never goes black; give the ship's main
 * hull the name ship-paint.ts knows it by, and it weathers as the ship is hurt. `chrome` (0 to 1)
 * polishes the plates into sand chrome: the sky slides over them and the dust lies thinner (asked
 * 2026-12-24: "either chrome or sand chrome kind of color").
 */
export function hullSkin(
  color: number,
  { plate = 34, glow = 0.05, env = null as THREE.Texture | null, name = '', chrome = 0 } = {},
): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({
    name,
    color,
    metalness: 0.85,
    roughness: 0.5,
    envMap: env,
    emissive: new THREE.Color(color).multiplyScalar(glow),
  });
  const size = plate.toFixed(2);
  const shine = chrome.toFixed(2);
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 hOwn; varying vec3 hFace;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        hOwn = position; hFace = normal;
        #ifdef USE_INSTANCING
          hOwn += instanceMatrix[3].xyz;
        #endif`,
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 hOwn; varying vec3 hFace; float hRough; float hMetal; float hHigh;
        ${NOISE}`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        vec3 hf = abs(hFace);
        // The plates run along the ship, on whichever side this is.
        vec2 pl = (hf.y > hf.x && hf.y > hf.z ? hOwn.xz : hf.x > hf.z ? hOwn.yz : hOwn.xy) / vec2(${size}, ${size} * 1.9);
        vec2 pw = fwidth(pl); float wide1 = max(pw.x, pw.y); float near = 1.0 - smoothstep(0.12, 0.5, wide1);
        vec2 pe = min(fract(pl), 1.0 - fract(pl)); float edge = min(pe.x, pe.y);
        float seam = (1.0 - smoothstep(0.006, 0.006 + max(wide1, 0.006) * 1.2, edge)) * near;
        float tone = cHash(vec3(floor(pl), 3.0));
        vec3 hp = hOwn / ${size};
        float broad = cFbm(hp * 0.35 + 11.0); float fine = cFbm(hp * 4.0);
        float streak = cNoise(vec3(pl.x * 6.0, pl.y * 0.5, 5.0));
        vec3 base = diffuseColor.rgb * mix(1.0, 0.9 + 0.2 * tone, near);
        base *= 1.0 - 0.16 * smoothstep(0.5, 0.85, streak * 0.5 + fine * 0.5);
        base *= 0.86 + 0.3 * broad;
        float pale = 0.1 + 0.9 * smoothstep(0.03, 0.2, dot(diffuseColor.rgb, vec3(0.33)));
        float sand = smoothstep(0.42, 0.7, broad * 0.8 + fine * 0.25) * pale;
        base = mix(base, vec3(0.62, 0.44, 0.27), sand * (0.6 - 0.3 * ${shine}));
        base = mix(base, vec3(0.36, 0.17, 0.09), 0.5 * smoothstep(0.5, 0.3, broad * 0.8 + fine * 0.25) * pale);
        float worn = smoothstep(0.1, 0.0, edge) * smoothstep(0.45, 0.62, fine) * near * pale;
        base = mix(base, vec3(0.86, 0.52, 0.29), worn * 0.5);
        // Polished metal takes the sky's colour, so it is warmed and lifted: never a grey mirror.
        base *= mix(vec3(1.0), vec3(1.5, 1.17, 0.86), ${shine});
        diffuseColor.rgb = base * (1.0 - 0.45 * seam);
        hRough = clamp(0.5 + 0.08 * tone + 0.2 * sand + 0.12 * fine - 0.1 * worn, 0.3, 1.0);
        hMetal = clamp(0.78 - 0.25 * sand, 0.1, 0.8);
        hHigh = fine * 0.12 * near;
        hRough = mix(hRough, 0.24 + 0.1 * tone * near + 0.16 * sand + 0.05 * fine, ${shine});
        hMetal = mix(hMetal, 0.88 - 0.12 * sand, ${shine});
        hHigh *= 1.0 - 0.75 * ${shine};`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        '#include <roughnessmap_fragment>\nroughnessFactor = hRough;',
      )
      .replace(
        '#include <metalnessmap_fragment>',
        '#include <metalnessmap_fragment>\nmetalnessFactor = hMetal;',
      )
      .replace(
        '#include <normal_fragment_maps>',
        '#include <normal_fragment_maps>\nnormal = bumped(normal, -vViewPosition, hHigh);',
      )
      // Far off, the haze washes the copper out to grey: it is given its warmth back.
      .replace(
        '#include <fog_fragment>',
        `#include <fog_fragment>
        #ifdef USE_FOG
          gl_FragColor.rgb *= mix(vec3(1.0), vec3(1.25, 0.78, 0.44), fogFactor);
        #endif`,
      );
  };
  mat.customProgramCacheKey = () => `hull-${size}-${shine}`;
  mat.userData.hull = true;
  return mat;
}
