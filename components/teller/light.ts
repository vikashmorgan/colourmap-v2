/**
 * The light in the fortune teller's tent (docs/specs/drive-towns.md, "The fortune teller"): one lantern
 * over her, and the glass itself from below. Neither is a lamp of the scene, which every material in
 * town would pay for: only what belongs to the tent reads them, off its own shader.
 */

import * as THREE from 'three';
import { inAir } from '@/components/space/mars-air';

export const TENT_LIGHT = {
  /** Where the lantern and the glass are, in the world. */
  uLantern: { value: new THREE.Vector3(0, 6, 0) },
  uGlass: { value: new THREE.Vector3(0, 1.5, 0) },
  /** How strongly each burns, and the glass's own colour. */
  uFlame: { value: 1 },
  uHue: { value: new THREE.Color('#ffb866') },
  uShine: { value: 0.5 },
};

export interface Lit {
  key: string;
  /** How far light creeps round what it falls on: 0 stone, 0.5 skin. */
  soft?: number;
  /** How much of it goes through to the other side: cloth. */
  through?: number;
  /** How bright and how small a highlight is. */
  gloss?: readonly [number, number];
  metal?: boolean;
  /** How far the glass's light reaches: it is meant for what is near it. */
  pars?: string;
  colour?: string;
  uniforms?: Record<string, THREE.IUniform>;
}

const f = (n: number) => n.toFixed(3);

/** Puts a material in the tent's light (and the air of Mars). */
export function inTent<M extends THREE.Material>(mat: M, lit: Lit): M {
  const { soft = 0.12, through = 0, gloss = [0, 1], metal = false } = lit;
  const one = (at: string, colour: string, reach: string) => `
    {
      vec3 l = (viewMatrix * vec4(${at}, 1.0)).xyz + vViewPosition; float far = length(l); l /= far;
      float on = dot(n, l);
      float lies = max((on + ${f(soft)}) / ${f(1 + soft)}, 0.0) + ${f(through)} * max(-on, 0.0);
      vec3 c = ${colour} / (1.0 + ${reach} * far * far);
      ${
        metal
          ? 'reflectedLight.directDiffuse += diffuseColor.rgb * c * lies * 0.35;'
          : 'reflectedLight.directDiffuse += diffuseColor.rgb * c * lies;'
      }
      float hot = pow(max(dot(n, normalize(l + e)), 0.0), ${f(gloss[1])}) * ${f(gloss[0])};
      reflectedLight.directSpecular += ${metal ? 'diffuseColor.rgb * ' : ''}c * hot * smoothstep(-0.05, 0.15, on);
    }`;
  return inAir(mat, {
    key: `tent-${lit.key}`,
    ownSand: true,
    flat: true,
    pars: `uniform vec3 uLantern; uniform vec3 uGlass; uniform vec3 uHue; uniform float uFlame; uniform float uShine;\n${lit.pars ?? ''}`,
    colour: lit.colour,
    uniforms: { ...TENT_LIGHT, ...lit.uniforms },
    light: `
    {
      // Little of the evening gets in.
      reflectedLight.indirectDiffuse *= 0.42; reflectedLight.indirectSpecular *= ${metal ? '0.8' : '0.35'};
      vec3 n = normalize(normal); vec3 e = normalize(vViewPosition);
      ${one('uLantern', 'vec3(1.0, 0.66, 0.38) * 2.7 * uFlame', '0.13')}
      ${one('uGlass', 'uHue * 3.6 * uShine', '0.5')}
    }`,
  });
}
