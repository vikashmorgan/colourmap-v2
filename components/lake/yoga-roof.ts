/**
 * The roof Jack does his yoga on (docs/specs/drive-jack-yoga.md): worn tiles, a rail over the water,
 * mats with a lotus on them, plants in tubs, his juice on a cart and his money on its crates.
 */

import * as THREE from 'three';
import { palmShape } from '@/components/space/oasis';
import { CART, CASH, MATS, PALMS, PLANTS, ROOF, YOGI } from '@/lib/art/jack-yoga';
import { bend, hoop, Kit, place, ringOf, STUFF, type Stuff, TAU, tube, V } from './kit';
import { PLAIN } from './water';
import { juiceBottle } from './yoga-coach';

const Y = ROOF.y;
const stuff = (colour: string, rough = 0.85, wood = -1): Stuff => ({
  colour,
  metal: 0,
  rough,
  wood,
});
const STONE = stuff('#8d7458', 0.9, 0);
const TIMBER = stuff('#6b4526', 0.7, 1);
const CLAY = stuff('#8a4a2a', 0.85, 0);
const EARTH = stuff('#2a1a10', 1, 0);
const GOLD_LINE = stuff('#a8843c', 0.7);

/** The same numbers every time. */
function lots(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

/** Square tiles, each its own shade, with dirt in the joints. */
export function tiles(fine: boolean): THREE.Mesh {
  const mat = new THREE.MeshStandardMaterial({ color: '#b08a62', roughness: 0.9, metalness: 0 });
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vIn;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvIn = position;');
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nvarying vec3 vIn; float tRough; float tHigh; ${PLAIN}
        ${'vec3 bumpedT(vec3 n, vec3 p, float h){ vec3 dx = dFdx(p); vec3 dy = dFdy(p); vec3 r1 = cross(dy, n); vec3 r2 = cross(n, dx); float det = dot(dx, r1); vec3 g = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2); return normalize(abs(det) * n - g); }'}`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        {
          vec2 q = mat2(0.94, -0.34, 0.34, 0.94) * vIn.xz / 1.12; vec2 c = floor(q); vec2 f = abs(fract(q) - 0.5); float px = length(fwidth(q));
          float own = cHash(vec3(c, 5.0)); float broad = cFbm(vIn * 0.5); float grit = cFbm(vIn * 9.0); float fine = cFbm(vIn * 34.0);
          float edge = max(f.x, f.y) + (grit - 0.5) * 0.03; float joint = smoothstep(0.468 - px, 0.482 + px, edge);
          vec3 t = diffuseColor.rgb * (0.68 + 0.42 * own) * (0.72 + 0.55 * broad) * (0.72 + 0.56 * grit); t = mix(t, t * vec3(1.12, 0.92, 0.78), step(0.6, cHash(vec3(c, 9.0))));
          t = mix(t, t * 0.55, smoothstep(0.40, 0.48, edge) * 0.6); diffuseColor.rgb = mix(t, vec3(0.115, 0.075, 0.045), joint * 0.85);
          tRough = 0.62 + 0.3 * grit + 0.1 * joint; tHigh = (-joint * 0.02 + grit * 0.012 + fine * 0.004);
        }`,
      )
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = tRough;')
      .replace(
        '#include <normal_fragment_maps>',
        fine
          ? '#include <normal_fragment_maps>\nnormal = bumpedT(normal, -vViewPosition, tHigh);'
          : '#include <normal_fragment_maps>',
      );
  };
  mat.customProgramCacheKey = () => `roof-tiles-${fine}`;
  const m = new THREE.Mesh(new THREE.CircleGeometry(ROOF.r, 96).rotateX(-Math.PI / 2), mat);
  m.position.y = Y;
  m.receiveShadow = true;
  m.name = 'tiles';
  return m;
}

/** What holds the roof up over the lake, and the rail round it. */
function frame(k: Kit) {
  const { r, rail } = ROOF;
  k.add(tube(r + 0.45, r + 0.45, 0.7, 96), STONE, place(0, Y - 0.38, 0));
  k.add(hoop(r + 0.46, 0.13, 96), STUFF.brass, place(0, Y - 0.12, 0));
  k.add(hoop(r + 0.46, 0.16, 96), STUFF.brass, place(0, Y - 0.72, 0));
  k.add(tube(r - 0.9, r - 0.9, Y - 1.6, 64), TIMBER, place(0, Y / 2 + 0.6, 0));
  k.many(tube(0.2, 0.24, Y - 1.6, 12), STUFF.brass, ringOf(24, r - 0.2, Y / 2 + 0.6));
  k.add(tube(r + 3, r + 3, 0.5, 96), STUFF.wood, place(0, 1.75, 0));
  k.add(hoop(r + 3, 0.12, 96), STUFF.brass, place(0, 1.95, 0));
  k.many(tube(0.34, 0.42, 6, 10), STUFF.post, ringOf(18, r + 1.6, -1.4));
  // A low wall with a coping, and a timber rail on posts.
  const n = 48;
  const wide = (TAU * r) / n;
  k.many(new THREE.BoxGeometry(wide * 1.02, 0.42, 0.42), STONE, ringOf(n, r, Y + 0.2));
  k.many(new THREE.BoxGeometry(wide * 0.985, 0.11, 0.58), CLAY, ringOf(n, r, Y + 0.46, 0.5));
  k.many(
    new THREE.BoxGeometry(0.24, rail, 0.24),
    TIMBER,
    ringOf(n / 3, r, Y + 0.45 + rail / 2 - 0.2),
  );
  k.many(new THREE.BoxGeometry(0.34, 0.1, 0.34), TIMBER, ringOf(n / 3, r, Y + rail + 0.31));
  k.many(new THREE.BoxGeometry(wide * 1.02, 0.14, 0.2), TIMBER, ringOf(n, r, Y + rail + 0.18));
  k.many(
    new THREE.BoxGeometry(wide * 1.02, 0.09, 0.1),
    TIMBER,
    ringOf(n, r, Y + rail * 0.62 + 0.18),
  );
}

/** Lines of a lotus lying flat, its foot at 0, opening along +z. */
function lotus(k: Kit, at: THREE.Matrix4, size: number) {
  const petal = (a: number, long: number, wide: number) => {
    const pts = Array.from({ length: 13 }, (_, i) => {
      const u = i / 12;
      const side = Math.sin(u * TAU) * wide;
      const out = Math.sin(u * Math.PI) ** 1.2 * long;
      return V(Math.cos(a) * side + Math.sin(a) * out, 0, -Math.sin(a) * side + Math.cos(a) * out);
    });
    k.add(bend(pts, 0.014, 0.07, 4).scale(size, size * 0.3, size), GOLD_LINE, at);
  };
  for (const [a, long, wide] of [
    [0, 1, 0.26],
    [0.5, 0.95, 0.24],
    [-0.5, 0.95, 0.24],
    [1, 0.86, 0.2],
    [-1, 0.86, 0.2],
    [1.42, 0.78, 0.14],
    [-1.42, 0.78, 0.14],
    [0, 0.6, 0.15],
  ])
    petal(a, long, wide);
}

export type Mat = (typeof MATS)[number];
/** A yoga mat lying at height `y`, with a lotus drawn on it, or one at each end. */
export function mat(k: Kit, { x, z, yaw, wide, long, colour }: Mat, y: number, twice = false) {
  const s = new THREE.Shape();
  const [w, l, c] = [wide / 2, long / 2, 0.16];
  s.moveTo(-w + c, -l);
  s.lineTo(w - c, -l);
  s.quadraticCurveTo(w, -l, w, -l + c);
  s.lineTo(w, l - c);
  s.quadraticCurveTo(w, l, w - c, l);
  s.lineTo(-w + c, l);
  s.quadraticCurveTo(-w, l, -w, l - c);
  s.lineTo(-w, -l + c);
  s.quadraticCurveTo(-w, -l, -w + c, -l);
  const g = new THREE.ExtrudeGeometry(s, {
    depth: 0.035,
    bevelSize: 0.012,
    bevelThickness: 0.012,
    bevelSegments: 1,
    curveSegments: 5,
  });
  k.add(g.rotateX(-Math.PI / 2), stuff(colour, 0.93, 0), place(x, y, z, yaw));
  const at = (d: number) => place(x, y + 0.05, z, yaw).multiply(place(0, 0, d));
  lotus(k, at(l * 0.2), wide * 0.36);
  if (twice) lotus(k, at(-l * 0.72), wide * 0.36);
}
function mats(k: Kit) {
  MATS.forEach((m, i) => {
    mat(k, m, Y + 0.014 + i * 0.002, i === 0);
  });
  // The next one, still rolled up across the end of his.
  const r = 0.36;
  const roll = place(YOGI.x + 3.3, Y + r + 0.05, YOGI.z - 1.15, YOGI.yaw + Math.PI / 2 - 0.35);
  const PLUM = stuff('#4a2636', 0.93, 0);
  k.add(tube(r, r, 3.4, 28).rotateZ(Math.PI / 2), PLUM, roll);
  for (const s of [-1, 1]) {
    const coil = Array.from({ length: 60 }, (_, i) => {
      const a = i * 0.42;
      const d = r * (1 - i / 66);
      return V(s * 1.7, Math.cos(a) * d, Math.sin(a) * d);
    });
    k.add(bend(coil, 0.017, 0.06, 5), stuff('#6d3f50', 0.93), roll);
  }
}

/* ── Juice and money ──────────────────────────────────────── */

/** His juice on wheels, standing at `home`. */
export function cart(k: Kit, home: THREE.Matrix4) {
  const add = (g: THREE.BufferGeometry, s: Stuff, x: number, y: number, z: number, a = 0) =>
    k.add(g, s, home.clone().multiply(place(x, y, z, a)));
  const [w, d] = [2.7, 1.2];
  for (const y of [0.42, 1.55]) {
    add(new THREE.BoxGeometry(w, 0.09, d), TIMBER, 0, y, 0);
    for (const z of [-d / 2, d / 2])
      add(new THREE.BoxGeometry(w + 0.08, 0.2, 0.05), STUFF.dark, 0, y + 0.08, z);
    for (const x of [-w / 2, w / 2])
      add(new THREE.BoxGeometry(0.05, 0.2, d), STUFF.dark, x, y + 0.08, 0);
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < 2; j++)
        juiceBottle(
          k,
          home
            .clone()
            .multiply(
              place((i - 2) * 0.48 + j * 0.06, y + 0.045, (j - 0.5) * 0.52, i * 1.3 + j, 2.55),
            ),
        );
  }
  for (const x of [-w / 2, w / 2])
    for (const z of [-d / 2, d / 2]) {
      add(tube(0.045, 0.045, 2.1, 8), STUFF.dark, x, 1.2, z);
      add(new THREE.TorusGeometry(0.14, 0.045, 8, 18).rotateY(0.3), STUFF.black, x, 0.18, z);
      add(tube(0.05, 0.05, 0.12, 8).rotateX(Math.PI / 2), STUFF.brass, x, 0.18, z);
    }
  for (const z of [-d / 2, d / 2])
    add(tube(0.04, 0.04, w, 8).rotateZ(Math.PI / 2), STUFF.brass, 0, 2.22, z);
}

const PAPER = stuff('#a9a886', 0.9);
const INK = stuff('#5e6b48', 0.9);
const BAND = stuff('#b98d45', 0.8);
/** One pack of notes, lying: its printed face, its paper edge, a band round it. */
function pack(k: Kit, at: THREE.Matrix4) {
  k.add(new THREE.BoxGeometry(0.62, 0.125, 0.3), PAPER, at);
  k.add(new THREE.BoxGeometry(0.57, 0.129, 0.255), INK, at);
  k.add(new THREE.BoxGeometry(0.51, 0.132, 0.2), PAPER, at);
  k.add(tube(0.066, 0.066, 0.134, 14), INK, at);
  k.add(new THREE.BoxGeometry(0.105, 0.14, 0.308), BAND, at);
}
function crate(k: Kit, at: THREE.Matrix4, w: number, h: number, d: number) {
  const add = (g: THREE.BufferGeometry, x: number, y: number, z: number, s: Stuff = TIMBER) =>
    k.add(g, s, at.clone().multiply(place(x, y, z)));
  add(new THREE.BoxGeometry(w - 0.08, h - 0.06, d - 0.08), 0, h / 2, 0, stuff('#3c2413', 0.8, 1));
  const rows = Math.max(2, Math.round(h / 0.32));
  for (let i = 0; i < rows; i++)
    add(new THREE.BoxGeometry(w, h / rows - 0.03, d), 0, ((i + 0.5) * h) / rows, 0);
  for (const x of [-1, 1])
    for (const z of [-1, 1])
      add(
        new THREE.BoxGeometry(0.14, h + 0.02, 0.14),
        (x * (w - 0.1)) / 2,
        h / 2,
        (z * (d - 0.1)) / 2,
      );
}

/** His money on its crates, at `home`. */
export function money(k: Kit, home: THREE.Matrix4) {
  const lot = lots(29);
  const at = (x: number, y: number, z: number, a = 0) => home.clone().multiply(place(x, y, z, a));
  crate(k, at(0, 0, 0), 3.1, 0.95, 1.7);
  crate(k, at(1.5, 0, 1.75, 0.12), 1.6, 0.7, 1.3);
  crate(k, at(-0.9, 0, -2.2, -0.1), 1.7, 1.15, 1.3);
  // The great block of it, a little careless at the edges.
  for (let l = 0; l < 7; l++)
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++) {
        if (l === 6 && (i + j) % 3 === 0) continue;
        pack(
          k,
          at(
            (i - 1.5) * 0.65 + 0.1 + (lot() - 0.5) * 0.05,
            1.015 + l * 0.137,
            (j - 1.5) * 0.33 + (lot() - 0.5) * 0.03,
            (lot() - 0.5) * 0.09,
          ),
        );
      }
  for (let i = 0; i < 9; i++)
    pack(
      k,
      at(
        1.3 + (i % 2) * 0.62 - 0.2,
        0.765 + Math.floor(i / 4) * 0.137,
        1.5 + (Math.floor(i / 2) % 2) * 0.33,
        (lot() - 0.5) * 0.3,
      ),
    );
  for (const [x, z, a] of [
    [-0.4, 1.35, 0.5],
    [0.25, 1.75, -0.4],
    [-1.2, 1.75, 1.2],
  ])
    pack(k, at(x, 0.066, z, a));
  // Bottles in the open crate behind, and two that somebody has put down.
  for (let i = 0; i < 6; i++)
    juiceBottle(
      k,
      at(-1.4 + (i % 3) * 0.5, 1.1, -2.45 + Math.floor(i / 3) * 0.5, i).multiply(
        place(0, 0, 0, 0, 2.5),
      ),
    );
  juiceBottle(k, at(-1.85, 0, 0.75).multiply(place(0, 0, 0, 0.8, 2.9)));
  juiceBottle(k, at(2.35, 0, 0.35).multiply(place(0, 0, 0, 2, 2.6)));
}

/* ── Plants ───────────────────────────────────────────────── */

/** A long leaf that bends over under its own weight, with a fold down the middle. */
function leaf(long: number, wide: number, droop: number): THREE.BufferGeometry {
  const n = 9;
  const at: number[] = [];
  const index: number[] = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const a = 1.25 - droop * u * u;
    const w = wide * Math.sin(Math.PI * Math.min(1, u * 0.93 + 0.07)) ** 0.8;
    const [z, y] = [long * u * Math.cos(a * 0.8), long * u * Math.sin(a)];
    at.push(-w, y + w * 0.45, z, 0, y, z, w, y + w * 0.45, z);
    if (i < n) {
      const q = i * 3;
      index.push(q, q + 1, q + 3, q + 1, q + 4, q + 3, q + 1, q + 2, q + 4, q + 2, q + 5, q + 4);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}
const GREENS = ['#4c6a22', '#5f7a2a', '#3d5a22', '#758038'];

function tub(k: Kit, x: number, z: number, r: number) {
  const g = new THREE.LatheGeometry(
    [
      [0.001, 0],
      [r * 0.66, 0],
      [r * 0.95, r * 0.9],
      [r * 1.08, r * 0.92],
      [r * 1.08, r * 1.12],
      [r * 0.94, r * 1.12],
      [r * 0.92, r],
      [0.001, r],
    ].map(([a, b]) => new THREE.Vector2(a, b)),
    24,
  );
  k.add(g, CLAY, place(x, Y, z));
  k.add(tube(r * 0.9, r * 0.9, 0.05, 20), EARTH, place(x, Y + r * 1.01, z));
}
function plants(k: Kit) {
  const lot = lots(11);
  for (const [x, z, high, kind] of PLANTS) {
    const r = 0.36 + 0.13 * high;
    tub(k, x, z, r);
    const y = Y + r;
    const n = kind === 'broad' ? 17 : kind === 'spike' ? 24 : 20;
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996 + lot() * 0.4;
      const age = i / n;
      const long = high * (0.75 + 0.45 * lot());
      const w = kind === 'broad' ? 0.105 * high : kind === 'spike' ? 0.045 * high : 0.022 * high;
      const g = leaf(long, w, kind === 'broad' ? 0.55 + 1.5 * age : 0.2 + 1.3 * age);
      k.add(g, stuff(GREENS[Math.floor(lot() * 4)], 0.55), place(x, y, z, a));
    }
    if (kind !== 'lavender') continue;
    for (let i = 0; i < 15; i++) {
      const a = i * 2.39996;
      const lean = 0.08 + 0.3 * lot();
      const tall = high * (0.95 + 0.4 * lot());
      const foot = V(x + Math.sin(a) * r * 0.4, y, z + Math.cos(a) * r * 0.4);
      const top = foot.clone().add(V(Math.sin(a) * lean * tall, tall, Math.cos(a) * lean * tall));
      k.add(
        bend(
          [
            foot,
            foot
              .clone()
              .lerp(top, 0.5)
              .add(V(0, 0.06, 0)),
            top,
          ],
          0.015,
          0.4,
          5,
        ),
        stuff(GREENS[2], 0.7),
      );
      for (let j = 0; j < 9; j++) {
        const p = top.clone().lerp(foot, j * 0.045);
        const size = 0.05 + 0.006 * j;
        k.add(
          new THREE.SphereGeometry(size, 6, 5),
          stuff(j % 2 ? '#6b4f8c' : '#80609c', 0.8),
          place(p.x + (lot() - 0.5) * 0.06, p.y, p.z + (lot() - 0.5) * 0.06),
        );
      }
    }
  }
  for (const [x, z] of PALMS) tub(k, x, z, 0.85);
}

/** Everything on the roof that stands still. */
export function yogaRoof(skin: THREE.Material, fine: boolean): THREE.Group {
  const group = new THREE.Group();
  const k = new Kit(fine);
  frame(k);
  mats(k);
  cart(k, place(CART.x, Y, CART.z, CART.yaw));
  money(k, place(CASH.x, Y, CASH.z, CASH.yaw));
  plants(k);
  const all = new THREE.Mesh(k.done(), skin);
  all.castShadow = all.receiveShadow = true;
  all.name = 'roof';
  group.add(tiles(fine), all);
  const leaves = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  PALMS.forEach(([x, z, high], i) => {
    const m = new THREE.Mesh(palmShape(0.2 + 0.1 * (i % 2), 5 + i * 8, true), leaves);
    m.position.set(x, Y + 0.7, z);
    // They lean in over the tiles.
    m.rotation.y = Math.atan2(z + 2, -x) + 0.3 * (i - 1);
    m.scale.setScalar(high);
    m.castShadow = m.receiveShadow = true;
    m.name = 'palm';
    group.add(m);
  });
  return group;
}

/* ── Money in the air ─────────────────────────────────────── */

/** One note as it is printed: a frame, a round picture in the middle, a mark in each corner. No words. */
export function print(): THREE.DataTexture {
  const [w, h] = [128, 64];
  const px = new Uint8Array(w * h * 4);
  const [paper, ink] = [new THREE.Color('#d9d8b4'), new THREE.Color('#5f7448')];
  const c = new THREE.Color();
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const [x, y] = [Math.abs(i - w / 2 + 0.5), Math.abs(j - h / 2 + 0.5)];
      const edge = Math.min(w / 2 - x, h / 2 - y);
      const mid = Math.hypot(x / 17, y / 22);
      const corner = Math.hypot(x - 49, y - 18);
      let dark = edge > 4 && edge < 7 ? 1 : 0.12;
      if (edge > 9) dark = 0.3 + 0.12 * Math.sin(x * 0.9 + 3 * Math.sin(y * 0.4));
      if (corner < 7) dark = corner < 4 ? 0.1 : 0.9;
      if (mid < 1)
        dark = mid > 0.86 ? 0.95 : 0.15 + 0.6 * Number(Math.hypot(x / 8, (y - 2) / 13) < 1);
      c.copy(paper).lerp(ink, dark).convertLinearToSRGB();
      px.set([c.r * 255, c.g * 255, c.b * 255, 255], (j * w + i) * 4);
    }
  const t = new THREE.DataTexture(px, w, h);
  t.colorSpace = THREE.SRGBColorSpace;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

/** The notes that go up when he lands in them, and come down slowly. */
export class Notes {
  readonly mesh: THREE.InstancedMesh;
  private at = new THREE.Object3D();
  private seeds: number[][];

  constructor(count: number) {
    const map = print();
    const g = new THREE.PlaneGeometry(0.62, 0.3, 4, 1);
    const p = g.attributes.position;
    // A little curled, so that they catch the light one after the other.
    for (let i = 0; i < p.count; i++) p.setZ(i, 0.05 * Math.sin(p.getX(i) * 7));
    g.computeVertexNormals();
    this.mesh = new THREE.InstancedMesh(
      g,
      // Thin paper: a little of the light comes through it.
      new THREE.MeshStandardMaterial({
        map,
        emissive: '#ffffff',
        emissiveMap: map,
        emissiveIntensity: 0.16,
        roughness: 0.9,
        side: THREE.DoubleSide,
      }),
      count,
    );
    this.mesh.castShadow = true;
    this.mesh.frustumCulled = false;
    const lot = lots(71);
    this.seeds = Array.from({ length: count }, () => Array.from({ length: 7 }, lot));
    const c = new THREE.Color();
    this.seeds.forEach((s, i) => {
      this.mesh.setColorAt(i, c.setScalar(0.75 + 0.5 * s[6]));
    });
    this.update(-1);
  }

  /** `t`: seconds since they flew up. */
  update(t: number) {
    this.mesh.visible = t > 0;
    if (t <= 0) return;
    this.seeds.forEach((s, i) => {
      const a = s[0] * TAU;
      const out = (1.5 + 6.5 * s[1]) * (1 - Math.exp(-t * 1.7));
      // Thrown up fast, stopped by the air, then falling at its own slow pace.
      const up =
        (3.2 + 6.5 * s[2]) * (1 - Math.exp(-t * 2.6)) - (0.55 + 0.75 * s[3]) * Math.max(0, t - 0.3);
      const y = 1.6 * s[4] + up;
      const down = y < 0.05;
      const sway = down ? 0 : 1;
      this.at.position.set(
        CASH.x - 1 + Math.sin(a) * out + sway * 0.5 * Math.sin(t * 2.1 + s[5] * 9),
        Y + Math.max(0.05, y),
        CASH.z + Math.cos(a) * out + sway * 0.4 * Math.cos(t * 1.7 + s[4] * 9),
      );
      this.at.rotation.set(
        -Math.PI / 2 + sway * 1.1 * Math.sin(t * 3.3 + s[0] * 20),
        sway * 0.9 * Math.sin(t * 2.7 + s[1] * 20),
        s[2] * TAU + sway * t * (s[3] - 0.5) * 3,
      );
      this.at.updateMatrix();
      this.mesh.setMatrixAt(i, this.at.matrix);
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
