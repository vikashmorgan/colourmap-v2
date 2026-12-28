/**
 * The tailor of the Rebels (docs/specs/drive-mothership.md, "The Rebels"): worn leather, cloth that
 * falls in folds, and small plates of armour bent to the body. The Hunter and the Nomad are dressed
 * here.
 *
 * Every part carries its own colour in its points, so all that moves together is drawn in one go for
 * each of the five stuffs (soft leather, weave, metal, glass, glow), however many pieces it is sewn from.
 */

import * as THREE from 'three';
import { TessellateModifier } from 'three/examples/jsm/modifiers/TessellateModifier.js';
import { mergeGeometries, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export type Stuff = 'soft' | 'weave' | 'metal' | 'glass' | 'glow';
export type Point = [number, number];

export const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
/** 0 at `a`, 1 at `b`, eased at both ends. */
export const ease = (x: number, a: number, b: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;

const hash = (x: number, y: number, z: number) => {
  let h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};

/** Smooth noise, -1 to 1. */
export function noise(x: number, y: number, z = 0): number {
  const [i, j, k] = [Math.floor(x), Math.floor(y), Math.floor(z)];
  const f = (v: number) => v * v * (3 - 2 * v);
  const [u, v, w] = [f(x - i), f(y - j), f(z - k)];
  const row = (b: number, c: number) => mix(hash(i, j + b, k + c), hash(i + 1, j + b, k + c), u);
  return mix(mix(row(0, 0), row(1, 0), v), mix(row(0, 1), row(1, 1), v), w) * 2 - 1;
}

/** The creases of old leather: thin raised lines where two folds meet, 0 to 1. */
export const crease = (x: number, y: number, z = 0) =>
  (1 - Math.abs(noise(x, y, z))) ** 3 * 0.7 +
  (1 - Math.abs(noise(x * 2.3, y * 2.3, z + 7))) ** 3 * 0.3;

const SIDE = 256;
/** Tones from 0 to 1 as a picture that tiles. */
const texture = (from: Float32Array, colour: boolean) => {
  const data = new Uint8Array(SIDE * SIDE * 4);
  from.forEach((v, i) => {
    data.fill(clamp(v) * 255, i * 4, i * 4 + 3);
    data[i * 4 + 3] = 255;
  });
  const t = new THREE.DataTexture(data, SIDE, SIDE);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  if (colour) t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
};

let hide: { map: THREE.DataTexture; bump: THREE.DataTexture } | null = null;

/** A hide that tiles: its grain and pores, pale scuffs, and scratches from years in the sand. */
function leatherTextures() {
  if (hide) return hide;
  const tone = new Float32Array(SIDE * SIDE);
  const high = new Float32Array(SIDE * SIDE);
  const round = (x: number, y: number, n: number, z: number) => {
    // Walks round a ring in noise space, so the edges meet.
    const [a, b] = [(x / SIDE) * n, (y / SIDE) * n];
    const wrap = (p: number, q: number) => noise(p, q, z);
    const [u, v] = [x / SIDE, y / SIDE];
    return mix(mix(wrap(a, b), wrap(a - n, b), u), mix(wrap(a, b - n), wrap(a - n, b - n), u), v);
  };
  for (let y = 0; y < SIDE; y++)
    for (let x = 0; x < SIDE; x++) {
      const i = y * SIDE + x;
      const grain = round(x, y, 64, 1);
      const pore = 1 - Math.abs(round(x, y, 30, 2));
      const scuff = clamp(round(x, y, 6, 3) * 1.6 + round(x, y, 18, 4) * 0.7);
      tone[i] = 0.74 + grain * 0.05 - pore ** 9 * 0.05 + scuff * 0.2;
      high[i] = 0.55 + grain * 0.12 - pore ** 9 * 0.1;
    }
  for (let s = 0; s < 70; s++) {
    let [x, y] = [hash(s, 1, 9) * SIDE, hash(s, 2, 9) * SIDE];
    let way = hash(s, 3, 9) * Math.PI * 2;
    const long = 10 + hash(s, 4, 9) * 46;
    for (let q = 0; q < long; q++) {
      const i = (((y | 0) + SIDE) % SIDE) * SIDE + (((x | 0) + SIDE) % SIDE);
      const fade = Math.sin((q / long) * Math.PI);
      tone[i] += 0.22 * fade;
      high[i] -= 0.3 * fade;
      way += (hash(s, q, 5) - 0.5) * 0.25;
      x += Math.cos(way);
      y += Math.sin(way);
    }
  }
  hide = { map: texture(tone, true), bump: texture(high, false) };
  return hide;
}

let woven: { map: THREE.DataTexture; bump: THREE.DataTexture } | null = null;

/** Desert cloth that tiles: thick yarn over and under, some of it thicker, some of it faded. */
function wovenTextures() {
  if (woven) return woven;
  const tone = new Float32Array(SIDE * SIDE);
  const high = new Float32Array(SIDE * SIDE);
  const YARN = 4;
  for (let y = 0; y < SIDE; y++)
    for (let x = 0; x < SIDE; x++) {
      const [i, j] = [Math.floor(x / YARN), Math.floor(y / YARN)];
      const over = (i + j) % 2 === 0;
      const across = ((over ? x : y) % YARN) + 0.5;
      const round = Math.sin((across / YARN) * Math.PI);
      const yarn = over ? hash(i, 3, 1) : hash(j, 5, 2);
      const k = y * SIDE + x;
      tone[k] = 0.62 + 0.24 * round + 0.14 * yarn;
      high[k] = 0.25 + 0.6 * round * (0.7 + 0.3 * yarn);
    }
  woven = { map: texture(tone, true), bump: texture(high, false) };
  return woven;
}

export function stuffs(env: THREE.Texture | null): Record<Stuff, THREE.Material> {
  const { map, bump } = leatherTextures();
  const cloth = wovenTextures();
  return {
    soft: new THREE.MeshStandardMaterial({
      vertexColors: true,
      map,
      bumpMap: bump,
      bumpScale: 1.1,
      roughness: 0.74,
      envMap: env,
      envMapIntensity: 1.15,
      side: THREE.DoubleSide,
    }),
    weave: new THREE.MeshStandardMaterial({
      vertexColors: true,
      map: cloth.map,
      bumpMap: cloth.bump,
      bumpScale: 1.2,
      roughness: 0.95,
      envMap: env,
      envMapIntensity: 0.9,
      side: THREE.DoubleSide,
    }),
    metal: new THREE.MeshStandardMaterial({
      vertexColors: true,
      metalness: 0.78,
      roughness: 0.38,
      envMap: env,
      side: THREE.DoubleSide,
    }),
    glass: new THREE.MeshPhysicalMaterial({
      vertexColors: true,
      metalness: 0.25,
      roughness: 0.14,
      clearcoat: 1,
      clearcoatRoughness: 0.08,
      envMap: env,
    }),
    glow: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
  };
}

/** How many metres of hide the picture covers. */
const HIDE = 0.34;

export interface Wear {
  /** The leather, its worn ridges and edges, and the bottom of its folds. */
  base: string;
  worn?: string;
  deep?: string;
  /** How strongly ridges and folds show. */
  folds?: number;
  /** How far in from each edge it is rubbed pale (0 to 1 of the sheet): u ends, v start, v end. */
  edges?: [number, number, number];
  /** What it is dyed there, in place of `base`: stripes and bands (u, v from 0 to 1). */
  dye?: (u: number, v: number) => string;
  /** Sand caught on it, 0 to 1, by point. */
  dust?: (p: THREE.Vector3) => number;
}

const SAND = new THREE.Color('#b98a5a');

/**
 * A sheet of leather or cloth: `at(u, v)` gives its points (u across, v along, both 0 to 1).
 * `wrap` sews its two sides together.
 */
export function sheet(
  at: (u: number, v: number) => THREE.Vector3,
  [nu, nv]: [number, number],
  wear: Wear,
  wrap = false,
): THREE.BufferGeometry {
  const pts: THREE.Vector3[] = [];
  let across = 0;
  for (let j = 0; j <= nv; j++) {
    for (let i = 0; i <= nu; i++) {
      const p = at(wrap && i === nu ? 0 : i / nu, j / nv);
      if (i > 0) across += p.distanceTo(pts[pts.length - 1]) / (nv + 1);
      pts.push(p);
    }
  }
  // The hide is laid by its middling width, so it never shears; sewn round, it meets itself.
  const wide = wrap ? Math.max(1, Math.round(across / HIDE)) : across / HIDE;
  const n = nu + 1;
  const uv: number[] = [];
  // Along v the hide is measured down the middle of the sheet.
  let down = 0;
  for (let j = 0; j <= nv; j++) {
    const m = j * n + (nu >> 1);
    if (j > 0) down += pts[m].distanceTo(pts[m - n]);
    for (let i = 0; i <= nu; i++) uv.push((i / nu) * wide, down / HIDE);
  }
  const index: number[] = [];
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      const a = j * n + i;
      index.push(a, a + 1, a + n, a + 1, a + n + 1, a + n);
    }
  const g = new THREE.BufferGeometry().setFromPoints(pts);
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  const nor = g.attributes.normal as THREE.BufferAttribute;
  // Outside is away from the middle.
  const mid = pts.reduce((s, p) => s.add(p), new THREE.Vector3()).divideScalar(pts.length);
  const d = new THREE.Vector3();
  let out = 0;
  pts.forEach((p, i) => {
    out += d.subVectors(p, mid).dot(new THREE.Vector3().fromBufferAttribute(nor, i));
  });
  if (out < 0) {
    for (let i = 0; i < index.length; i += 3) [index[i], index[i + 1]] = [index[i + 1], index[i]];
    g.setIndex(index);
    g.computeVertexNormals();
  }
  if (wrap)
    for (let j = 0; j <= nv; j++) {
      const [a, b] = [j * n, j * n + nu];
      d.fromBufferAttribute(g.attributes.normal as THREE.BufferAttribute, a);
      d.add(
        new THREE.Vector3().fromBufferAttribute(g.attributes.normal as THREE.BufferAttribute, b),
      );
      d.normalize();
      for (const k of [a, b]) g.attributes.normal.setXYZ(k, d.x, d.y, d.z);
    }
  // Ridges are rubbed pale, folds keep the dark, edges are the palest.
  const base = new THREE.Color(wear.base);
  const worn = new THREE.Color(wear.worn ?? wear.base);
  const deep = new THREE.Color(wear.deep ?? wear.base);
  const [eu, e0, e1] = wear.edges ?? [0, 0, 0];
  const colours = new Float32Array(pts.length * 3);
  const c = new THREE.Color();
  const norm = g.attributes.normal as THREE.BufferAttribute;
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++) {
      const k = j * n + i;
      const step = 2;
      const near = (di: number, dj: number) => {
        let q = i + di * step;
        if (wrap) q = ((q % nu) + nu) % nu;
        return pts[clamp(j + dj * step, 0, nv) * n + clamp(q, 0, nu)];
      };
      d.set(0, 0, 0)
        .add(near(1, 0))
        .add(near(-1, 0))
        .add(near(0, 1))
        .add(near(0, -1))
        .multiplyScalar(0.25)
        .sub(pts[k]);
      const span = near(1, 0).distanceTo(near(-1, 0)) + near(0, 1).distanceTo(near(0, -1));
      const inner = i > 1 && j > 1 && i < nu - 1 && j < nv - 1;
      const bump =
        inner || wrap
          ? (-d.dot(new THREE.Vector3().fromBufferAttribute(norm, k)) / (span + 1e-6)) * 9
          : 0;
      const high = clamp(bump * (wear.folds ?? 1), -1, 1);
      const [u, v] = [i / nu, j / nv];
      const rub =
        Math.max(
          eu ? 1 - Math.min(u, 1 - u) / eu : 0,
          e0 ? 1 - v / e0 : 0,
          e1 ? 1 - (1 - v) / e1 : 0,
          0,
        ) *
        (0.75 + 0.5 * noise(pts[k].x * 40, pts[k].y * 40, pts[k].z * 40));
      if (wear.dye) c.set(wear.dye(u, v));
      else c.copy(base);
      c.lerp(high > 0 ? worn : deep, Math.abs(high) * 0.8);
      c.lerp(worn, clamp(rub));
      if (wear.dust) c.lerp(SAND, clamp(wear.dust(pts[k])));
      colours.set([c.r, c.g, c.b], k * 3);
    }
  g.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  return g;
}

/** A line through `points`, read by how far along it you are. */
export function through(points: Point[]) {
  const curve = new THREE.SplineCurve(points.map(([a, b]) => new THREE.Vector2(a, b)));
  return (t: number) => curve.getPoint(clamp(t));
}

/** A sleeve or a leg: turned from its outline (radius, height), creased by `fold(a, y)` (m). */
export function sleeve(
  line: Point[],
  detail: [number, number],
  wear: Wear,
  fold: (a: number, y: number) => number = () => 0,
  deep = 1,
): THREE.BufferGeometry {
  const at = through(line);
  return sheet(
    (u, v) => {
      const a = u * Math.PI * 2;
      const { x: r, y } = at(v);
      const w = r + fold(a, y);
      return new THREE.Vector3(Math.sin(a) * w, y, Math.cos(a) * w * deep);
    },
    detail,
    wear,
    true,
  );
}

/** A rolled edge or a strap: a tube along `pts`, flattened by `flat` against the way it faces. */
export function cord(
  pts: THREE.Vector3[],
  r: number,
  closed = false,
  sides = 6,
  bends = 3,
): THREE.BufferGeometry {
  const line = new THREE.CatmullRomCurve3(pts, closed);
  return new THREE.TubeGeometry(line, pts.length * bends, r, sides, closed);
}

/** A flat strap lying on a surface: `on(t)` is its middle, `out(t)` the way the surface faces. */
export function strap(
  on: (t: number) => THREE.Vector3,
  out: (t: number) => THREE.Vector3,
  wide: number,
  thick: number,
  steps: number,
  wear: Wear,
): THREE.BufferGeometry {
  const e = 1e-3;
  return sheet(
    (u, v) => {
      const p = on(v);
      const way = on(Math.min(1, v + e))
        .sub(on(Math.max(0, v - e)))
        .normalize();
      const n = out(v).normalize();
      const side = new THREE.Vector3().crossVectors(way, n).normalize();
      const [s, h] = (
        [
          [-1, 0],
          [-1, 0.8],
          [-0.86, 1],
          [0.86, 1],
          [1, 0.8],
          [1, 0],
        ] as Point[]
      )[Math.round(u * 5)];
      return p.addScaledVector(side, (s * wide) / 2).addScaledVector(n, h * thick);
    },
    [5, steps],
    wear,
  );
}

/**
 * A plate of armour: its outline is drawn flat (across, up), cut with a bevelled edge, then bent
 * onto a surface. `on(x, y, off)` is that surface, `off` metres above it. Its triangles are halved up
 * to `cuts` times until they are `fine` metres: a long plate on a tight bend needs more, or it chips.
 */
export function plate(
  outline: Point[],
  on: (x: number, y: number, off: number) => THREE.Vector3,
  {
    off = 0.004,
    thick = 0.008,
    bevel = 0.003,
    fine = 0.03,
    cuts = 5,
    holes = [] as Point[][],
  } = {},
): THREE.BufferGeometry {
  const path = (line: Point[]) => line.map(([x, y]) => new THREE.Vector2(x, y));
  const shape = new THREE.Shape(path(outline));
  shape.holes = holes.map((hole) => new THREE.Path(path(hole)));
  const cut = new THREE.ExtrudeGeometry(shape, {
    depth: thick,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelOffset: -bevel,
    bevelSegments: 1,
    curveSegments: 6,
  });
  const g = new TessellateModifier(fine, cuts).modify(cut);
  const at = g.attributes.position;
  for (let i = 0; i < at.count; i++) {
    const p = on(at.getX(i), at.getY(i), off + at.getZ(i));
    at.setXYZ(i, p.x, p.y, p.z);
  }
  // A mirrored surface turns it inside out: turn it back.
  const [x, y] = outline[0];
  const o = on(x, y, 0);
  const e = 1e-3;
  const [dx, dy, dz] = [on(x + e, y, 0), on(x, y + e, 0), on(x, y, e)].map((p) => p.sub(o));
  if (dx.cross(dy).dot(dz) < 0)
    for (let i = 0; i < at.count; i += 3)
      for (let k = 0; k < 3; k++) {
        const t = at.getComponent(i, k);
        at.setComponent(i, k, at.getComponent(i + 1, k));
        at.setComponent(i + 1, k, t);
      }
  return toCreasedNormals(g, 0.5);
}
/** Pieces that move together, gathered by what they are made of. */
export class Piece {
  private readonly parts: Record<Stuff, THREE.BufferGeometry[]> = {
    soft: [],
    weave: [],
    metal: [],
    glass: [],
    glow: [],
  };

  /** Adds a part, in one colour unless it already has its own (`glow` colours may pass 1). */
  add(
    stuff: Stuff,
    geo: THREE.BufferGeometry,
    colour?: THREE.ColorRepresentation,
    bright = 1,
  ): this {
    const n = geo.attributes.position.count;
    if (colour !== undefined || !geo.attributes.color) {
      const c = new THREE.Color(colour ?? '#ffffff').multiplyScalar(bright);
      const all = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) all.set([c.r, c.g, c.b], i * 3);
      geo.setAttribute('color', new THREE.BufferAttribute(all, 3));
    }
    if (!geo.attributes.uv)
      geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    if (!geo.index) geo.setIndex(Array.from({ length: n }, (_, i) => i));
    this.parts[stuff].push(geo);
    return this;
  }

  /** Everything of one stuff as a single shape, for leather or cloth that bends (bend.ts). */
  whole(stuff: Stuff): THREE.BufferGeometry {
    const list = this.parts[stuff];
    const one = mergeGeometries(list) as THREE.BufferGeometry;
    for (const g of list) g.dispose();
    this.parts[stuff] = [];
    return one;
  }

  /** Hangs it all on `on`, one mesh for each stuff, and names them. */
  into(on: THREE.Object3D, mats: Record<Stuff, THREE.Material>, name: string) {
    for (const stuff of Object.keys(this.parts) as Stuff[]) {
      const list = this.parts[stuff];
      if (!list.length) continue;
      const mesh = new THREE.Mesh(mergeGeometries(list) as THREE.BufferGeometry, mats[stuff]);
      for (const g of list) g.dispose();
      mesh.userData.part = `${name} ${stuff}`;
      mesh.castShadow = stuff !== 'glow';
      on.add(mesh);
    }
  }
}

/** Moves a geometry: at, turned, sized. */
export function put(
  g: THREE.BufferGeometry,
  at: [number, number, number],
  turn: [number, number, number] = [0, 0, 0],
  size: [number, number, number] | number = 1,
): THREE.BufferGeometry {
  const s =
    typeof size === 'number' ? new THREE.Vector3(size, size, size) : new THREE.Vector3(...size);
  return g.applyMatrix4(
    new THREE.Matrix4().compose(
      new THREE.Vector3(...at),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)),
      s,
    ),
  );
}

/** A patch sewn on a sheet: a piece of it from `u` and `v`, in another cloth, with its stitches. */
export function patch(
  piece: Piece,
  at: (u: number, v: number) => THREE.Vector3,
  [u0, u1]: Point,
  [v0, v1]: Point,
  wear: Wear,
) {
  const mid = at((u0 + u1) / 2, (v0 + v1) / 2);
  const e = 0.01;
  const du = at((u0 + u1) / 2 + e, (v0 + v1) / 2).sub(mid);
  const dv = at((u0 + u1) / 2, (v0 + v1) / 2 + e).sub(mid);
  const out = du.cross(dv).normalize();
  // Away from the body, whichever way the sheet runs.
  if (out.x * mid.x + out.z * mid.z < 0) out.negate();
  const on = (u: number, v: number, off: number) =>
    at(mix(u0, u1, u), mix(v0, v1, v)).addScaledVector(out, off);
  piece.add(
    'weave',
    sheet((u, v) => on(u, v, 0.005), [8, 8], wear),
  );
  const n = 6;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    for (const [from, to] of [
      [on(t, -0.06, 0.007), on(t, 0.08, 0.009)],
      [on(t, 0.92, 0.009), on(t, 1.06, 0.007)],
      [on(-0.06, t, 0.007), on(0.08, t, 0.009)],
      [on(0.92, t, 0.009), on(1.06, t, 0.007)],
    ])
      piece.add(
        'soft',
        new THREE.TubeGeometry(new THREE.LineCurve3(from, to), 1, 0.0022, 4),
        '#d8c39c',
      );
  }
}
