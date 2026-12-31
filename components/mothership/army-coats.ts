/**
 * Russian army clothes for the robots (docs/specs/drive-army-coats.md). Asked 2026-12-29: "do a few
 * Russian army … clothing. And then futuristic Russian army". Four as they were, four as they could be
 * on Mars; then two and two "with big fur jackets as well". A red star is the only sign on any of them, as on the hats.
 *
 * They hang on the chest of Lantern's bones, like the biker jackets: the waist is at 0, the shoulders at
 * 0.5. What is under the waist hangs in two halves of its own, that swing with the legs. A new one is a
 * line in ARMY, and what is sewn on it in TRIM.
 */

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { growFur, type Patch, type Pelt } from '@/components/mothership/army-furs';
import { pinMedals } from '@/components/mothership/army-medals';
import {
  bikerMats,
  Cloth,
  outOf,
  shoulder,
  snap,
  straight,
  twillTexture,
  wideAt,
} from '@/components/mothership/biker-jackets';
import { ARM, type HungLimb, LEG } from '@/components/mothership/lantern-suit';
import type { Mats } from '@/components/mothership/metals';
import { riderFoot } from '@/components/mothership/rider-suit';
import {
  clamp,
  cord,
  crease,
  ease,
  mix,
  noise,
  type Point,
  plate,
  put,
  sheet,
  sleeve,
  strap,
  through,
  type Wear,
} from '@/components/mothership/tailor';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const TURN = Math.PI * 2;
const SIDES = [1, -1] as const;
type Side = (typeof SIDES)[number];
const line = <T>(n: number, at: (t: number) => T) =>
  Array.from({ length: n + 1 }, (_, i) => at(i / n));

type Stuff = 'wool' | 'cotton' | 'leather' | 'suede';
type Dye = Wear & Record<'worn' | 'deep', string>;
export interface ArmyCut {
  stuff: Stuff;
  dye: Dye;
  /** Buttoned up, so nothing of the chest shows; else it hangs open like a jacket. */
  closed: boolean;
  /** His medals are on it, and no strap across them. */
  medals?: boolean;
  /** Nothing over its shoulder. */
  light?: boolean;
  /** How much further apart its two fronts hang than usual (m). */
  apart?: number;
  /** Drawn in at the waist by a belt. */
  belted: boolean;
  /** How far it hangs under the waist (m). */
  long: number;
  /** Padded: in rows down the body, or in rings round it. */
  quilt?: 'down' | 'rings';
  /** Hoops at the shoulders and the elbows, so a stiff suit can bend. */
  bellows?: boolean;
  /** The sleeves can be rolled up. */
  rolls: boolean;
  future: boolean;
  /** Its fur: only the collar, the cuffs and the edges, or `whole` all of it, so much thicker (m). */
  fur?: { pelt: Pelt; whole?: number };
}

export const ARMY = {
  /** The long grey coat of an officer, open, with its red facings turned out. */
  greatcoat: {
    stuff: 'wool',
    dye: { base: '#6d6453', worn: '#a69a80', deep: '#2f2a21', folds: 0.6 },
    closed: false,
    belted: false,
    long: 0.68,
    rolls: false,
    future: false,
  },
  /** The soldier's shirt, washed pale, belted, with his blanket rolled over the shoulder. */
  field: {
    stuff: 'cotton',
    dye: { base: '#83784a', worn: '#beb181', deep: '#3b3520', folds: 0.8 },
    closed: true,
    belted: true,
    long: 0.2,
    rolls: true,
    future: false,
  },
  /** The padded winter jacket, sewn in rows. */
  padded: {
    stuff: 'cotton',
    dye: { base: '#5f5d3f', worn: '#a19a70', deep: '#26251a', folds: 0.8 },
    closed: false,
    belted: false,
    long: 0.13,
    quilt: 'down',
    rolls: false,
    future: false,
  },
  /** Dark green, two rows of brass buttons, red along every edge. */
  parade: {
    stuff: 'wool',
    dye: { base: '#3d4a33', worn: '#6f7b58', deep: '#191f15', folds: 0.45 },
    closed: true,
    belted: true,
    long: 0.19,
    rolls: false,
    future: false,
  },
  /** A heated coat for the poles of Mars: thick rings, warm wires between them. */
  polar: {
    stuff: 'cotton',
    dye: { base: '#4a4d40', worn: '#85856c', deep: '#1c1d18', folds: 0.6 },
    closed: false,
    belted: false,
    long: 0.62,
    quilt: 'rings',
    rolls: false,
    future: true,
  },
  /** A pressure suit, with a steel ring for the helmet and air on the chest. */
  orbit: {
    stuff: 'cotton',
    dye: { base: '#a39d80', worn: '#d8d0ae', deep: '#4a4433', folds: 0.9 },
    closed: true,
    belted: true,
    long: 0.1,
    rolls: false,
    future: true,
  },
  /** Painted plates over padding, a lit star in the middle. */
  iron: {
    stuff: 'cotton',
    dye: { base: '#38332b', worn: '#6f6452', deep: '#15120f', folds: 0.6 },
    closed: true,
    belted: true,
    long: 0.12,
    quilt: 'rings',
    rolls: false,
    future: true,
  },
  /** Black leather to the shins, shut across the chest, with a red line of light along its edge. */
  redline: {
    stuff: 'leather',
    dye: { base: '#1d1614', worn: '#5d4a42', deep: '#080505', folds: 0.7 },
    closed: true,
    belted: true,
    long: 0.74,
    rolls: false,
    future: true,
  },
  /** The sentry's sheepskin: the hide outside, the wool inside and out over every edge. */
  sheepskin: {
    stuff: 'suede',
    dye: { base: '#8a5f3a', worn: '#c79a68', deep: '#40270f', folds: 0.7 },
    closed: false,
    belted: false,
    long: 0.7,
    rolls: false,
    future: false,
    fur: { pelt: 'sheep' },
  },
  /** A whole bear, shut and belted, its collar as wide as the shoulders. */
  bear: {
    stuff: 'suede',
    dye: { base: '#26180f', worn: '#46301f', deep: '#120b07' },
    closed: true,
    belted: true,
    long: 0.62,
    rolls: false,
    future: false,
    fur: { pelt: 'bear', whole: 0.03 },
  },
  /** The commissar of the wolves: black leather, hot wires along its edge, a grey mantle of fur. */
  wolf: {
    stuff: 'leather',
    dye: { base: '#1d1614', worn: '#5d4a42', deep: '#080505', folds: 0.7 },
    closed: false,
    belted: false,
    long: 0.76,
    rolls: false,
    future: true,
    fur: { pelt: 'wolf' },
  },
  /** A white bear for the ice, in rings with warm wires between. */
  icebear: {
    stuff: 'suede',
    dye: { base: '#8b7e64', worn: '#bdb092', deep: '#4a4230' },
    closed: true,
    belted: true,
    long: 0.24,
    rolls: false,
    future: true,
    fur: { pelt: 'polar', whole: 0.026 },
  },
  /** The first ones up there, around 1960: heavy canvas over rubber, laced shut by somebody else. */
  cosmonaut: {
    stuff: 'cotton',
    dye: { base: '#935a3a', worn: '#cda587', deep: '#452616', folds: 1 },
    closed: true,
    belted: true,
    long: 0.09,
    bellows: true,
    rolls: false,
    future: false,
  },
  /** Not the army's: what a man wears who sells to it. A whole sable, open, so his gold shows. */
  sable: {
    stuff: 'suede',
    dye: { base: '#150d0a', worn: '#33231a', deep: '#080504' },
    closed: false,
    apart: 0.045,
    belted: false,
    long: 0.72,
    rolls: false,
    future: false,
    fur: { pelt: 'sable', whole: 0.034 },
  },
  /** The professor's: white once, chalk and coffee on it. */
  labcoat: {
    stuff: 'cotton',
    dye: { base: '#b9ae94', worn: '#e2d9c0', deep: '#6b6048', folds: 0.8 },
    closed: false,
    belted: false,
    long: 0.66,
    rolls: false,
    future: false,
  },
  /** The chemist's: a shut tunic under a long rubber apron. */
  chemist: {
    stuff: 'cotton',
    dye: { base: '#8d8a72', worn: '#c4bfa3', deep: '#46432f', folds: 0.8 },
    closed: true,
    belted: true,
    long: 0.5,
    rolls: false,
    future: false,
  },
} satisfies Record<string, ArmyCut>;
export type ArmyKind = keyof typeof ARMY;
export const armyCut = (kind: ArmyKind): ArmyCut => ARMY[kind];

/** The head of a sleeve: a little fuller than a biker's, to meet the shoulder. */
const HEAD = 0.107;
const RED = '#8f2018';
const REDS: Dye = { base: '#7f221b', worn: '#b8604a', deep: '#360b09', folds: 0.6 };
const BRASS = '#c79a48';
const STEEL = '#6e665c';
const STRAP: Dye = { base: '#4a2a18', worn: '#a26c40', deep: '#1c0f08' };
/** Hot, past white: it glows. */
const HOT = '#ff2a10';

const SIDE = 128;
let wool: THREE.DataTexture | null = null;
/** Heavy wool that tiles: short hairs lying every way, so no thread of it shows. */
function woolTexture() {
  if (wool) return wool;
  const tone = new Float32Array(SIDE * SIDE).fill(0.74);
  for (let i = 0; i < 5200; i++) {
    const r = (k: number) => 0.5 + 0.5 * noise(i * 0.731 + 0.37, k * 5.3 + 0.41, k);
    let [x, y] = [((i * 0.754877) % 1) * SIDE, ((i * 0.56984) % 1) * SIDE];
    const way = r(1) * TURN * 2;
    const tint = (r(2) - 0.5) * 0.34;
    for (let q = 0; q < 7; q++) {
      tone[(Math.floor(y + SIDE) % SIDE) * SIDE + (Math.floor(x + SIDE) % SIDE)] += tint * 0.6;
      x += Math.cos(way + q * 0.12);
      y += Math.sin(way + q * 0.12);
    }
  }
  const data = new Uint8Array(SIDE * SIDE * 4);
  tone.forEach((v, i) => {
    const c = clamp(v, 0.4, 1) * 255;
    data.set([c, c, c, 255], i * 4);
  });
  wool = new THREE.DataTexture(data, SIDE, SIDE);
  wool.wrapS = THREE.RepeatWrapping;
  wool.wrapT = THREE.RepeatWrapping;
  wool.magFilter = THREE.LinearFilter;
  wool.minFilter = THREE.LinearMipmapLinearFilter;
  wool.generateMipmaps = true;
  wool.anisotropy = 4;
  wool.colorSpace = THREE.SRGBColorSpace;
  wool.repeat.set(2.4, 2.4);
  wool.needsUpdate = true;
  return wool;
}

/** The same stuffs, `soft` being what the coat is cut from, and `glass` the leather of its straps. */
function armyMats(mats: Mats, stuff: Stuff): Mats {
  if (stuff === 'leather') return bikerMats(mats, 'leather');
  const soft = (mats.soft as THREE.MeshStandardMaterial).clone();
  if (stuff === 'suede') {
    soft.roughness = 1;
    soft.envMapIntensity = 0.45;
    return { ...mats, soft };
  }
  soft.map = stuff === 'wool' ? woolTexture() : twillTexture();
  soft.bumpMap = soft.map;
  soft.bumpScale = stuff === 'wool' ? 1.4 : 0.7;
  soft.roughness = 1;
  soft.envMapIntensity = 0.75;
  return { ...mats, soft };
}

/* ── Its shape ─────────────────────────────────────────────── */

const TOP = 0.606;
const DEEP = 0.84;

/** Half as wide as it is at a height. Over the ribs all of them are the same, so one shoulder fits. */
function widthOf(cut: ArmyCut) {
  const low = through(
    cut.belted
      ? [
          [0.268, 0.3],
          [0.249, 0.17],
          [0.227, 0.06],
          [0.224, 0.02],
          [0.229, -0.03],
          [0.25, -0.1],
          [0.262, -0.2],
          [0.292, -0.5],
          [0.322, -0.8],
        ]
      : [
          [0.268, 0.3],
          [0.26, 0.17],
          [0.254, 0.06],
          [0.254, 0.02],
          [0.257, -0.03],
          [0.264, -0.1],
          [0.272, -0.2],
          [0.296, -0.5],
          [0.324, -0.8],
        ],
  );
  const N = 160;
  const table = line(N, (t) => low(t));
  const under = (y: number) => {
    let i = 1;
    while (i < N && table[i].y > y) i++;
    const [a, b] = [table[i - 1], table[i]];
    return mix(a.x, b.x, clamp((a.y - y) / (a.y - b.y || 1)));
  };
  const thick = cut.fur?.whole ?? 0;
  return (y: number) =>
    mix(wideAt(Math.max(y, 0.2)), under(y), ease(y, 0.42, 0.28)) + thick * ease(y, 0.5, 0.36);
}

/** Everything a trim is sewn with. */
interface Table {
  cut: ArmyCut;
  /** Over the waist, and the two halves under it. */
  high: Cloth;
  low: Record<Side, Cloth>;
  /** The same in straps' leather, and in the old paint of armour. */
  belt: Cloth;
  beltLow: Record<Side, Cloth>;
  hard: Cloth;
  hardLow: Record<Side, Cloth>;
  wide: (y: number) => number;
  /** On the coat: `a` round it, 0 in front, to the robot's left. */
  on: (a: number, y: number, off?: number) => THREE.Vector3;
  flat: (a: number, y: number, off?: number) => THREE.Vector3;
  /** The same, `x` metres round from the front or from the back. */
  front: (x: number, y: number, off?: number) => THREE.Vector3;
  back: (x: number, y: number, off?: number) => THREE.Vector3;
  /** Where its front edge is (radians). */
  edge: (y: number) => number;
  pad: (side: Side) => (u: number, v: number, off?: number) => THREE.Vector3;
  /** Its fur, over the waist and on the two halves under it. */
  furs: Record<'high' | Side, Patch[]>;
  /** What presses the fur flat: 0 where nothing of it is left, 1 where it is free. */
  press: ((p: THREE.Vector3) => number)[];
}

const PUFF = { down: 0.011, rings: 0.017 };
/** How far padding stands out at a place between its seams, 0 to 1. */
const puff = (t: number) => Math.abs(Math.sin(t * Math.PI)) ** 0.55;
/** How tall a ring of padding is (m). */
const RING = 0.071;
const DOWNS = 13;

function table(cut: ArmyCut, fine: boolean): Table {
  const wide = widthOf(cut);
  const on = (a: number, y: number, off = 0) => {
    const [s, c] = [Math.sin(a), Math.cos(a)];
    const low = ease(y, 0, -0.45);
    // Folds: pulled in over a belt, long and few in the skirt.
    const waist = cut.belted ? Math.exp(-((y - 0.09) ** 2) / 0.006) : 0;
    const soft = cut.stuff === 'wool' ? 0.7 : 1;
    const folds =
      soft * 0.011 * crease(s * 1.9 + 3, y * 6, c * 1.9) * ease(y, 0.56, 0.44) +
      0.006 * waist * Math.sin(a * 17 + 3 * noise(s * 2, y * 9, c * 2)) +
      low * 0.019 * Math.sin(a * 6.5 + 1.5 * noise(s * 1.4, y * 1.2, c * 1.4)) +
      0.01 * low * noise(s * 2.2, y * 2.5, c * 2.2);
    let fill = 0;
    if (cut.quilt === 'rings') fill = PUFF.rings * puff(y / RING) * ease(y, 0.56, 0.48);
    if (cut.quilt === 'down')
      fill = PUFF.down * puff((a / Math.PI) * DOWNS + 0.5) * ease(y, 0.58, 0.5);
    // A belt presses the padding flat.
    if (cut.belted) fill *= 1 - Math.exp(-(((y - 0.022) / 0.045) ** 4));
    const w = wide(y) + off + folds + fill;
    return V(s * w, y, c * w * mix(DEEP, c < 0 ? 1.06 : 0.94, low));
  };
  /** Where hard things lie: no fold and no padding shows through them. */
  const flat = (a: number, y: number, off = 0) => {
    const w = wide(y) + off + (cut.quilt ? PUFF[cut.quilt] : 0.006);
    return V(Math.sin(a) * w, y, Math.cos(a) * w * mix(DEEP, 0.94, ease(y, 0, -0.45)));
  };
  const edge = (y: number) => {
    if (cut.closed) return 0.02 + 0.3 * ease(y, -0.02, -0.75) + 0.1 * ease(y, 0, -0.1);
    const gap = mix(0.128, 0.158, ease(y, 0.6, 0.05)) + (cut.apart ?? 0) * ease(y, 0.6, 0.4);
    // Its corners at the neck stay under a collar of fur.
    const under = cut.fur ? 0.5 * ease(y, 0.44, 0.56) : 0;
    return Math.asin(clamp(gap / Math.max(0.16, wide(y)))) + 0.16 * ease(y, 0, -0.7) + under;
  };
  const pads = Object.fromEntries(
    SIDES.map((s) => {
      const pad = shoulder(s, true);
      // Wide open, it ends under the collar, not at the neck.
      const end = cut.apart ? 0.74 : 1;
      return [s, (u: number, v: number, off?: number) => pad(u * end, v, off)];
    }),
  );
  const both = () => ({ 1: new Cloth(fine), [-1]: new Cloth(fine) }) as Record<Side, Cloth>;
  return {
    cut,
    high: new Cloth(fine),
    low: both(),
    belt: new Cloth(fine),
    beltLow: both(),
    hard: new Cloth(fine),
    hardLow: both(),
    wide,
    on,
    flat,
    front: (x, y, off) => on(x / wide(y), y, off),
    back: (x, y, off) => on(Math.PI + x / wide(y), y, off),
    edge,
    pad: (side) => pads[side],
    furs: { high: [], 1: [], [-1]: [] } as Table['furs'],
    press: [],
  };
}

/** The two halves of it, each one sheet from neck to hem, cut at the waist so its foot can swing. */
function sewBody(t: Table) {
  const { cut, high, on, edge, pad } = t;
  const { dye, long } = cut;
  const ABOVE = high.n(cut.quilt === 'rings' ? 92 : 44);
  const UNDER = Math.max(3, Math.round(high.n((long / 0.6) * (cut.quilt === 'rings' ? 86 : 36))));
  const rows = ABOVE + UNDER;
  const height = (v: number) => {
    const r = v * rows;
    return r < ABOVE ? mix(TOP, 0, (r / ABOVE) ** 0.92) : mix(0, -long, (r - ABOVE) / UNDER);
  };
  const dust = (q: THREE.Vector3) =>
    0.42 *
    ease(q.y, mix(0, -0.3, clamp(long * 2)), -Math.max(0.2, long)) *
    (0.7 + 0.5 * noise(q.x * 22, q.y * 22, q.z * 22));
  for (const side of SIDES) {
    const low = t.low[side];
    const back = (y: number) =>
      long > 0.3 ? Math.PI - 0.1 * ease(y, -0.12, -0.6) + 0.01 : Math.PI + 0.01;
    const at = (u: number, v: number, off = 0) => {
      const y = height(v);
      const q = on(side * mix(edge(y), back(y), u), y, off);
      if (y > 0.59) q.setY(y);
      return q;
    };
    const nu = high.n(cut.quilt === 'down' ? 110 : 50);
    const p = new Cloth(true);
    p.sheet((u, v) => at(u, v), [nu, rows], { ...dye, dust, edges: [0, 0, 0.02] });
    const whole = p.whole('soft');
    const index = Array.from((whole.index as THREE.BufferAttribute).array);
    const waist = ABOVE * nu * 6;
    high.add('soft', whole.clone().setIndex(index.slice(0, waist)));
    low.add('soft', whole.clone().setIndex(index.slice(waist)));
    whole.dispose();
    // Its edges have a thickness.
    const rim = cut.stuff === 'wool' ? 0.0055 : 0.0048;
    const from = 0.03;
    const mid = ABOVE / rows;
    high.edge((k) => at(0, mix(from, mid, k)), 30, rim, dye.base);
    low.edge((k) => at(0, mix(mid, 1, k)), 24, rim, dye.base);
    low.edge((k) => at(k, 1), 44, rim, dye.base);
    if (long > 0.3) low.edge((k) => at(1, mix(mid + 0.1, 1, k)), 20, rim, dye.base);

    // The shoulder, straight and a little padded.
    const top = pad(side);
    const cushion = (u: number, v: number) => {
      const rows = cut.quilt === 'rings' ? u * 3 : v * 7;
      const rim = Math.min(1, Math.min(u - 0.16, 0.98 - u) * 8);
      return top(u, v, cut.quilt && rim > 0 ? 0.013 * puff(rows) * Math.sqrt(rim) : 0);
    };
    high.sheet(cushion, cut.quilt === 'rings' ? [36, 30] : cut.quilt ? [16, 60] : [22, 30], {
      ...dye,
      edges: [0.015, 0, 0],
    });
    high.edge((k) => top(1, mix(0.1, 0.9, k), 0.002), 30, 0.004, dye.base);
  }
}

type Cuff = 'plain' | 'turned' | 'strap' | 'ring';

/** A sleeve, whole to the wrist or rolled over the elbow. */
function sewSleeve(
  arm: HungLimb,
  side: Side,
  mats: Mats,
  cut: ArmyCut,
  { rolled, cuff, fine }: { rolled: boolean; cuff: Cuff; fine: boolean },
) {
  const { dye, quilt } = cut;
  const stiff = quilt ? 0.5 : 1;
  // On the upper arm from over the elbow down, on the lower one as far again.
  let bend = (y: number) => ease(y, -0.17, -0.2);
  const folds = (a: number, y: number) =>
    stiff *
      (0.012 * crease(Math.sin(a) * 1.2 + side * 5, y * 15, Math.cos(a) * 1.2) +
        0.005 * noise(Math.sin(a) * 1.5, y * 9 + side * 4, Math.cos(a) * 1.5)) +
    (quilt === 'rings' ? 0.014 * puff(y / 0.062 + 0.5) : 0) +
    (quilt === 'down' ? 0.008 * puff((a / TURN) * 9) : 0) +
    (cut.bellows ? 0.013 * (puff(y / 0.034) - 0.4) * bend(y) : 0);
  const up = new Cloth(fine);
  const foot: Point[] = rolled
    ? [
        [0.084, -0.235],
        [0.089, -0.18],
      ]
    : [
        [0.056, -ARM[0] - 0.03],
        [0.077, -ARM[0] + 0.03],
        [0.087, -0.2],
      ];
  const cap = through([
    ...foot,
    [0.1, -0.1],
    [HEAD, -0.03],
    ...line(4, (t): Point => {
      const a = mix(0.25, Math.PI / 2 - 0.02, t);
      return [Math.cos(a) * HEAD, Math.sin(a) * HEAD];
    }),
  ]);
  const detail: Point = quilt === 'down' ? [64, 24] : quilt || cut.bellows ? [30, 64] : [32, 36];
  up.sheet(
    (u, v) => {
      const a = u * TURN;
      const { x, y } = cap(v);
      const w = x + folds(a, y) * ease(y, 0.02, -0.07);
      return V(Math.sin(a) * w, y, Math.cos(a) * w);
    },
    detail,
    dye,
    true,
  );
  if (rolled) {
    const roll = straight([
      [0, 0.074],
      [0.12, 0.096],
      [0.4, 0.103],
      [0.5, 0.097],
      [0.58, 0.105],
      [0.9, 0.108],
      [1, 0.086],
    ]);
    const high = straight([
      [0, -0.246],
      [0.12, -0.262],
      [0.5, -0.226],
      [0.58, -0.228],
      [0.9, -0.182],
      [1, -0.172],
    ]);
    up.sheet(
      (u, v) => {
        const a = u * TURN;
        const w = roll(v) + 0.004 * noise(Math.sin(a) * 2, v * 3 + side, Math.cos(a) * 2);
        return V(Math.sin(a) * w, high(v) + 0.006 * Math.sin(a + side), Math.cos(a) * w);
      },
      [36, 26],
      { base: dye.worn, worn: '#d9cda4', deep: dye.base, edges: [0, 0.05, 0.08] },
      true,
    );
    up.into(arm.group, mats, 'sleeve');
    return;
  }
  up.into(arm.group, mats, 'sleeve');

  const low = new Cloth(fine);
  bend = (y) => ease(y, -0.12, -0.09);
  const fore = through([
    [0.05, -0.292],
    [0.058, -0.285],
    [0.065, -0.2],
    [0.077, -0.08],
    [0.081, 0.01],
    [0.069, 0.05],
    [0.03, 0.074],
  ]);
  const lower = (a: number, y: number, r: number) => {
    const w = r + folds(a, y) * ease(y, -0.285, -0.22);
    return V(Math.sin(a) * w, y, Math.cos(a) * w);
  };
  low.sheet(
    (u, v) => {
      const { x, y } = fore(v);
      return lower(u * TURN, y, x);
    },
    quilt === 'down' ? [64, 24] : quilt || cut.bellows ? [30, 60] : [30, 32],
    { ...dye, edges: [0, 0.06, 0] },
    true,
  );
  const ring = (y: number, r: number) => (t: number) =>
    V(Math.sin(t * TURN) * r, y, Math.cos(t * TURN) * r);
  const rings = (y: number, r: number, thick: number, colour: string) =>
    low.add('soft', cord(line(30, ring(y, r)).slice(0, -1), thick, true, 6, 1), colour);
  if (cuff === 'turned') {
    // Deep, turned back, red along its top.
    const at = straight([
      [0, 0.056],
      [0.1, 0.071],
      [0.9, 0.084],
      [1, 0.076],
    ]);
    low.sheet(
      (u, v) => ring(mix(-0.295, -0.17, v), at(v))(u),
      [36, 12],
      { ...dye, edges: [0, 0.06, 0.05] },
      true,
    );
    rings(-0.17, 0.083, 0.004, RED);
    for (const k of [0, 1])
      snap(low, ring(-0.21 - k * 0.05, 0.081 - k * 0.004)(side > 0 ? 0.36 : 0.64), 0.0105, BRASS);
  }
  if (cuff === 'plain') {
    low.sheet(
      (u, v) => ring(mix(-0.295, -0.235, v), mix(0.063, 0.069, v))(u),
      [30, 5],
      { ...dye, edges: [0, 0.1, 0.1] },
      true,
    );
    snap(low, ring(-0.262, 0.068)(side > 0 ? 0.36 : 0.64), 0.0085, BRASS);
  }
  if (cuff === 'strap') {
    const on = ring(-0.245, 0.074);
    low.add(
      'soft',
      strap(on, (t) => on(t).setY(0), 0.03, 0.007, low.n(30), { ...dye, base: '#2a211c' }),
    );
    const c = on(side > 0 ? 0.3 : 0.7);
    low.add(
      'metal',
      put(box(0.03, 0.036, 0.009), [c.x * 1.09, c.y, c.z * 1.09], [0, Math.atan2(c.x, c.z), 0]),
      STEEL,
    );
  }
  if (cuff === 'ring') {
    // Where the glove locks on.
    const turned: Point[] = [
      [0.055, -0.3],
      [0.072, -0.298],
      [0.078, -0.29],
      [0.078, -0.268],
      [0.071, -0.26],
      [0.06, -0.258],
    ];
    low.add(
      'metal',
      new THREE.LatheGeometry(
        turned.map(([x, y]) => new THREE.Vector2(x, y)),
        low.n(36),
      ),
      STEEL,
    );
    rings(-0.25, 0.068, 0.006, RED);
  }
  low.into(arm.low, mats, 'sleeve');
}

/* ── What is sewn on ───────────────────────────────────────── */

/** A small block with its edges rounded off. */
const box = (x: number, y: number, z: number) =>
  new RoundedBoxGeometry(x, y, z, 2, Math.min(x, y, z) * 0.32);

/** A star of five points, higher in its middle, each arm with a ridge; it faces +z. */
function starShape(r: number, high: number) {
  const ring = Array.from({ length: 10 }, (_, i) => {
    const a = (i / 10) * TURN;
    const k = i % 2 ? r * 0.4 : r;
    return V(Math.sin(a) * k, Math.cos(a) * k, 0);
  });
  const g: number[] = [];
  const push = (...q: THREE.Vector3[]) => {
    for (const p of q) g.push(p.x, p.y, p.z);
  };
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % 10];
    push(V(0, 0, high), b, a);
    push(a, b, V(b.x, b.y, -high * 0.5));
    push(a, V(b.x, b.y, -high * 0.5), V(a.x, a.y, -high * 0.5));
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(g, 3));
  geo.computeVertexNormals();
  return geo;
}
/** Turns what faces +z to look along `out`, its top up, and moves it to `at`. */
function face(g: THREE.BufferGeometry, at: THREE.Vector3, out: THREE.Vector3, up = V(0, 1, 0)) {
  const z = out.clone().normalize();
  const x = up.clone().cross(z).normalize();
  const m = new THREE.Matrix4().makeBasis(x, z.clone().cross(x), z).setPosition(at);
  return g.applyMatrix4(m);
}
/** Red enamel in a brass edge. */
function star(p: Cloth, at: THREE.Vector3, out: THREE.Vector3, r: number, up?: THREE.Vector3) {
  p.add('metal', face(starShape(r * 1.18, r * 0.16), at, out, up), BRASS);
  const lift = at.clone().addScaledVector(out.clone().normalize(), r * 0.06);
  p.add('metal', face(starShape(r, r * 0.3), lift, out, up), '#b3201a');
}

/** A leather pouch on the belt, its flap shut with a steel stud. */
function pouch(t: Table, a: number, x: number, y: number) {
  const at = t.flat(a, 0.022, 0.026);
  const out = outOf(at);
  const add = (g: THREE.BufferGeometry, up: number, far: number, colour: string, metal = false) =>
    t.belt.add(
      metal ? 'metal' : 'soft',
      face(
        g,
        at
          .clone()
          .addScaledVector(out, far)
          .add(V(0, up, 0)),
        out,
      ),
      colour,
    );
  add(box(x, y, 0.036), -0.008, 0, '#5a3a25');
  add(box(x * 1.07, y * 0.52, 0.042), y * 0.24 - 0.008, 0.001, '#6d472d');
  add(box(0.013, y * 0.5, 0.005), -0.006, 0.022, '#3c2516');
  add(new THREE.SphereGeometry(0.006, 12, 8), -0.018, 0.024, STEEL, true);
}

/** A cloth or leather belt round the waist. */
function belt(t: Table, wide: number, wear: Wear, y = 0.022) {
  const at = (k: number) => {
    const a = k * TURN;
    const w = t.wide(y) + 0.012;
    return V(Math.sin(a) * w, y, Math.cos(a) * w * DEEP);
  };
  t.belt.add(
    'soft',
    strap(at, (k) => outOf(at(k)), wide, 0.008, 60, { ...wear, edges: [0.09, 0, 0] }),
  );
  return at;
}

/** The way of a strap from the hip in front, over the shoulder on `side`, to the hip behind. */
function sash(t: Table, side: Side, off: number, hip = 0.045) {
  const pad = t.pad(side);
  const over = 0.36;
  const [a, b] = [pad(over, 0.16, off), pad(over, 0.84, off)];
  const way = [
    ...line(12, (k) => {
      const q = V(mix(-side * 0.15, a.x, k), mix(hip, a.y, k), 0);
      return t.front(q.x, q.y, off).lerp(a, ease(k, 0.72, 1));
    }),
    ...line(8, (k) => pad(over, mix(0.24, 0.76, k), off)),
    ...line(12, (k) => {
      const q = V(mix(b.x, -side * 0.15, k), mix(b.y, hip, k), 0);
      return t.back(-q.x, q.y, off).lerp(b, ease(k, 0.28, 0));
    }),
  ];
  const curve = new THREE.CatmullRomCurve3(way);
  return (k: number) => curve.getPoint(k);
}
/** Out of the body at a place on such a strap. */
const away = (q: THREE.Vector3) =>
  V(q.x * (q.y > 0.5 ? 0.3 : 1), 6 * Math.max(0, q.y - 0.49), q.z / DEEP).normalize();

/** A board on the shoulder: a stiff strip from the sleeve to the collar. */
function board(t: Table, side: Side, ground: Wear, piping: string, stars: number, from = 0.17) {
  const pad = t.pad(side);
  const half = 0.115;
  const at = (u: number, v: number, off = 0) => {
    // Its inner end comes to a blunt point.
    const thin = mix(0.55, 1, ease(u, 0, 0.16));
    return pad(mix(from, 0.83, u), 0.5 + (v - 0.5) * 2 * half * thin, 0.011 + off);
  };
  t.high.sheet((u, v) => at(u, v), [18, 8], { ...ground, edges: [0.02, 0.06, 0.06] });
  const rim = [
    ...line(4, (k) => at(0, k)),
    ...line(18, (k) => at(k, 1)),
    ...line(4, (k) => at(1, 1 - k)),
    ...line(18, (k) => at(1 - k, 0)),
  ];
  for (let i = 1; i < rim.length; i++)
    if (rim[i].distanceTo(rim[i - 1]) > 1e-4)
      t.high.add('soft', cord([rim[i - 1], rim[i]], 0.0038, false, 6, 1), piping);
  const up = (u: number) => at(u, 0.5, 0.01).sub(at(u, 0.5)).normalize();
  const button = at(0.12, 0.5, 0.004);
  t.high.add(
    'metal',
    face(new THREE.SphereGeometry(0.0115, 14, 8).scale(1, 1, 0.55), button, up(0.12)),
    BRASS,
  );
  for (let i = 0; i < stars; i++) {
    const u = 0.82 - i * 0.24;
    const out = V(side, 0, 0);
    t.high.add('metal', face(starShape(0.0165, 0.005), at(u, 0.5, 0.003), up(u), out), '#e2bd6c');
  }
}

/** A collar folded down: a band that stands, and a leaf whose two points lie on the chest. */
function foldCollar(
  t: Table,
  { open, tip, tall, wear }: { open: number; tip: Point; tall: number; wear: Wear },
) {
  const p = t.high;
  const ring = (s: number, r: number, y: number) => {
    const a = Math.PI + s * (Math.PI - open);
    return V(Math.sin(a) * r, y, Math.cos(a) * r * 0.92);
  };
  const crown = (s: number) => ring(s, 0.134, mix(0.6 + tall, 0.6 + tall * 0.66, s * s));
  // Flat round the back and over the shoulders, then out to its tips on the chest.
  const [x, y, z] = [
    straight([
      [0, 0],
      [0.3, 0.158],
      [0.56, 0.212],
      [0.8, 0.212],
      [1, tip[0]],
    ]),
    straight([
      [0, 0.588],
      [0.3, 0.604],
      [0.56, 0.62],
      [0.8, 0.585],
      [1, tip[1]],
    ]),
    straight([
      [0, -0.186],
      [0.3, -0.132],
      [0.56, 0.006],
      [0.8, 0.14],
      [1, 0.246],
    ]),
  ];
  const hem = (s: number) => {
    const k = Math.abs(s);
    return V(-Math.sign(s) * x(k), y(k), z(k));
  };
  const leaf = (u: number, v: number, off = 0) => {
    const s = u * 2 - 1;
    const q = crown(s).lerp(hem(s), v);
    q.add(
      V(q.x, 0.12, q.z)
        .normalize()
        .multiplyScalar(off + 0.01 * Math.sin(v * Math.PI)),
    );
    const w = t.wide(q.y);
    if (q.z > 0 && Math.abs(q.x) < w) {
      const chest = DEEP * Math.sqrt(w * w - q.x * q.x) + 0.03 + off;
      q.setZ(mix(q.z, Math.max(q.z, chest), ease(v, 0, 0.4)));
    }
    return q;
  };
  p.sheet((u, v) => ring(u * 2 - 1, 0.12, 0.58).lerp(crown(u * 2 - 1), v), [48, 5], wear);
  p.sheet((u, v) => leaf(u, v), [70, 12], { ...wear, edges: [0.02, 0.05, 0.06] });
  p.edge((k) => crown(k * 2 - 1), 48, 0.005, wear.base);
  return leaf;
}

/** The outline of a leaf, in one colour. */
function pipe(p: Cloth, leaf: (u: number, v: number) => THREE.Vector3, r: number, colour: string) {
  const rim = [
    ...line(8, (k) => leaf(0, k)),
    ...line(64, (k) => leaf(k, 1)).slice(1),
    ...line(8, (k) => leaf(1, 1 - k)).slice(1),
  ];
  for (let i = 1; i < rim.length; i++)
    p.add('soft', cord([rim[i - 1], rim[i]], r, false, p.fine ? 6 : 3, 1), colour);
}

/** A collar that stands, closed or open by `open` (radians); gives back its surface. */
function standCollar(
  t: Table,
  {
    open,
    foot,
    top,
    tall,
    wear,
    fill = () => 0,
  }: {
    open: number;
    foot: number;
    top: number;
    tall: number;
    wear: Wear;
    fill?: (v: number) => number;
  },
) {
  const at = (u: number, v: number, off = 0) => {
    const a = Math.PI + (u * 2 - 1) * (Math.PI - open);
    const r = mix(foot, top, v) + fill(v) + off;
    const front = ease(Math.cos(a), 0.2, 1);
    return V(Math.sin(a) * r, 0.578 + tall * v * (1 - 0.14 * front), Math.cos(a) * r * 0.95);
  };
  t.high.sheet((u, v) => at(u, v, 0.004), [64, 24], { ...wear, edges: [0.02, 0, 0.05] });
  t.high.sheet((u, v) => at(u, v, -0.005), [64, 8], wear);
  t.high.edge((k) => at(k, 1), 60, 0.0065, wear.base);
  for (const u of [0, 1]) t.high.edge((k) => at(u, k), 8, 0.0055, wear.base);
  return at;
}

/** A tab on a collar, in red, with its brass edge. */
function tab(
  t: Table,
  at: (u: number, v: number, off?: number) => THREE.Vector3,
  [u0, u1]: Point,
  [v0, v1]: Point,
) {
  const on = (u: number, v: number) => at(mix(u0, u1, u), mix(v0, v1, v), 0.005);
  t.high.sheet(on, [8, 6], { ...REDS, base: RED });
  const rim = [
    ...line(6, (k) => on(k, 0)),
    ...line(6, (k) => on(1, k)),
    ...line(6, (k) => on(1 - k, 1)),
    ...line(6, (k) => on(0, 1 - k)),
  ];
  for (let i = 1; i < rim.length; i++)
    if (rim[i].distanceTo(rim[i - 1]) > 1e-4)
      t.high.add('metal', cord([rim[i - 1], rim[i]], 0.0021, false, 5, 1), BRASS);
}

/** A pocket with a flap, its button and its seams. */
function pocket(t: Table, side: Side, x: number, y: number, wide: number, colour: string) {
  const at = (u: number, v: number, off = 0) => {
    const point = 0.018 * (1 - Math.abs(u * 2 - 1)) * v;
    return t.front(side * (x + (u - 0.5) * wide), y - 0.04 * v - point, 0.01 + 0.004 * v + off);
  };
  const bag = (u: number, v: number) =>
    t.front(side * (x + (u - 0.5) * wide * 0.94), y - 0.012 - 0.115 * v, 0.006);
  const { dye } = t.cut;
  t.high.sheet(bag, [10, 12], { ...dye, edges: [0.05, 0, 0.05] });
  t.high.sheet((u, v) => at(u, v), [12, 6], { ...dye, edges: [0.08, 0, 0.18] });
  const rim = [
    ...line(4, (k) => at(0, k)),
    ...line(12, (k) => at(k, 1)),
    ...line(4, (k) => at(1, 1 - k)),
  ];
  for (let i = 1; i < rim.length; i++)
    if (rim[i].distanceTo(rim[i - 1]) > 1e-4)
      t.high.add('soft', cord([rim[i - 1], rim[i]], 0.0026, false, 5, 1), colour);
  snap(t.high, at(0.5, 0.75, 0.003), 0.0095, BRASS);
}

/** Its front edge turned back over the chest and on down to the hem, in another cloth. */
function facings(t: Table, wear: Wear, breadth: (y: number) => number) {
  const { long } = t.cut;
  for (const side of SIDES) {
    const at = (u: number, y: number) => {
      const roll = Math.sin(Math.min(1, u * 3) * Math.PI * 0.5);
      return t.on(
        side * (t.edge(y) + (u * breadth(y)) / t.wide(y)),
        y,
        0.004 + 0.013 * roll - 0.006 * ease(u, 0.6, 1),
      );
    };
    const run = (p: Cloth, from: number, to: number, rows: number) => {
      p.sheet((u, v) => at(u, mix(from, to, v)), [10, rows], { ...wear, edges: [0.07, 0, 0] });
      p.edge((k) => at(1, mix(from, to, k)), rows, 0.0045, t.cut.dye.base);
      p.edge((k) => at(0, mix(from, to, k)), rows, 0.0045, t.cut.dye.base);
    };
    run(t.high, 0.56, 0, 34);
    run(t.low[side], 0, -long, 28);
  }
}

/** A hard painted plate laid on the coat, its outline in metres. */
function shell(
  p: Cloth,
  outline: Point[],
  on: (x: number, y: number, off: number) => THREE.Vector3,
  colour: string,
  { off = 0.012, thick = 0.014 } = {},
) {
  p.add(
    'metal',
    plate(outline, on, { off, thick, bevel: 0.005, fine: p.fine ? 0.022 : 0.05, cuts: 7 }),
    colour,
  );
}
const mirror = (o: Point[]) => o.map(([x, y]): Point => [-x, y]);

/** Plates over one shoulder, each a little under the one before. */
function pauldron(t: Table, side: Side, many: number, colour: string, stripe?: string) {
  const pad = t.pad(side);
  for (let i = 0; i < many; i++) {
    const from = mix(0.3, 0.86, i / many);
    const to = from + 0.68 / many;
    const lift = 0.02 + 0.008 * (many - i) * (many > 1 ? 1 : 0);
    const at = (u: number, v: number, off = 0) => {
      const rim = Math.min(1, Math.min(u, 1 - u, v, 1 - v) * 9) ** 0.5;
      return pad(
        Math.min(1, mix(from, to, u)),
        mix(0.17, 0.83, v),
        lift - 0.012 + 0.012 * rim + off,
      );
    };
    const paint: Wear = {
      base: colour,
      dye: stripe ? (_, v) => (Math.abs(v - 0.5) < 0.075 ? stripe : colour) : undefined,
    };
    t.hard.add('metal', t.hard.fine ? sheetOf(at, [14, 40], paint) : sheetOf(at, [6, 20], paint));
    const rim = [
      ...line(20, (k) => at(1, k)),
      ...line(6, (k) => at(1 - k, 1)),
      ...line(20, (k) => at(0, 1 - k)),
      ...line(6, (k) => at(k, 0)),
    ];
    for (let k = 1; k < rim.length; k++)
      if (rim[k].distanceTo(rim[k - 1]) > 1e-4)
        t.hard.add('metal', cord([rim[k - 1], rim[k]], 0.0045, false, 6, 1), colour);
  }
}
const sheetOf = (at: (u: number, v: number) => THREE.Vector3, n: Point, wear: Wear) => {
  const p = new Cloth(true);
  p.sheet(at, n, wear);
  return p.whole('soft');
};

/** A ribbed hose along its way, with a steel end at both. */
function hose(p: Cloth, way: THREE.Vector3[], r: number, colour: string) {
  const curve = new THREE.CatmullRomCurve3(way);
  const long = curve.getLength();
  p.add('soft', new THREE.TubeGeometry(curve, p.n(48), r * 0.86, p.n(10)), '#1f1915');
  const many = p.n(long / (r * 0.62)) | 0;
  for (let i = 0; i <= many; i++) {
    const k = i / many;
    const end = i < 2 || i > many - 2;
    p.add(
      end ? 'metal' : 'soft',
      face(
        new THREE.TorusGeometry(
          r * (end ? 1.05 : 0.86),
          r * (end ? 0.4 : 0.28),
          p.fine ? 6 : 4,
          p.fine ? 14 : 9,
        ),
        curve.getPoint(k),
        curve.getTangent(k),
        V(0.3, 0.2, 1),
      ),
      end ? STEEL : colour,
    );
  }
}

/** A turned metal piece looking out of the body. */
function dial(p: Cloth, at: THREE.Vector3, out: THREE.Vector3, profile: Point[], colour: string) {
  const g = new THREE.LatheGeometry(
    profile.map(([x, y]) => new THREE.Vector2(x, y)),
    p.n(32),
  ).rotateX(Math.PI / 2);
  p.add('metal', face(g, at, out), colour);
}

/** Buttons down the front, `x` metres from its middle. */
const buttons = (t: Table, xs: number[], ys: number[], r: number, off = 0.007) => {
  for (const x of xs) for (const y of ys) snap(t.high, t.front(x, y, off), r, BRASS);
};

/* ── Fur ───────────────────────────────────────────────────── */

const BARE: Wear = { base: '#ffffff' };
/** A hair so long, more or less, and shorter where something lies on the fur. */
const hair =
  (t: Table, long: number): Patch['long'] =>
  (p, r) =>
    long * (0.6 + 0.65 * r) * t.press.reduce((k, f) => Math.min(k, f(p)), 1);

/** All of the coat in fur, in front as far as its edges. */
function furBody(t: Table, long: number) {
  const { cut } = t;
  const n = (k: number) => t.high.n(k);
  const round = (u: number, y: number, from = 0, to = 1) => {
    const e = t.edge(y);
    const q = t.on(mix(e, TURN - e, mix(from, to, u)), y);
    return q;
  };
  t.furs.high.push({
    skin: sheet((u, v) => round(u, mix(0.585, -0.02, v)), [n(84), n(30)], BARE),
    hairs: 12000,
    long: hair(t, long),
  });
  for (const side of SIDES) {
    const pad = t.pad(side);
    t.furs.high.push({
      skin: sheet((u, v) => pad(mix(0.2, 1, u), mix(0.04, 0.96, v)), [n(16), n(24)], BARE),
      hairs: 2200,
      long: hair(t, long * 0.9),
      out: 0.8,
    });
    const half = side > 0 ? [0, 0.503] : [0.497, 1];
    t.furs[side].push({
      skin: sheet((u, v) => round(u, mix(0, -cut.long, v), half[0], half[1]), [n(44), n(26)], BARE),
      hairs: Math.round(1500 + 12500 * cut.long),
      long: hair(t, long * 1.15),
    });
  }
}

/** A thick roll of fur along `way`, `r` thick at a place on it (0 to 1). */
function roll(
  way: THREE.Vector3[],
  r: (v: number) => number,
  cells: Point,
  squash = 1.15,
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(way);
  return sheet(
    (u, v) => {
      const c = curve.getPoint(v);
      const go = curve.getTangent(v);
      const out = V(c.x, 0.12, c.z).normalize();
      out.addScaledVector(go, -out.dot(go)).normalize();
      const across = go.clone().cross(out);
      const w = r(v) * (1 + 0.12 * noise(v * 14, 3));
      const a = u * TURN;
      return c
        .addScaledVector(out, Math.cos(a) * w)
        .addScaledVector(across, Math.sin(a) * w * squash);
    },
    cells,
    BARE,
    true,
  );
}

/** A collar of fur: down both fronts to `low`, then through `half`, from one shoulder to the nape. */
function furCollar(
  t: Table,
  {
    low,
    half,
    thin,
    thick,
    hairs,
    long,
    squash,
  }: {
    low: number;
    half: [number, number, number][];
    thin: number;
    thick: number;
    hairs: number;
    long: number;
    squash?: number;
  },
) {
  const down = t.cut.closed ? [] : line(3, (k) => mix(low, 0.42, k));
  const right = [
    ...down.map((y) => t.on(t.edge(y) + 0.14, y, 0.012)),
    ...half.map(([x, y, z]) => V(x, y, z)),
  ];
  const left = right.filter((q) => q.x > 0).map((q) => V(-q.x, q.y, q.z));
  const way = [...right, ...left.reverse()];
  t.furs.high.push({
    skin: roll(
      way,
      (v) =>
        mix(thin, thick, Math.sin(v * Math.PI) ** 1.3) *
        Math.sqrt(Math.max(0.02, Math.min(1, Math.min(v, 1 - v) * 22))),
      [t.high.n(18), t.high.n(80)],
      squash,
    ),
    hairs,
    long: hair(t, long),
    out: 0.8,
  });
}

/** Fur along the front edges under the waist, and round the hem. */
function furEdges(t: Table, r: number, long: number, hem = true) {
  const end = -t.cut.long;
  for (const side of SIDES) {
    const way = line(7, (k) => mix(0.03, end + 0.02, k)).map((y) =>
      t.on(side * (t.edge(y) + 0.09), y, 0.008),
    );
    t.furs[side].push({
      skin: roll(way, () => r, [t.high.n(12), t.high.n(36)]),
      hairs: 2300,
      long: hair(t, long),
      out: 0.8,
    });
    if (!hem) continue;
    const ring = line(12, (k) =>
      t.on(side * mix(t.edge(end) + 0.09, Math.PI - 0.1, k), end + 0.02, 0.006),
    );
    t.furs[side].push({
      skin: roll(ring, () => r * 1.1, [t.high.n(12), t.high.n(48)]),
      hairs: 3000,
      long: hair(t, long),
      out: 0.8,
    });
  }
}

/** The fur of a sleeve: all of it, or a cuff as wide as a hand. */
function furSleeve(
  arm: HungLimb,
  i: number,
  cut: ArmyCut,
  env: THREE.Texture | null,
  fine: boolean,
) {
  if (!cut.fur) return;
  const { pelt, whole } = cut.fur;
  const cells: [number, number] = fine ? [30, 18] : [18, 10];
  const folds = (a: number, y: number) =>
    0.012 * crease(Math.sin(a) * 1.2 + i * 5, y * 7, Math.cos(a) * 1.2);
  const lit = pelt === 'polar';
  const long =
    (m: number, seams: number[] = []): Patch['long'] =>
    (p, r) =>
      m *
      (0.6 + 0.65 * r) *
      seams.reduce((k, y) => Math.min(k, 0.12 + ease(Math.abs(p.y - y), 0.008, 0.045)), 1);
  if (!whole) {
    const cuff = sleeve(
      [
        [0.062, -0.302],
        [0.092, -0.298],
        [0.108, -0.26],
        [0.104, -0.2],
        [0.076, -0.176],
      ],
      cells,
      BARE,
    );
    const m = pelt === 'wolf' ? 0.062 : 0.034;
    growFur(arm.low, [{ skin: cuff, hairs: 2600, long: long(m), out: 0.8 }], pelt, env, { fine });
    return;
  }
  const m = lit ? 0.05 : 0.066;
  const up = sleeve(
    [
      [0.066, -0.365],
      [0.098, -0.34],
      [0.105, -0.24],
      [0.11, -0.1],
      [0.108, 0.0],
      [0.07, 0.06],
    ],
    cells,
    BARE,
    folds,
  );
  const low = sleeve(
    [
      [0.066, -0.262],
      [0.1, -0.272],
      [0.114, -0.248],
      [0.112, -0.16],
      [0.104, -0.04],
      [0.086, 0.045],
    ],
    cells,
    BARE,
    folds,
  );
  growFur(arm.group, [{ skin: up, hairs: 3600, long: long(m, lit ? [-0.16] : []) }], pelt, env, {
    fine,
  });
  growFur(arm.low, [{ skin: low, hairs: 3600, long: long(m, lit ? [-0.11] : []) }], pelt, env, {
    fine,
  });
  if (!lit) return;
  const wire = (on: THREE.Object3D, y: number, r: number, mats: Mats) => {
    const p = new Cloth(fine);
    const ring = line(28, (k) => V(Math.sin(k * TURN) * r, y, Math.cos(k * TURN) * r)).slice(0, -1);
    p.add('glow', cord(ring, 0.0042, true, 6, 1), HOT, 1.5);
    p.into(on, mats, 'army wire');
  };
  return (mats: Mats) => {
    wire(arm.group, -0.16, 0.121, mats);
    wire(arm.low, -0.11, 0.122, mats);
  };
}

/** Presses the fur flat round the waist, for a belt. */
const girdle = (p: THREE.Vector3) =>
  0.1 + 0.9 * (1 - ease(p.y, -0.035, -0.01) * ease(p.y, 0.12, 0.06));

/** What is sewn on each, and how its sleeves end. */
const TRIM: Record<ArmyKind, { cuff: Cuff; sew: (t: Table) => void }> = {
  greatcoat: {
    cuff: 'turned',
    sew: (t) => {
      const { dye } = t.cut;
      facings(t, REDS, (y) => 0.03 + 0.06 * ease(y, 0.05, 0.42) + 0.035 * ease(y, 0, -0.6));
      const leaf = foldCollar(t, { open: 0.66, tip: [0.178, 0.46], tall: 0.075, wear: dye });
      pipe(t.high, leaf, 0.0042, RED);
      tab(t, leaf, [0.025, 0.12], [0.45, 0.9]);
      tab(t, leaf, [0.975, 0.88], [0.45, 0.9]);
      for (const side of SIDES) {
        board(t, side, { base: '#8a7440', worn: '#c9ab66', deep: '#443517' }, RED, 2, 0.4);
        const x = (y: number) => t.edge(y) * t.wide(y) + 0.03 + 0.06 * ease(y, 0.05, 0.42);
        for (const y of [0.36, 0.27, 0.18, 0.09])
          snap(t.high, t.front(side * (x(y) + 0.026), y, 0.005), 0.0135, BRASS);
        // A slanted pocket on the hip.
        const p = t.low[side];
        const flap = (u: number, v: number) =>
          t.on(side * mix(0.95, 1.5, u), -0.07 - 0.055 * v + 0.03 * (u - 0.5), 0.012);
        p.sheet(flap, [12, 6], { ...dye, edges: [0.06, 0.05, 0.16] });
        p.edge((k) => flap(k, 1), 12, 0.0035, dye.deep);
      }
      // Half a belt behind, on two buttons.
      const half = (k: number) => t.back(mix(-0.12, 0.12, k), 0.03, 0.006);
      t.high.add(
        'soft',
        strap(half, (k) => outOf(half(k)), 0.046, 0.008, 20, dye),
      );
      for (const k of [0.07, 0.93])
        snap(t.high, half(k).multiplyScalar(1.03).setY(0.03), 0.0135, BRASS);
      star(t.high, t.front(0.2, 0.33, 0.016), outOf(t.front(0.2, 0.33)), 0.026);
    },
  },
  field: {
    cuff: 'plain',
    sew: (t) => {
      const { dye } = t.cut;
      // Shut to the middle of the chest, as it is pulled over the head.
      const band = (u: number, v: number) =>
        t.front(mix(-0.022, 0.022, u), mix(0.575, 0.2, v), 0.006);
      t.high.sheet(band, [6, 24], { ...dye, edges: [0.1, 0, 0.04] });
      buttons(t, [0], [0.52, 0.43, 0.34, 0.25], 0.0095);
      const neck = standCollar(t, { open: 0.05, foot: 0.128, top: 0.108, tall: 0.062, wear: dye });
      tab(t, neck, [0.03, 0.12], [0.18, 0.82]);
      tab(t, neck, [0.97, 0.88], [0.18, 0.82]);
      for (const side of SIDES) pocket(t, side, 0.125, 0.4, 0.105, dye.deep);
      belt(t, 0.052, STRAP);
      const c = t.front(0, 0.022, 0.024);
      const buckle = box(0.076, 0.058, 0.009);
      t.belt.add('metal', buckle.translate(c.x, c.y, c.z), BRASS);
      star(t.belt, V(c.x, c.y, c.z + 0.007), V(0, 0, 1), 0.02);
      if (t.cut.light) return;
      // His blanket, rolled up and tied, from the left shoulder to the right hip.
      const way = sash(t, 1, 0.045, 0.0);
      const wool: Wear = { base: '#6d6453', worn: '#a69a80', deep: '#2f2a21' };
      const hip = way(0).lerp(way(1), 0.5);
      hip.x -= 0.13;
      hip.y -= 0.05;
      const loop = new THREE.CatmullRomCurve3(
        [...line(26, (k) => way(k)), hip],
        true,
        'centripetal',
      );
      const frame = 1e-3;
      t.belt.add(
        'weave',
        sheetOf(
          (u, v) => {
            const q = loop.getPoint(v % 1);
            const go = loop.getPoint((v + frame) % 1).sub(loop.getPoint((v - frame + 1) % 1));
            const z = away(q);
            const x = go.normalize().clone().cross(z).normalize();
            const a = u * TURN;
            const r = 0.043 + 0.005 * Math.sin(a * 2 + v * 40) + 0.004 * noise(v * 40, a, 3);
            return q.addScaledVector(x, Math.cos(a) * r).addScaledVector(z, Math.sin(a) * r);
          },
          [t.high.n(20), t.high.n(110)],
          wool,
        ),
      );
      for (const k of [0.1, 0.3, 0.62, 0.82, 0.95]) {
        const q = loop.getPoint(k);
        const go = loop.getTangent(k);
        t.belt.add(
          'soft',
          face(
            new THREE.TorusGeometry(0.0455, 0.005, 6, 24).scale(1, 1, 2.2),
            q,
            go,
            V(0.2, 0.3, 1),
          ),
          STRAP.base,
        );
      }
    },
  },
  padded: {
    cuff: 'plain',
    sew: (t) => {
      const { dye } = t.cut;
      const row = (v: number) => 0.007 * puff(v * 2);
      standCollar(t, { open: 0.62, foot: 0.142, top: 0.15, tall: 0.085, wear: dye, fill: row });
      for (const side of SIDES) {
        // A plain band down each front edge, with cloth buttons or their loops.
        const band = (from: number, to: number) => (u: number, v: number) => {
          const y = mix(from, to, v);
          return t.on(side * (t.edge(y) + u * 0.13), y, 0.004 + 0.012 * puff(u * 0.92 + 0.04));
        };
        const wear = { ...dye, edges: [0.08, 0, 0] as [number, number, number] };
        t.high.sheet(band(0.57, 0), [10, 40], wear);
        t.low[side].sheet(band(0, -t.cut.long), [10, 10], wear);
        for (const y of [0.49, 0.37, 0.25, 0.13, 0.01]) {
          const c = t.on(side * (t.edge(y) + 0.065), y, 0.018);
          if (side > 0) snap(t.high, c, 0.015, '#3a3424');
          else {
            const d = t.on(side * (t.edge(y) - 0.09), y, 0.012);
            t.high.add(
              'soft',
              cord([c, d.clone().add(V(0, 0.007, 0)), d, c], 0.003, false, 5, 3),
              dye.deep,
            );
          }
        }
        // A patch pocket, quilted too, half on the hip.
        const bag = (u: number, v: number, off = 0) => {
          const y = mix(0.115, 0.005, v);
          const rim = Math.min(1, Math.min(u, 1 - u) * 8) ** 0.5;
          return t.on(side * mix(0.72, 1.3, u), y, 0.012 + 0.008 * rim + off);
        };
        t.high.sheet((u, v) => bag(u, v), [22, 10], { ...dye, edges: [0.05, 0.1, 0.05] });
        t.high.edge((k) => bag(k, 0), 14, 0.0045, dye.worn);
      }
      // Mended at the elbow side with a paler piece; the star on the heart.
      const at = t.on(0.82, 0.37, 0.018);
      star(t.high, at, outOf(at), 0.028);
    },
  },
  parade: {
    cuff: 'turned',
    sew: (t) => {
      const { dye } = t.cut;
      // Shut over to the right, with red along the edge.
      const x = (y: number) => 0.074 + 0.024 * ease(y, 0.05, 0.45);
      const flap = (u: number, v: number) => {
        const y = mix(0.565, 0.045, v);
        return t.front(mix(-x(y) - 0.022, x(y) + 0.022, u), y, 0.009);
      };
      t.high.sheet(flap, [24, 34], { ...dye, edges: [0.02, 0, 0] });
      for (const u of [0, 1]) t.high.edge((k) => flap(u, k), 34, 0.004, RED);
      for (const y of [0.5, 0.415, 0.33, 0.245, 0.16, 0.085])
        for (const s of SIDES) snap(t.high, t.front(s * x(y), y, 0.012), 0.0135, BRASS);
      const neck = standCollar(t, { open: 0.05, foot: 0.13, top: 0.112, tall: 0.076, wear: dye });
      t.high.edge((k) => neck(k, 1, 0.003), 60, 0.0045, RED);
      tab(t, neck, [0.03, 0.15], [0.2, 0.8]);
      tab(t, neck, [0.97, 0.85], [0.2, 0.8]);
      for (const side of SIDES) {
        board(t, side, { base: '#a98237', worn: '#e0bd70', deep: '#574017' }, RED, 3);
        t.low[side].edge(
          (k) => t.on(side * mix(t.edge(-t.cut.long), Math.PI, k), -t.cut.long, 0.004),
          44,
          0.0045,
          RED,
        );
      }
      belt(t, 0.058, STRAP);
      const c = t.front(0, 0.022, 0.024);
      const frame = new THREE.TorusGeometry(0.042, 0.0055, 6, 4).rotateZ(Math.PI / 4);
      t.belt.add('metal', frame.scale(1.05, 0.85, 1).translate(c.x, c.y, c.z), BRASS);
      t.belt.add(
        'metal',
        cord(
          [V(c.x - 0.03, c.y, c.z + 0.004), V(c.x + 0.03, c.y, c.z + 0.004)],
          0.0035,
          false,
          6,
          1,
        ),
        BRASS,
      );
      // A chest full of medals has no room for the strap and the one star.
      if (t.cut.medals) return;
      const way = sash(t, -1, 0.012);
      t.belt.add(
        'soft',
        strap(way, (k) => away(way(k)), 0.03, 0.006, 70, { ...STRAP, edges: [0.1, 0, 0] }),
      );
      const at = t.front(0.17, 0.37, 0.012);
      star(t.high, at, outOf(at), 0.03);
    },
  },
  polar: {
    cuff: 'strap',
    sew: (t) => {
      const { dye, long } = t.cut;
      const rows = (v: number) => 0.014 * puff(v * 3);
      standCollar(t, { open: 0.6, foot: 0.15, top: 0.185, tall: 0.185, wear: dye, fill: rows });
      const collar = (k: number, v: number) => {
        const a = Math.PI + (k * 2 - 1) * (Math.PI - 0.64);
        const r = mix(0.15, 0.185, v) + 0.006;
        const front = ease(Math.cos(a), 0.2, 1);
        return V(Math.sin(a) * r, 0.578 + 0.185 * v * (1 - 0.14 * front), Math.cos(a) * r * 0.95);
      };
      t.high.add(
        'glow',
        cord(
          line(60, (k) => collar(k, 1 / 3)),
          0.0034,
          false,
          6,
          1,
        ),
        HOT,
        1.5,
      );
      const seams = line(20, (k) => Math.round(k * 20) - 8).map((i) => i * RING);
      for (const side of SIDES) {
        // Warm wires in every other seam.
        for (const y of seams) {
          if (Math.round(y / RING) % 2 || y > 0.45 || y < -long + 0.03) continue;
          const p = y >= 0 ? t.high : t.low[side];
          const from = t.edge(y) + 0.22;
          p.add(
            'glow',
            cord(
              line(p.n(40), (k) => t.on(side * mix(from, Math.PI - 0.12, k), y, 0.0015)),
              0.0032,
              false,
              6,
              1,
            ),
            HOT,
            1.5,
          );
        }
        // A stiff band with steel clasps down the front.
        const band = (from: number, to: number) => (u: number, v: number) => {
          const y = mix(from, to, v);
          return t.flat(side * (t.edge(y) - 0.02 + u * 0.2), y, 0.005 + 0.006 * puff(u));
        };
        const wear: Wear = {
          base: '#2a231d',
          worn: '#6b5a48',
          deep: '#100c09',
          edges: [0.08, 0, 0],
        };
        t.high.sheet(band(0.57, 0), [8, 90], wear);
        t.low[side].sheet(band(0, -long), [8, 80], wear);
        for (const y of [0.43, 0.29, 0.15, 0.01]) {
          const c = band(0.57, 0)(0.5, (0.57 - y) / 0.57);
          const out = outOf(c);
          t.high.add(
            'metal',
            face(box(0.05, 0.03, 0.013), c.addScaledVector(out, 0.007), out),
            STEEL,
          );
        }
        pauldron(t, side, 1, '#5c5f3d', RED);
      }
      const pad = t.pad(1);
      const at = pad(0.62, 0.3, 0.026);
      star(t.high, at, pad(0.62, 0.3, 0.05).sub(at), 0.024);
    },
  },
  orbit: {
    cuff: 'ring',
    sew: (t) => {
      const { dye } = t.cut;
      // The ring the helmet locks into, in the old red paint.
      const ring: Point[] = [
        [0.112, 0.575],
        [0.158, 0.575],
        [0.168, 0.585],
        [0.168, 0.612],
        [0.158, 0.622],
        [0.146, 0.624],
        [0.146, 0.638],
        [0.134, 0.642],
        [0.122, 0.636],
        [0.118, 0.6],
      ];
      const turned = new THREE.LatheGeometry(
        ring.map(([x, y]) => new THREE.Vector2(x, y)),
        t.hard.n(64),
      );
      t.hard.add('metal', turned.scale(1, 1, 0.96), '#8a3123');
      for (let i = 0; i < 8; i++) {
        const a = ((i + 0.5) / 8) * TURN;
        const out = V(Math.sin(a), 0, Math.cos(a));
        t.high.add(
          'metal',
          face(box(0.03, 0.026, 0.014), V(out.x * 0.171, 0.599, out.z * 0.164), out),
          STEEL,
        );
      }
      // Pale panels at the sides, and lacing from the ring to the belt on both sides of the front.
      const pale: Wear = { base: '#7c3226', worn: '#b86f58', deep: '#36130d' };
      for (const side of SIDES) {
        const x = (y: number) => 0.075 + 0.04 * ease(y, 0.05, 0.5);
        const strip = (u: number, v: number) => {
          const y = mix(0.5, 0.05, v);
          return t.front(side * (x(y) + (u - 0.5) * 0.045), y, 0.005);
        };
        t.high.sheet(strip, [6, 30], { ...pale, edges: [0.1, 0.02, 0.02] });
        for (let i = 0; i < 11; i++) {
          const y = 0.485 - i * 0.041;
          const [a, b, c] = [
            t.front(side * (x(y) - 0.022), y, 0.011),
            t.front(side * x(y - 0.02), y - 0.02, 0.013),
            t.front(side * (x(y - 0.04) + 0.022), y - 0.04, 0.011),
          ];
          const d = t.front(side * (x(y) + 0.022), y, 0.011);
          const e = t.front(side * (x(y - 0.04) - 0.022), y - 0.04, 0.011);
          t.high.add('soft', cord([a, b, c], 0.0028, false, 5, 2), '#4a3626');
          t.high.add(
            'soft',
            cord([d, b.clone().multiplyScalar(1.006).setY(b.y), e], 0.0028, false, 5, 2),
            '#4a3626',
          );
          for (const q of [a, d]) snap(t.high, q, 0.0062, STEEL);
        }
      }
      // Air: a regulator on the breastbone, two hoses up to the ring.
      const seat = t.flat(0, 0.3, 0.004);
      const out = V(0, 0, 1);
      dial(
        t.high,
        seat,
        out,
        [
          [0.001, 0.02],
          [0.03, 0.02],
          [0.034, 0.026],
          [0.042, 0.026],
          [0.046, 0.018],
          [0.046, -0.02],
        ],
        STEEL,
      );
      star(t.high, seat.clone().add(V(0, 0, 0.022)), out, 0.024);
      for (const side of SIDES) {
        hose(
          t.high,
          [
            t.flat(side * 0.17, 0.305, 0.016),
            t.flat(side * 0.5, 0.33, 0.034),
            t.flat(side * 0.72, 0.43, 0.036),
            t.flat(side * 0.72, 0.53, 0.05),
            V(side * 0.115, 0.6, 0.13),
          ],
          0.0165,
          '#8a3123',
        );
        // A joint at each shoulder: hoops the arm turns in.
        const pad = t.pad(side);
        for (let i = 0; i < 4; i++) {
          const at = line(t.high.n(26), (k) => pad(0.62 + i * 0.12, mix(0.04, 0.96, k), 0.008));
          t.high.add(
            'soft',
            cord(at, 0.0125, false, t.high.fine ? 8 : 5, 1),
            i % 2 ? '#8a3123' : dye.base,
          );
        }
        pouch(t, side * 1.0, 0.078, 0.086);
      }
      belt(t, 0.05, STRAP);
      const c = t.front(0, 0.022, 0.024);
      t.belt.add('metal', box(0.07, 0.05, 0.014).translate(c.x, c.y, c.z), STEEL);
    },
  },
  iron: {
    cuff: 'strap',
    sew: (t) => {
      const [olive, dark] = ['#666a41', '#4a4c31'];
      const flat = (x: number, y: number, off: number) => t.flat(x / t.wide(y), y, off - 0.002);
      const behind = (x: number, y: number, off: number) =>
        t.flat(Math.PI + x / t.wide(y), y, off - 0.002);
      const breast: Point[] = [
        [0.012, 0.515],
        [0.1, 0.535],
        [0.178, 0.48],
        [0.2, 0.4],
        [0.176, 0.315],
        [0.06, 0.285],
        [0.012, 0.3],
      ];
      for (const o of [breast, mirror(breast)]) shell(t.hard, o, flat, olive);
      // Three bands over the belly, each under the last.
      [0.262, 0.2, 0.138].forEach((y, i) => {
        const w = 0.172 - i * 0.014;
        shell(
          t.hard,
          [
            [-w, y + 0.024],
            [0, y + 0.012],
            [w, y + 0.024],
            [w - 0.008, y - 0.022],
            [0, y - 0.034],
            [-w + 0.008, y - 0.022],
          ],
          flat,
          i % 2 ? dark : olive,
          { off: 0.008 - i * 0.002, thick: 0.011 },
        );
      });
      const blade: Point[] = [
        [0.02, 0.52],
        [0.13, 0.52],
        [0.185, 0.44],
        [0.16, 0.32],
        [0.04, 0.27],
        [0.02, 0.3],
      ];
      for (const o of [blade, mirror(blade)]) shell(t.hard, o, behind, olive);
      for (let i = 0; i < 4; i++)
        shell(
          t.hard,
          [
            [-0.045, 0.235 - i * 0.05],
            [0.045, 0.235 - i * 0.05],
            [0.036, 0.198 - i * 0.05],
            [-0.036, 0.198 - i * 0.05],
          ],
          behind,
          dark,
          { off: 0.006, thick: 0.012 },
        );
      // The star, lit from inside, in a steel ring.
      const heart = flat(0, 0.41, 0.044);
      const out = V(0, 0, 1);
      dial(
        t.high,
        heart,
        out,
        [
          [0.001, -0.002],
          [0.05, -0.002],
          [0.053, 0.01],
          [0.061, 0.012],
          [0.066, 0.006],
          [0.066, -0.026],
        ],
        '#4a423a',
      );
      t.high.add(
        'glow',
        face(starShape(0.043, 0.011), heart.clone().add(V(0, 0, 0.004)), out),
        HOT,
        1.35,
      );
      for (const side of SIDES) {
        pauldron(t, side, 3, olive, side > 0 ? RED : undefined);
        for (const [x, y] of [
          [0.045, 0.5],
          [0.17, 0.45],
          [0.165, 0.34],
          [0.05, 0.31],
        ] as Point[]) {
          const c = flat(side * x, y, 0.028);
          dial(
            t.high,
            c,
            outOf(c),
            [
              [0.001, 0.004],
              [0.006, 0.003],
              [0.0075, -0.004],
            ],
            STEEL,
          );
        }
        // Two plates hanging on the hip.
        for (const [a, w, long] of [
          [0.62, 0.34, 0.165],
          [1.42, 0.38, 0.19],
        ] as const) {
          const at = (x: number, y: number, off: number) =>
            t.flat(side * (a + x * 4), y, off + 0.03 * ease(y, 0, -0.2));
          const half = w / 8;
          shell(
            t.hardLow[side],
            [
              [-half, -0.012],
              [half, -0.012],
              [half * 1.08, -long * 0.8],
              [half * 0.6, -long],
              [-half * 0.6, -long],
              [-half * 1.08, -long * 0.8],
            ],
            at,
            olive,
            { off: 0.004, thick: 0.011 },
          );
        }
      }
      standCollar(t, { open: 0.34, foot: 0.15, top: 0.152, tall: 0.105, wear: t.cut.dye });
      belt(t, 0.056, { base: '#3a2c22', worn: '#80634a', deep: '#17100b' });
      const c = t.front(0, 0.022, 0.03);
      t.belt.add('metal', box(0.09, 0.052, 0.016).translate(c.x, c.y, c.z), STEEL);
      for (const side of SIDES) for (const a of [0.56, 1.12]) pouch(t, side * a, 0.066, 0.076);
    },
  },
  redline: {
    cuff: 'strap',
    sew: (t) => {
      const { dye, long } = t.cut;
      // Shut far over to the left, on a slant, as the old shirts were.
      const x = (y: number) => mix(0.045, 0.135, ease(y, 0.05, 0.58));
      const flap = (u: number, v: number) => {
        const y = mix(0.57, 0.05, v);
        return t.front(mix(-0.16, x(y), u), y, 0.0095 * ease(u, 0, 0.3) + 0.002);
      };
      t.high.sheet(flap, [26, 36], { ...dye, edges: [0.02, 0, 0] });
      t.high.add(
        'glow',
        cord(
          line(40, (k) =>
            flap(1, k)
              .multiplyScalar(1.006)
              .setY(mix(0.57, 0.05, k)),
          ),
          0.0036,
          false,
          6,
          1,
        ),
        HOT,
        1.5,
      );
      for (const y of [0.5, 0.4, 0.3, 0.2, 0.1]) {
        const c = t.front(x(y) - 0.012, y, 0.018);
        t.high.add('metal', face(box(0.056, 0.019, 0.009), c, outOf(c)), STEEL);
        t.high.add('metal', face(box(0.012, 0.027, 0.013), c, outOf(c)), '#5a5149');
      }
      const neck = standCollar(t, { open: 0.5, foot: 0.142, top: 0.176, tall: 0.18, wear: dye });
      t.high.add(
        'glow',
        cord(
          line(60, (k) => neck(k, 1, 0.005)),
          0.0034,
          false,
          6,
          1,
        ),
        HOT,
        1.5,
      );
      tab(t, neck, [0.035, 0.1], [0.2, 0.62]);
      tab(t, neck, [0.965, 0.9], [0.2, 0.62]);
      for (const side of SIDES) {
        const p = t.low[side];
        p.add(
          'glow',
          cord(
            line(30, (k) => t.on(side * t.edge(mix(-0.03, -long, k)), mix(-0.03, -long, k), 0.004)),
            0.0034,
            false,
            6,
            1,
          ),
          HOT,
          1.5,
        );
        // The front corners turned out, red inside.
        const turn = (u: number, v: number) => {
          const y = mix(-0.16, -long, v);
          return t.on(
            side * (t.edge(y) + (u * 0.16 * v) / t.wide(y)),
            y,
            0.005 + 0.012 * Math.sin(Math.min(1, u * 3) * Math.PI * 0.5),
          );
        };
        p.sheet(turn, [8, 26], { ...REDS, base: '#5d1814', edges: [0.05, 0, 0] });
      }
      pauldron(t, -1, 3, '#3d3530');
      board(t, 1, { base: '#5d1814', worn: '#a0503f', deep: '#280807' }, STEEL, 2);
      belt(t, 0.07, { base: '#2a1a13', worn: '#7d5540', deep: '#100906' });
      const c = t.front(0, 0.022, 0.026);
      dial(
        t.belt,
        c,
        V(0, 0, 1),
        [
          [0.001, 0.004],
          [0.04, 0.004],
          [0.043, 0.01],
          [0.05, 0.008],
          [0.05, -0.012],
        ],
        STEEL,
      );
      star(t.belt, c.clone().add(V(0, 0, 0.007)), V(0, 0, 1), 0.031);
    },
  },
  sheepskin: {
    cuff: 'plain',
    sew: (t) => {
      const { dye } = t.cut;
      furCollar(t, {
        low: 0.03,
        half: [
          [0.222, 0.52, 0.15],
          [0.212, 0.6, 0.05],
          [0.16, 0.655, -0.06],
          [0, 0.685, -0.13],
        ],
        thin: 0.03,
        thick: 0.07,
        hairs: 9500,
        long: 0.036,
        squash: 1.3,
      });
      furEdges(t, 0.026, 0.034);
      for (const side of SIDES) {
        // Seams, sewn thick, down the side and under the chest.
        const seam = (p: Cloth, from: number, to: number, a: number) =>
          p.edge((k) => t.on(side * a, mix(from, to, k), 0.004), 30, 0.0042, dye.deep);
        seam(t.high, 0.42, 0, 2.05);
        seam(t.low[side], 0, -0.62, 2.05);
        // A slanted pocket, edged in wool.
        const slit = line(5, (k) => t.on(side * mix(0.98, 1.3, k), mix(0.15, 0.03, k), 0.01));
        t.furs.high.push({
          skin: roll(slit, () => 0.016, [t.high.n(10), t.high.n(14)]),
          hairs: 700,
          long: hair(t, 0.026),
          out: 0.8,
        });
      }
      const yoke = (k: number) => t.on(mix(1.35, TURN - 1.35, k), 0.36, 0.004);
      t.high.edge(yoke, 50, 0.0042, dye.deep);
      const at = t.on(0.98, 0.35, 0.012);
      star(t.high, at, outOf(at), 0.032);
    },
  },
  bear: {
    cuff: 'plain',
    sew: (t) => {
      t.press.push(girdle);
      const way = sash(t, -1, 0.02);
      const lies = line(50, (k) => way(k));
      t.press.push(
        (p) => 0.1 + 0.9 * ease(Math.min(...lies.map((q) => q.distanceTo(p))), 0.03, 0.06),
      );
      furBody(t, 0.07);
      furCollar(t, {
        low: 0,
        half: [
          [0.03, 0.47, 0.262],
          [0.13, 0.52, 0.222],
          [0.215, 0.592, 0.11],
          [0.205, 0.64, -0.03],
          [0.12, 0.668, -0.125],
          [0, 0.678, -0.15],
        ],
        thin: 0.05,
        thick: 0.082,
        hairs: 9000,
        long: 0.092,
      });
      t.belt.add(
        'soft',
        strap(way, (k) => away(way(k)), 0.044, 0.008, 70, { ...STRAP, edges: [0.1, 0, 0] }),
      );
      belt(t, 0.076, STRAP);
      const c = t.front(0, 0.022, 0.026);
      t.belt.add('metal', box(0.1, 0.082, 0.012).translate(c.x, c.y, c.z), BRASS);
      star(t.belt, V(c.x, c.y, c.z + 0.009), V(0, 0, 1), 0.03);
    },
  },
  wolf: {
    cuff: 'plain',
    sew: (t) => {
      const { long } = t.cut;
      furCollar(t, {
        low: 0.12,
        half: [
          [0.25, 0.5, 0.16],
          [0.268, 0.58, 0.03],
          [0.2, 0.655, -0.08],
          [0, 0.69, -0.14],
        ],
        thin: 0.034,
        thick: 0.092,
        hairs: 11500,
        long: 0.098,
      });
      facings(t, { ...REDS, base: '#5d1814' }, () => 0.055);
      for (const side of SIDES)
        for (const [p, from, to] of [
          [t.high, 0.12, 0],
          [t.low[side], 0, -long],
        ] as const)
          p.add(
            'glow',
            cord(
              line(30, (k) => t.on(side * t.edge(mix(from, to, k)), mix(from, to, k), 0.006)),
              0.0034,
              false,
              6,
              1,
            ),
            HOT,
            1.5,
          );
      // A chain holds it over the chest, on a star at each side.
      const [a, b] = SIDES.map((side) => t.on(side * (t.edge(0.27) + 0.12), 0.27, 0.12));
      const hang = new THREE.CatmullRomCurve3(
        line(8, (k) =>
          a
            .clone()
            .lerp(b, k)
            .add(V(0, -0.05 * Math.sin(k * Math.PI), 0.02 * Math.sin(k * Math.PI))),
        ),
      );
      const links = 17;
      for (let i = 0; i <= links; i++) {
        const k = i / links;
        const g = new THREE.TorusGeometry(0.0125, 0.0036, 6, t.high.n(16)).scale(1.35, 1, 1);
        if (i % 2) g.rotateX(Math.PI / 2);
        g.rotateZ(Math.atan2(hang.getTangent(k).y, hang.getTangent(k).x));
        const q = hang.getPoint(k);
        t.high.add('metal', g.translate(q.x, q.y, q.z), STEEL);
      }
      for (const q of [a, b]) star(t.high, q, outOf(q), 0.034);
    },
  },
  icebear: {
    cuff: 'ring',
    sew: (t) => {
      t.press.push(girdle);
      const seams = [0.4, 0.27, 0.14, -0.12];
      t.press.push((p) =>
        seams.reduce((k, y) => Math.min(k, 0.12 + ease(Math.abs(p.y - y), 0.008, 0.05)), 1),
      );
      // Shut under a band of leather, with steel clasps.
      t.press.push((p) => (p.z > 0 ? ease(Math.abs(p.x), 0.045, 0.075) : 1));
      furBody(t, 0.052);
      const from = 0.2;
      for (const y of seams) {
        const p = (k: number) => t.on(k, y, 0.019);
        if (y > 0)
          t.high.add(
            'glow',
            cord(
              line(70, (k) => p(mix(from, TURN - from, k))),
              0.0042,
              false,
              6,
              1,
            ),
            HOT,
            1.5,
          );
        else
          for (const side of SIDES)
            t.low[side].add(
              'glow',
              cord(
                line(36, (k) => p(side * mix(from + 0.1, Math.PI, k))),
                0.0042,
                false,
                6,
                1,
              ),
              HOT,
              1.5,
            );
      }
      const band = (u: number, v: number) =>
        t.front(mix(-0.05, 0.05, u), mix(0.55, 0.05, v), 0.014);
      t.high.sheet(band, [10, 30], {
        base: '#3a2c22',
        worn: '#80634a',
        deep: '#17100b',
        edges: [0.12, 0, 0],
      });
      for (const y of [0.45, 0.335, 0.205, 0.1]) {
        const c = t.front(0, y, 0.022);
        t.high.add('metal', face(box(0.085, 0.024, 0.011), c, outOf(c)), STEEL);
        t.high.add('metal', face(box(0.018, 0.036, 0.015), c, outOf(c)), '#5a5149');
      }
      furCollar(t, {
        low: 0,
        half: [
          [0.035, 0.585, 0.2],
          [0.15, 0.628, 0.13],
          [0.188, 0.65, 0],
          [0.13, 0.668, -0.12],
          [0, 0.675, -0.155],
        ],
        thin: 0.052,
        thick: 0.066,
        hairs: 6500,
        long: 0.062,
      });
      belt(t, 0.064, { base: '#3a2c22', worn: '#80634a', deep: '#17100b' });
      const c = t.front(0, 0.022, 0.028);
      t.belt.add('metal', box(0.1, 0.066, 0.016).translate(c.x, c.y, c.z), STEEL);
      star(t.belt, V(c.x, c.y, c.z + 0.011), V(0, 0, 1), 0.024);
      for (const side of SIDES) pouch(t, side * 0.72, 0.07, 0.08);
    },
  },
  sable: {
    cuff: 'plain',
    sew: (t) => {
      furBody(t, 0.066);
      furCollar(t, {
        low: 0.06,
        half: [
          [0.24, 0.5, 0.165],
          [0.262, 0.58, 0.03],
          [0.198, 0.645, -0.085],
          [0, 0.675, -0.145],
        ],
        thin: 0.042,
        thick: 0.084,
        hairs: 21000,
        long: 0.04,
      });
      furEdges(t, 0.03, 0.075, false);
    },
  },
  cosmonaut: {
    cuff: 'ring',
    sew: (t) => {
      const { dye } = t.cut;
      const [cream, rubber, bronze] = ['#b9ac8c', '#3a2f28', '#8a6a3e'];
      // The broad ring the glass sits on, with its bolts, over a roll of padding.
      const seat: Point[] = [
        [0.12, 0.566],
        [0.186, 0.56],
        [0.2, 0.572],
        [0.2, 0.592],
        [0.186, 0.604],
        [0.178, 0.606],
        [0.176, 0.624],
        [0.166, 0.63],
        [0.15, 0.628],
        [0.142, 0.6],
      ];
      t.high.add(
        'metal',
        new THREE.LatheGeometry(
          seat.map(([x, y]) => new THREE.Vector2(x, y)),
          t.high.n(72),
        ),
        bronze,
      );
      const round = (y: number, r: number) => (k: number) =>
        V(Math.sin(k * TURN) * r, y, Math.cos(k * TURN) * r * 0.97);
      t.high.add(
        'soft',
        cord(line(t.high.n(48), round(0.548, 0.178)).slice(0, -1), 0.024, true, 10, 1),
        dye.base,
      );
      for (let i = 0; i < 16; i++) {
        const a = ((i + 0.5) / 16) * TURN;
        const out = V(Math.sin(a), 0, Math.cos(a));
        t.high.add(
          'metal',
          face(
            new THREE.CylinderGeometry(0.0085, 0.0085, 0.012, 6).rotateX(Math.PI / 2),
            V(out.x * 0.202, 0.582, out.z * 0.202),
            out,
          ),
          '#5d564d',
        );
      }
      // Laced from the ring to the belt, over a tongue of darker cloth.
      const tongue = (u: number, v: number) =>
        t.front(mix(-0.03, 0.03, u), mix(0.54, 0.05, v), 0.004);
      t.high.sheet(tongue, [8, 30], { ...dye, base: dye.deep });
      for (const side of SIDES) {
        const flap = (u: number, v: number) =>
          t.front(side * mix(0.024, 0.066, u), mix(0.545, 0.05, v), 0.008);
        t.high.sheet(flap, [6, 30], { ...dye, edges: [0.18, 0, 0] });
        t.high.edge((k) => flap(0, k), 30, 0.0045, dye.worn);
      }
      for (let i = 0; i < 15; i++) {
        const y = 0.525 - i * 0.032;
        for (const side of SIDES) {
          snap(t.high, t.front(side * 0.036, y, 0.011), 0.0058, BRASS);
          t.high.add(
            'soft',
            cord(
              [
                t.front(side * 0.036, y, 0.014),
                t.front(0, y - 0.016, 0.017 + side * 0.001),
                t.front(-side * 0.036, y - 0.032, 0.014),
              ],
              0.0032,
              false,
              5,
              2,
            ),
            '#cbbd9a',
          );
        }
      }
      // Seams that hold it in shape, taped over: down the ribs and across the shoulders.
      for (const side of SIDES) {
        for (const x of [0.115, 0.2])
          t.high.edge((k) => t.front(side * x, mix(0.5, 0.05, k), 0.004), 34, 0.0055, dye.worn);
        for (const x of [0.06, 0.15])
          t.high.edge((k) => t.back(side * x, mix(0.52, 0.05, k), 0.004), 34, 0.0055, dye.worn);
        // Hoops the arm turns in.
        const pad = t.pad(side);
        for (let i = 0; i < 4; i++) {
          const at = line(t.high.n(26), (k) => pad(0.62 + i * 0.12, mix(0.04, 0.96, k), 0.007));
          t.high.add('soft', cord(at, 0.0135, false, t.high.fine ? 8 : 5, 1), dye.base);
        }
      }
      // What keeps him alive, on his chest: an enamel box, two dials, a tap, a red lamp.
      const c = t.flat(0, 0.3, 0.062);
      const out = V(0, 0, 1);
      const on = (x: number, y: number, z = 0) => V(c.x + x, c.y + y, c.z + z);
      const block = (x: number, y: number, z: number, w: number, h: number, d: number) =>
        new RoundedBoxGeometry(w, h, d, t.hard.n(4), 0.014).translate(c.x + x, c.y + y, c.z + z);
      t.hard.add('metal', block(0, 0, 0, 0.25, 0.165, 0.09), cream);
      t.high.add('metal', block(0, 0.004, 0.012, 0.262, 0.018, 0.1), '#5d564d');
      const gauge = (x: number, r: number) => {
        dial(
          t.high,
          on(x, 0.044, 0.045),
          out,
          [
            [r * 0.86, 0.004],
            [r * 0.9, 0.012],
            [r * 1.06, 0.012],
            [r * 1.12, 0.004],
            [r * 1.12, -0.004],
          ],
          bronze,
        );
        t.high.add(
          'soft',
          face(new THREE.CircleGeometry(r * 0.9, 28), on(x, 0.044, 0.0495), out),
          '#d8ccaa',
        );
        for (let i = 0; i < 9; i++) {
          const a = mix(-2.2, 2.2, i / 8);
          t.high.add(
            'soft',
            box(0.0022, r * 0.2, 0.001)
              .translate(0, r * 0.68, 0)
              .rotateZ(-a)
              .translate(c.x + x, c.y + 0.044, c.z + 0.0503),
            '#3a2417',
          );
        }
        t.high.add(
          'soft',
          box(0.003, r * 0.72, 0.001)
            .translate(0, r * 0.28, 0)
            .rotateZ(x > 0 ? 0.9 : -0.5)
            .translate(c.x + x, c.y + 0.044, c.z + 0.052),
          '#8f2018',
        );
      };
      gauge(-0.062, 0.031);
      gauge(0.02, 0.031);
      t.high.add(
        'glow',
        face(new THREE.SphereGeometry(0.011, 16, 10), on(0.085, 0.05, 0.046), out),
        HOT,
        1.4,
      );
      star(t.high, on(-0.062, -0.042, 0.046), out, 0.024);
      const wheel = on(0.05, -0.042, 0.068);
      t.high.add(
        'metal',
        face(new THREE.TorusGeometry(0.027, 0.0055, 8, 28), wheel, out),
        '#8f2018',
      );
      for (const a of [0, Math.PI / 3, (2 * Math.PI) / 3])
        t.high.add(
          'metal',
          box(0.052, 0.006, 0.005).rotateZ(a).translate(wheel.x, wheel.y, wheel.z),
          '#8f2018',
        );
      dial(
        t.high,
        on(0.05, -0.042, 0.045),
        out,
        [
          [0.001, 0.026],
          [0.009, 0.026],
          [0.009, 0],
        ],
        STEEL,
      );
      // Two thick hoses to the ring, and two that go round to the bottles behind.
      for (const side of SIDES) {
        hose(
          t.high,
          [
            on(side * 0.075, 0.08, 0),
            on(side * 0.092, 0.135, 0.036),
            on(side * 0.1, 0.2, 0.024),
            V(side * 0.092, 0.55, 0.235),
            V(side * 0.082, 0.594, 0.176),
          ],
          0.0185,
          rubber,
        );
        const away = (a: number, y: number, off: number) => t.flat(side * a, y, off);
        hose(
          t.high,
          [
            on(side * 0.12, -0.03, 0),
            on(side * 0.165, -0.05, -0.005),
            away(1.02, 0.17, 0.05),
            away(1.5, 0.15, 0.052),
            away(2.1, 0.2, 0.05),
            away(2.6, 0.25, 0.05),
          ],
          0.0175,
          rubber,
        );
      }
      belt(t, 0.058, STRAP);
      const b = t.front(0, 0.022, 0.026);
      t.belt.add('metal', box(0.078, 0.06, 0.013).translate(b.x, b.y, b.z), STEEL);
      // The line that ties him to the ship, in a coil at his hip.
      for (let i = 0; i < 5; i++) {
        const q = t.flat(-0.95, -0.045, 0.034 + i * 0.006);
        t.belt.add(
          'soft',
          face(
            new THREE.TorusGeometry(0.056 + 0.003 * (i % 2), 0.0065, 8, 30).scale(0.8, 1.15, 1),
            q,
            outOf(q),
          ),
          i % 2 ? '#b7a57c' : '#a08c62',
        );
      }
      const hook = t.flat(-0.95, 0.022, 0.04);
      t.belt.add(
        'metal',
        face(new THREE.TorusGeometry(0.021, 0.0048, 8, 24).scale(0.8, 1.3, 1), hook, outOf(hook)),
        BRASS,
      );
      pouch(t, 0.95, 0.08, 0.09);
    },
  },
  labcoat: {
    cuff: 'plain',
    sew: (t) => {
      const { dye } = t.cut;
      const horn = '#5a4632';
      facings(t, dye, (y) => 0.028 + 0.055 * ease(y, 0.1, 0.42));
      foldCollar(t, { open: 0.7, tip: [0.172, 0.45], tall: 0.05, wear: dye });
      for (const y of [0.24, 0.13, 0.03])
        snap(t.high, t.front(t.edge(y) * t.wide(y) + 0.018, y, 0.02), 0.0095, horn);
      for (const side of SIDES) {
        // A big patch pocket on the hip, pulled out of shape by what is in it.
        const p = t.low[side];
        const bag = (u: number, v: number, off = 0) => {
          const full = Math.sin(u * Math.PI) * Math.sin(Math.min(1, v * 1.3) * Math.PI * 0.6);
          return t.on(
            side * mix(0.78, 1.42, u),
            -0.1 - 0.15 * v - 0.008 * Math.sin(u * Math.PI) * (1 - v),
            0.007 + 0.016 * full + off,
          );
        };
        p.sheet((u, v) => bag(u, v), [16, 14], { ...dye, edges: [0.05, 0.07, 0.05] });
        p.edge((k) => bag(k, 0, 0.002), 16, 0.004, dye.worn);
        // Old stains: ink, coffee, something that burned.
        const [a, y] = side > 0 ? [0.6, -0.36] : [1.0, -0.42];
        const spot = (u: number, v: number) => {
          const k =
            v * (0.034 + 0.012 * noise(Math.sin(u * TURN) * 2, Math.cos(u * TURN) * 2, side));
          return t.on(
            side * a + (Math.sin(u * TURN) * k) / 0.28,
            y + Math.cos(u * TURN) * k,
            0.0025,
          );
        };
        p.sheet(spot, [20, 4], { base: side > 0 ? '#7d6a4c' : '#4a4a52' });
      }
      // On the breast the pocket with his pens in it, and the small red star.
      const breast = (u: number, v: number, off = 0) =>
        t.front(0.152 + 0.078 * u, mix(0.375, 0.28, v), 0.007 + off);
      t.high.sheet((u, v) => breast(u, v), [10, 10], { ...dye, edges: [0.06, 0.08, 0.06] });
      t.high.edge((k) => breast(k, 0, 0.002), 10, 0.0032, dye.worn);
      ['#8f2018', '#2f4a5c', '#2b2119'].forEach((ink, i) => {
        const [low, high] = [
          breast(0.24 + i * 0.22, 0.2, 0.007),
          breast(0.24 + i * 0.22, -0.32 - 0.1 * (i % 2), 0.007),
        ];
        t.high.add('soft', cord([low, high], 0.0042, false, 8, 2), ink);
        const clip = low.clone().lerp(high, 0.72).add(outOf(high).multiplyScalar(0.005));
        t.high.add(
          'metal',
          cord([clip, high.clone().add(outOf(high).multiplyScalar(0.004))], 0.0016, false, 5, 1),
          STEEL,
        );
      });
      const pinned = t.front(-0.19, 0.4, 0.016);
      star(t.high, pinned, outOf(pinned), 0.018);
      const half = (k: number) => t.back(mix(-0.11, 0.11, k), 0.03, 0.006);
      t.high.add(
        'soft',
        strap(half, (k) => outOf(half(k)), 0.04, 0.007, 20, dye),
      );
      for (const k of [0.07, 0.93])
        snap(t.high, half(k).multiplyScalar(1.03).setY(0.03), 0.0095, horn);
    },
  },
  chemist: {
    cuff: 'plain',
    sew: (t) => {
      const { dye, long } = t.cut;
      const rubber: Wear = { base: '#4b2a1c', worn: '#8a5a3c', deep: '#1d0f09', folds: 0.5 };
      standCollar(t, { open: 0.05, foot: 0.128, top: 0.108, tall: 0.062, wear: dye });
      // Buttoned at the shoulder, so nothing spills into it.
      for (const [x, y] of [
        [0.07, 0.545],
        [0.115, 0.545],
        [0.16, 0.54],
      ])
        snap(t.high, t.front(x, y, 0.006), 0.0095, STEEL);
      // The bib goes wider down to the waist, where the apron goes round to his sides.
      const wide = (y: number) => mix(0.115, 0.25, ease(y, 0.36, 0.1));
      const bib = (u: number, v: number) => {
        const y = mix(0.43, 0, v);
        const x = mix(-1, 1, u) * wide(y);
        return t.front(x, y - 0.006 * (1 - v) * Math.cos((u - 0.5) * Math.PI), 0.016);
      };
      t.belt.sheet(bib, [26, 26], { ...rubber, edges: [0.02, 0.05, 0] });
      for (const u of [0, 1]) t.belt.edge((k) => bib(u, k), 26, 0.0055, rubber.base);
      t.belt.edge((k) => bib(k, 0), 26, 0.0065, rubber.base);
      for (const side of SIDES) {
        // Two halves under the waist, the left one over the right.
        const skirt = (u: number, v: number) => {
          const y = mix(0, -long - 0.06, v);
          const inner = -0.12;
          const outer = 0.25 / t.wide(0) + 0.2 * v;
          return t.on(side * mix(inner, outer, u), y, 0.017 + (side > 0 ? 0.006 : 0));
        };
        const p = t.beltLow[side];
        p.sheet(skirt, [24, 30], { ...rubber, edges: [0.03, 0.03, 0.04] });
        for (const u of [0, 1]) p.edge((k) => skirt(u, k), 24, 0.005, rubber.base);
        p.edge((k) => skirt(k, 1), 24, 0.0055, rubber.base);
        // The straps of the bib, over the shoulders.
        const pad = t.pad(side);
        const over = [
          bib(side > 0 ? 0.93 : 0.07, 0.03),
          t.front(side * 0.125, 0.49, 0.012),
          pad(0.3, 0.2, 0.012),
          pad(0.26, 0.5, 0.012),
          pad(0.3, 0.8, 0.012),
          t.back(-side * 0.1, 0.42, 0.012),
          t.back(side * 0.02, 0.24, 0.013),
          t.back(side * 0.12, 0.05, 0.013),
        ];
        const way = new THREE.CatmullRomCurve3(over);
        const at = (k: number) => way.getPoint(k);
        t.belt.add(
          'soft',
          strap(at, (k) => away(at(k)), 0.03, 0.006, t.belt.n(60), STRAP),
        );
        const c = over[0].clone().add(outOf(over[0]).multiplyScalar(0.008));
        t.belt.add(
          'metal',
          face(new THREE.TorusGeometry(0.017, 0.0032, 6, 22), c, outOf(c)),
          STEEL,
        );
      }
      belt(t, 0.036, STRAP);
      // A pocket on the bib: a rubber hose, two glass tubes, a small star.
      const pouchy = (u: number, v: number, off = 0) =>
        t.front(
          mix(-0.075, 0.075, u),
          mix(0.3, 0.2, v),
          0.022 + 0.008 * Math.sin(u * Math.PI) + off,
        );
      t.belt.sheet((u, v) => pouchy(u, v), [14, 10], { ...rubber, edges: [0.05, 0.06, 0.05] });
      t.belt.edge((k) => pouchy(k, 0, 0.002), 14, 0.004, rubber.base);
      ['#7fa05a', '#b5702c'].forEach((brew, i) => {
        const [low, high] = [
          pouchy(0.24 + i * 0.17, 0.3, -0.004),
          pouchy(0.24 + i * 0.17, -0.62, -0.002),
        ];
        t.belt.add('glass', cord([low, low.clone().lerp(high, 0.8)], 0.0075, false, 10, 2), brew);
        t.belt.add(
          'glass',
          cord([low.clone().lerp(high, 0.8), high], 0.0078, false, 10, 2),
          '#c9c4b0',
        );
        t.belt.add(
          'soft',
          cord([high, high.clone().add(V(0, 0.012, 0))], 0.0072, false, 8, 1),
          '#6b4a2c',
        );
      });
      const pinned = t.front(0.07, 0.385, 0.022);
      star(t.belt, pinned, outOf(pinned), 0.018);
    },
  },
};

/** Heavy boots for somewhere without weight: soft to the ankle, two straps, a steel toe, a sole of lead. */
export function spaceBoot(leg: HungLimb, side: 1 | -1, mats: Mats, fine = true) {
  const mine = bikerMats(mats, 'leather');
  const hide: Wear = { base: '#4a3323', worn: '#9c7350', deep: '#1d120b', folds: 0.8 };
  const p = new Cloth(fine);
  const shaft = through([
    [0.062, -LEG[1] - 0.012],
    [0.074, -0.4],
    [0.086, -0.34],
    [0.1, -0.27],
    [0.108, -0.235],
    [0.1, -0.225],
    [0.086, -0.25],
  ]);
  const on = (a: number, v: number, off = 0) => {
    const { x, y } = shaft(v);
    const w = x + off + 0.004 * noise(Math.sin(a) * 1.8, y * 9 + side, Math.cos(a) * 1.8);
    return V(Math.sin(a) * w, y, Math.cos(a) * w * 1.06);
  };
  p.sheet((u, v) => on(u * TURN, v), [30, 24], { ...hide, edges: [0, 0, 0.08] }, true);
  for (const v of [0.24, 0.52]) {
    p.add(
      'soft',
      strap(
        (k) => on(k * TURN, v, 0.004),
        (k) => outOf(on(k * TURN, v)),
        0.03,
        0.007,
        p.n(36),
        STRAP,
      ),
    );
    const c = on(side * 0.9, v, 0.012);
    p.add('metal', face(box(0.034, 0.04, 0.009), c, outOf(c)), STEEL);
  }
  p.into(leg.low, mine, 'shin');
  riderFoot(leg, mine);
  // Under it the lead, over its toe the steel.
  const q = new Cloth(fine);
  const print = (more: number) =>
    line(40, (k): Point => {
      const a = k * TURN;
      const z = 0.045 - Math.cos(a) * (0.142 + more);
      return [Math.sin(a) * (0.062 + more) * (1 + 0.12 * ease(z, 0, 0.12)), z];
    }).slice(1);
  q.add(
    'metal',
    plate(print(0.004), (x, z, off) => V(x, off - 0.088, z), { off: 0, thick: 0.03, fine: 1 }),
    '#57524c',
  );
  const toe = (u: number, v: number) => {
    const a = mix(-1.45, 1.45, u);
    const b = mix(0, 1.25, v);
    return V(
      Math.sin(a) * 0.064 * Math.cos(b),
      -0.056 + 0.062 * Math.sin(b),
      0.1 + Math.cos(a) * 0.087 * Math.cos(b),
    );
  };
  q.add('metal', sheet(toe, [q.n(24), q.n(10)], { base: '#6e665c' }));
  q.into(leg.tip, mats, 'boot');
}

const BOOT: Wear = { base: '#1d1713', worn: '#6a584a', deep: '#080605', folds: 0.8 };

/** From the knee down: the soldier's tall boot, plain, soft at the ankle, with a round toe. */
export function armyBoot(leg: HungLimb, side: 1 | -1, mats: Mats, fine = true) {
  const mine = bikerMats(mats, 'leather');
  const p = new Cloth(fine);
  const shaft = through([
    [0.058, -LEG[1] - 0.012],
    [0.063, -0.41],
    [0.074, -0.33],
    [0.088, -0.24],
    [0.097, -0.15],
    [0.1, -0.1],
    [0.094, -0.096],
    [0.084, -0.12],
  ]);
  p.sheet(
    (u, v) => {
      const a = u * TURN;
      const { x, y } = shaft(v);
      const w =
        x +
        0.007 * Math.sin(y * 80 + 1.4 * Math.sin(a + side)) * ease(y, -0.29, -0.4) +
        0.005 * noise(Math.sin(a) * 1.8, y * 8 + side, Math.cos(a) * 1.8);
      // Cut a little higher in front.
      return V(Math.sin(a) * w, y + 0.02 * Math.cos(a) * ease(v, 0.6, 1), Math.cos(a) * w * 1.06);
    },
    [30, 36],
    { ...BOOT, edges: [0, 0, 0.05] },
    true,
  );
  p.into(leg.low, mine, 'shin');
  riderFoot(leg, mine);
}

/** Which one, and how it is worn. */
export interface ArmyWear {
  kind: ArmyKind;
  /** All he was ever given, on his chest; for one that is shut. */
  medals?: boolean;
  /** Another cloth than its own. */
  dye?: Dye;
  /** Its sleeves rolled up over the elbows, if they can be. */
  rolled?: boolean;
  /** A field shirt without the blanket rolled over it, so that its back is free. */
  light?: boolean;
}
/** Whether the robot's own arms show under it from the elbow. */
export const armyRolled = ({ kind, rolled }: ArmyWear) => !!rolled && ARMY[kind].rolls;

/**
 * Puts it on. `paint` is the old paint of its armour. Gives back the two halves under the waist, which
 * swing with the legs (`stride`).
 */
export function armyCoat(
  top: THREE.Group,
  arms: [HungLimb, HungLimb],
  mats: Mats,
  paint: THREE.Material,
  wear: ArmyWear,
  fine = true,
): THREE.Group[] {
  const cut = {
    ...armyCut(wear.kind),
    ...(wear.dye && { dye: wear.dye }),
    medals: wear.medals,
    light: wear.light,
  };
  const { cuff, sew } = TRIM[wear.kind];
  const mine = armyMats(mats, cut.stuff);
  const armour = { ...mats, metal: paint };
  const t = table(cut, fine);
  sewBody(t);
  sew(t);
  if (cut.medals) {
    const pins = new Cloth(fine);
    pinMedals(pins, t.front);
    pins.into(top, mine, 'army medals');
  }
  t.high.into(top, mine, 'army');
  t.belt.into(top, mats, 'army belt');
  t.hard.into(top, armour, 'army plates');
  const { envMap: env } = mats.soft as THREE.MeshStandardMaterial;
  SIDES.forEach((side, i) => {
    sewSleeve(arms[i], side, mine, cut, { rolled: armyRolled(wear), cuff, fine });
    furSleeve(arms[i], i, cut, env, fine)?.(mine);
  });
  if (cut.fur) growFur(top, t.furs.high, cut.fur.pelt, env, { fine });
  return SIDES.map((side) => {
    const tail = new THREE.Group();
    t.low[side].into(tail, mine, 'army tail');
    t.beltLow[side].into(tail, mats, 'army belt');
    t.hardLow[side].into(tail, armour, 'army plates');
    if (cut.fur) growFur(tail, t.furs[side], cut.fur.pelt, env, { fine, hem: -cut.long });
    top.add(tail);
    return tail;
  });
}

const knee = new THREE.Vector3();
const turned = new THREE.Quaternion();
/**
 * Each half goes with the thigh in it, as far as its knee is, so no knee comes through however far he
 * steps; the walk only stirs its hem. It leans from the waist down, so the belt stays shut.
 */
export function stride(
  tails: THREE.Group[],
  chest: THREE.Object3D,
  legs: HungLimb[],
  t: number,
  w: number,
) {
  tails.forEach((tail, i) => {
    const { group, low } = legs[i];
    // The knee as the coat sees it: the chest turns against the hips.
    knee.copy(low.position).applyQuaternion(group.quaternion).add(group.position);
    knee.applyQuaternion(turned.copy(chest.quaternion).invert());
    // A little less than the knee: the hip is lower than the waist, so the seat goes less far.
    const step =
      clamp((-0.9 * knee.z) / Math.max(0.2, -knee.y), -1.1, 1.1) + w * 0.02 * Math.sin(t * 13 + i);
    const wide = clamp((knee.x - group.position.x) / Math.max(0.2, -knee.y), -0.4, 0.4);
    const out = wide + (i ? -1 : 1) * (0.01 * Math.sin(t * 1.1 + i) + 0.04 * w);
    tail.matrixAutoUpdate = false;
    tail.matrix.set(1, -out, 0, 0, 0, 1, 0, 0, 0, step, 1, 0, 0, 0, 0, 1);
    tail.matrixWorldNeedsUpdate = true;
  });
}
