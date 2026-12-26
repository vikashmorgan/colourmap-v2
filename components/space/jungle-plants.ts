/**
 * What grows on the jungle side of Mars (docs/specs/drive-space.md, "The jungle side"; plan:
 * lib/art/jungle.ts). Asked 2026-12-24: "something innovative … surprising, unexpected from normal
 * nature … unexpected vegetation if you want, if you can make it aesthetic". So under a closed roof
 * of leaves stand trees whose crowns are rings, one over the other, flat parasols with plum
 * undersides, fern curls as tall as houses, red-tipped spires, and the skins that make the gas.
 */

import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  BLADDERS,
  LINE_IN,
  LINE_OUT,
  LINES,
  LINES_HALF,
  LINES_N,
  lineGap,
  openGround,
  PEAKS,
  type Peak,
  TREE_KINDS,
  TREES,
  type Tree,
  type TreeKind,
} from '@/lib/art/jungle';
import { dice, jungleLand, LAND_R, MINE, PADS, shoreAt } from '@/lib/art/jungle-land';
import { NOISE } from './hull-skin';
import { inMist, SHADE_LAYER } from './jungle-air';
import { later } from './slices';
import { keepCopy } from './spare';

const TAU = Math.PI * 2;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
type RGB = [number, number, number];

/** Linear colours of the valley's plants: olive and sage, old gold, and a little plum. */
const GREEN = {
  deep: [0.028, 0.052, 0.02] as RGB,
  olive: [0.105, 0.135, 0.036] as RGB,
  sage: [0.17, 0.215, 0.115] as RGB,
  young: [0.205, 0.235, 0.078] as RGB,
  gold: [0.31, 0.2, 0.062] as RGB,
  plum: [0.15, 0.045, 0.05] as RGB,
  red: [0.42, 0.055, 0.03] as RGB,
  bark: [0.13, 0.092, 0.06] as RGB,
};

/** A spray of leaves, painted once: how much leaf there is, and how light. */
function leafPicture(): THREE.DataTexture {
  const n = 128;
  const px = new Uint8Array(n * n * 4);
  const r = dice(9);
  const blades = Array.from({ length: 78 }, (_, i) => {
    const a = r() * TAU;
    const d = (i < 26 ? 0.05 : 0.17) + 0.2 * r();
    return {
      x: 0.5 + Math.cos(a) * d,
      y: 0.5 + Math.sin(a) * d,
      a: a + (r() - 0.5) * 1.1,
      l: 0.085 + 0.045 * r(),
      w: 0.026 + 0.013 * r(),
      s: 0.55 + 0.45 * r(),
    };
  });
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      let [on, light] = [0, 0.5];
      for (const b of blades) {
        const [dx, dy] = [(i + 0.5) / n - b.x, (j + 0.5) / n - b.y];
        const u = (dx * Math.cos(b.a) + dy * Math.sin(b.a)) / b.l;
        const v = (-dx * Math.sin(b.a) + dy * Math.cos(b.a)) / b.w;
        const e = 1 - Math.abs(v) / Math.max(0.01, (1 - u * u) * (1 - 0.35 * u));
        if (Math.abs(u) > 1 || e < 0) continue;
        on = Math.max(on, Math.min(1, e * 6));
        // A paler rib down its middle, and one half in its own shade.
        light = b.s * (v > 0 ? 1 : 0.78) + (Math.abs(v) < 0.1 ? 0.18 : 0);
      }
      px.set([light * 200, 0, 0, on * 255], (j * n + i) * 4);
    }
  const t = new THREE.DataTexture(px, n, n, THREE.RGBAFormat);
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.needsUpdate = true;
  return t;
}

/**
 * Grows one plant, a metre tall, as a single drawing. Each corner knows its colour, what it is
 * (0 wood, 1 the leafy heart of a crown, 2 a card of leaves), how deep in the crown it lies and how
 * far the wind moves it.
 */
class Plant {
  private pos: number[] = [];
  private nor: number[] = [];
  private uv: number[] = [];
  private col: number[] = [];
  private own: number[] = [];
  private index: number[] = [];
  constructor(
    private r: () => number,
    private fine: boolean,
    /** Far off: only what still shows as a shape. */
    private tiny = false,
  ) {}

  get far() {
    return this.tiny;
  }

  private point(p: THREE.Vector3, n: THREE.Vector3, uv: [number, number], c: RGB, o: number[]) {
    this.pos.push(p.x, p.y, p.z);
    this.nor.push(n.x, n.y, n.z);
    this.uv.push(...uv);
    this.col.push(...c);
    this.own.push(...o);
    return this.pos.length / 3 - 1;
  }

  /** A stem through points, each with its thickness. */
  stem(line: [THREE.Vector3, number][], c: RGB, sides = 6, kind = 0, tip = c) {
    if (this.tiny) {
      if (line[0][1] < 0.018) return;
      line = line.filter((_, i) => i % 5 === 0 || i === line.length - 1);
    }
    const n = this.tiny ? 3 : this.fine ? sides : Math.max(3, sides - 3);
    let last: number[] = [];
    line.forEach(([p, w], i) => {
      const to = line[Math.min(i + 1, line.length - 1)][0];
      const from = line[Math.max(i - 1, 0)][0];
      const q = new THREE.Quaternion().setFromUnitVectors(
        V(0, 1, 0),
        to.clone().sub(from).normalize(),
      );
      const u = i / (line.length - 1);
      const col = c.map((v, k) => v + (tip[k] - v) * u) as RGB;
      const row = Array.from({ length: n }, (_, j) => {
        const a = (j / n) * TAU;
        const out = V(Math.cos(a), 0, Math.sin(a)).applyQuaternion(q);
        return this.point(p.clone().addScaledVector(out, w), out, [j / n, u * 6], col, [
          kind,
          0.75,
          p.y * p.y * 0.35,
        ]);
      });
      if (i)
        for (let j = 0; j < n; j++) {
          const k = (j + 1) % n;
          this.index.push(last[j], row[j], last[k], last[k], row[j], row[k]);
        }
      last = row;
    });
  }

  /** A lump of leaves: a dark heart, and cards of leaves standing out all over it. */
  lump(at: THREE.Vector3, size: THREE.Vector3, c: RGB, tip: RGB, cards: number, under = c) {
    const ball = new THREE.IcosahedronGeometry(
      1,
      this.fine && size.x > 0.15 ? 2 : !this.tiny && (this.fine || size.x > 0.3) ? 1 : 0,
    );
    ball.deleteAttribute('normal');
    ball.deleteAttribute('uv');
    const g = mergeVertices(ball);
    const p = g.attributes.position;
    const base = this.pos.length / 3;
    const seed = this.r() * 40;
    const wave = (d: THREE.Vector3) =>
      0.9 +
      0.12 * Math.sin(d.x * 5 + seed) * Math.sin(d.z * 6 + seed * 2) +
      0.07 * Math.sin(d.y * 9 + seed);
    const tone = (d: THREE.Vector3): RGB => {
      const u = d.y * 0.5 + 0.5;
      const low = u < 0.42 ? under : c;
      return low.map((v, k) => v + (tip[k] - v) * Math.max(0, u - 0.35) * 1.3) as RGB;
    };
    for (let i = 0; i < p.count; i++) {
      const d = V(p.getX(i), p.getY(i), p.getZ(i)).normalize();
      const w = wave(d) * 0.88;
      this.point(
        at.clone().add(d.clone().multiply(size).multiplyScalar(w)),
        d.clone().divide(size).normalize(),
        [d.x * 2, d.z * 2],
        tone(d),
        [1, 0.28 + 0.4 * (d.y * 0.5 + 0.5), 0.35],
      );
    }
    for (let i = 0; i < (g.index?.count ?? 0); i++) this.index.push(base + (g.index?.getX(i) ?? 0));
    const n = Math.round(cards * (this.tiny ? 0.14 : this.fine ? 1 : 0.38));
    for (let i = 0; i < n; i++) {
      // Even all over, fewer underneath.
      const y = 1 - 1.55 * ((i + 0.5) / n);
      const a = i * 2.39996 + seed;
      const s = Math.sqrt(1 - y * y);
      const d = V(Math.cos(a) * s, y, Math.sin(a) * s);
      const out = d.clone().divide(size).normalize();
      const wide =
        Math.min(size.x, size.z) *
        (0.5 + 0.22 * this.r()) *
        (this.tiny ? 2.1 : this.fine ? 1 : 1.45);
      this.card(at.clone().add(d.multiply(size).multiplyScalar(0.95)), out, wide, tone(out));
    }
  }

  /** A ring of leaves lying flat at a height: gold and sage above, plum under. */
  garland(y: number, R: number, t: number) {
    const [round, sides] = this.tiny ? [9, 3] : this.fine ? [40, 7] : [14, 4];
    const base = this.pos.length / 3;
    const spot = (a: number, b: number, k: number) => {
      const out = V(Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b));
      const fat = t * k * (0.86 + 0.16 * Math.sin(a * 9 + y * 20) + 0.08 * Math.sin(a * 23));
      const at = V(Math.cos(a) * R, y + 0.012 * Math.sin(a * 2 + y * 9), Math.sin(a) * R);
      return { at: at.add(out.clone().multiply(V(fat, fat * 0.75, fat))), out };
    };
    const tone = (up: number): RGB => {
      const [from, to] = up < -0.1 ? [GREEN.plum, GREEN.plum] : [GREEN.olive, GREEN.gold];
      return from.map((v, k) => v + (to[k] - v) * Math.max(0, up)) as RGB;
    };
    for (let i = 0; i < round; i++)
      for (let j = 0; j < sides; j++) {
        const b = (j / sides) * TAU;
        const { at, out } = spot((i / round) * TAU, b, 0.9);
        this.point(at, out, [0, 0], tone(Math.sin(b)), [1, 0.45 + 0.3 * Math.sin(b), 0.5]);
        const [i2, j2] = [(i + 1) % round, (j + 1) % sides];
        const [p, q] = [base + i * sides, base + i2 * sides];
        this.index.push(p + j, p + j2, q + j, p + j2, q + j2, q + j);
      }
    const n = Math.round((R / t) * (this.tiny ? 1.6 : this.fine ? 17 : 6));
    for (let i = 0; i < n; i++) {
      const b = -0.5 + 3.6 * this.r();
      const { at, out } = spot((i / n) * TAU, b, 1);
      this.card(at, out, t * (this.tiny ? 3.4 : this.fine ? 1.5 : 2.4), tone(Math.sin(b)));
    }
  }

  /** One card of leaves, leaning out from the crown and hanging a little. */
  card(at: THREE.Vector3, out: THREE.Vector3, wide: number, c: RGB, sway = 0.6) {
    const r = this.r;
    const face = out
      .clone()
      .add(V((r() - 0.5) * 1.3, (r() - 0.5) * 0.9 + 0.35, (r() - 0.5) * 1.3))
      .normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), face);
    const turn = new THREE.Quaternion().setFromAxisAngle(face, r() * TAU);
    const [x, y] = [V(1, 0, 0), V(0, 1, 0)].map((v) =>
      v
        .applyQuaternion(q)
        .applyQuaternion(turn)
        .multiplyScalar(wide / 2),
    );
    const lit = c.map((v) => v * (0.85 + 0.45 * r())) as RGB;
    const k = (
      [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ] as const
    ).map(([a, b]) =>
      this.point(
        at.clone().addScaledVector(x, a).addScaledVector(y, b),
        out,
        // Twice over: leaves half the size, twice as many.
        [a + 1, b + 1],
        lit,
        [2, 0.62 + 0.38 * Math.max(0, out.y), sway],
      ),
    );
    this.index.push(k[0], k[1], k[2], k[0], k[2], k[3]);
  }

  done(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('aOwn', new THREE.Float32BufferAttribute(this.own, 3));
    g.setIndex(this.index);
    return g;
  }
}

/** A log-spiral curl, unrolling from a tall stalk. */
function curl(p: Plant, r: () => number, high: number, turn: number, lean: number) {
  const out = V(Math.cos(turn), 0, Math.sin(turn));
  const line: [THREE.Vector3, number][] = [];
  const stalk = 7;
  for (let i = 0; i <= stalk; i++) {
    const u = i / stalk;
    line.push([
      out
        .clone()
        .multiplyScalar(lean * u * u)
        .setY(u * high * 0.72),
      (0.03 - 0.009 * u) * high,
    ]);
  }
  const top = line[stalk][0];
  const R = high * 0.2;
  const mid = top.clone().addScaledVector(out, R).setY(top.y);
  const steps = 30;
  for (let i = 1; i <= steps; i++) {
    const u = i / steps;
    const a = Math.PI - u * TAU * 2.1;
    const d = R * Math.exp(-u * 2.1);
    const q = mid
      .clone()
      .addScaledVector(out, Math.cos(a) * d)
      .add(V(0, Math.sin(a) * d, 0));
    line.push([q, 0.021 * high * (1 - 0.55 * u)]);
    // Leaflets stand off its outer side, small and new toward the heart of the curl.
    if (i < steps * 0.72 && (!p.far || i % 4 === 0))
      for (const s of [-1, 1]) {
        const n = q
          .clone()
          .sub(mid)
          .normalize()
          .add(V(-out.z * s * 0.9, 0, out.x * s * 0.9))
          .normalize();
        p.card(
          q.clone().addScaledVector(n, 0.03 * high),
          n,
          high * 0.13 * (1 - 0.6 * u),
          GREEN.young,
          0.4,
        );
      }
  }
  p.stem(line, GREEN.olive, 7, 0.5, GREEN.gold);
  for (let i = 0; i < 6; i++)
    p.card(
      V((r() - 0.5) * 0.1, 0.06, (r() - 0.5) * 0.1),
      V(r() - 0.5, 0.6, r() - 0.5).normalize(),
      0.24,
      GREEN.olive,
    );
}

/** One tree of each kind, a metre tall. */
export function treeShape(kind: TreeKind, fine = true, tiny = false): THREE.BufferGeometry {
  const r = dice(100 + TREE_KINDS.indexOf(kind) * 37);
  const p = new Plant(r, fine, tiny);
  if (kind === 'crown') {
    p.stem(
      [
        [V(0, 0, 0), 0.045],
        [V(0.02, 0.3, 0.01), 0.028],
        [V(0, 0.62, 0), 0.02],
      ],
      GREEN.bark,
    );
    p.lump(V(0, 0.72, 0), V(0.34, 0.25, 0.34), GREEN.deep, GREEN.sage, 58);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU + 0.4 * r();
      const s = 0.2 + 0.07 * r();
      p.lump(
        V(Math.cos(a) * 0.3, 0.52 + 0.16 * r(), Math.sin(a) * 0.3),
        V(s, s * 0.8, s),
        GREEN.deep,
        GREEN.sage,
        24,
      );
    }
  }
  if (kind === 'halo') {
    // Rings of leaves round a bare mast, each smaller than the one below it.
    p.stem(
      [
        [V(0, 0, 0), 0.034],
        [V(0, 0.45, 0), 0.018],
        [V(0, 1.0, 0), 0.004],
      ],
      GREEN.bark,
      7,
    );
    for (const [y, R, t] of [
      [0.56, 0.36, 0.07],
      [0.76, 0.245, 0.056],
      [0.92, 0.135, 0.042],
    ]) {
      p.garland(y, R, t);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * TAU + y * 5;
        const at = V(Math.cos(a) * R, y, Math.sin(a) * R);
        p.stem(
          [
            [V(0, y - 0.11, 0), 0.008],
            [
              at
                .clone()
                .multiplyScalar(0.5)
                .setY(y - 0.075),
              0.006,
            ],
            [at, 0.005],
          ],
          GREEN.bark,
          4,
        );
      }
    }
  }
  if (kind === 'parasol') {
    // A flat roof on ribs, dark above and plum below, with a smaller one over it.
    p.stem(
      [
        [V(0, 0, 0), 0.036],
        [V(0.02, 0.4, 0), 0.02],
        [V(0, 0.72, 0), 0.022],
      ],
      GREEN.bark,
      7,
    );
    for (const [y, R, n] of [
      [0.86, 0.44, 11],
      [1.0, 0.19, 6],
    ]) {
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU;
        const tip = V(Math.cos(a) * R * 0.86, y - 0.03, Math.sin(a) * R * 0.86);
        p.stem(
          [
            [V(0, y - 0.17, 0), 0.012],
            [
              tip
                .clone()
                .multiplyScalar(0.45)
                .setY(y - 0.075),
              0.008,
            ],
            [tip, 0.004],
          ],
          GREEN.plum,
          4,
        );
        p.lump(
          V(Math.cos(a) * R * 0.74, y, Math.sin(a) * R * 0.74),
          V(R * 0.36, 0.034, R * 0.36),
          GREEN.olive,
          GREEN.young,
          9,
          GREEN.plum,
        );
      }
      p.lump(
        V(0, y + 0.012, 0),
        V(R * 0.62, 0.042, R * 0.62),
        GREEN.olive,
        GREEN.young,
        16,
        GREEN.plum,
      );
    }
  }
  if (kind === 'curl') {
    curl(p, r, 1, 0.3, 0.1);
    curl(p, r, 0.68, 2.5, 0.12);
    if (fine) curl(p, r, 0.45, 4.6, 0.1);
  }
  if (kind === 'spire') {
    // Tuft over tuft winding up a mast, from sage at the foot to red at the tip.
    p.stem(
      [
        [V(0, 0, 0), 0.03],
        [V(0, 1.0, 0), 0.006],
      ],
      GREEN.bark,
    );
    const n = 24;
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1);
      const a = i * 2.39996;
      const R = 0.115 * (1 - u) ** 0.7 + 0.012;
      const k = Math.max(0, u - 0.45) / 0.55;
      const c = GREEN.olive.map((v, j) => v + (GREEN.red[j] - v) * k) as RGB;
      const tip = GREEN.sage.map((v, j) => v + (GREEN.red[j] * 1.5 - v) * k) as RGB;
      p.lump(
        V(Math.cos(a) * R, 0.24 + u * 0.75, Math.sin(a) * R),
        V(0.075, 0.05, 0.075).multiplyScalar(1.1 - 0.62 * u),
        c,
        tip,
        7,
      );
    }
  }
  return p.done();
}

/** The paint of everything with leaves. */
export function leafSkin(): THREE.MeshLambertMaterial {
  const mat = new THREE.MeshLambertMaterial({
    vertexColors: true,
    side: THREE.DoubleSide,
    map: leafPicture(),
    alphaTest: 0.4,
  });
  const skin = inMist(mat, {
    key: 'leaf',
    attributes: 'attribute vec3 aOwn; varying vec3 vOwn; varying vec3 vCrown;',
    vertex: `
      vOwn = aOwn; vCrown = normal;
      #ifdef USE_INSTANCING
        vec2 root = instanceMatrix[3].xz;
        float gust = sin(uAirT * 0.9 - root.x * 0.011 + root.y * 0.008) * 0.6 + sin(uAirT * 2.3 + root.x * 0.6 + position.x * 9.0) * 0.4;
        transformed.xz += aOwn.z * 0.016 * vec2(gust, gust * 0.6);
        transformed.y += aOwn.z * 0.007 * sin(uAirT * 1.7 + position.z * 14.0 + root.y);
      #endif`,
    pars: `varying vec3 vOwn; varying vec3 vCrown; ${NOISE}`,
    colour: `
      float dist = length(vAirP - cameraPosition);
      float big = airNoise(vAirP.xz * 0.013 + 7.0);
      if (vOwn.x > 1.5) diffuseColor.rgb *= 0.55 + 1.15 * leafLight;
      else {
        float leafy = cNoise(vAirP * 0.55) * 0.55 + cNoise(vAirP * 1.6) * 0.45;
        diffuseColor.rgb *= mix(0.72 + 0.5 * cNoise(vAirP * vec3(1.6, 0.25, 1.6)), 0.32 + 1.05 * leafy, step(0.75, vOwn.x));
      }
      diffuseColor.rgb *= vOwn.y * (0.78 + 0.5 * big);`,
    emissive: `
      // Every leaf is lit as part of its crown, whichever way it lies.
      normal = normalize((viewMatrix * vec4(vWorldN, 0.0)).xyz);`,
    light: `
      float through = pow(max(dot(normalize(vAirP - cameraPosition), uSun), 0.0), 2.0) * step(0.75, vOwn.x);
      reflectedLight.directDiffuse += diffuseColor.rgb * vec3(1.35, 1.15, 0.45) * (0.10 + 1.1 * through);`,
    rim: 0.12,
  });
  const paint = skin.onBeforeCompile;
  skin.onBeforeCompile = (s, r) => {
    paint(s, r);
    s.uniforms.uAirT = s.uniforms.uAirT ?? { value: 0 };
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uAirT; varying vec3 vWorldN;')
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        vec3 crownN = normal;
        #ifdef USE_INSTANCING
          crownN = mat3(instanceMatrix) * crownN;
        #endif
        vWorldN = normalize(mat3(modelMatrix) * crownN);`,
      );
    // The picture only cuts the cards; its red is how light each leaf is.
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 vWorldN; float leafLight = 0.5;',
      )
      .replace(
        '#include <map_fragment>',
        `vec4 spray = texture2D(map, vMapUv);
        leafLight = spray.r;
        if (vOwn.x > 1.5) diffuseColor.a = spray.a * (1.0 + 0.0012 * length(vAirP - cameraPosition));`,
      );
  };
  skin.customProgramCacheKey = () => 'jungle-leaf';
  return skin;
}

let skinOnce: THREE.MeshLambertMaterial | null = null;
/** Everything with leaves shares one paint. */
export const leaves = () => (skinOnce ??= leafSkin());
let shapes: THREE.BufferGeometry[][] | null = null;

/** How wide a square of the forest is, and how near it must be for its trees to be drawn whole. */
const PLOT = 520;
const WHOLE = 430;

/** Trees, square by square: whole ones near you, plainer ones beyond. */
/** A tree from a long way off: one rough lump of its crown, in its own colours and proportions. */
export function bareShape(kind: TreeKind): THREE.BufferGeometry {
  const full = treeShape(kind, false, true);
  const [p, c, own] = [full.attributes.position, full.attributes.color, full.attributes.aOwn];
  const box = new THREE.Box3();
  const [at, tint, seen] = [V(0, 0, 0), [0, 0, 0], { n: 0 }];
  for (let i = 0; i < p.count; i++) {
    at.fromBufferAttribute(p, i);
    // Only the crown: the leaves and what is up among them.
    if (own.getX(i) < 0.8 || at.y < 0.25) continue;
    box.expandByPoint(at);
    [c.getX(i), c.getY(i), c.getZ(i)].forEach((v, k) => {
      tint[k] += v;
    });
    seen.n++;
  }
  const mean = tint.map((v) => v / Math.max(1, seen.n)) as RGB;
  const one = new Plant(dice(7), false, true);
  one.lump(
    box.getCenter(V(0, 0, 0)),
    box.getSize(V(0, 0, 0)).multiplyScalar(0.42),
    mean.map((v) => v * 0.7) as RGB,
    mean.map((v) => v * 1.25) as RGB,
    64,
  );
  return one.done();
}

export function grove(trees: Tree[], light: boolean, whole = WHOLE): THREE.Group {
  const skin = leaves();
  const g = new THREE.Group();
  const lots = new Map<string, Tree[]>();
  for (const t of trees) {
    const key = `${Math.floor(t.x / PLOT)} ${Math.floor(t.z / PLOT)}`;
    const lot = lots.get(key);
    if (lot) lot.push(t);
    else lots.set(key, [t]);
  }
  // Kept from one visit to the next, so with their copies.
  shapes ??= TREE_KINDS.map((k) =>
    [treeShape(k, true), treeShape(k, false), treeShape(k, false, true), bareShape(k)].map(
      keepCopy,
    ),
  );
  const cut = shapes;
  const o = new THREE.Object3D();
  const c = new THREE.Color();
  const plant = (lot: Tree[], shape: THREE.BufferGeometry) => {
    const m = new THREE.InstancedMesh(shape, skin, lot.length);
    lot.forEach((t, i) => {
      o.position.set(t.x, t.y, t.z);
      o.rotation.set(0, t.turn, 0);
      o.scale.setScalar(t.h);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      // From cool old green to dry gold, and here and there one gone to rust.
      const rust = t.kind === 'crown' && (t.turn * 97) % 1 > 0.955;
      if (rust) c.setRGB(3.4, 1.05, 0.62);
      else c.setRGB(0.74 + 0.72 * t.tint, 0.92 + 0.3 * t.tint, 0.95 - 0.1 * t.tint);
      m.setColorAt(i, c);
    });
    m.computeBoundingSphere();
    return m;
  };
  for (const [key, lot] of lots) {
    const [i, j] = key.split(' ').map(Number);
    const plot = new THREE.LOD();
    plot.position.set((i + 0.5) * PLOT, 60, (j + 0.5) * PLOT);
    const inside = lot.map((t) => ({
      ...t,
      x: t.x - plot.position.x,
      y: t.y - plot.position.y,
      z: t.z - plot.position.z,
    }));
    // Whole, plain, and only a shape; a phone never draws them whole.
    const near = whole + PLOT * 0.3;
    for (const [level, from] of light
      ? [
          [1, 0],
          [2, near * 0.6],
          [3, near + 60],
        ]
      : [
          [0, 0],
          [1, near],
          [2, near + 140],
          [3, near + 620],
        ]) {
      const all = new THREE.Group();
      TREE_KINDS.forEach((kind, k) => {
        const mine = inside.filter((t) => t.kind === kind);
        if (mine.length) all.add(plant(mine, cut[k][level]));
      });
      // The plain ones throw the shade.
      if (level === 1) for (const m of all.children) m.layers.enable(SHADE_LAYER);
      plot.addLevel(all, from, 0.05);
    }
    plot.userData.trees = lot.length;
    g.add(plot);
  }
  return g;
}

/* ── The needles of stone ─────────────────────────────────── */

/** How far a needle's side stands from its middle, part way up (0..1), at an angle round it. */
function peakSide(p: Peak, u: number, a: number): number {
  const s = p.seed;
  const flute = 0.09 * Math.sin(a * 5 + s) + 0.06 * Math.sin(a * 11 + s * 2 + u * 3);
  const ledge = 0.07 * Math.sin(u * 19 + s + Math.sin(a * 2 + s)) + 0.05 * Math.sin(u * 41 + a * 3);
  const waist = 1 - 0.34 * u + 0.24 * Math.max(0, 0.16 - u) * 6 * (1 - u);
  const cap = Math.sqrt(Math.max(0, 1 - Math.max(0, (u - 0.86) / 0.14) ** 2));
  return p.r * waist * (1 + flute + ledge) * cap;
}

function peakTrees(): Tree[] {
  const r = dice(404);
  return PEAKS.flatMap((p) => {
    const y0 = jungleLand(p.x, p.z);
    return Array.from({ length: 34 }, (_, i) => {
      const a = r() * TAU;
      const top = i < 19;
      const u = top ? 0.9 + 0.09 * r() : 0.12 + 0.72 * r();
      const d = peakSide(p, u, a) * (top ? 0.9 * Math.sqrt(r()) : 0.96);
      return {
        kind: 'crown' as const,
        x: p.x + Math.cos(a) * d,
        y: y0 + u * p.h - (top ? 3 : 7),
        z: p.z + Math.sin(a) * d,
        h: top ? 24 + 14 * r() : 13 + 10 * r(),
        turn: r() * TAU,
        tint: r() * 0.7,
      };
    });
  });
}

/** Old stone with green on every ledge: the needles' and every wall's. */
export const WET_GLSL = `
  // How much green grows on a face: on ledges, in runs down from them, and in the damp near the ground.
  float grownOn(vec3 p, vec3 up, float high){
    float n = cFbm(p * 0.075); float f = cFbm(p * 0.38 + 5.0);
    float lie = smoothstep(0.5, 0.92, up.y + 0.42 * (f - 0.5));
    float run = smoothstep(0.52, 0.74, cNoise(vec3(p.x * 0.16, p.y * 0.012, p.z * 0.16)) * 0.62 + n * 0.45);
    float damp = smoothstep(26.0, 0.0, high + 22.0 * (n - 0.5));
    return clamp(max(max(lie * 0.95, run * 0.62), damp * 0.7) * smoothstep(0.28, 0.5, f * 0.6 + n * 0.5), 0.0, 1.0);
  }
  vec3 mossOf(vec3 p){ float f = cFbm(p * 0.6 + 9.0); return mix(vec3(0.045, 0.062, 0.018), vec3(0.20, 0.205, 0.062), smoothstep(0.25, 0.75, f)); }`;

/** The valley's living rock: bed on bed, weeping dark, green on every ledge. */
export function rockSkin(key = 'needle', more = ''): THREE.MeshLambertMaterial {
  return inMist(new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide }), {
    key,
    pars: `float gHigh; ${NOISE}${WET_GLSL}`,
    colour: `
      vec3 up = normalize(cross(dFdx(vAirP), dFdy(vAirP))); up *= sign(dot(up, cameraPosition - vAirP));
      float wide = cFbm(vAirP * 0.02); float fine = cFbm(vAirP * 0.17 + 3.0);
      float bed = airNoise(vec2(vAirP.y * 0.09 + wide * 5.0, 2.0)) * 0.6 + airNoise(vec2(vAirP.y * 0.31 + wide * 6.0, 7.0)) * 0.4;
      float weep = smoothstep(0.5, 0.75, cNoise(vec3(vAirP.x * 0.11, vAirP.y * 0.008, vAirP.z * 0.11)));
      vec3 stone = mix(vec3(0.155, 0.118, 0.082), vec3(0.40, 0.315, 0.215), smoothstep(0.3, 0.7, bed));
      stone = mix(stone, vec3(0.30, 0.135, 0.07), 0.55 * smoothstep(0.5, 0.72, wide));
      stone *= (0.55 + 0.9 * fine) * (1.0 - 0.45 * weep);
      float green = grownOn(vAirP, up, 90.0);
      diffuseColor.rgb = mix(stone, mossOf(vAirP * 0.4), green);
      gHigh = fine * 2.6 + bed * 1.4 + green * 1.2;`,
    emissive: `normal = bumped(normal, -vViewPosition, gHigh); ${more}`,
    rim: 0.35,
  });
}

function needles(light: boolean): THREE.Mesh {
  const [pos, index]: number[][] = [[], []];
  const [rows, round] = light ? [34, 26] : [52, 44];
  for (const p of PEAKS) {
    const base = pos.length / 3;
    const y0 = jungleLand(p.x, p.z);
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i < round; i++) {
        const u = j / rows;
        const a = (i / round) * TAU;
        const d = peakSide(p, u, a);
        pos.push(p.x + Math.cos(a) * d, y0 - 45 + u * (p.h + 45), p.z + Math.sin(a) * d);
        if (j < rows) {
          const [k, n] = [base + j * round, (i + 1) % round];
          index.push(k + i, k + i + round, k + n, k + n, k + i + round, k + n + round);
        }
      }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  const mat = rockSkin();
  const m = new THREE.Mesh(g, mat);
  m.layers.enable(SHADE_LAYER);
  m.userData.needles = PEAKS.length;
  return m;
}

/* ── The ground ───────────────────────────────────────────── */

function floor(light: boolean): THREE.Mesh {
  const [pos, own, index]: number[][] = [[], [], []];
  const rings: number[] = [0];
  const step = light ? 14 : 9;
  // Fine in the valley, broad out in the hills.
  while (rings[rings.length - 1] < LAND_R) {
    const d = rings[rings.length - 1];
    rings.push(d + step + Math.max(0, d - 1400) * 0.045);
  }
  const round = light ? 240 : 420;
  rings.forEach((d, j) => {
    for (let i = 0; i < round; i++) {
      const a = (i / round) * TAU;
      const [x, z] = [Math.cos(a) * d, Math.sin(a) * d];
      const s = shoreAt(x, z);
      const p = 0;
      const pad = Math.min(...PADS.map((q) => Math.hypot(q.x - x, q.z - z) / q.r));
      // Far off the trees are only painted, so the ground there stands as high as their crowns.
      const lift =
        THREE.MathUtils.smoothstep(d, 1500, 2300) * 26 * Math.min(1, Math.max(0, s / 90));
      pos.push(x, jungleLand(x, z) + lift, z);
      own.push(s, p, pad);
      if (j && Math.hypot(x - MINE.x, z - MINE.z) > MINE.r + 6) {
        const [k, n] = [j * round, (i + 1) % round];
        index.push(k + i, k + i - round, k + n, k + n, k + i - round, k + n - round);
      }
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aOwn', new THREE.Float32BufferAttribute(own, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  const lines = new THREE.DataTexture(
    LINES,
    LINES_N,
    LINES_N,
    THREE.RedFormat,
    THREE.UnsignedByteType,
  );
  lines.magFilter = THREE.LinearFilter;
  lines.minFilter = THREE.LinearMipmapLinearFilter;
  lines.generateMipmaps = true;
  lines.anisotropy = 8;
  lines.needsUpdate = true;
  const mat = inMist(new THREE.MeshLambertMaterial({ color: 0xffffff }), {
    key: 'floor',
    uniforms: { uLines: { value: lines } },
    attributes: 'attribute vec3 aOwn; varying vec3 vOwn;',
    vertex: 'vOwn = aOwn;',
    pars: `varying vec3 vOwn; float gHigh; float gThread; uniform sampler2D uLines; ${NOISE}
      // How far a spot is from the edge of the nearest line cut in the ground (under 0: in it).
      float lineAt(vec2 q){ return texture2D(uLines, q / ${(LINES_HALF * 2).toFixed(1)} + 0.5).r * ${(LINE_IN + LINE_OUT).toFixed(1)} - ${LINE_IN.toFixed(1)}; }`,
    colour: `
      vec2 q = vAirP.xz; float dist = length(vAirP - cameraPosition); float away = length(q);
      float broad = airNoise(q * 0.021); float mid = airNoise(q * 0.09 + 4.0); float fine = airNoise(q * 0.5) * 0.6 + airNoise(q * 1.7) * 0.4;
      fine = mix(0.5, fine, smoothstep(500.0, 60.0, dist));
      // Leaf litter and moss under the trees.
      vec3 litter = mix(vec3(0.070, 0.050, 0.026), vec3(0.17, 0.115, 0.055), fine);
      vec3 grass = mix(vec3(0.058, 0.080, 0.022), vec3(0.215, 0.215, 0.070), fine * 0.6 + mid * 0.5);
      vec3 c = mix(litter, grass, smoothstep(0.32, 0.62, broad * 0.6 + mid * 0.5));
      // Trodden stone where the ways run: old slabs with green between them.
      vec2 cell = q / 5.2 + 0.35 * vec2(airNoise(q * 0.08), airNoise(q * 0.08 + 9.0)); vec2 ci = floor(cell); float a = 9.0; float b = 9.0; float id = 0.0;
      for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) { vec2 o = ci + vec2(float(i), float(j));
        float d = distance(cell, o + 0.15 + 0.7 * vec2(airHash(o), airHash(o + 3.7))); if (d < a) { b = a; a = d; id = airHash(o + 9.0); } else b = min(b, d); }
      float slab = smoothstep(0.05, 0.16, b - a);
      vec3 stone = mix(vec3(0.25, 0.195, 0.13), vec3(0.42, 0.34, 0.235), id) * (0.7 + 0.5 * fine);
      float line = lineAt(q); float cutIn = smoothstep(1.6, -0.6, line + 1.4 * (fine - 0.5));
      float way = max(cutIn, smoothstep(0.92, 0.82, vOwn.z + 0.16 * (mid - 0.5)));
            c = mix(c, mix(grass * 0.8, stone, slab), way * (0.55 + 0.45 * smoothstep(0.3, 0.6, broad + 0.3 * id)));
      // The shore: red mud, then a rust line where the lake has stood, stained into the green.
      float s = vOwn.x + 9.0 * (mid - 0.5) + 3.0 * (fine - 0.5);
      vec3 mud = mix(vec3(0.115, 0.022, 0.014), vec3(0.27, 0.105, 0.055), smoothstep(2.0, 14.0, s) * (0.6 + 0.6 * fine));
      c = mix(mud, c, smoothstep(9.0, 26.0, s));
      gHigh = fine * 0.35 + way * slab * 0.5;
      // Every line is cut deep and edged with pale stones; the red light runs down the wide ones.
      float kerb = smoothstep(1.2, 0.2, abs(line - 1.0)) ; gHigh -= 2.6 * cutIn; gHigh += 1.1 * kerb;
      // Out in the hills, the roof of the forest: crown by crown.
      float roof = smoothstep(1500.0, 2250.0, away) * smoothstep(30.0, 110.0, vOwn.x);
      if (roof > 0.0) {
        vec2 k = q / 27.0; vec2 ki = floor(k); float m1 = 9.0; float kid = 0.0;
        for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) { vec2 o = ki + vec2(float(i), float(j));
          float d = distance(k, o + 0.1 + 0.8 * vec2(airHash(o), airHash(o + 5.1))) * (0.85 + 0.4 * airHash(o + 2.0)); if (d < m1) { m1 = d; kid = airHash(o + 1.0); } }
        float dome = 1.0 - smoothstep(0.0, 0.8, m1);
        vec3 crown = mix(vec3(0.030, 0.050, 0.020), mix(vec3(0.15, 0.185, 0.085), vec3(0.24, 0.22, 0.075), kid), dome * (0.65 + 0.6 * airNoise(q * 0.16)));
        if (kid > 0.965) crown *= vec3(2.6, 0.95, 0.6);
        c = mix(c, crown * (0.75 + 0.5 * broad), roof * smoothstep(1.0, 9.0, line + 5.0 * (dome - 0.4)));
        gHigh = mix(gHigh, dome * 17.0 + 3.0 * airNoise(q * 0.13), roof);
      }
      vec3 pale = mix(vec3(0.52, 0.42, 0.28), vec3(0.72, 0.60, 0.42), fine);
      c = mix(c, pale, max(cutIn * 0.75, kerb * 0.95)); gThread = smoothstep(-6.0, -7.4, line);
      diffuseColor.rgb = c * (1.0 - 0.6 * gThread);`,
    emissive: `normal = bumped(normal, -vViewPosition, gHigh);
      { float u = fract(uAirT * 0.16 - length(vAirP.xz) / 437.0); float beat = exp(-u * 4.0) + smoothstep(0.94, 1.0, u);
        totalEmissiveRadiance += vec3(0.95, 0.13, 0.03) * gThread * (0.30 + 1.5 * beat); }`,
    rim: 0,
  });
  const m = new THREE.Mesh(g, mat);
  m.layers.enable(SHADE_LAYER);
  m.userData.floor = true;
  return m;
}

/* ── Low growth ───────────────────────────────────────────── */

/** Broad ribbed leaves in a rosette, arching out and down. */
function rosette(seed: number, tip: RGB): THREE.BufferGeometry {
  const r = dice(seed);
  const [pos, nor, col, own, uv, index]: number[][] = [[], [], [], [], [], []];
  for (let k = 0; k < 9; k++) {
    const a = k * 2.39996 + r() * 0.4;
    const out = V(Math.cos(a), 0, Math.sin(a));
    const side = V(-out.z, 0, out.x);
    const long = 0.75 + 0.4 * r();
    const rise = 0.95 + 0.35 * r();
    const n = 6;
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      const mid = out
        .clone()
        .multiplyScalar(long * u)
        .setY(rise * (u * 1.5 - 1.35 * u * u));
      const w = 0.24 * Math.sin(Math.PI * Math.min(1, 0.06 + u * 0.94)) ** 0.75;
      for (const s of [-1, 0, 1]) {
        const p = mid
          .clone()
          .addScaledVector(side, s * w)
          .add(V(0, Math.abs(s) * w * 0.35, 0));
        pos.push(p.x, p.y, p.z);
        const up = V(0, 1, 0)
          .addScaledVector(side, -s * 0.35)
          .addScaledVector(out, 0.5 * u)
          .normalize();
        nor.push(up.x, up.y, up.z);
        const c = GREEN.olive.map((v, j) => v + (tip[j] - v) * (0.25 * Math.abs(s) + 0.75 * u * u));
        col.push(...c.map((v) => v * (s ? 1 : 1.35)));
        own.push(0.9, 0.55 + 0.45 * u, 1.6 * u);
        uv.push(0, 0);
        if (i < n && s < 1) {
          const b = pos.length / 3 - 1;
          index.push(b, b + 1, b + 3, b + 1, b + 4, b + 3);
        }
      }
    }
  }
  const g = new THREE.BufferGeometry();
  for (const [name, v, size] of [
    ['position', pos, 3],
    ['normal', nor, 3],
    ['color', col, 3],
    ['aOwn', own, 3],
    ['uv', uv, 2],
  ] as const)
    g.setAttribute(name, new THREE.Float32BufferAttribute(v, size));
  g.setIndex(index);
  return g;
}

function undergrowth(skin: THREE.Material, light: boolean): THREE.Group {
  const g = new THREE.Group();
  const r = dice(61);
  const o = new THREE.Object3D();
  [
    { tip: GREEN.young, n: 2100 },
    { tip: GREEN.red, n: 760 },
  ].forEach(({ tip, n }, k) => {
    // Plot by plot, so what lies behind you is not drawn.
    const plots = new Map<string, THREE.Matrix4[]>();
    for (let i = 0, tries = 0; i < n && tries < n * 60; tries++) {
      const a = r() * TAU;
      const d = 260 + 900 * r();
      const [x, z] = [Math.cos(a) * d, Math.sin(a) * d];
      const s = shoreAt(x, z);
      const p = lineGap(x, z);
      // Along the red shore, and down both sides of the ways.
      if (s < 7 || p < 2 || (s > 60 && p > 14) || !openGround(x, z, -6)) continue;
      const size = 3.2 + 6.5 * r() ** 2;
      o.position.set(x, jungleLand(x, z) - 0.3, z);
      o.rotation.set(0, r() * TAU, 0);
      o.scale.set(size, size * (0.8 + 0.5 * r()), size);
      o.updateMatrix();
      const key = `${Math.floor(x / 420)} ${Math.floor(z / 420)}`;
      if (!plots.has(key)) plots.set(key, []);
      plots.get(key)?.push(o.matrix.clone());
      i++;
    }
    const shape = rosette(7 + k, tip);
    for (const lot of plots.values()) {
      const m = new THREE.InstancedMesh(shape, skin, lot.length);
      lot.forEach((at, i) => {
        m.setMatrixAt(i, at);
        const v = 0.8 + 0.6 * r();
        m.setColorAt(i, new THREE.Color(v, v, v));
      });
      m.computeBoundingSphere();
      m.userData.rosettes = lot.length;
      const plot = new THREE.LOD();
      const c = m.boundingSphere?.center ?? V(0, 0, 0);
      plot.position.copy(c);
      m.position.copy(c).negate();
      plot.addLevel(m, 0).addLevel(new THREE.Object3D(), light ? 260 : 620);
      g.add(plot);
    }
  });
  return g;
}

/* ── The gas plants ───────────────────────────────────────── */

/** Great thin skins, ribbed like lanterns, that fill with gas, glow, and let it go. */
function bladders(): THREE.Group {
  const g = new THREE.Group();
  const pts = Array.from({ length: 19 }, (_, i) => {
    const u = i / 18;
    return new THREE.Vector2(
      Math.max(0.001, Math.sin(Math.PI * u ** 0.82) ** 0.8) * 0.98,
      (u * 2 - 1) * 1.12,
    );
  });
  const skin = inMist(new THREE.MeshLambertMaterial({ color: 0xffffff }), {
    key: 'bladder',
    attributes:
      'attribute float aBeat; varying vec3 vBall; varying float vFull; uniform float uAirT;',
    vertex: `
      vBall = position; vFull = 0.5 + 0.5 * sin(uAirT * 0.55 + aBeat * 6.283);
      float rib = abs(sin(atan(position.z, position.x) * 7.0));
      transformed.xz *= (0.84 + 0.18 * vFull) * (0.92 + 0.09 * sqrt(rib));
      transformed.y *= 1.0 + 0.04 * vFull;`,
    pars: `varying vec3 vBall; varying float vFull; ${NOISE}`,
    colour: `
      float a = atan(vBall.z, vBall.x); float rib = abs(sin(a * 7.0)); float seam = smoothstep(0.22, 0.0, rib);
      float vein = smoothstep(0.045, 0.0, abs(cFbm(vec3(a * 3.0, vBall.y * 3.4, 1.0)) - 0.5));
      float u = vBall.y / 1.12 * 0.5 + 0.5;
      vec3 c = mix(vec3(0.34, 0.27, 0.095), vec3(0.30, 0.33, 0.17), smoothstep(0.2, 0.8, u));
      c = mix(c, vec3(0.26, 0.055, 0.035), 0.75 * smoothstep(0.32, 0.02, u) + 0.6 * vein);
      diffuseColor.rgb = mix(c, vec3(0.085, 0.075, 0.03), seam * 0.8);`,
    emissive: `
      float mid = pow(clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0), 1.6);
      totalEmissiveRadiance += mix(vec3(0.42, 0.24, 0.05), vec3(0.42, 0.40, 0.14), u) * (0.12 + 0.75 * vFull) * mid * (1.0 - 0.7 * seam) * (1.0 - 0.5 * vein);`,
    rim: 1,
  });
  const n = BLADDERS.length;
  const ball = new THREE.LatheGeometry(pts, 42);
  ball.setAttribute(
    'aBeat',
    new THREE.InstancedBufferAttribute(new Float32Array(BLADDERS.map((b) => b.beat)), 1),
  );
  const balls = new THREE.InstancedMesh(ball, skin, n);
  // Its stalk, and the three roots it is held up by.
  const r = dice(8);
  const p = new Plant(r, true);
  p.stem(
    [
      [V(0, 0, 0), 0.05],
      [V(0.05, 0.4, 0.02), 0.025],
      [V(0, 1, 0), 0.04],
    ],
    GREEN.plum,
    7,
  );
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + 0.5;
    p.stem(
      [
        [V(Math.cos(a) * 0.32, -0.03, Math.sin(a) * 0.32), 0.012],
        [V(Math.cos(a) * 0.12, 0.2, Math.sin(a) * 0.12), 0.016],
        [V(0.04, 0.4, 0.02), 0.012],
      ],
      GREEN.plum,
      5,
    );
  }
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4;
    p.card(
      V(Math.cos(a) * 0.1, 0.9, Math.sin(a) * 0.1),
      V(Math.cos(a), 0.2, Math.sin(a)).normalize(),
      0.42,
      GREEN.olive,
    );
  }
  const stalks = new THREE.InstancedMesh(p.done(), leaves(), n);
  const o = new THREE.Object3D();
  BLADDERS.forEach((b, i) => {
    const y = jungleLand(b.x, b.z);
    o.rotation.set(0, b.beat * 6, 0);
    o.position.set(b.x, y + b.h, b.z);
    o.scale.setScalar(b.r);
    o.updateMatrix();
    balls.setMatrixAt(i, o.matrix);
    const stem = b.h - b.r * 0.95;
    o.position.y = y;
    o.scale.set(Math.max(stem, b.r), stem, Math.max(stem, b.r));
    o.updateMatrix();
    stalks.setMatrixAt(i, o.matrix);
    stalks.setColorAt(i, new THREE.Color(1, 1, 1));
  });
  for (const m of [balls, stalks]) {
    m.layers.enable(SHADE_LAYER);
    m.computeBoundingSphere();
    g.add(m);
  }
  balls.userData.bladders = n;
  return g;
}

/** Everything that grows, and the land it grows on. */
export function junglePlants(light = false): THREE.Group {
  const g = new THREE.Group();
  for (const make of [
    () => floor(light),
    () => needles(light),
    () => grove([...TREES, ...peakTrees()], light),
    () => undergrowth(leaves(), light),
    bladders,
  ])
    later(() => g.add(make()));
  return g;
}

/** Where a vine hangs: from here, this far down. */
export interface Vine {
  at: [number, number, number];
  long: number;
}
/** Curtains of vines: a few strands each, thinning as they fall. */
export function vines(list: Vine[]): THREE.InstancedMesh {
  const p = new Plant(dice(47), false);
  const r = dice(48);
  for (let k = 0; k < 5; k++) {
    const [x, z] = [(r() - 0.5) * 0.22, (r() - 0.5) * 0.22];
    const l = 0.55 + 0.45 * r();
    p.stem(
      [
        [V(x, 0.03, z), 0.007],
        [V(x * 1.3, -l * 0.5, z * 1.2), 0.005],
        [V(x * 1.2, -l, z * 1.4), 0.002],
      ],
      GREEN.bark,
      4,
    );
    for (let i = 0; i < 9; i++) {
      const u = (i + r()) / 9;
      p.card(
        V(x * (1 + 0.3 * u), -l * u, z * (1 + 0.3 * u)),
        V(r() - 0.5, 0.25, r() - 0.5).normalize(),
        0.17 * (1 - 0.6 * u),
        i % 4 ? GREEN.olive : GREEN.young,
        2.5 * u,
      );
    }
  }
  const m = new THREE.InstancedMesh(p.done(), leaves(), list.length);
  const o = new THREE.Object3D();
  list.forEach((v, i) => {
    o.position.set(...v.at);
    o.rotation.set(0, i * 2.4, 0);
    o.scale.set(24 + v.long * 0.3, v.long, 24 + v.long * 0.3);
    o.updateMatrix();
    m.setMatrixAt(i, o.matrix);
    m.setColorAt(i, new THREE.Color(0.8 + (i % 5) * 0.1, 0.95, 0.9));
  });
  m.computeBoundingSphere();
  m.userData.vines = list.length;
  return m;
}
