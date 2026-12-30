/**
 * The paint of the small robots (docs/specs/drive-small-robots.md): enamel over an older coat over iron,
 * knocked off where things rub and rusting underneath. How far gone it is, is the robot's `wear`.
 */

import * as THREE from 'three';
import { type Shop, type Site, shop, type Tone } from '@/components/robots/kit';
import { SMALL_LIGHTS, type SmallBuild } from '@/lib/art/small-robots';

/** How much of the top coat is gone, how much of what shows is rust, and the dirt over it all. */
const WEAR: Record<SmallBuild['wear'], { gone: number; rust: number; dirt: number }> = {
  kept: { gone: 0.2, rust: 0.1, dirt: 0.12 },
  worn: { gone: 0.42, rust: 0.45, dirt: 0.3 },
  lost: { gone: 0.55, rust: 0.95, dirt: 0.58 },
};

const NOISE = `
varying vec3 vSm; varying vec3 vSmN;
float sH(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float sN(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(sH(i), sH(i + vec3(1,0,0)), f.x), mix(sH(i + vec3(0,1,0)), sH(i + vec3(1,1,0)), f.x), f.y),
    mix(mix(sH(i + vec3(0,0,1)), sH(i + vec3(1,0,1)), f.x), mix(sH(i + vec3(0,1,1)), sH(i + vec3(1,1,1)), f.x), f.y), f.z); }
float sF(vec3 p){ return sN(p) * .52 + sN(p * 2.3 + 3.) * .3 + sN(p * 5.1 + 7.) * .18; }
`;

const glsl = (c: string) => {
  const { r, g, b } = new THREE.Color(c);
  return `vec3(${r.toFixed(4)}, ${g.toFixed(4)}, ${b.toFixed(4)})`;
};

/** Three coats deep, drawn by the shader in metres, so it stays sharp close by. */
function enamel(
  env: THREE.Texture | null,
  color: string,
  under: string,
  wear: SmallBuild['wear'],
  painted: boolean,
) {
  const { gone, rust, dirt } = WEAR[wear];
  const m = new THREE.MeshStandardMaterial({
    color,
    metalness: painted ? 0.1 : 0.85,
    roughness: painted ? 0.42 : 0.42,
    envMap: env,
    side: THREE.DoubleSide,
  });
  const f = (x: number) => x.toFixed(3);
  m.onBeforeCompile = (s) => {
    s.vertexShader = `varying vec3 vSm; varying vec3 vSmN;\n${s.vertexShader}`.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\nvSm = position; vSmN = normal;',
    );
    s.fragmentShader = `${NOISE}${s.fragmentShader}`
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float big = sF(vSm * 11.), fine_ = sF(vSm * 58. + 9.), tiny = sN(vSm * 420.);
        // Scratches run round and down; the dirt runs down only.
        float scr = sN(vSm * vec3(40., 210., 40.) + 2.) * sN(vSm * vec3(24., 40., 24.));
        float worn_ = big * .62 + fine_ * .38 + (scr - .3) * .16;
        float top_ = ${painted ? `smoothstep(${f(0.74 - gone * 0.5)}, ${f(0.755 - gone * 0.5)}, worn_)` : '0.'};
        float iron = ${painted ? `smoothstep(${f(0.86 - gone * 0.5)}, ${f(0.872 - gone * 0.5)}, worn_ + (fine_ - .5) * .12)` : '1.'};
        vec3 coat = diffuseColor.rgb * mix(.86, 1.08, fine_);
        coat = mix(coat, ${glsl(under)} * mix(.8, 1.05, tiny), top_ * (1. - iron));
        vec3 bare = ${painted ? 'mix(vec3(.035, .028, .024), vec3(.1, .085, .075), tiny)' : 'diffuseColor.rgb * mix(.7, 1.1, fine_)'};
        float ru = clamp(smoothstep(.36, .72, sF(vSm * 23. + 31.) + ${f(rust * 0.3 - 0.12)}) * ${f(rust)}, 0., 1.);
        vec3 rusty = mix(vec3(.13, .035, .012), vec3(.36, .12, .035), tiny * .6 + fine_ * .4);
        bare = mix(bare, rusty, ru);
        diffuseColor.rgb = mix(coat, bare, iron);
        // Rust runs out of every wound, and soot lies on top of it all.
        float run_ = smoothstep(.52, .8, sN(vSm * vec3(70., 5., 70.) + 5.)) * ${f(rust * 0.5)} * (1. - iron);
        diffuseColor.rgb = mix(diffuseColor.rgb, rusty * .8, run_);
        float soot = clamp(${f(dirt)} * (.35 + .9 * big + .35 * max(0., vSmN.y)), 0., .85);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.05, .034, .023), soot * .72);`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        roughnessFactor = clamp(mix(roughnessFactor + (fine_ - .5) * .2, .62, iron * ${painted ? '1.' : '.3'}) + ru * iron * .3 + soot * .35, .1, 1.);`,
      )
      .replace(
        '#include <metalnessmap_fragment>',
        `#include <metalnessmap_fragment>
        metalnessFactor = mix(metalnessFactor, .8 * (1. - ru), iron) * (1. - soot * .6);`,
      );
  };
  m.customProgramCacheKey = () => `small-enamel ${under} ${wear} ${painted}`;
  return m;
}

export const toneOfSmall = (b: SmallBuild): Tone => ({
  plate: b.main,
  second: b.second,
  dark: '#3a322c',
  trim: '#a5804c',
  pad: '#5b3a24',
  light: SMALL_LIGHTS.find((l) => l.id === b.light)?.hex ?? null,
  painted: true,
});

/** The kit's shop with this paint in it: whatever it makes for these robots wears it. */
export function smallShop(b: SmallBuild, env: THREE.Texture | null, fine: boolean): Shop {
  const p = shop(env, fine);
  const kept = new Map<string, THREE.MeshStandardMaterial>();
  return {
    ...p,
    worn: (color, painted = false) => {
      const key = `${color} ${painted}`;
      const under = color === b.main ? b.second : '#c9bb98';
      const m = kept.get(key) ?? enamel(env, color, under, b.wear, painted);
      kept.set(key, m);
      return m;
    },
  };
}

export const smallSite = (
  b: SmallBuild,
  env: THREE.Texture | null,
  fine: boolean,
): Omit<Site, 'g'> => ({
  p: smallShop(b, env, fine),
  t: toneOfSmall(b),
});
