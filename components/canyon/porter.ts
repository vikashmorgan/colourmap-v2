/**
 * Halo, who carries air from the mine to the canyon (docs/specs/drive-canyon-crew.md): a round painted
 * helmet with one big blue-green glass, pale cloth wound over it, and a back full of round tanks.
 */

import * as THREE from 'three';
import { follow, layBack, skirts } from '@/components/mothership/cowboy';
import type { Fitted, RobotChoice } from '@/components/mothership/rebel-robot';
import { ease, mix, noise, sheet } from '@/components/mothership/tailor';
import { mesh } from '@/components/pirates/paint';
import { finish, type RobotHead } from '@/components/robots/head';
import {
  aerial,
  bar,
  bolts,
  hang,
  pipe,
  type Site,
  shop,
  type Tone,
  turned,
} from '@/components/robots/kit';
import { NECKS } from '@/components/robots/necks';
import { behind } from '@/components/robots/packs';
import { blowing, hood, wound } from './cloth';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const TURN = Math.PI * 2;

const BLUE = '#3f7f86';
export const HALO: Tone = {
  plate: '#a9762c',
  second: '#4d7377',
  dark: '#2a211b',
  trim: '#a9743f',
  pad: '#4a3527',
  light: null,
  painted: true,
};
const CREAM = { base: '#b7a583', worn: '#ddcfae', deep: '#6a563b' };

/** Blue-green glass, deep in the middle. */
const sea = (env: THREE.Texture | null) =>
  new THREE.MeshPhysicalMaterial({
    color: '#0d5560',
    emissive: '#06414a',
    emissiveIntensity: 0.9,
    metalness: 0.35,
    roughness: 0.06,
    clearcoat: 1,
    clearcoatRoughness: 0.03,
    envMap: env,
    envMapIntensity: 1.6,
    side: THREE.DoubleSide,
  });

const SIZE = V(0.128, 0.142, 0.146);
/** On the helmet: `f` round from the top, `o` back from straight ahead. */
const on = (f: number, o: number, off = 0) =>
  V(
    Math.sin(o) * Math.sin(f) * (SIZE.x + off),
    Math.sin(o) * Math.cos(f) * (SIZE.y + off),
    Math.cos(o) * (SIZE.z + off),
  );
/** Where the glass ends: wider than high, and lower at the sides. */
const edge = (f: number) => 1 / Math.hypot(Math.sin(f) / 1.02, Math.cos(f) / 0.66);

function head(env: THREE.Texture | null, fine: boolean): RobotHead {
  const g = new THREE.Group();
  const s: Site = { p: shop(env, fine), g, t: HALO };
  const { p, t } = s;
  const egg = hang(g, V(0, 0.016, 0));
  const n = (k: number) => p.n(k);
  mesh(
    sheet(
      (u, v) => on(u * TURN, mix(edge(u * TURN), Math.PI - 0.001, v)),
      [n(72), n(40)],
      { base: t.plate },
      true,
    ),
    p.skin(true),
    egg,
  );
  mesh(
    sheet(
      (u, v) => on(u * TURN, mix(0.001, edge(u * TURN), v), 0.004),
      [n(72), n(24)],
      {
        base: '#ffffff',
      },
      true,
    ),
    sea(env),
    egg,
  );
  const rim = (off: number, more: number) =>
    Array.from({ length: 64 }, (_, i) => on((i / 64) * TURN, edge((i / 64) * TURN) + more, off));
  pipe(s, egg, rim(0.004, 0.03), 0.0085, p.worn(t.plate, true), true);
  pipe(s, egg, rim(0.007, -0.03), 0.0036, p.worn(t.dark), true);
  // A seam round the jaw, and a small valve on each side of it.
  pipe(
    s,
    egg,
    Array.from({ length: 33 }, (_, i) => on(mix(1.95, TURN - 1.95, i / 32), 1.02, 0.001)),
    0.0024,
    p.worn(t.dark),
  );
  for (const x of [-1, 1]) {
    const valve = hang(egg, on(x * 2.3, 1.22, -0.004), on(x * 2.3, 1.22));
    bar(s, valve, 0.018, 0, 0.012, p.worn(t.trim), 28);
    bar(s, valve, 0.011, 0.011, 0.018, p.worn(t.dark), 20);
  }
  NECKS.bellows(s, g);
  return finish(g);
}

/** Where each tank is on the back, how big, and which way its gauge looks. */
const TANKS: [at: [number, number, number], r: number, way: [number, number, number]][] = [
  [[0.01, 0.31, -0.2], 0.158, [0.15, 0.1, -1]],
  [[-0.115, 0.545, -0.15], 0.108, [-0.45, 0.2, -1]],
  [[0.125, 0.52, -0.13], 0.082, [0.7, 0.2, -0.8]],
  [[0.13, 0.09, -0.14], 0.098, [0.5, -0.1, -1]],
  [[-0.125, 0.085, -0.13], 0.082, [-0.7, -0.1, -0.8]],
];

/** A round tank: two halves on a seam, a gauge of blue glass, a cap. */
function tank(s: Site, back: THREE.Object3D, i: number, glass: THREE.Material) {
  const { p, t } = s;
  const [at, r, way] = TANKS[i];
  const g = hang(back, V(...at), V(...way));
  const paint = p.worn(i === 1 || i === 3 ? t.second : t.plate, true);
  mesh(new THREE.SphereGeometry(r, p.n(48), p.n(32)), paint, g);
  // The seam goes over the top, square to the gauge.
  const seam = hang(g, V(0, 0, 0), V(1, 0, 0.12));
  turned(
    s,
    seam,
    [
      [r * 0.99, -r * 0.07],
      [r * 1.045, -r * 0.055],
      [r * 1.045, r * 0.055],
      [r * 0.99, r * 0.07],
    ],
    p.worn(t.trim),
    56,
  );
  const k = r * 0.44;
  const z = Math.sqrt(r * r - k * k);
  turned(
    s,
    g,
    [
      [k * 1.35, z - r * 0.09],
      [k * 1.35, z + r * 0.03],
      [k * 1.12, z + r * 0.12],
      [k * 0.98, z + r * 0.1],
      [k * 0.96, z + r * 0.03],
    ],
    p.worn(t.dark),
    48,
  );
  bolts(s, g, 8, k * 1.22, z + r * 0.09, r * 0.036, p.worn(t.trim));
  const eye = mesh(new THREE.SphereGeometry(k * 1.3, p.n(32), p.n(14), 0, TURN, 0, 0.86), glass, g);
  eye.rotation.x = Math.PI / 2;
  eye.position.z = z + r * 0.06 - k * 0.86;
  const cap = hang(back, V(at[0], at[1] + r - 0.004, at[2]), V(0, 1, 0));
  bar(s, cap, r * 0.2, -0.006, r * 0.14, p.worn(t.trim), 20);
  bar(s, cap, r * 0.1, r * 0.13, r * 0.26, p.worn(t.dark), 16);
}

function pack(b: Fitted) {
  const s = b.site;
  const { p, t } = s;
  const back = hang(b.chest, V(0, -0.03, behind(b.chest) + 0.012));
  back.scale.setScalar(1.12);
  const site = { ...s, g: back };
  const iron = p.worn(t.dark);
  for (const x of [-0.1, 0.1])
    pipe(site, back, [V(x, 0, -0.03), V(x, 0.3, -0.03), V(x, 0.52, -0.03)], 0.0105, iron);
  for (const y of [0.03, 0.27, 0.49])
    pipe(site, back, [V(-0.16, y, -0.026), V(0.16, y, -0.026)], 0.0095, iron);
  const glass = sea(p.env);
  TANKS.forEach((_, i) => {
    tank(site, back, i, glass);
  });
  // Air goes from tank to tank, and some of the hoses hang low.
  const hose = (line: [number, number, number][], r = 0.0075, c = '#2b211b') =>
    pipe(
      site,
      back,
      line.map((q) => V(...q)),
      r,
      p.pad(c),
    );
  hose([
    [-0.115, 0.67, -0.15],
    [-0.03, 0.72, -0.17],
    [0.07, 0.68, -0.16],
    [0.125, 0.61, -0.13],
  ]);
  hose([
    [0.01, 0.48, -0.2],
    [0.07, 0.53, -0.25],
    [0.2, 0.45, -0.22],
    [0.235, 0.27, -0.17],
    [0.19, 0.19, -0.15],
    [0.13, 0.2, -0.14],
  ]);
  hose(
    [
      [-0.115, 0.67, -0.15],
      [-0.23, 0.6, -0.17],
      [-0.25, 0.32, -0.2],
      [-0.21, 0.02, -0.2],
      [-0.125, 0.18, -0.15],
    ],
    0.0065,
    '#6b4a2c',
  );
  hose(
    [
      [0.13, -0.005, -0.15],
      [0.16, -0.16, -0.17],
      [0.05, -0.25, -0.19],
      [-0.09, -0.17, -0.18],
      [-0.125, 0.01, -0.14],
    ],
    0.0065,
  );
  hose(
    [
      [-0.19, 0.1, -0.13],
      [-0.25, -0.02, -0.15],
      [-0.24, -0.2, -0.16],
      [-0.215, -0.33, -0.15],
    ],
    0.005,
    '#6b4a2c',
  );
  bar(
    site,
    hang(back, V(-0.215, -0.32, -0.15), V(0.02, -1, 0)),
    0.012,
    0,
    0.05,
    p.worn(t.trim),
    16,
  );
  aerial(site, back, V(0.03, 0.62, -0.05), V(0.05, 1.2, -0.1), 1.7);
}

const STRIPES = (_: number, v: number) => {
  const k = (v * 9) % 1;
  return k < 0.34 ? BLUE : k > 0.6 && k < 0.7 ? '#8a5a34' : CREAM.base;
};

function extra(b: Fitted) {
  const { mats } = b;
  hood(b.head, mats, {
    wear: { ...CREAM, folds: 1.2 },
    open: 1.3,
    size: [0.158, 0.178, 0.17],
    peak: 0.012,
    chin: 2.45,
    seed: 4.2,
    rim: '#d9caa6',
  });
  wound(
    b.chest,
    mats,
    [
      [0.655, 0.118, 0.036, 0.025],
      [0.61, 0.15, 0.042, 0.06],
    ],
    { ...CREAM, dye: (_, v) => (Math.abs(((v * 7) % 1) - 0.5) < 0.07 ? BLUE : CREAM.base) },
    6,
  );
  pack(b);
  const tails = skirts(
    b.hips,
    { ...mats, soft: mats.weave },
    { ...CREAM, folds: 1.3 },
    0.52,
    false,
  );
  wound(
    b.hips,
    mats,
    [
      [0.075, 0.186, 0.034, 0],
      [0.035, 0.204, 0.034, 0.012],
    ],
    CREAM,
    2,
  );
  // A striped cloth down the front, off the middle.
  const sash = blowing(
    b.hips,
    mats,
    'sash',
    (u, v, t, w) => {
      const x = 0.05 + (u - 0.5) * mix(0.1, 0.15, v);
      const knee = Math.max(0, -b.legs[0].group.rotation.x, -b.legs[1].group.rotation.x);
      const low = ease(v, 0.05, 1);
      return V(
        x + 0.012 * low * Math.sin(t * 1.3 + v * 3),
        0.085 - v * 0.64 + 0.012 * noise(u * 9, 3) * ease(v, 0.9, 1),
        mix(0.215, 0.27, ease(v, 0, 0.5)) +
          low * (0.42 * knee + 0.02 * Math.sin(t * 1.9 - v * 5) * (1 + 2 * w)) +
          0.012 * Math.sin(u * 9 + v * 4) * low,
      );
    },
    [10, 40],
    { ...CREAM, dye: STRIPES },
  );
  b.drape = () => layBack(tails);
  return (t: number, w: number) => {
    follow(tails, b.legs, t, w, 0.6);
    sash(t, w);
  };
}

export const halo: RobotChoice = {
  own: { tone: HALO, head },
  extra,
  body: 'shield',
  discs: false,
  bare: true,
  hands: 'two paints',
  cut: 'boots',
  cloth: 'dark',
  pads: 'paint',
};
