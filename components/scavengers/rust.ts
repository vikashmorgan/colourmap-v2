/**
 * Real rust over a robot's own metal (docs/specs/drive-scavengers.md, "Treads"). Asked 2026-12-29 by
 * Vikash: "We make that bad guy more rusty." It eats what the kit (components/robots/kit.ts) already
 * wears, in metres, so it is as sharp near as far.
 */

import * as THREE from 'three';

const EATEN = `
  // Patches that run down, as water does, then what is left of the paint between them.
  float rA = rustAt(vAt) + wN(vAt * 170.) * .15;
  float rust = smoothstep(.31, .49, rA);
  float rG = wN(vAt * 430.);
  float rT = smoothstep(.22, .78, wN(vAt * 90. + 11.) * .62 + rG * .38);
  vec3 rC = mix(vec3(.036, .016, .01), vec3(.15, .052, .02), rT);
  // The young, bright rust sits along the edge of a patch.
  rC += vec3(.09, .03, .005) * (1. - smoothstep(0., .5, abs(rust - .5) * 2.));
  diffuseColor.rgb = mix(diffuseColor.rgb * .72, rC, rust * .96);
`;
const ROUGH = `
  roughnessFactor = mix(roughnessFactor, .93, rust);
`;
const DULL = `
  metalnessFactor = mix(metalnessFactor, .12, rust);
`;
const FIELD = `
uniform mat3 normalMatrix;
float rustAt(vec3 q) { return wN(q * vec3(30., 11., 30.) + 7.) * .56 + wN(q * 66. + 3.) * .29; }
`;
/** The crust stands on the metal: the normal leans at its edges, and lies still far away. */
const CRUST = `
  float rNear = 1. - smoothstep(.0008, .003, length(fwidth(vAt)));
  if (rNear > 0.) {
    float e = .0012;
    vec3 up = vec3(rustAt(vAt + vec3(e, 0., 0.)), rustAt(vAt + vec3(0., e, 0.)), rustAt(vAt + vec3(0., 0., e)));
    vec3 lean = normalMatrix * ((up - rustAt(vAt)) / e);
    float at = rust * (1. - rust) * 4. + .35 * rust;
    normal = normalize(normal - rNear * at * .011 * (lean - normal * dot(lean, normal)));
  }
`;

/** Sand that has settled: thick on what looks up, in dry smears elsewhere. */
const SETTLED = `
  float dU = dot(normalize(vNormal), normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz));
  float dA = wN(vAt * 24. + 5.) * .6 + wN(vAt * 80.) * .4;
  float dust = clamp(.34 + .5 * smoothstep(-.1, .95, dU) + (dA - .5) * .95, .1, .92);
  dust *= .82 + .18 * wN(vAt * 700.);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.33, .2, .115) * (.75 + .5 * dA), dust * .72);
`;

type Layer = (fragment: string) => string;
const after = (f: string, chunk: string, what: string) =>
  f.replace(`#include <${chunk}>`, `${what}#include <${chunk}>`);

const RUSTED: Layer = (f) => {
  let s = f.replace('void main() {', `${FIELD}void main() {`);
  s = after(s, 'roughnessmap_fragment', EATEN);
  s = after(s, 'metalnessmap_fragment', ROUGH);
  return s.replace(
    '#include <normal_fragment_maps>',
    `${DULL}#include <normal_fragment_maps>${CRUST}`,
  );
};
const DUSTED: Layer = (f) => {
  let s = after(f, 'roughnessmap_fragment', SETTLED);
  s = after(s, 'metalnessmap_fragment', 'roughnessFactor = mix(roughnessFactor, .95, dust);\n');
  return after(
    s,
    'normal_fragment_maps',
    'metalnessFactor = mix(metalnessFactor, .1, dust * .8);\n',
  );
};

/** Lays it over every worn metal and paint; leather, rubber and cloth stay as they are. */
function lay(o: THREE.Object3D, name: 'rust' | 'dust', layer: Layer) {
  const met = new Set<THREE.Material>();
  o.traverse((m) => {
    if (m instanceof THREE.Mesh) for (const one of [m.material].flat()) met.add(one);
  });
  for (const m of met) {
    if (!(m instanceof THREE.MeshStandardMaterial) || m.metalness === 0) continue;
    const key = m.customProgramCacheKey();
    if (!key.startsWith('robot-wear-') || /-(rust|dust)$/.test(key)) continue;
    const worn = m.onBeforeCompile;
    m.onBeforeCompile = (s, r) => {
      worn.call(m, s, r);
      s.fragmentShader = layer(s.fragmentShader);
    };
    m.customProgramCacheKey = () => `${key}-${name}`;
  }
}

export const rusty = (o: THREE.Object3D) => lay(o, 'rust', RUSTED);
/** Chrome that has stood in the desert. Asked the same evening: "all like rusty metal or dusty chrome". */
export const dusty = (o: THREE.Object3D) => lay(o, 'dust', DUSTED);
