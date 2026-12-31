/**
 * What the racers' own clothes are cut from (docs/specs/drive-bike-racers.md): woven cloth, its threads and
 * its wear drawn by the surface itself, and a round bar that gets thicker and thinner along a line.
 */

import * as THREE from 'three';
import type { P3, Solid } from '@/components/dali/solids';

const NOISE = `
  float cHash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  float cNoise(vec3 p) {
    vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    vec2 e = vec2(0.0, 1.0);
    return mix(
      mix(mix(cHash(i), cHash(i + e.yxx), f.x), mix(cHash(i + e.xyx), cHash(i + e.yyx), f.x), f.y),
      mix(mix(cHash(i + e.xxy), cHash(i + e.yxy), f.x), mix(cHash(i + e.xyy), cHash(i + e.yyy), f.x), f.y), f.z);
  }
  float cSoft(vec3 p) { return 0.6 * cNoise(p) + 0.4 * cNoise(p * 2.1); }`;

/** Threads so many to a metre, a little paler where it is worn. */
export function cloth(
  colour: string,
  thread = 900,
  /** Pinstripes down it, so many round the body, which is so much wider than deep. */
  pin?: { colour: string; lines: number; squash: number },
) {
  const [r, g, b] = new THREE.Color(pin?.colour).toArray();
  const stripes = pin
    ? `float cAng = atan(vCloth.x, (vCloth.z + 0.0001) * ${pin.squash.toFixed(2)}) * ${(pin.lines / (2 * Math.PI)).toFixed(4)};
       float cGap = abs(fract(cAng + 0.5) - 0.5), cWide = fwidth(cGap);
       diffuseColor.rgb = mix(diffuseColor.rgb, vec3(${[r, g, b].map((c) => c.toFixed(4)).join()}),
         0.75 * (1.0 - smoothstep(0.05, 0.05 + max(0.05, cWide), cGap)) * (1.0 - smoothstep(0.25, 0.5, cWide)));`
    : '';
  const m = new THREE.MeshStandardMaterial({
    color: colour,
    roughness: 0.92,
    side: THREE.DoubleSide,
  });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vCloth;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCloth = position;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vCloth;${NOISE}`)
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        ${stripes}
        vec2 cQ = vec2(vCloth.x + vCloth.z * 0.6, vCloth.y + vCloth.z * 0.5) * ${thread.toFixed(1)};
        diffuseColor.rgb *= (0.6 + 0.75 * cSoft(vCloth * 14.0)) * (0.95 + 0.07 * sin(cQ.x) * sin(cQ.y))
          * (0.85 + 0.3 * cSoft(vCloth * 60.0));`,
      );
  };
  m.customProgramCacheKey = () => `race cloth ${thread} ${JSON.stringify(pin)}`;
  return m;
}

/** A round bar along a smooth line through `points`, `r` its thickness from end to end. */
export function strand(points: P3[], r: number[], n = 36): Solid {
  const line = new THREE.CatmullRomCurve3(
    points.map((p) => new THREE.Vector3(...p)),
    false,
    'centripetal',
  );
  const at = line.getPoints(n).map((p) => p.toArray());
  const thick = (u: number) => {
    const k = Math.min(r.length - 1.0001, u * (r.length - 1));
    const i = Math.floor(k);
    return r[i] + (r[i + 1] - r[i]) * (k - i);
  };
  return (x, y, z) => {
    let [best, u] = [9, 0];
    for (let i = 0; i < n; i++) {
      const [a, b] = [at[i], at[i + 1]];
      const [dx, dy, dz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
      const along = (x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz;
      const t = Math.max(0, Math.min(1, along / (dx * dx + dy * dy + dz * dz)));
      const d = Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t, z - a[2] - dz * t);
      if (d < best) [best, u] = [d, (i + t) / n];
    }
    return best - thick(u);
  };
}

const hash = (x: number, y: number, z: number) => {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return s - Math.floor(s);
};
function cloud(x: number, y: number, z: number) {
  const [i, j, k] = [x, y, z].map(Math.floor);
  const [u, v, w] = [x - i, y - j, z - k].map((t) => t * t * (3 - 2 * t));
  const mix = (a: number, b: number, t: number) => a + (b - a) * t;
  const line = (b: number, c: number) => mix(hash(i, j + b, k + c), hash(i + 1, j + b, k + c), u);
  return mix(mix(line(0, 0), line(1, 0), v), mix(line(0, 1), line(1, 1), v), w);
}
/** Soft clouds of colour for old dye, 0 to 1. */
export const soft = (x: number, y: number, z: number) =>
  0.6 * cloud(x, y, z) + 0.4 * cloud(x * 2.1, y * 2.1, z * 2.1);
