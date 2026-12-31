/**
 * Cloth on Mars (docs/specs/drive-space.md, "Round 58: the wall village"). Asked 2026-12-26: "smart
 * use of fabrics, maybe red, dark red burgundy fabrics, a bit desaturated by the sand". One kit for
 * every village: a cloth hung from a line, a sail stretched between three or four points, a curtain
 * in a doorway. A ClothLot takes any number of them and gives back one mesh, so a whole town's cloth
 * is one drawing. The folds are in the shape; the wind is on the graphics chip, one wind for all.
 *
 *   const lot = new ClothLot();
 *   lot.hang(V(0, 9, 0), V(6, 9, 0), 5, { torn: 0.6 });
 *   lot.sail([V(0, 6, 0), V(8, 7, 0), V(8, 5, 6), V(0, 5, 6)]);
 *   lot.at(12, 0, 3, Math.PI / 2, () => lot.curtain(3, 5));
 *   group.add(lot.finish());
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { MARS_WIND } from '@/lib/art/mars-light';
import { NOISE } from './hull-skin';
import { inAir } from './mars-air';
import { chance } from './mars-land';

/** The dyes: burgundy four ways, and undyed linen to rest the eye. */
export const DYES = {
  burgundy: '#64141c',
  wine: '#4a0f1a',
  madder: '#7c2420',
  faded: '#6e342c',
  linen: '#80664a',
  beige: '#b8986c',
  umber: '#5a3d28',
  // The racing teams' own (stations).
  scarlet: '#96190f',
  olive: '#4d4d2c',
  soot: '#211915',
  cream: '#d8c39a',
  violet: '#5a2a80',
  rose: '#b04468',
  tangerine: '#cc6424',
} as const;
export type Dye = keyof typeof DYES;

export interface ClothLook {
  dye?: Dye;
  /** Several dyes: stripes sewn edge to edge across it, one whole cloth without a gap. */
  dyes?: readonly Dye[];
  /** Its own run of chance: folds, tears and when it stirs. */
  seed?: number;
  /** 0: a clean hem; 1: hanging in rags. */
  torn?: number;
  /** A desert weave in it: bands and a row of diamonds toward the hem, in undyed thread. */
  woven?: boolean;
  /** How far the line it hangs from sags, or a sail's belly drops (m). */
  sag?: number;
  /** How freely it moves in the wind (1: loose cloth; 0: still). */
  loose?: number;
  /** How finely it is drawn (1: a point every 26th of its width). */
  fine?: number;
}

type V3 = THREE.Vector3;

/** A point of a sheet: where it is, and how free it is to move (0: tied, 1: a loose hem). */
type Sheet = (u: number, v: number) => { p: V3; free: number };

export class ClothLot {
  private pieces: THREE.BufferGeometry[] = [];
  private here = new THREE.Matrix4();

  get count(): number {
    return this.pieces.length;
  }

  /** Everything `build` adds stands at this spot, turned by `turn` about up (or by a quaternion). */
  at(x: number, y: number, z: number, turn: number | THREE.Quaternion, build: () => void) {
    const back = this.here.clone();
    const q =
      typeof turn === 'number'
        ? new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), turn)
        : turn;
    this.here.multiply(
      new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(1, 1, 1)),
    );
    build();
    this.here = back;
  }

  /** The same, under a whole matrix (a Forge's own place, say). */
  under(m: THREE.Matrix4, build: () => void) {
    const back = this.here.clone();
    this.here.multiply(m);
    build();
    this.here = back;
  }

  /** A cloth hung from a line between two places, `drop` long, gathered in soft folds. */
  hang(a: V3, b: V3, drop: number, look: ClothLook = {}) {
    const { seed = this.pieces.length + 1, sag = 0, torn = 0 } = look;
    const r = chance(seed * 131 + 7);
    const wide = a.distanceTo(b);
    const out = new THREE.Vector3(b.z - a.z, 0, a.x - b.x).normalize();
    const folds = Math.max(2, Math.round(wide / Math.max(0.5, drop * 0.2)));
    const [p1, p2, deep] = [r() * 6, r() * 6, Math.min(wide / folds, drop * 0.3) * 0.34];
    this.sheet(
      (u, v) => {
        const p = a.clone().lerp(b, u);
        p.y -= sag * 4 * u * (1 - u) + v * drop;
        const fold =
          Math.sin(u * folds * Math.PI * 2 + p1) + 0.5 * Math.sin(u * folds * 3.7 + p2 + v * 1.6);
        // Pinned flat along the line, the folds open as it falls.
        p.addScaledVector(out, fold * deep * (0.25 + 0.75 * Math.min(1, v * 2.5)));
        return { p, free: v ** 1.4 };
      },
      [wide, drop],
      { ...look, seed, torn },
      folds * 5,
    );
  }

  /** A sail stretched between three or four places (in order round it), bellied down between them. */
  sail(corners: V3[], look: ClothLook = {}) {
    const { seed = this.pieces.length + 1 } = look;
    const [a, b, c] = corners;
    const d = corners[3] ?? c;
    const wide = Math.max(a.distanceTo(b), d.distanceTo(c));
    const deep = Math.max(a.distanceTo(d), b.distanceTo(c));
    const { sag = Math.min(wide, deep) * 0.13 } = look;
    const mid = corners
      .reduce((m, q) => m.add(q), new THREE.Vector3())
      .divideScalar(corners.length);
    const p1 = chance(seed * 77 + 3)() * 6;
    this.sheet(
      (u, v) => {
        const p = a.clone().lerp(b, u).lerp(d.clone().lerp(c, u), v);
        // Its edges are cut in curves, as a stretched sail's are.
        const [eu, ev] = [4 * u * (1 - u), 4 * v * (1 - v)];
        const pull = 0.12 * Math.max(ev * (1 - eu) ** 3, eu * (1 - ev) ** 3);
        p.lerp(mid, pull);
        // Creases run out to where it is tied.
        const crease = Math.sin(Math.atan2(v - 0.5, u - 0.5) * 9 + p1) * (1 - eu * ev);
        p.y -= sag * eu * ev + crease * Math.min(wide, deep) * 0.008;
        return { p, free: 0.35 * eu * ev };
      },
      [wide, deep],
      { ...look, seed },
      22,
    );
  }

  /**
   * One tent roof: a single cloth from its peak out to every place of its `rim` (in order, all the way
   * round). With `dyes`, a panel to each side of the rim, sewn to its neighbours along the seams.
   */
  tent(peak: V3, rim: readonly V3[], look: ClothLook = {}) {
    const n = rim.length;
    const wide = rim.reduce((sum, p, i) => sum + p.distanceTo(rim[(i + 1) % n]), 0);
    const deep = Math.max(...rim.map((p) => p.distanceTo(peak)));
    const { sag = deep * 0.08 } = look;
    this.sheet(
      (u, v) => {
        const side = Math.min(n - 1, Math.floor(u * n + 1e-6));
        const along = u * n - side;
        const p = peak.clone().lerp(rim[side].clone().lerp(rim[(side + 1) % n], along), v);
        // Each panel hangs between its seams, and the seams a little between peak and rim.
        const [eu, ev] = [4 * along * (1 - along), 4 * v * (1 - v)];
        p.y -= sag * ev * (0.35 + 0.65 * eu);
        // Seams and rim are tied: whatever the wind does, the panels never part.
        return { p, free: Math.max(0, 0.35 * eu * ev) };
      },
      [wide, deep],
      look,
      n * 9,
    );
  }

  /** A curtain in a doorway `w` wide and `h` high, standing on y = 0 across z, facing +x. */
  curtain(w: number, h: number, look: ClothLook & { open?: number } = {}) {
    const { open = 0.3, seed = this.pieces.length + 1 } = look;
    const half = (w / 2) * (1 - open * 0.7);
    const V = (z: number) => new THREE.Vector3(0, h, z);
    // Two halves drawn a little to each side.
    for (const s of [-1, 1])
      this.hang(V((s * w) / 2), V(s * (w / 2 - half * 0.97)), h * 0.98, {
        loose: 0.45,
        ...look,
        seed: seed + (s + 1),
      });
  }

  private sheet(
    at: Sheet,
    [wide, high]: [number, number],
    {
      dye = 'burgundy',
      dyes = [dye],
      seed = 1,
      torn = 0,
      loose = 1,
      fine = 1,
      woven = false,
    }: ClothLook,
    across: number,
  ) {
    const r = chance(seed * 53 + 11);
    // Every stripe has its own columns; where two meet, both have one at the very same place.
    const most = dyes.length > 1 ? 128 : 64;
    const each = Math.ceil(
      Math.max(4, Math.min(most, Math.round(Math.max(across, 10) * fine))) / dyes.length,
    );
    const nu = each * dyes.length;
    const columns = dyes.flatMap((_, s) =>
      Array.from({ length: each + 1 }, (_, i) => (s * each + i) / nu),
    );
    const nv = Math.max(4, Math.min(22, Math.round((nu * high) / wide), Math.round(16 * fine)));
    const [pos, uv, blow, look]: number[][] = [[], [], [], []];
    const start = r() * 40;
    const index: number[] = [];
    for (let j = 0; j <= nv; j++)
      for (const [i, u] of columns.entries()) {
        // Rags: the hem runs up and down.
        const rag = torn * 0.3 * (0.5 + 0.5 * Math.sin(u * 23 + start) * Math.sin(u * 9.1 + seed));
        const { p, free } = at(u, (j / nv) * (1 - rag));
        pos.push(p.x, p.y, p.z);
        uv.push(u * wide, (j / nv) * high);
        blow.push(free * loose, u * wide + start, Math.min(high, wide, 14));
        look.push(j / nv, torn, seed % 17, woven ? 1 : 0);
        if ((i + 1) % (each + 1) && j < nv) {
          const k = j * columns.length + i;
          const under = k + columns.length;
          index.push(k, under, k + 1, k + 1, under, under + 1);
        }
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('aBlow', new THREE.Float32BufferAttribute(blow, 3));
    g.setAttribute('aCloth', new THREE.Float32BufferAttribute(look, 4));
    g.setIndex(index);
    g.applyMatrix4(this.here);
    g.computeVertexNormals();
    // The wind pushes cloth along its normals: both sides of a seam share one, so that no gust parts them.
    const nor = g.attributes.normal;
    const [one, two] = [new THREE.Vector3(), new THREE.Vector3()];
    for (let j = 0; j <= nv; j++)
      for (let s = 1; s < dyes.length; s++) {
        const k = j * columns.length + s * (each + 1);
        one
          .fromBufferAttribute(nor, k - 1)
          .add(two.fromBufferAttribute(nor, k))
          .normalize();
        nor.setXYZ(k - 1, one.x, one.y, one.z);
        nor.setXYZ(k, one.x, one.y, one.z);
      }
    const shades = dyes.map((d) => new THREE.Color(DYES[d]).multiplyScalar(0.9 + 0.2 * r()));
    const n = pos.length / 3;
    const col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++)
      shades[Math.floor((i % columns.length) / (each + 1))].toArray(col, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    this.pieces.push(g);
  }

  /** All of it as one mesh. */
  finish(): THREE.Mesh {
    const m = new THREE.Mesh(
      this.pieces.length
        ? (mergeGeometries(this.pieces) as THREE.BufferGeometry)
        : new THREE.BufferGeometry(),
      clothSkin(),
    );
    for (const p of this.pieces) p.dispose();
    m.userData.cloth = this.pieces.length;
    this.pieces = [];
    return m;
  }
}

/**
 * The cloth itself, in the Mars air: coarse weave, dye bleached by the sun, sand caught in the
 * folds and along the hem, threadbare holes, and the low sun glowing through it from behind.
 * It needs a ClothLot's own numbers at each corner (aBlow, aCloth).
 */
export function clothSkin(): THREE.MeshLambertMaterial {
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        attribute vec3 aBlow; attribute vec4 aCloth; varying vec4 vCloth; varying vec2 vWeave;
        uniform float uAirT; uniform float uStorm;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        {
          vCloth = aCloth; vWeave = uv;
          vec3 wind = vec3(${MARS_WIND[0].toFixed(4)}, 0.0, ${MARS_WIND[1].toFixed(4)}) * mat3(modelMatrix);
          // Gusts cross the land; ripples run along each cloth and grow toward its loose hem.
          vec2 land = (modelMatrix * vec4(position, 1.0)).xz;
          float gust = 0.45 + 0.4 * sin(uAirT * 0.55 - dot(land, vec2(0.021, 0.013))) * sin(uAirT * 0.23 + aBlow.y * 0.1) + 0.9 * uStorm;
          float run = 7.0 / aBlow.z;
          float wave = sin(aBlow.y * run - uAirT * 1.9 + uv.y * run * 0.6)
            + 0.45 * sin(aBlow.y * run * 2.3 - uAirT * 3.1 + uv.y * run);
          transformed += normal * wave * aBlow.x * aBlow.z * 0.034 * (0.5 + gust);
          transformed += wind * aBlow.x * aBlow.z * 0.13 * gust;
          transformed.y += aBlow.x * aBlow.z * 0.02 * gust;
        }`,
      );
    s.fragmentShader = s.fragmentShader.replace(
      '#include <common>',
      `#include <common>\nvarying vec4 vCloth; varying vec2 vWeave; float worn; ${NOISE}`,
    );
  };
  mat.customProgramCacheKey = () => 'cloth';
  return inAir(mat, {
    key: 'cloth',
    ownSand: true,
    // The sun's rim is for hard things; cloth has its own light through it.
    flat: true,
    colour: `
    {
      vec3 q = vec3(vWeave, vCloth.z * 7.0);
      float wide = cFbm(q * vec3(0.16, 0.10, 1.0)); float fine = cFbm(q * vec3(1.1, 0.8, 1.0));
      // Rags and holes: only where it is torn, most of all by the hem.
      if (vCloth.y > 0.0 && fine * 0.72 + wide * 0.28 > 1.04 - 0.34 * vCloth.y * (0.35 + 0.65 * vCloth.x)) discard;
      vec3 dye = diffuseColor.rgb;
      // The weave's pattern: thin bands, and diamonds between two of them.
      if (vCloth.w > 0.5) {
        float v = vCloth.x; float band = step(abs(v - 0.60), 0.012) + step(abs(v - 0.90), 0.012) + step(abs(v - 0.94), 0.007) + step(abs(v - 0.14), 0.010);
        float k = fract(vWeave.x * 0.42); float d = abs(k - 0.5) * 2.0 + abs(v - 0.75) / 0.12;
        band += step(d, 1.0) * step(0.62, d) + step(d, 0.3);
        dye = mix(dye, vec3(0.42, 0.25, 0.13), 0.8 * min(band, 1.0));
      }
      // Bleached in long streaks down the folds, darker where it was dyed twice.
      float streak = cNoise(vec3(vWeave.x * 0.9, vWeave.y * 0.07, vCloth.z));
      dye *= 0.72 + 0.6 * wide;
      dye = mix(dye, vec3(dot(dye, vec3(0.4, 0.4, 0.2))) * vec3(1.5, 1.02, 0.8), 0.38 * smoothstep(0.35, 0.8, streak));
      // Sand: a veil over all of it, thick at the hem and on whatever lies flat.
      vec3 up = normalize(cross(dFdx(vAirP), dFdy(vAirP)));
      float lie = smoothstep(0.45, 0.95, abs(up.y));
      dye *= 1.0 - 0.42 * lie;
      worn = clamp(0.13 + 0.34 * smoothstep(0.55, 1.0, vCloth.x + 0.3 * (fine - 0.5)) + 0.14 * lie * smoothstep(0.35, 0.7, wide), 0.0, 0.6);
      dye = mix(dye, vec3(0.34, 0.16, 0.085), worn * (0.6 + 0.8 * fine));
      // The weave, while it is near enough to see.
      float px = 1.0 - smoothstep(0.12, 0.5, length(fwidth(vWeave)) * 3.0);
      dye *= 1.0 - 0.2 * px * (0.5 + 0.5 * sin(vWeave.x * 60.0)) * (0.5 + 0.5 * sin(vWeave.y * 60.0));
      diffuseColor.rgb = dye;
    }`,
    // The low sun shines through it.
    light: `
    {
      vec3 sunV = normalize((viewMatrix * vec4(uSun, 0.0)).xyz);
      float through = max(-dot(normalize(normal), sunV), 0.0);
      reflectedLight.directDiffuse += diffuseColor.rgb * vec3(1.0, 0.5, 0.3) * through * 1.1 * (1.0 - worn) * (1.0 - uGloom);
    }`,
  });
}
