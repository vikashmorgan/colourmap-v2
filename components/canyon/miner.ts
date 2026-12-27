/**
 * Cinder, who stayed in the abandoned mine (docs/specs/drive-canyon-crew.md): a deep slate hood, a
 * breathing mask in chipped brass paint with two round amber glasses, and a miner's lamp whose flame
 * tells good air from bad. Asked 2026-12-27 with a picture of a hooded mask: "a few more characters …
 * Like Abandoned Mines vibes."
 */

import * as THREE from 'three';
import { bent } from '@/components/mothership/bend';
import type { Fitted, RobotChoice } from '@/components/mothership/rebel-robot';
import { ease, mix, noise } from '@/components/mothership/tailor';
import { mesh } from '@/components/pirates/paint';
import { finish, type RobotHead } from '@/components/robots/head';
import {
  bar,
  bolts,
  hang,
  pierced,
  pipe,
  ring,
  type Site,
  shop,
  slab,
  type Tone,
  turned,
  turning,
} from '@/components/robots/kit';
import { hood, wound } from './cloth';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export const CINDER: Tone = {
  plate: '#a87a30',
  second: '#4a4038',
  dark: '#241d19',
  trim: '#b07f45',
  pad: '#2c2725',
  light: '#ffb13a',
  painted: true,
};

/** How much bigger the mask is than other heads. */
const BIG = 1.24;
const SLATE = { base: '#3b4347', worn: '#7b8584', deep: '#12161a' };

/** An amber glass with light behind it: brightest low in the middle, with old bubbles in it. */
function amber(s: Site, g: THREE.Object3D, r: number) {
  const n = s.p.n(48);
  const geo = new THREE.SphereGeometry(r * 1.25, n, s.p.n(24), 0, Math.PI * 2, 0, 0.93);
  geo.rotateX(Math.PI / 2).translate(0, 0, -r * 0.95);
  const at = geo.attributes.position;
  const [hot, warm, rim] = ['#ffc043', '#e07d12', '#6b2c06'].map((c) => new THREE.Color(c));
  const c = new THREE.Color();
  const all = new Float32Array(at.count * 3);
  for (let i = 0; i < at.count; i++) {
    const [x, y] = [at.getX(i) / r, at.getY(i) / r];
    const d = Math.hypot(x + 0.15, y + 0.25);
    c.copy(hot)
      .lerp(warm, ease(d, 0.1, 0.8))
      .lerp(rim, ease(Math.hypot(x, y), 0.72, 1.02));
    c.multiplyScalar(1 + 0.16 * noise(x * 4 + 9, y * 4, 3));
    all.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(all, 3));
  mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), g);
  mesh(geo.clone().scale(1.012, 1.012, 1.02), s.p.shine(), g).renderOrder = 3;
}

/** A goggle: a deep barrel, a stepped rim held by six screws, and its glass. */
function goggle(s: Site, x: number) {
  const { p, t } = s;
  const R = 0.044;
  const g = hang(s.g, V(x * 0.053, 0.032, 0.098), V(x * 0.34, 0.03, 1));
  turned(
    s,
    g,
    [
      [R * 1.02, -0.07],
      [R * 1.12, -0.05],
      [R * 1.12, -0.012],
      [R * 1.36, -0.008],
      [R * 1.38, 0.006],
      [R * 1.22, 0.013],
      [R * 1.2, 0.022],
      [R * 1.02, 0.024],
      [R * 1.0, 0.004],
    ],
    p.worn(t.plate, true),
    64,
  );
  ring(s, g, R * 1.13, 0.0035, -0.03, p.worn(t.trim));
  ring(s, g, R * 1.02, 0.0032, 0.022, p.worn(t.dark));
  bolts(s, g, 6, R * 1.295, 0.011, 0.0042, p.worn(t.trim));
  amber(s, hang(g, V(0, 0, 0.004)), R);
}

/** A filter: a ribbed can with a wheel turning behind its bars. `way` is where it looks. */
function filter(s: Site, at: THREE.Vector3, way: THREE.Vector3, r: number, speed: number) {
  const { p, t } = s;
  const g = hang(s.g, at, way);
  const ribs: [number, number][] = Array.from({ length: 25 }, (_, i) => [
    r * (i % 2 ? 0.93 : 1),
    -0.012 + i * 0.0014 * (r / 0.04),
  ]);
  const end = ribs[24][1];
  turned(s, g, [[r * 0.72, -0.06], [r * 0.8, -0.014], ...ribs], p.worn(t.trim), 56);
  turned(
    s,
    g,
    [
      [r * 1.06, end - 0.002],
      [r * 1.08, end + 0.007],
      [r * 0.95, end + 0.012],
      [r * 0.84, end + 0.01],
      [r * 0.82, end - 0.012],
      [0, end - 0.013],
    ],
    p.worn(t.plate, true),
    56,
  );
  const wheel = turning(hang(g, V(0, 0, end - 0.008)), speed);
  const holes: [number, number, number][] = [];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    holes.push([Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5, r * 0.16]);
  }
  pierced(s, wheel, r * 0.8, holes, 0.003, p.worn(t.trim, false, 0.24));
  bar(s, wheel, r * 0.2, 0, 0.012, p.worn(t.dark), 20);
  for (const y of [-0.42, 0, 0.42]) {
    const x = Math.sqrt(1 - y * y) * r * 0.86;
    pipe(s, g, [V(-x, y * r, end + 0.008), V(x, y * r, end + 0.008)], 0.0026, p.worn(t.dark));
  }
}

function head(env: THREE.Texture | null, fine: boolean): RobotHead {
  const g = new THREE.Group();
  const s: Site = { p: shop(env, fine), g, t: CINDER };
  const { p, t } = s;
  // Dark leather under it all.
  const skull = mesh(new THREE.SphereGeometry(1, p.n(40), p.n(28)), p.pad(t.pad), g);
  skull.scale.set(0.1, 0.13, 0.108);
  goggle(s, 1);
  goggle(s, -1);
  // The nose plate runs from between the glasses down to the can.
  const nose = new THREE.Shape();
  nose.moveTo(-0.012, 0.06);
  nose.lineTo(0.012, 0.06);
  nose.lineTo(0.02, 0.0);
  nose.lineTo(0.05, -0.052);
  nose.lineTo(0.034, -0.082);
  nose.lineTo(-0.034, -0.082);
  nose.lineTo(-0.05, -0.052);
  nose.lineTo(-0.02, 0.0);
  const plate = hang(g, V(0, 0.012, 0.096), V(0, -0.12, 1));
  slab(s, plate, nose, 0.014, p.worn(t.plate, true), 0.003);
  for (const x of [-0.03, 0.03])
    bar(s, hang(plate, V(x, -0.05, 0.016)), 0.0046, 0, 0.004, p.worn(t.trim), 6);
  // A cheek of brass on each side, into the hood.
  for (const x of [-1, 1]) {
    const cheek = mesh(
      new THREE.SphereGeometry(1, p.n(28), p.n(18), 0, Math.PI, 0.9, 1.5),
      p.worn(t.plate, true),
      g,
    );
    cheek.scale.set(0.05, 0.062, 0.06);
    cheek.position.set(x * 0.058, -0.045, 0.045);
    cheek.rotation.y = x * 0.75;
    pipe(
      s,
      g,
      [
        V(x * 0.03, -0.062, 0.118),
        V(x * 0.072, -0.05, 0.105),
        V(x * 0.1, -0.02, 0.07),
        V(x * 0.108, 0.03, 0.02),
      ],
      0.0062,
      p.worn(t.trim),
    );
  }
  filter(s, V(0, -0.076, 0.122), V(0, -0.42, 1), 0.043, 0.9);
  filter(s, V(-0.078, -0.07, 0.078), V(-0.8, -0.35, 0.75), 0.027, -1.6);
  // It fills the hood.
  g.scale.setScalar(BIG);
  return finish(g);
}

/** A hose with ribs, along a line. */
function ribbed(line: THREE.Vector3[], r: number, ribs: number, fine: boolean) {
  const steps = ribs * (fine ? 8 : 4);
  const [round, geo] = [
    fine ? 18 : 10,
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(line), steps, r, fine ? 18 : 10),
  ];
  const [at, out] = [geo.attributes.position, geo.attributes.normal];
  for (let i = 0; i < at.count; i++) {
    const k = Math.floor(i / (round + 1));
    const d = r * 0.17 * Math.cos((k / steps) * ribs * Math.PI * 2);
    at.setXYZ(
      i,
      at.getX(i) + out.getX(i) * d,
      at.getY(i) + out.getY(i) * d,
      at.getZ(i) + out.getZ(i) * d,
    );
  }
  geo.computeVertexNormals();
  return geo;
}

/** The lamp: a brass foot and lid, a glass between four bars, a flame, and a ring to carry it by.
 * It hangs from 0, 0, 0. */
function lantern(s: Site) {
  const g = new THREE.Group();
  const { p, t } = s;
  const up = hang(g, V(0, -0.36, 0), V(0, 1, 0));
  const [paint, trim] = [p.worn(t.plate, true), p.worn(t.trim)];
  const foot: [number, number][] = [
    [0, 0],
    [0.056, 0],
    [0.06, 0.006],
    [0.06, 0.05],
    [0.052, 0.058],
    [0.046, 0.066],
    [0, 0.066],
  ];
  turned(s, up, foot, paint, 40);
  ring(s, up, 0.0605, 0.0035, 0.028, trim);
  turned(
    s,
    up,
    [
      [0, 0.17],
      [0.046, 0.17],
      [0.054, 0.176],
      [0.054, 0.19],
      [0.036, 0.202],
      [0.034, 0.25],
      [0.046, 0.256],
      [0.04, 0.272],
      [0.014, 0.286],
      [0, 0.287],
    ],
    paint,
    40,
  );
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i * Math.PI) / 2;
    bar(s, hang(up, V(Math.cos(a) * 0.05, Math.sin(a) * 0.05, 0)), 0.0036, 0.05, 0.18, trim, 10);
  }
  const tube: [number, number][] = [
    [0.039, 0.066],
    [0.042, 0.118],
    [0.039, 0.17],
  ];
  turned(s, up, tube, p.clear(), 40).renderOrder = 2;
  turned(s, up, tube, p.shine(), 40).renderOrder = 3;
  const flame = new THREE.Group();
  flame.position.set(0, -0.294, 0);
  const tongue = new THREE.LatheGeometry(
    [
      [0, 0],
      [0.011, 0.012],
      [0.0125, 0.024],
      [0.007, 0.048],
      [0, 0.07],
    ].map(([x, y]) => new THREE.Vector2(x, y)),
    16,
  );
  mesh(tongue, p.glow('#ffc45a', 2.2), flame);
  const halo = mesh(new THREE.SphereGeometry(0.075, 24, 16), p.aura('#ff9a2e', 0.8), flame);
  halo.position.y = 0.03;
  halo.renderOrder = 4;
  g.add(flame);
  mesh(new THREE.TorusGeometry(0.036, 0.0042, 10, 32), trim, g).position.y = -0.036;
  return { g, flame };
}

function extra(b: Fitted) {
  const { site, mats } = b;
  hood(b.head, mats, {
    wear: { ...SLATE, folds: 1.3 },
    open: 1.14,
    size: [0.182, 0.208, 0.2],
    peak: 0.055,
    seed: 1.4,
    band: '#8a5a2c',
    rim: '#23292c',
  });
  wound(
    b.chest,
    mats,
    [
      [0.66, 0.112, 0.036, 0.03],
      [0.612, 0.15, 0.046, 0.055],
      [0.565, 0.178, 0.042, 0.075],
    ],
    { base: '#2f3639', worn: '#6d7775', deep: '#0f1215' },
    3,
  );
  // The hose swings between the mask and the chest, so it bends with both.
  const neck = b.head.position;
  const from = V(0.004, -0.128, 0.146).add(neck);
  const line = [
    from,
    from.clone().add(V(0.012, -0.055, 0.045)),
    V(0.06, 0.49, 0.3),
    V(0.12, 0.36, 0.292),
    V(0.17, 0.24, 0.27),
    V(0.165, 0.17, 0.225),
    V(0.14, 0.13, 0.16),
  ];
  const { p } = site;
  bent(
    b.chest,
    ribbed(line, 0.0175, 34, p.fine),
    p.pad('#3a3a3a'),
    [b.head, b.chest],
    ({ y }) => {
      const k = ease(y, 0.45, 0.66);
      return [
        [0, k],
        [1, 1 - k],
      ];
    },
    'hose',
  );
  // It goes in through a brass eye in the cloth.
  const eye = hang(b.chest, V(0.18, 0.2, 0.25), V(0.3, 0.55, 0.8));
  turned(
    site,
    eye,
    [
      [0.019, -0.03],
      [0.037, -0.02],
      [0.04, -0.004],
      [0.034, 0.004],
      [0.026, 0.006],
      [0.022, 0.016],
      [0.018, 0.014],
    ],
    p.worn(site.t.plate, true),
    40,
  );
  bolts(site, eye, 6, 0.031, 0.004, 0.0032, p.worn(site.t.trim));
  const lamp = lantern(site);
  const hand = b.arms[0];
  const grip = new THREE.Group();
  grip.position.set(-0.03, -0.128, 0);
  hand.tip.add(grip);
  grip.add(lamp.g);
  const [q, own] = [new THREE.Quaternion(), new THREE.Quaternion()];
  const swing = new THREE.Euler();
  return (t: number, w: number) => {
    // He holds it out a little, to see by.
    hand.group.rotation.x = mix(-0.5, hand.group.rotation.x * 0.3 - 0.35, w);
    hand.group.rotation.z = 0.2;
    hand.low.rotation.x = -0.75;
    b.root.updateWorldMatrix(true, true);
    // It hangs straight, whatever the arm does.
    grip.getWorldQuaternion(q).invert();
    b.root.getWorldQuaternion(own);
    swing.set(0.05 * Math.sin(t * 1.7) + 0.16 * w * Math.sin(t * 6.5), 0, 0.04 * Math.sin(t * 1.3));
    lamp.g.quaternion.copy(q).multiply(own).multiply(own.setFromEuler(swing));
    const f = 1 + 0.1 * Math.sin(t * 11) + 0.07 * Math.sin(t * 17.3 + 1);
    lamp.flame.scale.set(1, f, 1);
  };
}

export const cinder: RobotChoice = {
  own: { tone: CINDER, head },
  extra,
  cloak: {
    ...SLATE,
    whole: true,
    holes: [
      [0.44, 0.84, 0.026],
      [0.94, 0.76, 0.022],
    ],
  },
  seed: 2.6,
  hands: 'paint',
  cut: 'boots',
  cloth: 'dark',
};
