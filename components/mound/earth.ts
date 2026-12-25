/**
 * What a mound is made of (docs/specs/drive-mounds.md): red Mars sand chewed and laid a mouthful at a
 * time. The outside is baked by the sun and stands in the Mars air; the inside is damp and dark, lit
 * by what grows there, with a slow warm light running through its cracks. Light and shade are worked
 * out once, when it is built, so a phone only paints them.
 */

import * as THREE from 'three';
import { PULSE } from '@/components/space/copper';
import { NOISE } from '@/components/space/hull-skin';
import { inAir } from '@/components/space/mars-air';
import { BREATH_GLSL } from '@/lib/art/mars-breath';
import { type Field, inside, outside, slope, type Vec3 } from '@/lib/art/mound-shape';
import { skin } from './nets';

/** Something that shines on the earth round it: where, its colour, how strongly. */
export interface Glow {
  at: Vec3;
  colour: THREE.Color;
  k: number;
}

/** 0 out in the open, 1 inside: the sun goes and the mound's own light takes over. */
export const DEEP = { value: 0 };
/** How far from the camera you stand (m): earth nearer than that opens, so it never hides you. */
export const YOU = { value: 0 };

/** Where the inside's skin ends (z). */
const DOOR = -18;

/**
 * Normals from the shape itself, how open to the air each spot is, how much sun reaches it, and what
 * the glows lay on it. `out`: 1 for a solid seen from outside, -1 for a hollow.
 */
export function bakeEarth(
  g: THREE.BufferGeometry,
  f: Field,
  out: 1 | -1,
  sun: (p: Vec3, n: Vec3) => number,
  glows: Glow[] = [],
) {
  const p = g.attributes.position;
  const normal = new Float32Array(p.count * 3);
  const open = new Float32Array(p.count * 2);
  const glow = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const at: Vec3 = [p.getX(i), p.getY(i), p.getZ(i)];
    const n = slope(f, at).map((v) => v * out) as Vec3;
    normal.set(n, i * 3);
    let ao = 0;
    for (const far of [0.5, 1.4, 3.2]) {
      const d = f(at[0] + n[0] * far, at[1] + n[1] * far, at[2] + n[2] * far) * out;
      ao += Math.max(0, Math.min(1, d / far)) / 3;
    }
    open[i * 2] = 0.25 + 0.75 * ao;
    open[i * 2 + 1] = sun(at, n);
    for (const { at: from, colour, k } of glows) {
      const [x, y, z] = [from[0] - at[0], from[1] - at[1], from[2] - at[2]];
      const l2 = x * x + y * y + z * z;
      if (l2 > 400) continue;
      const l = Math.sqrt(l2) || 1;
      const face = Math.max(0, 0.25 + (0.75 * (x * n[0] + y * n[1] + z * n[2])) / l);
      const on = (k * face) / (1.2 + l2);
      glow[i * 3] += colour.r * on;
      glow[i * 3 + 1] += colour.g * on;
      glow[i * 3 + 2] += colour.b * on;
    }
  }
  g.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
  g.setAttribute('aOpen', new THREE.BufferAttribute(open, 2));
  g.setAttribute('aGlow', new THREE.BufferAttribute(glow, 3));
  return g;
}

/** Whether the sun reaches a spot past the rest of the mound: 0 to 1, soft at the edge. */
export function sunOn(f: Field, sun: Vec3): (p: Vec3, n: Vec3) => number {
  return (p, n) => {
    let lit = 1;
    for (let gone = 1; gone < 46; ) {
      const d = f(
        p[0] + n[0] * 0.4 + sun[0] * gone,
        p[1] + n[1] * 0.4 + sun[1] * gone,
        p[2] + n[2] * 0.4 + sun[2] * gone,
      );
      lit = Math.min(lit, (d * 7) / gone + 0.25);
      if (lit <= 0) return 0;
      gone += Math.max(0.7, d * 0.8);
    }
    return Math.max(0, lit);
  };
}

const PARS = `varying vec2 vOpen; varying vec3 vGlow; varying vec3 vOwn; varying vec3 vUp; uniform float uDeep; uniform float uYou; uniform float uPulse;
  float fHigh = 0.0; float fVein = 0.0; ${NOISE} ${BREATH_GLSL}`;

/** Courses of daubed pellets: each a mouthful, pressed on beside the last. */
const PAINT = `
  { vec3 q = vOwn; float px = length(fwidth(q));
    float big = cFbm(q * 0.13); float mid = cFbm(q * 0.62 + 3.0); float fine = cFbm(q * 3.3);
    float bed = q.y * 1.7 + 4.2 * cNoise(q * 0.21) + 1.1 * cNoise(q * 0.8); float row = floor(bed);
    vec2 around = vec2(q.x + q.z * 0.6, q.z - q.x * 0.6) * 1.55 + row * 0.37;
    float side = 1.0 - smoothstep(0.55, 0.9, abs(vUp.y));
    vec3 cell = vec3(around, 0.0); float daub = cNoise(vec3(around * 1.3, row * 3.1));
    float seam = abs(fract(bed) - 0.5) * 2.0;
    float close = smoothstep(0.16, 0.03, px);
    fHigh = (0.075 * daub * (1.0 - pow(seam, 5.0)) * side + 0.045 * fine + 0.06 * mid) * close;
    vec3 wet = vec3(0.150, 0.056, 0.030); vec3 clay = vec3(0.36, 0.142, 0.066); vec3 dry = vec3(0.56, 0.285, 0.142);
    vec3 c = mix(clay, dry, smoothstep(0.34, 0.72, big * 0.55 + mid * 0.45 + 0.08 * daub));
    c = mix(c, wet, 0.55 * smoothstep(0.62, 0.3, mid) * smoothstep(0.7, 0.35, vOpen.x));
    c *= 0.78 + 0.34 * fine + 0.16 * daub * side * close; c *= 1.0 - 0.2 * pow(seam, 5.0) * side * close * smoothstep(0.3, 0.7, cNoise(q * 0.5 + 9.0));`;

/** The sun-baked outside. */
export function outerEarth(): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.94, metalness: 0 });
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uDeep: DEEP, uYou: YOU, uPulse: PULSE });
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nattribute vec2 aOpen; attribute vec3 aGlow; varying vec2 vOpen; varying vec3 vGlow; varying vec3 vOwn; varying vec3 vUp;',
      )
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvOpen = aOpen; vGlow = aGlow; vOwn = position; vUp = normal;',
      );
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\n${PARS}`)
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>\n${PAINT}
          // Bleached where the weather reaches it, dark where water once ran down between the folds.
          c = mix(c, vec3(0.66, 0.37, 0.19), 0.42 * smoothstep(0.55, 1.0, vOpen.x) * smoothstep(0.3, 0.7, mid));
          c *= mix(0.42, 1.0, smoothstep(0.3, 0.85, vOpen.x));
          diffuseColor.rgb = c; }`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        '#include <normal_fragment_maps>\nnormal = bumped(normal, -vViewPosition, fHigh);',
      )
      .replace(
        '#include <lights_fragment_end>',
        `#include <lights_fragment_end>
        reflectedLight.directDiffuse *= vOpen.y; reflectedLight.directSpecular *= vOpen.y * 0.3;
        reflectedLight.indirectDiffuse *= vOpen.x;`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vGlow * diffuseColor.rgb;',
      );
  };
  mat.customProgramCacheKey = () => 'mound-earth';
  return inAir(mat, { key: 'mound', ownSand: true });
}

/** The damp inside, warm light breathing through its cracks. */
export function innerEarth(): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({
    roughness: 0.82,
    metalness: 0,
    fog: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  });
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uDeep: DEEP, uYou: YOU, uPulse: PULSE });
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nattribute vec2 aOpen; attribute vec3 aGlow; varying vec2 vOpen; varying vec3 vGlow; varying vec3 vOwn; varying vec3 vUp;',
      )
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvOpen = aOpen; vGlow = aGlow; vOwn = position; vUp = normal;',
      );
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\n${PARS}`)
      .replace(
        'void main() {',
        `void main() {
          // Walls between the camera and you open up; the floor never does.
          float seen = 1.0 / gl_FragCoord.w; float grain = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
          if (vOwn.y > 0.5 && smoothstep(uYou - 0.6, uYou - 2.2, seen) > grain) discard;
          // The baked earth of the doorway turns into the damp earth of the tunnel.
          if (smoothstep(${(DOOR - 5).toFixed(1)}, ${(DOOR - 0.4).toFixed(1)}, vOwn.z) > grain) discard;`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>\n${PAINT}
          float flat_ = smoothstep(0.75, 0.97, vUp.y) * smoothstep(0.5, 0.1, vOwn.y);
          // Floors are trodden smooth by thousands of feet.
          vec3 trod = mix(vec3(0.115, 0.047, 0.028), vec3(0.27, 0.125, 0.064), smoothstep(0.3, 0.72, mid * 0.6 + big * 0.4)) * (0.8 + 0.4 * fine);
          c = mix(c * vec3(0.66, 0.60, 0.64), trod * vec3(0.8, 0.74, 0.76), flat_); fHigh = mix(fHigh, (0.035 * mid + 0.02 * fine) * close, flat_);
          diffuseColor.rgb = c * mix(0.4, 1.0, vOpen.x);
          // The cracks: a few long ones, never on the floor. Metres from the middle, so as thin everywhere.
          float w0 = cNoise(q * 0.34 + 0.8 * cNoise(q * 1.1)) - 0.5; float w = abs(w0) / max(fwidth(w0) / px, 0.12);
          float some = smoothstep(0.5, 0.68, cNoise(q * 0.16 + 5.0)) * (1.0 - flat_) * smoothstep(0.25, 1.4, vOwn.y);
          fVein = (smoothstep(0.034 + px, 0.0, w) * (0.35 + 0.9 * fine) + 0.09 * exp(-w * 4.0)) * some;
          diffuseColor.rgb *= 1.0 - 0.8 * smoothstep(0.14, 0.03, w) * some; }`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        '#include <normal_fragment_maps>\nnormal = bumped(normal, -vViewPosition, fHigh);',
      )
      // The light that keeps the fighters' edges bright hardly touches the walls.
      .replace(
        '#include <lights_fragment_begin>',
        THREE.ShaderChunk.lights_fragment_begin.replace(
          'getDirectionalLightInfo( directionalLight, directLight );',
          'getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= mix(1.0, 0.1, uDeep);',
        ),
      )
      .replace(
        '#include <lights_fragment_end>',
        `#include <lights_fragment_end>
        // Daylight only reaches a little way down the first tunnel.
        reflectedLight.directDiffuse *= mix(vOpen.y, 1.0, uDeep);
        reflectedLight.directSpecular /= 1.0 + reflectedLight.directSpecular / vec3(0.17, 0.095, 0.045);
        reflectedLight.indirectDiffuse *= vOpen.x * mix(vOpen.y, 1.0, uDeep); reflectedLight.indirectSpecular *= 0.3 * vOpen.x;`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        float beat = 0.45 + 0.85 * marsBreath(uPulse, (vOwn.z + 110.0) * 0.045);
        totalEmissiveRadiance += vGlow * diffuseColor.rgb * mix(0.55, 1.0, uDeep) * (0.88 + 0.12 * beat);
        totalEmissiveRadiance += vec3(1.0, 0.27, 0.035) * fVein * beat * 1.3;`,
      );
  };
  mat.customProgramCacheKey = () => 'mound-inside';
  return mat;
}

/** The mound from outside; `cell` is how fine it is (m). */
export function outerMound(sun: Vec3, cell = 1.1): THREE.BufferGeometry {
  const g = skin(outside, [-46, -1.2, -92], [40, 68, -8], cell);
  return bakeEarth(g, outside, 1, sunOn(outside, sun));
}

/** The hollow, from the way in to the queen. */
export function innerMound(glows: Glow[], cell = 0.6): THREE.BufferGeometry {
  const g = skin(inside, [-32, -0.9, -128], [20, 32, -9.5], cell, true);
  // Past the doorway it is the outside's turn: nothing of it sticks out into the open.
  const index = g.index?.array ?? [];
  const p = g.attributes.position;
  const kept: number[] = [];
  for (let i = 0; i < index.length; i += 3)
    if (p.getZ(index[i]) < DOOR) kept.push(index[i], index[i + 1], index[i + 2]);
  g.setIndex(kept);
  // Daylight fades down the first tunnel.
  const day = (p: Vec3) => Math.max(0, Math.min(1, (p[2] + 26) / 7)) ** 1.5;
  return bakeEarth(g, inside, -1, day, glows);
}
