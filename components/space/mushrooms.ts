/**
 * Mushrooms that look grown (docs/specs/drive-race-stations.md). Asked 2026-12-31: "make
 * mushrooms look like real natural things, not iron base stem. In alien places". A crooked stem of pale fibres
 * that swells at its foot and comes out of earth and moss, a torn skirt, a cap that is never quite round, real
 * gills under it, and a violet light in the gills. Any number of them is one mesh.
 *
 *   group.add(mushrooms(family([4, 0, 2], 2.4, 0.9, 1), env, fine));
 *
 * One alone, say to sit on: `{ at, high, wide, age: 1, glow: 0 }`; the older, the flatter.
 */

import * as THREE from 'three';
import { NOISE } from './hull-skin';

export interface Mushroom {
  /** Where it comes out of the ground (m). */
  at: readonly [x: number, y: number, z: number];
  /** From the ground to the rim of its cap (m). */
  high: number;
  /** From the middle of its cap to the rim (m). */
  wide: number;
  /** 0: just up, its cap a closed bell; 1: old and flat. */
  age?: number;
  /** How far its top leans over, and which way (radians). */
  lean?: number;
  way?: number;
  /** Which of `HUES`. */
  hue?: number;
  /** How much light is in its gills (1: a lamp; 0: none). */
  glow?: number;
  /** Earth and moss round its foot. */
  earth?: boolean;
  seed?: number;
}

/** A cap's colours from its crown to its rim, then its gills. */
export const HUES = [
  ['#3b1a5e', '#7238ac', '#b98ad8', '#e6b4f6'],
  ['#431659', '#8436a6', '#c794d6', '#efb8f0'],
  ['#2a1c66', '#5645b4', '#a296dc', '#cdbcff'],
] as const;

const TAU = Math.PI * 2;
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const chance = (seed: number) => {
  let s = (Math.floor(seed * 7919) % 2147483646) + 1;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
};

/** One point of a skin: where, its colour, the light in it, and where it lies in the grain. */
interface Skin {
  p: THREE.Vector3;
  c: THREE.Color;
  glow: number;
  grain: readonly [number, number, number];
}

class Flesh {
  private pos: number[] = [];
  private nor: number[] = [];
  private col: number[] = [];
  private grow: number[] = [];
  private index: number[] = [];

  /** A skin closed round: `at(a, v)` for the angle `a` and `v` from 0 to 1. */
  round(sides: number, rows: number, at: (a: number, v: number) => Skin) {
    const from = this.pos.length / 3;
    const own: number[] = [];
    const index: number[] = [];
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= sides; i++) {
        const { p, c, glow, grain } = at(((i % sides) / sides) * TAU, j / rows);
        own.push(p.x, p.y, p.z);
        this.col.push(c.r, c.g, c.b);
        this.grow.push(...grain, glow);
        if (i < sides && j < rows) {
          const k = j * (sides + 1) + i;
          index.push(k, k + 1, k + sides + 1, k + 1, k + sides + 2, k + sides + 1);
        }
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(own, 3));
    g.setIndex(index);
    g.computeVertexNormals();
    // Where it closes, both sides share one normal: no line down its side.
    const n = g.attributes.normal;
    const [one, two] = [new THREE.Vector3(), new THREE.Vector3()];
    for (let j = 0; j <= rows; j++) {
      const k = j * (sides + 1);
      one
        .fromBufferAttribute(n, k)
        .add(two.fromBufferAttribute(n, k + sides))
        .normalize();
      n.setXYZ(k, one.x, one.y, one.z);
      n.setXYZ(k + sides, one.x, one.y, one.z);
    }
    for (const v of own) this.pos.push(v);
    for (const v of n.array) this.nor.push(v);
    for (const i of index) this.index.push(from + i);
    g.dispose();
  }

  done(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('aGrow', new THREE.Float32BufferAttribute(this.grow, 4));
    g.setIndex(this.index);
    return g;
  }
}

function grow(f: Flesh, m: Mushroom, finely: boolean) {
  // The very small ones are never drawn finely.
  const fine = finely && m.wide > 0.3;
  const { at, high, wide, age = 0.6, lean = 0.12, way = 0, hue = 0, glow = 1, earth = true } = m;
  const { seed = at[0] * 3.1 + at[2] * 5.7 + high } = m;
  const r = chance(Math.abs(seed) + 1);
  const [p1, p2, p3, p4, p5] = [r() * TAU, r() * TAU, r() * TAU, r() * TAU, r() * TAU];
  const base = new THREE.Vector3(...at);
  const [crown, flesh, rim, gill] = HUES[hue % HUES.length].map((c) => new THREE.Color(c));
  const [pale, bruise, soil, moss, wart] = [
    '#dccbb6',
    '#a487b4',
    '#4a3524',
    '#5d6a2c',
    '#eadcc8',
  ].map((c) => new THREE.Color(c));
  const big = wide > 0.45;
  const sides = fine ? (big ? 26 : 16) : big ? 16 : 10;

  const tall = wide * mix(1.15, 0.5, age);

  // The stem: thick where it comes up, thinner in the middle, wider again into the cap.
  const thick = Math.min(wide * mix(0.26, 0.17, age), high * 0.16);
  const over = new THREE.Vector3(Math.cos(way), 0, Math.sin(way));
  const aside = new THREE.Vector3(-over.z, 0, over.x);
  const line = (t: number) =>
    base
      .clone()
      .addScaledVector(over, high * lean * Math.max(0, t) ** 1.7)
      .addScaledVector(aside, high * 0.035 * Math.sin(t * 5 + p1) * t)
      .setY(at[1] + high * t);
  const girth = (t: number) =>
    thick *
    (0.8 + 0.95 * Math.exp(-((t / 0.17) ** 2)) + 0.32 * t ** 5 + 0.05 * Math.sin(t * 9 + p2));
  f.round(sides, fine ? 16 : 9, (a, v) => {
    // On up inside the cap, to where the gills end.
    const t = v * (1.02 + (0.45 * tall) / high) - 0.02;
    const fibre = 1 + 0.05 * Math.sin(a * 5 + p3 + t * 2) + 0.03 * Math.sin(a * 9 - t * 3 + p4);
    const p = line(t);
    const g = girth(Math.min(1, Math.max(0, t))) * fibre;
    p.x += Math.cos(a) * g;
    p.z += Math.sin(a) * g;
    const c = pale.clone().lerp(bruise, 0.55 * Math.min(1, t) ** 2 + 0.12 * Math.sin(a * 3 + p1));
    c.lerp(soil, 0.75 * Math.exp(-((Math.max(0, t) / 0.09) ** 2)));
    return {
      p,
      c,
      glow: 0.3 * glow * Math.min(1, Math.max(0, t)) ** 5,
      grain: [Math.cos(a) * 4 + p1, t * high * 1.1, Math.sin(a) * 4],
    };
  });

  // The skirt: what is left of the veil, thin and torn.
  if (big && age > 0.3) {
    const [t0, drop] = [0.74, wide * 0.2];
    f.round(sides, 3, (a, v) => {
      const torn = 1 + 0.35 * Math.sin(a * 4 + p2) * Math.sin(a * 7 + p5);
      const p = line(t0);
      const g = girth(t0) * (0.95 + 1.15 * v ** 0.7 * (1 + 0.12 * Math.sin(a * 6 + p3)));
      p.x += Math.cos(a) * g;
      p.z += Math.sin(a) * g;
      p.y -= drop * v ** 1.6 * torn;
      return {
        p,
        c: pale.clone().lerp(bruise, 0.3 + 0.3 * v),
        glow: 0.08 * glow,
        grain: [Math.cos(a) * 9, v * 0.6, Math.sin(a) * 9],
      };
    });
  }

  // The cap sits square on the stem's end, a little crooked, never quite round.
  const top = line(1);
  const up = line(1).sub(line(0.86)).normalize();
  up.x += 0.12 * Math.sin(p4);
  up.z += 0.12 * Math.sin(p5);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), up.normalize());
  const out = (a: number) =>
    1 + 0.055 * Math.sin(a * 2 + p1) + 0.035 * Math.sin(a * 3 + p2) + 0.014 * Math.sin(a * 8 + p3);
  const wave = (a: number, t: number) =>
    wide *
    t ** 3 *
    (0.055 * Math.sin(a * 2 + p4) + 0.035 * Math.sin(a * 5 + p5)) *
    mix(0.4, 1.2, age);
  const set = (a: number, far: number, y: number) =>
    new THREE.Vector3(Math.cos(a) * far, y, Math.sin(a) * far).applyQuaternion(q).add(top);
  const dome = (t: number) => {
    const s = (t * Math.PI) / 2;
    return [
      Math.sin(s) ** mix(0.8, 1.05, age),
      Math.cos(s) ** mix(0.9, 1.15, age) + 0.07 * Math.exp(-((t / 0.16) ** 2)),
    ] as const;
  };
  const rows = fine ? 14 : 8;
  f.round(big ? sides * 2 : sides, rows, (a, v) => {
    // The last step rolls in under the rim.
    const t = Math.min(1, v * 1.08);
    const roll = Math.max(0, v * 1.08 - 1) / 0.08;
    const [far, y] = dome(t);
    const c = crown
      .clone()
      .lerp(flesh, Math.min(1, t * 1.9))
      .lerp(rim, 0.85 * Math.max(0, (t - 0.55) / 0.45) ** 1.6);
    return {
      p: set(a, wide * out(a) * (far - 0.035 * roll), y * tall + wave(a, t) - 0.055 * wide * roll),
      c,
      glow: 0.16 * glow * t ** 6,
      grain: [Math.cos(a) * 7 + p2, t * 1.3 + p3, Math.sin(a) * 7],
    };
  });

  // Its gills: thin walls side by side from the rim in to the stem, the light between them.
  const walls = big ? (fine ? 44 : 22) : fine ? 20 : 12;
  const inner = girth(1) * 0.9;
  f.round(walls * 2, fine ? 5 : 3, (a, v) => {
    const wall = Math.round((a / TAU) * walls * 2) % 2;
    const far = mix(wide * out(a) * 0.966, inner, v);
    const roof = -0.055 * wide + tall * 0.42 * Math.sin((v * Math.PI) / 2);
    const deep = wall ? 0 : wide * 0.1 * Math.sin(Math.min(1, v * 1.25) * Math.PI) ** 0.6;
    return {
      p: set(a, far, roof - deep + wave(a, 1 - v)),
      c: gill.clone().lerp(flesh, wall ? 0.15 : 0.5),
      glow: glow * (wall ? 1 : 0.42) * (0.75 + 0.35 * v),
      grain: [Math.cos(a) * 12, v, Math.sin(a) * 12],
    };
  });

  // Scraps of the veil left on the cap, thick toward the crown, no two the same.
  const scraps = big ? (fine ? 22 : 11) : fine ? 7 : 4;
  for (let i = 0; i < scraps; i++) {
    const a = i * 2.4 + r() * 0.9;
    const t = 0.1 + 0.78 * Math.sqrt((i + r()) / scraps);
    const size = wide * (0.028 + 0.055 * r() ** 2) * (1.25 - 0.5 * t);
    const [far, y] = dome(t);
    const [far2, y2] = dome(t + 0.04);
    const mid = set(a, wide * out(a) * far, y * tall + wave(a, t));
    const down = set(a, wide * out(a) * far2, y2 * tall + wave(a, t + 0.04))
      .sub(mid)
      .normalize();
    const side = new THREE.Vector3(-Math.sin(a), 0, Math.cos(a)).applyQuaternion(q);
    const lift = side.clone().cross(down).normalize();
    if (lift.dot(up) < 0) lift.negate();
    const [w1, w2, long] = [r() * TAU, r() * TAU, 0.8 + 0.6 * r()];
    f.round(fine ? 9 : 6, 2, (b, v) => {
      const s = size * v * (1 + 0.22 * Math.sin(b * 2 + w1) + 0.16 * Math.sin(b * 3 + w2));
      return {
        // Counted the other way round, as it looks up.
        p: mid
          .clone()
          .addScaledVector(side, Math.cos(b) * s * long)
          .addScaledVector(down, Math.sin(b) * s)
          .addScaledVector(lift, size * (0.42 * (1 - v ** 2.4) - 0.06 * v)),
        c: wart.clone().lerp(flesh, 0.12 + 0.3 * v),
        glow: 0.05 * glow,
        grain: [mid.x * 9, i, Math.cos(b) + mid.z * 9],
      };
    });
  }

  // The ground it came through.
  if (!earth) return;
  const heap = thick * 3.4;
  f.round(fine ? 18 : 10, 4, (a, v) => {
    const far = heap * v * (1 + 0.16 * Math.sin(a * 3 + p1) + 0.1 * Math.sin(a * 5 + p2));
    const lump = 0.5 + 0.5 * Math.sin(a * 7 + v * 9 + p3);
    return {
      p: new THREE.Vector3(
        at[0] + Math.cos(a) * far,
        at[1] + heap * (0.34 * (1 - v ** 1.8) * (0.75 + 0.35 * lump) - 0.03 * v),
        at[2] + Math.sin(a) * far,
      ),
      c: soil.clone().lerp(moss, 0.85 * lump * (0.35 + 0.65 * v)),
      glow: 0,
      grain: [at[0] * 3 + Math.cos(a) * far * 9, p4, at[2] * 3 + Math.sin(a) * far * 9],
    };
  });
}

/** The skin of all of them: the grain of the flesh, and the light in it. */
export function mushroomSkin(env: THREE.Texture | null): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    metalness: 0,
    roughness: 0.62,
    envMap: env,
    envMapIntensity: 0.55,
    side: THREE.DoubleSide,
  });
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 aGrow; varying vec4 vGrow;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGrow = aGrow;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec4 vGrow; ${NOISE}`)
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float grain = cFbm(vGrow.xyz * 1.5); float fine = cNoise(vGrow.xyz * vec3(5.0, 3.0, 5.0));
        diffuseColor.rgb *= 0.62 + 0.62 * grain + 0.2 * (fine - 0.5);`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        totalEmissiveRadiance += diffuseColor.rgb * vGrow.w * 1.25;`,
      );
  };
  mat.customProgramCacheKey = () => 'mushroom';
  return mat;
}

/** As many as you like, as one mesh. `fine` false draws them lighter, for a phone. */
export function mushrooms(
  all: readonly Mushroom[],
  env: THREE.Texture | null,
  fine: boolean,
): THREE.Mesh {
  const f = new Flesh();
  for (const m of all) grow(f, m, fine);
  return new THREE.Mesh(f.done(), mushroomSkin(env));
}

/** A big one and the young ones that came up round its foot, leaning out from it. */
export function family(
  at: readonly [number, number, number],
  high: number,
  wide: number,
  nr: number,
): Mushroom[] {
  const r = chance(nr * 13 + 5);
  const old = 0.45 + 0.5 * r();
  const all: Mushroom[] = [
    { at, high, wide, age: old, lean: 0.06 + 0.1 * r(), way: r() * TAU, hue: nr, seed: nr },
  ];
  const young = wide > 0.6 ? 3 + (nr % 3) : 2 + (nr % 2);
  const turn = r() * TAU;
  for (let i = 0; i < young; i++) {
    const a = turn + i * 1.9 + r() * 0.5;
    const far = wide * (0.42 + 0.4 * r());
    const k = 0.14 + 0.24 * r();
    all.push({
      at: [at[0] + Math.cos(a) * far, at[1], at[2] + Math.sin(a) * far],
      high: high * k,
      wide: wide * (0.14 + 0.16 * r()),
      age: 0.1 + 0.6 * r(),
      lean: 0.2 + 0.2 * r(),
      way: a,
      hue: nr,
      seed: nr * 31 + i + 1,
      earth: i % 2 === 0,
    });
  }
  return all;
}
