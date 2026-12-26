/**
 * The desert warriors' cloth (docs/specs/drive-desert-lizards.md): handwoven, dyed in bands, torn at
 * the hem and full of sand. The folds are in the shape, the wind is on the graphics chip, and low sun
 * shines through it. Everything one lizard wears is one mesh, moved by its bones.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { NOISE } from '@/components/space/hull-skin';
import { inAir } from '@/components/space/mars-air';

/** A point of a cloth, and how free it is to blow (0: tied down, 1: a loose end). */
export type Weft = (u: number, v: number) => { p: THREE.Vector3; free: number };

export interface Dye {
  /** The cloth itself, and what its bands are dyed. */
  base: string;
  band: string;
  /** How it is banded along v (0 to 1), and from which v its bands begin. */
  bands?: (v: number) => number;
  /** How ragged its hem is: the share of its length that is torn away here and there. */
  torn?: number;
  /** Loose threads hang from the hem. */
  fringe?: boolean;
  seed?: number;
}

const SAND = new THREE.Color('#8a6242');

/** The same number for the same place, 0 to 1. */
export const chance = (i: number, seed = 0) => {
  const x = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453;
  return x - Math.floor(x);
};
/** Smooth chance along a line. */
export const drift = (x: number, seed = 0) => {
  const i = Math.floor(x);
  const f = x - i;
  const k = f * f * (3 - 2 * f);
  return chance(i, seed) * (1 - k) + chance(i + 1, seed) * k;
};

/** Broad and thin bands of the second dye, close together toward the hem. */
export const banded = (v: number) =>
  (v > 0.66 && v < 0.78) || (v > 0.82 && v < 0.84) || (v > 0.6 && v < 0.62) || v > 0.95 ? 1 : 0;

/** Weaves a cloth `nu` by `nv` cells, with its colours, its metres (uv) and how free it is. */
export function weave(at: Weft, [nu, nv]: [number, number], dye: Dye): THREE.BufferGeometry {
  const { torn = 0, seed = 1, bands = banded } = dye;
  const pos: number[] = [];
  const uv: number[] = [];
  const tint: number[] = [];
  const free: number[] = [];
  const index: number[] = [];
  const [base, band] = [new THREE.Color(dye.base), new THREE.Color(dye.band)];
  const c = new THREE.Color();
  const add = (q: ReturnType<Weft>, x: number, y: number, v: number) => {
    pos.push(q.p.x, q.p.y, q.p.z);
    uv.push(x, y);
    free.push(q.free);
    c.copy(base).lerp(band, bands(v));
    // Sand sits in the hem, and the sun has bleached it unevenly.
    c.lerp(SAND, 0.04 + 0.26 * v ** 4 + 0.12 * drift(x * 7 + v * 3, seed + 5));
    tint.push(c.r, c.g, c.b);
  };
  /** How much of its length is left here. */
  const left = (u: number) =>
    1 - torn * (0.6 * drift(u * 7, seed) + 0.4 * drift(u * 31, seed + 2) ** 2);
  const mid = [...Array(nu + 1).keys()].map((i) => at(i / nu, 0.6).p);
  const wide = [0];
  for (let i = 1; i <= nu; i++) wide.push(wide[i - 1] + mid[i].distanceTo(mid[i - 1]));
  const long = at(0.5, 0).p.distanceTo(at(0.5, 0.5).p) + at(0.5, 0.5).p.distanceTo(at(0.5, 1).p);
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++) {
      const v = (j / nv) * left(i / nu);
      add(at(i / nu, v), wide[i], v * long, v);
      if (i === nu || j === nv) continue;
      const a = j * (nu + 1) + i;
      index.push(a, a + 1, a + nu + 1, a + 1, a + nu + 2, a + nu + 1);
    }
  if (dye.fringe) {
    const threads = nu * 2;
    for (let i = 0; i < threads; i++) {
      const u = (i + 0.5) / threads;
      const v = left(u);
      const e = 0.0022 / (wide[nu] || 1);
      const [a, b, d] = [at(u - e, v), at(u + e, v), at(u, v + 0.05 + 0.09 * chance(i, seed))];
      d.free = Math.min(1, d.free * 1.25);
      const n = pos.length / 3;
      for (const q of [a, b, d]) add(q, wide[Math.floor(u * nu)], v * long, v);
      index.push(n, n + 1, n + 2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(tint, 3));
  g.setAttribute('aFree', new THREE.Float32BufferAttribute(free, 1));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

export const sewn = (all: THREE.BufferGeometry[]) => mergeGeometries(all) as THREE.BufferGeometry;

/** `wind.value` is the time; the cloth blows toward -z of whoever wears it, and to one side. */
export function clothMaterial(env: THREE.Texture | null, wind: { value: number }) {
  const m = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.95,
    metalness: 0,
    envMap: env,
    envMapIntensity: 0.7,
    side: THREE.DoubleSide,
  });
  m.defines = { USE_UV: '' };
  m.onBeforeCompile = (s) => {
    s.uniforms.uWind = wind;
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nattribute float aFree; uniform float uWind;',
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        { float w = uWind * 5.2, k = aFree * aFree;
          transformed += k * vec3(
            0.05 * sin(w + position.y * 5.0 + position.z * 4.0) + 0.02 * sin(w * 2.3 + position.z * 11.0),
            0.045 * sin(w * 1.3 + position.z * 6.0 + position.x * 3.0),
            -0.04 + 0.04 * sin(w * 0.8 + position.x * 5.0 + position.y * 3.0)); }`,
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        float yarn; ${NOISE}`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        { vec2 q = vUv / 0.0052; float px = max(fwidth(q.x), fwidth(q.y));
          float over = mod(floor(q.x) + floor(q.y), 2.0); vec2 f = fract(q) - 0.5;
          float round_ = over > 0.5 ? cos(f.y * 3.1416) : cos(f.x * 3.1416);
          float near = 1.0 - smoothstep(0.35, 1.0, px);
          // Slubs: some threads thicker and paler than the next, seen from further off.
          float slub = cNoise(vec3(vUv.x * 190.0, vUv.y * 9.0, 1.0)) * 0.6 + cNoise(vec3(vUv.x * 8.0, vUv.y * 210.0, 4.0)) * 0.6;
          float worn = cFbm(vec3(vUv * 6.0, 2.0));
          yarn = round_ * near;
          diffuseColor.rgb *= mix(0.86, 0.6 + 0.5 * round_, near) * (0.72 + 0.42 * slub) * (0.8 + 0.42 * worn); }`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        '#include <normal_fragment_maps>\nnormal = bumped(normal, -vViewPosition, yarn * 0.0011);',
      )
      .replace(
        '#include <lights_fragment_end>',
        `#include <lights_fragment_end>
        // The sun behind it glows through the weave.
        #if NUM_DIR_LIGHTS > 0
        #pragma unroll_loop_start
        for (int i = 0; i < NUM_DIR_LIGHTS; i ++) {
          reflectedLight.directDiffuse += diffuseColor.rgb * directionalLights[ i ].color * 0.1 * max(0.0, -dot(normal, directionalLights[ i ].direction));
        }
        #pragma unroll_loop_end
        #endif`,
      );
  };
  m.customProgramCacheKey = () => 'desert-cloth';
  return inAir(m, { ownSand: true, key: 'desert-cloth' });
}
