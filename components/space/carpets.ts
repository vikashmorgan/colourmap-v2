/**
 * Moroccan carpets for every town (docs/specs/drive-towns.md, "The lounge"; asked 2026-12-27: "the
 * shops, ils ont des tapis. Un peu en mode marocain"). Each is knotted here, one knot at a time, in
 * one of five patterns, and all the carpets of a town are one drawing.
 *
 *   f.at(3, 0, -2, 0.2, () => carpet(f, 2, 3.5, { design: 'beni' }));      // on the floor
 *   f.at(-9, 3.4, 0, 0, () => carpet(f, 2, 3, { hung: true }));             // from a rail, facing +x
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { NOISE } from './hull-skin';
import { inLounge } from './lounge-light';
import { inAir } from './mars-air';
import { chance } from './mars-land';
import type { TownForge } from './town-kit';

/** `beni`: brown lines on cream; `boujad`: madder lozenges; `kilim`: flat bands; `garden`: one
 * medallion in a frame; `shepherd`: undyed browns in wide stripes. */
export const DESIGNS = ['beni', 'boujad', 'kilim', 'garden', 'shepherd'] as const;
export type Design = (typeof DESIGNS)[number];

export interface CarpetLook {
  seed?: number;
  /** Left out, the seed chooses. */
  design?: Design;
  /** Hanging from a rail along z at y 0, its face to +x. */
  hung?: boolean;
}

/** The wools: undyed, brown, near black, madder, ochre and old rose. */
export const WOOLS = ['#b89c74', '#6a4630', '#2b1b14', '#7c2f20', '#a8702f', '#8d5140'] as const;

/** How many knots a pattern is wide and long. */
export const KNOTS = [128, 224] as const;

const wave = (x: number) => Math.abs(((((x + 1) % 2) + 2) % 2) - 1);

/** Which wool (WOOLS) is knotted at `u` across from the middle (−1 to 1) and `v` along it. */
export function knot(design: Design, u: number, v: number): number {
  const [a, b] = [Math.abs(u), Math.abs(v)];
  // Drawn by hand: no line is quite straight.
  const [x, y] = [u + 0.018 * Math.sin(v * 9 + 1), v + 0.012 * Math.sin(u * 7)];
  if (design === 'beni') {
    if (a > 0.95) return 1;
    // Two nets of lozenges, a wide one and here and there a small one inside it.
    const net = wave(x * 1.6 + y * 3.2) - wave(x * 1.6 - y * 3.2);
    if (Math.abs(net) < 0.075) return 2;
    const small = wave(x * 1.6) + wave(y * 3.2);
    return small < 0.2 && small > 0.09 ? 1 : 0;
  }
  if (design === 'boujad') {
    if (a > 0.93 || b > 0.965) return 2;
    if (a > 0.86) return Math.floor(v * 26) % 2 ? 4 : 3;
    const d = wave(x * 1.15) + wave(y * 2.5);
    if (d < 0.2) return 4;
    if (d < 0.34) return 2;
    if (d < 0.62) return 5;
    if (d < 0.7) return 0;
    return d > 1.7 ? 1 : 3;
  }
  if (design === 'kilim') {
    const row = Math.floor((v + 1) * 8.5);
    const at = (v + 1) * 8.5 - row;
    if (at < 0.1) return 2;
    if (row % 3 === 0) return [1, 3, 4][(row / 3) % 3];
    // Teeth, and lozenges in a chain.
    const teeth = wave(u * (row % 3 === 1 ? 7 : 4));
    if (row % 3 === 1) return at > 0.1 + teeth * 0.9 ? 0 : 3;
    const chain = teeth + Math.abs(at - 0.55) * 2;
    return chain < 0.4 ? 4 : chain < 0.85 ? 1 : 0;
  }
  if (design === 'garden') {
    if (a > 0.94 || b > 0.965) return 1;
    if (a > 0.9 || b > 0.94) return 0;
    if (a > 0.74 || b > 0.85) return wave(u * 6) + wave(v * 10.5) < 0.62 ? 4 : 2;
    if (a > 0.7 || b > 0.825) return 4;
    // Steps, as a loom makes a round thing.
    const d = Math.floor(a * 11) / 11 + (Math.floor(b * 19) / 19) * 1.35;
    if (d < 0.13) return 0;
    if (d < 0.3) return 2;
    if (d < 0.42) return 4;
    if (d < 0.62) return 1;
    if (d < 0.68) return 0;
    return d > 1.3 ? 1 : 3;
  }
  const stripe = Math.sin(y * 13) + 0.4 * Math.sin(y * 31 + 2);
  if (Math.abs(stripe) < 0.09) return 2;
  if (stripe > 0.95) return wave(u * 8) < 0.45 ? 4 : 1;
  return stripe > 0 ? 0 : 1;
}

/** All five patterns side by side, knot by knot. */
export function knots(): Uint8Array {
  const [w, h] = KNOTS;
  const wide = w * DESIGNS.length;
  const out = new Uint8Array(wide * h * 4);
  const wool = WOOLS.map((c) => {
    const n = Number.parseInt(c.slice(1), 16);
    return [n >> 16, (n >> 8) & 255, n & 255];
  });
  const r = chance(812);
  DESIGNS.forEach((design, k) => {
    for (let j = 0; j < h; j++) {
      // The dye was never the same twice: whole rows come out lighter or darker.
      const batch = 0.93 + 0.1 * Math.sin(j * 0.13 + k * 2) * Math.sin(j * 0.047);
      for (let i = 0; i < w; i++) {
        const c = wool[knot(design, ((i + 0.5) / w) * 2 - 1, ((j + 0.5) / h) * 2 - 1)];
        const own = batch * (0.86 + 0.24 * r());
        out.set([...c.map((v) => Math.min(255, v * own)), 255], (j * wide + k * w + i) * 4);
      }
    }
  });
  return out;
}

/** How far the fringe reaches past each end, as a share of the length. */
const FRINGE = 0.035;

/** One carpet round the origin, lying at y 0 with its long side along z, or hung from there. */
export function carpetShape(wide: number, long: number, look: CarpetLook = {}) {
  const { seed = 1, hung = false } = look;
  const r = chance(seed * 97 + 5);
  const k = look.design ? DESIGNS.indexOf(look.design) : Math.floor(r() * DESIGNS.length);
  const [nu, nv] = [12, 24];
  const [p1, p2, p3] = [r() * 6, r() * 6, r() * 6];
  const worn = 0.25 + 0.5 * r();
  const [pos, uv, at, idx]: number[][] = [[], [], [], []];
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++) {
      const u = i / nu;
      const v = -FRINGE + (1 + 2 * FRINGE) * (j / nv);
      const [x, z] = [(u - 0.5) * wide, (v - 0.5) * long];
      // Pulled a little out of square by all the feet that crossed it.
      const skew = 0.02 * wide * Math.sin(z * 1.1 + p1);
      if (hung) {
        const fold = 0.05 * Math.sin(u * 9 + p1) * (0.3 + v) + 0.03 * Math.sin(u * 17 + p2);
        pos.push(0.06 + fold, -v * long, -x + skew * v);
      } else {
        const rise = 0.5 + 0.5 * Math.sin(x * 2.1 + p1) * Math.sin(z * 1.7 + p2);
        const ruck = Math.max(0, Math.sin(z * 0.9 + x * 0.5 + p3) - 0.86) * 0.35;
        pos.push(x + skew, 0.025 + 0.022 * rise + ruck, z + 0.015 * long * Math.sin(x * 1.3 + p3));
      }
      uv.push(u, v);
      at.push(k, worn, seed % 31);
      if (i < nu && j < nv) {
        const c = j * (nu + 1) + i;
        const n = c + nu + 1;
        if (hung) idx.push(c, n, c + 1, c + 1, n, n + 1);
        else idx.push(c, n, c + 1, c + 1, n, n + 1);
      }
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('aRug', new THREE.Float32BufferAttribute(at, 3));
  g.setIndex(idx);
  return g;
}

const laid = new WeakMap<TownForge, { pieces: THREE.BufferGeometry[]; mesh: THREE.Mesh }>();

/** Lays a carpet at the place the Forge builds in: see the top of this file. */
export function carpet(f: TownForge, wide: number, long: number, look: CarpetLook = {}) {
  let all = laid.get(f);
  if (!all) {
    all = { pieces: [], mesh: new THREE.Mesh(new THREE.BufferGeometry(), carpetSkin()) };
    all.mesh.name = 'carpets';
    all.mesh.receiveShadow = true;
    laid.set(f, all);
    f.alive.push(all.mesh);
  }
  const { pieces, mesh } = all;
  const g = carpetShape(wide, long, { ...look, seed: look.seed ?? pieces.length + 1 });
  pieces.push(g.applyMatrix4(f.place));
  mesh.geometry.dispose();
  mesh.geometry = mergeGeometries(pieces) as THREE.BufferGeometry;
  mesh.geometry.computeVertexNormals();
  mesh.userData.carpets = pieces.length;
}

/** Wool in the Mars air: the pattern, thin where it is walked on, a fringe, and blown sand. */
export function carpetSkin(): THREE.MeshLambertMaterial {
  const map = new THREE.DataTexture(knots(), KNOTS[0] * DESIGNS.length, KNOTS[1]);
  map.colorSpace = THREE.SRGBColorSpace;
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.anisotropy = 4;
  map.needsUpdate = true;
  const mat = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nattribute vec3 aRug; varying vec3 vRug; varying vec2 vKnot;',
      )
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRug = aRug; vKnot = uv;');
    s.fragmentShader = s.fragmentShader.replace(
      '#include <common>',
      `#include <common>\nuniform sampler2D uKnots; varying vec3 vRug; varying vec2 vKnot; ${NOISE}`,
    );
  };
  mat.customProgramCacheKey = () => 'carpet';
  // Let go of with the material, as every texture in a uniform is (components/town/scene.ts).
  mat.userData.knots = map;
  mat.addEventListener('dispose', () => map.dispose());
  const n = DESIGNS.length.toFixed(1);
  inAir(mat, {
    key: 'carpet',
    ownSand: true,
    flat: true,
    uniforms: { uKnots: { value: map } },
    colour: `
    {
      vec2 k = vKnot;
      float past = max(-k.y, k.y - 1.0);
      // The fringe: knotted ends of the warp, with gaps between them.
      if (past > 0.0 && abs(fract(k.x * 46.0 + 0.3 * sin(k.y * 90.0 + vRug.z)) - 0.5) > 0.27) discard;
      vec2 at = vec2((vRug.x + clamp(k.x, 0.006, 0.994)) / ${n}, clamp(k.y, 0.004, 0.996));
      vec3 wool = texture2D(uKnots, at).rgb;
      if (past > 0.0) wool = vec3(0.36, 0.26, 0.16);
      float wide = cFbm(vec3(k * vec2(3.0, 5.0), vRug.z)); float fine = cFbm(vec3(k * vec2(30.0, 52.0), vRug.z));
      // Faded in patches, worn to the warp down its middle.
      wool = mix(wool, vec3(dot(wool, vec3(0.4, 0.4, 0.2))) * vec3(1.25, 1.0, 0.78), 0.3 * smoothstep(0.4, 0.75, wide));
      wool = mix(wool, vec3(0.24, 0.16, 0.10), vRug.y * 0.55 * smoothstep(0.5, 0.78, wide * 0.6 + fine * 0.4));
      wool *= 0.72 + 0.5 * fine;
      // The knots themselves, while they are near enough to see.
      float px = 1.0 - smoothstep(0.15, 0.6, length(fwidth(k * vec2(128.0, 224.0))));
      wool *= 1.0 - 0.22 * px * (0.5 + 0.5 * sin(k.x * 804.0)) * (0.5 + 0.5 * sin(k.y * 1407.0));
      // Sand that blew in lies along its edges and in its hollows.
      vec2 e = min(k, 1.0 - k); float rim = smoothstep(0.16, 0.0, min(e.x, e.y * 1.6));
      float sand = smoothstep(0.62, 0.95, cFbm(vec3(vAirP.xz * 0.9, 3.0)) * 0.9 + 0.4 * rim * wide + 0.1 * fine);
      diffuseColor.rgb = mix(wool, vec3(0.36, 0.19, 0.095) * (0.8 + 0.4 * fine), 0.85 * sand);
    }`,
  });
  return inLounge(mat);
}
