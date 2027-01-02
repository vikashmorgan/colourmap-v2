/**
 * The bare robots of the Rebels (docs/specs/drive-mothership.md, "The Rebels"), asked 2026-12-26 with
 * a picture of the Hunter: "Show me more robot heads like that without the cowboy hat … also like
 * without clothes under the jacket, so it's all like robotic breastplate, and without the scarf, just
 * to see variations." One of the heads of `rebel-heads.ts`, a plated neck and chest, and an open jacket.
 *
 * On the Hunter's bones and in his cut: 1.8 m tall before `rebels.ts` scales it, +z the way he faces.
 */

import * as THREE from 'three';
import type { AlienName, SkinName } from '@/components/aliens/looks';
import type { Shades } from '@/components/aliens/shades';
import { alienFlesh, alienTone } from '@/components/aliens/worn';
import {
  type ArmyWear,
  armyBoot,
  armyCoat,
  armyCut,
  armyRolled,
  spaceBoot,
  stride,
} from '@/components/mothership/army-coats';
import { bent } from '@/components/mothership/bend';
import {
  armsShow,
  type BikerWear,
  bikerBoot,
  bikerJacket,
  bikerMats,
  cutOf,
} from '@/components/mothership/biker-jackets';
import {
  BELT,
  bones,
  bootFoot,
  type Dressed,
  follow,
  gloves,
  layBack,
} from '@/components/mothership/cowboy';
import {
  corduroyMats,
  forearmsShow,
  type GroovyKind,
  groovyClothes,
  groovyCut,
} from '@/components/mothership/groovy';
import { type HungLimb, LEG, SOLE } from '@/components/mothership/lantern-suit';
import { BRONZE, DARK, type Mats, STEEL } from '@/components/mothership/metals';
import { type BodyKind, robotArm, robotChest } from '@/components/mothership/rebel-body';
import { crateChest } from '@/components/mothership/rebel-crate';
import { frameHand, shellForearm } from '@/components/mothership/rebel-hands';
import { type HeadChoice, type HeadKind, rebelHead } from '@/components/mothership/rebel-heads';
import { type CoatKind, captainCoat, pilotJacket } from '@/components/mothership/rebel-jackets';
import {
  PONCHOS,
  type PonchoCloth,
  type PonchoKind,
  poncho,
} from '@/components/mothership/rebel-poncho';
import {
  TROUSERS,
  type TrouserCloth,
  type TrouserCut,
  trousers,
} from '@/components/mothership/rebel-trousers';
import { RIDER_BLACK, riderSuit } from '@/components/mothership/rider-suit';
import {
  clamp,
  cord,
  crease,
  ease,
  mix,
  noise,
  Piece,
  type Point,
  plate,
  put,
  sheet,
  sleeve,
  strap,
  stuffs,
  through,
  type Wear,
} from '@/components/mothership/tailor';

import {
  type CableKind,
  kneePad,
  type PadKind,
  shoulderCables,
  THIN_LEG,
  takeIn,
  thinLegs,
  thinWaist,
} from '@/components/mothership/thin-robot';
import { join } from '@/components/pirates/paint';
import { wornOn } from '@/components/robots/army-packs';
import { glassBubble } from '@/components/robots/bubble';
import type { CapeKind } from '@/components/robots/cape';
import {
  type HelmetRecipe,
  type LampRecipe,
  type Recipe,
  type RobotHead,
  robotHead,
} from '@/components/robots/head';
import { robotHood } from '@/components/robots/hood';
import { type Site, shop, type Tone } from '@/components/robots/kit';
import { behind, PACKS, type PackKind } from '@/components/robots/packs';
import { paintStar, type StarPlace } from '@/components/robots/painted-star';
import { TONES } from '@/components/robots/tones';
import { robotTorso, type TorsoKind } from '@/components/robots/torsos';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export type PlateKind = 'plates' | 'keel' | 'plain';

export interface Look {
  plate: PlateKind;
  jacket: Wear;
  /** The captain's coat has a lining, turned out on its lapels, and tails this long (m). */
  lining?: Wear;
  long?: number;
  metal: string;
  second: string;
  /** A round of black glass over the heart. */
  glass?: boolean;
  /** The trousers, and what they are cut from; `boots` go into pirate boots. */
  cut: TrouserCut;
  cloth: TrouserCloth;
}

const dyed = (base: string, worn: string, deep: string): Wear => ({ base, worn, deep });
/** Each head with the chest and the jacket it is shown on. */
export const LOOKS: Record<HeadKind, Look> = {
  plain: {
    plate: 'plates',
    jacket: dyed('#6b4125', '#bd8a55', '#2e1a0f'),
    metal: BRONZE,
    second: '#5d4636',
    cut: 'straight',
    cloth: 'sand',
  },
  swept: {
    plate: 'keel',
    jacket: dyed('#5a2a26', '#a5664f', '#230d0c'),
    lining: dyed('#8a5f34', '#c8995f', '#3c2712'),
    long: 0.66,
    metal: STEEL,
    second: '#4a4038',
    glass: true,
    cut: 'boots',
    cloth: 'ochre',
  },
  fin: {
    plate: 'keel',
    jacket: dyed('#7a5a36', '#c19a66', '#33220f'),
    metal: '#80583a',
    second: '#4e3626',
    cut: 'straight',
    cloth: 'leader',
  },
  tall: {
    plate: 'keel',
    jacket: dyed('#4a3a2c', '#8d7152', '#1b130d'),
    lining: dyed('#5a2a26', '#a5664f', '#230d0c'),
    long: 0.84,
    metal: '#4c4038',
    second: '#7a5a40',
    glass: true,
    cut: 'straight',
    cloth: 'dark',
  },
  lone: {
    plate: 'plates',
    jacket: dyed('#8a5a30', '#cf9c62', '#3b2210'),
    lining: dyed('#4a2a1a', '#9a6c42', '#1d100a'),
    long: 0.62,
    metal: '#8a6a48',
    second: '#54402f',
    cut: 'boots',
    cloth: 'striped',
  },
};

const DEEP = 0.76;
/** The chest under the plates: half its width at each height from the waist. */
const chest = through([
  [0.158, 0],
  [0.152, 0.09],
  [0.17, 0.2],
  [0.21, 0.32],
  [0.222, 0.42],
  [0.2, 0.51],
  [0.12, 0.575],
  [0.07, 0.6],
]);
const half = (y: number) => {
  let [lo, hi] = [0, 1];
  for (let i = 0; i < 14; i++) {
    const m = (lo + hi) / 2;
    if (chest(m).y < y) lo = m;
    else hi = m;
  }
  return chest(lo).x;
};
/** On the chest: `x` metres round it from the middle of the front, at height y, `off` above it. */
const skin = (x: number, y: number, off: number) => {
  const a = x / 0.2;
  const [s, c] = [Math.sin(a), Math.cos(a)];
  // The breast stands out a little on each side of the middle.
  const breast =
    c > 0 ? 0.018 * Math.exp(-((Math.abs(a) - 0.5) ** 2) / 0.12 - (y - 0.4) ** 2 / 0.008) : 0;
  const w = half(clamp(y, 0, 0.598)) + off + breast;
  return V(s * w, y, c * w * DEEP);
};
const mirror = (o: Point[]) => o.map(([x, y]): Point => [-x, y]);

/** A plate on each side, or one in the middle. */
function lay(p: Piece, o: Point[], colour: string, off = 0.006, thick = 0.01, twice = true) {
  const cut = { off, thick, bevel: 0.0025, fine: 0.024, cuts: 9 };
  p.add('metal', plate(o, skin, cut), colour);
  if (twice) p.add('metal', plate(mirror(o), skin, cut), colour);
}

/** A clean round of black glass over the heart, flush in a thin dark ring; it does not shine. */
function eyeglass(p: Piece, x: number, y: number, r: number, off: number) {
  const disc = (k: number) =>
    Array.from({ length: 36 }, (_, i): Point => {
      const a = (i / 36) * Math.PI * 2;
      return [x + Math.cos(a) * r * k, y + Math.sin(a) * r * k];
    });
  p.add('metal', plate(disc(1.14), skin, { off, thick: 0.003, bevel: 0.001, fine: 0.02 }), DARK);
  p.add(
    'glass',
    plate(disc(1), skin, { off: off + 0.003, thick: 0.003, bevel: 0.0015, fine: 0.02 }),
    '#0d0a09',
  );
}

const BUILD: Record<PlateKind, (p: Piece, look: Look) => void> = {
  // Two breast plates, a sternum between them, and a stomach of narrow bands.
  plates(p, { metal, second }) {
    lay(
      p,
      [
        [0.026, 0.5],
        [0.1, 0.53],
        [0.2, 0.5],
        [0.24, 0.42],
        [0.2, 0.335],
        [0.1, 0.305],
        [0.026, 0.33],
      ],
      metal,
      0.008,
      0.014,
    );
    lay(
      p,
      [
        [-0.018, 0.52],
        [0.018, 0.52],
        [0.018, 0.33],
        [0.034, 0.29],
        [0, 0.262],
        [-0.034, 0.29],
        [-0.018, 0.33],
      ],
      second,
      0.006,
      0.01,
      false,
    );
    [0.232, 0.176, 0.12, 0.064].forEach((y, i) => {
      const w = 0.098 - i * 0.006;
      lay(
        p,
        [
          [0.006, y + 0.022],
          [w, y + 0.034],
          [w + 0.012, y - 0.004],
          [w - 0.006, y - 0.016],
          [0.006, y - 0.024],
        ],
        i % 2 ? second : metal,
      );
      lay(
        p,
        [
          [w + 0.024, y + 0.036],
          [w + 0.1, y + 0.052],
          [w + 0.1, y + 0.014],
          [w + 0.026, y - 0.004],
        ],
        i % 2 ? metal : second,
        0.004,
        0.007,
      );
    });
  },
  // One cuirass with a ridge down its middle, slots to breathe at its sides, and a ringed waist.
  keel(p, { metal, second, glass }) {
    lay(
      p,
      [
        [0.004, 0.52],
        [0.09, 0.54],
        [0.19, 0.515],
        [0.252, 0.43],
        [0.236, 0.31],
        [0.17, 0.215],
        [0.06, 0.165],
        [0.004, 0.15],
      ],
      metal,
      0.01,
      0.014,
    );
    lay(
      p,
      [
        [-0.012, 0.525],
        [0.012, 0.525],
        [0.017, 0.3],
        [0.008, 0.14],
        [-0.008, 0.14],
        [-0.017, 0.3],
      ],
      second,
      0.022,
      0.012,
      false,
    );
    for (let i = 0; i < 4; i++) {
      const y = 0.335 - i * 0.026;
      lay(
        p,
        [
          [0.115 - i * 0.004, y + 0.0045],
          [0.196 - i * 0.012, y + 0.02],
          [0.194 - i * 0.012, y + 0.009],
          [0.113 - i * 0.004, y - 0.0055],
        ],
        '#0f0b08',
        0.0255,
        0.001,
      );
    }
    for (let i = 0; i < 5; i++) {
      const y = 0.026 + i * 0.03;
      const ring = Array.from({ length: 40 }, (_, k) => skin((k / 40) * Math.PI * 0.4, y, 0.004));
      p.add('metal', cord(ring, 0.0125, true, 8, 1), i % 2 ? second : DARK);
    }
    if (glass) eyeglass(p, 0.105, 0.42, 0.034, 0.024);
  },
  // The same cuirass in one piece, with nothing on it.
  plain(p, { metal }) {
    const half: [number, number][] = [
      [0.09, 0.54],
      [0.19, 0.515],
      [0.252, 0.43],
      [0.236, 0.31],
      [0.17, 0.215],
      [0.06, 0.165],
    ];
    const other = half.map(([x, y]): [number, number] => [-x, y]).reverse();
    lay(p, [[0, 0.52], ...half, [0, 0.15], ...other], metal, 0.01, 0.014, false);
    for (let i = 0; i < 5; i++) {
      const y = 0.026 + i * 0.03;
      const ring = Array.from({ length: 40 }, (_, k) => skin((k / 40) * Math.PI * 0.4, y, 0.004));
      p.add('metal', cord(ring, 0.0125, true, 8, 1), DARK);
    }
  },
};

/**
 * The plated chest and neck. Its origin is the waist; the neck hole is at 0.6, the shoulders at 0.5,
 * so any jacket made for these bones goes over it.
 */
export function rebelPlate(kind: HeadKind, mats: Mats, look: Look = LOOKS[kind]): THREE.Group {
  const g = new THREE.Group();
  const p = new Piece();
  p.add(
    'metal',
    sheet(
      (u, v) => skin(u * Math.PI * 0.4, chest(v).y, 0),
      [48, 24],
      { base: '#1d1612', worn: '#43352a', deep: '#0b0806' },
      true,
    ),
  );
  BUILD[look.plate](p, look);
  // The collar bone, and a neck of rings with a cable on each side.
  const throat = Array.from({ length: 32 }, (_, k) => {
    const a = (k / 32) * Math.PI * 2;
    return V(Math.sin(a) * 0.1, 0.578 + 0.012 * Math.cos(a) * -1, Math.cos(a) * 0.086);
  });
  p.add('metal', cord(throat, 0.0165, true, 10, 1), look.metal);
  for (let i = 0; i < 6; i++)
    p.add(
      'metal',
      put(
        new THREE.TorusGeometry(0.056 - 0.002 * i, 0.0115, 8, 28),
        [0, 0.585 + i * 0.0185, 0.006],
        [Math.PI / 2, 0, 0],
      ),
      i % 2 ? look.second : DARK,
    );
  for (const s of [1, -1])
    p.add(
      'metal',
      cord(
        [V(s * 0.085, 0.575, 0.05), V(s * 0.075, 0.625, 0.052), V(s * 0.052, 0.69, 0.045)],
        0.008,
        false,
        8,
        5,
      ),
      STEEL,
    );
  p.into(g, mats, 'chest');
  return g;
}

/** What shows of a robot's leg under its trousers: the end of the shin, and the foot. */
function robotLeg(leg: HungLimb, mats: Mats, { metal, second }: Look, l1 = LEG[1]) {
  const core: Wear = { base: '#221a15', worn: '#4a3a2e', deep: '#0d0a08' };
  const tube = (line: Point[]) => sleeve(line, [18, 12], core);
  const rod = (p: Piece, from: THREE.Vector3, to: THREE.Vector3, r: number) => {
    const half = from.clone().lerp(to, 0.55);
    p.add('metal', cord([from, from.clone().lerp(half, 0.5), half], r * 1.6, false, 10, 1), second);
    p.add('metal', cord([half, half.clone().lerp(to, 0.5), to], r, false, 8, 1), STEEL);
  };

  const low = new Piece();
  low.add(
    'metal',
    tube([
      [0.03, -l1 + 0.01],
      [0.034, -0.36],
      [0.046, -0.2],
      [0.044, -0.08],
      [0.034, -0.02],
    ]),
  );
  rod(low, V(0, -0.24, -0.052), V(0, -l1 - 0.012, -0.056), 0.007);
  low.into(leg.low, mats, 'shin');

  // The foot: a heel, an arch and two toes, all plate.
  const foot = new Piece();
  foot.add('metal', put(new THREE.SphereGeometry(0.036, 18, 12), [0, 0, 0]), DARK);
  const hull = (from: number, to: number, w0: number, w1: number, h0: number, h1: number, x = 0) =>
    sheet(
      (u, v) => {
        const a = u * Math.PI * 2;
        const [c, s] = [Math.cos(a), Math.sin(a)];
        const end = Math.sin(clamp(Math.min(v, 1 - v) * 7) * (Math.PI / 2)) ** 0.5;
        const k = 1 / (Math.abs(s) ** 4 + Math.abs(c) ** 4) ** 0.25;
        const h = mix(h0, h1, v);
        return V(
          x + s * k * mix(w0, w1, v) * mix(0.4, 1, end),
          -SOLE + h / 2 + (c * k * h * mix(0.5, 1, end)) / 2,
          mix(from, to, v),
        );
      },
      [24, 16],
      { base: metal, worn: '#b08a62', deep: '#2b211b', edges: [0, 0.06, 0.06] },
      true,
    );
  foot.add('metal', hull(-0.095, 0.02, 0.036, 0.046, 0.058, 0.074));
  foot.add('metal', hull(0.0, 0.112, 0.046, 0.054, 0.076, 0.046));
  for (const s of [1, -1])
    foot.add('metal', hull(0.106, 0.192, 0.026, 0.021, 0.042, 0.026, s * 0.028));
  foot.add(
    'metal',
    put(new THREE.TorusGeometry(0.04, 0.009, 8, 24), [0, 0.004, -0.004], [Math.PI / 2, 0, 0]),
    second,
  );
  for (const s of [1, -1]) rod(foot, V(s * 0.03, -0.012, 0.085), V(s * 0.026, 0.02, 0.026), 0.005);
  foot.into(leg.tip, mats, 'foot');
}

const PAD: Wear = { base: '#6a4126', worn: '#c08d5a', deep: '#2b180d', edges: [0.06, 0.06, 0.06] };
const BUCKET: Wear = { base: '#3b2416', worn: '#93643c', deep: '#170d07' };

/**
 * From the knee down: trousers gathered into bucket boots, with a padded knee ("pirate pants and
 * pirate boots kind of vibes … I like how the pants have knee patches, but you can make that better").
 */
export function pirateLeg(
  leg: HungLimb,
  side: 1 | -1,
  mats: Mats,
  cloth: Wear,
  /** How wide the boot is; 1 is a pirate's. */
  wide = 1,
  patch = true,
) {
  const folds = (k: number) => (a: number, y: number) =>
    0.008 * noise(Math.sin(a) * 1.6 + side * 9, y * 9, Math.cos(a) * 1.6) +
    k * crease(Math.sin(a) * 1.3 + side * 3, y * 11, Math.cos(a) * 1.3);
  const low = new Piece();
  const pad = new Piece();
  // They blouse over the top of the boot.
  low.add(
    'weave',
    sleeve(
      [
        [0.07, -0.21],
        [0.112, -0.17],
        [0.124, -0.11],
        [0.114, -0.03],
        [0.1, 0.045],
        [0.04, 0.085],
      ],
      [54, 18],
      cloth,
      folds(0.014),
    ),
  );
  // The knee pad, right on the knee (asked 2026-12-27: "a bit higher towards the knees"): thick leather
  // in five quilted bands, stitched all round, a rivet at each corner.
  const knee = (u: number, v: number, off = 0) => {
    const a = mix(-0.92, 0.92, u);
    const y = mix(-0.055, 0.135, v);
    const edge = Math.min(1, Math.min(u, 1 - u, v, 1 - v) * 9);
    const quilt = Math.abs(Math.sin(v * Math.PI * 5)) ** 0.6;
    const r = 0.126 - (y - 0.03) ** 2 * 0.9 + (0.004 + 0.011 * quilt) * edge ** 0.5 + off;
    return V(Math.sin(a) * r, y, Math.cos(a) * r);
  };
  pad.add(
    'soft',
    sheet((u, v) => knee(u, v), [26, 44], PAD),
  );
  const rim = [
    ...Array.from({ length: 14 }, (_, i) => knee(i / 14, 0)),
    ...Array.from({ length: 14 }, (_, i) => knee(1, i / 14)),
    ...Array.from({ length: 14 }, (_, i) => knee(1 - i / 14, 1)),
    ...Array.from({ length: 14 }, (_, i) => knee(0, 1 - i / 14)),
  ];
  pad.add('soft', cord(rim, 0.0045, true, 6, 1), '#a87746');
  for (const u of [0.1, 0.9])
    for (const v of [0.1, 0.9]) {
      const c = knee(u, v, 0.001);
      pad.add('soft', put(new THREE.SphereGeometry(0.0085, 12, 8), [c.x, c.y, c.z]), BRONZE);
    }
  for (let i = 0; i < 9; i++)
    for (const v of [0.03, 0.97]) {
      const [a, b] = [
        knee(0.18 + i * 0.08, v - 0.028, 0.003),
        knee(0.18 + i * 0.08, v + 0.028, 0.003),
      ];
      pad.add('soft', cord([a, a.clone().lerp(b, 0.5), b], 0.0016, false, 5, 1), '#e2cfa4');
    }
  if (patch)
    bent(
      leg.group,
      pad.whole('soft').translate(0, -LEG[0], 0),
      mats.soft,
      [leg.group, leg.low],
      ({ y }) => {
        const shin = ease(y + LEG[0], 0.12, -0.05);
        return [
          [0, 1 - shin],
          [1, shin],
        ];
      },
      'knee pad',
    );
  // The boot: soft at the ankle, its wide top folded down.
  low.add(
    'soft',
    sleeve(
      [
        [0.064, -LEG[1] - 0.01],
        [0.069, -0.41],
        [0.08, -0.33],
        [0.098, -0.25],
        [0.124, -0.185],
        [0.14, -0.172],
        [0.147, -0.186],
        [0.143, -0.235],
        [0.134, -0.272],
        [0.126, -0.27],
      ],
      [40, 44],
      { ...BUCKET, edges: [0, 0, 0.07] },
      (a, y) =>
        0.007 * Math.sin(y * 90 + 1.2 * Math.sin(a + side)) * ease(y, -0.29, -0.42) +
        0.006 * noise(Math.sin(a) * 1.8, y * 7 + side, Math.cos(a) * 1.8),
      1.06,
    ),
  );
  // A strap over the ankle, with a plain square buckle on the outside.
  const ankle = (t: number, off = 0) => {
    const a = t * Math.PI * 2;
    return V(Math.sin(a) * (0.076 + off), -0.4 + 0.012 * Math.cos(a), Math.cos(a) * (0.08 + off));
  };
  low.add(
    'soft',
    strap(
      (t) => ankle(t),
      (t) => ankle(t).setY(0),
      0.026,
      0.008,
      28,
      BELT,
    ),
  );
  const b = ankle(side * 0.2 + (side < 0 ? 1 : 0), 0.012);
  low.add(
    'metal',
    put(
      new THREE.TorusGeometry(0.02, 0.004, 4, 4),
      [b.x, b.y, b.z],
      [0, side * 0.2 * Math.PI * 2, Math.PI / 4],
    ),
    BRONZE,
  );
  const boot = new THREE.Group();
  boot.scale.set(wide, 1, wide);
  leg.low.add(boot);
  low.into(boot, mats, 'shin');
  bootFoot(leg, mats, BUCKET, false);
}

/** What can be chosen for one of them: its head's, another chest with its arms, and its jacket. */
export interface RobotChoice extends HeadChoice {
  /** No robot at all: one of the blue aliens in these clothes, with a head, chest and arms of flesh. */
  alien?: AlienName;
  /** What the alien has over its eyes, and another skin than its own. */
  shades?: Shades;
  skin?: SkinName;
  /** One of rebel-body.ts, whose arms show: the jacket's sleeves are rolled up, or it is off. */
  body?: BodyKind;
  bare?: boolean;
  /** Another head altogether, from the parts in components/robots; its paint goes on the body too. */
  head?: Recipe;
  /** A lamp in place of a head, or a helmet over it. */
  lamp?: LampRecipe | HelmetRecipe;
  /** A rider's suit, from the neck to the boots, in place of chest, jacket and trousers. */
  suit?: Wear;
  /** The square painted chest that goes with those heads. */
  crate?: boolean;
  /** A torso from components/robots/torsos.ts in place of either; `body` still says which arms. */
  torso?: TorsoKind;
  /** Plain desert cloth over everything, in place of the jacket. */
  poncho?: PonchoKind;
  cut?: TrouserCut;
  cloth?: TrouserCloth;
  /** Another coat than its head's own, worn with whole sleeves and wide cuffs. */
  coat?: { kind: CoatKind; leather: Wear; lining: Wear };
  /** A biker's jacket or vest in place of any coat, and how it is worn. */
  biker?: BikerWear;
  /** The jacket itself is left out: `extra` hangs on clothes of its own, with sleeves like it. */
  sewn?: boolean;
  /** Russian army clothes in place of any coat (army-coats.ts). */
  army?: ArmyWear;
  /** A shirt or a jacket of the jazz bars' guests, over the chest it has. */
  groovy?: GroovyKind;
  /** How far the tails of a long coat hang (m). */
  long?: number;
  /** Open jointed hands and shelled forearms, bare to the elbow: bronze, in the robot's own
   * paint, or in both its paints. */
  hands?: boolean | 'paint' | 'two paints';
  /** His right hand is held flat, its fingers straight and together, for a salute. */
  flat?: boolean;
  /** Thin metal legs of their own in place of trousers. */
  legs?: 'thin';
  /** Trousers and waist taken in. */
  slim?: boolean;
  /** An oval pad on each knee: in the robot's paint, or ribbed leather. */
  pads?: PadKind;
  /** Cables at the shoulders. */
  cables?: CableKind;
  /** Over the shoulders, moving as cloth (rebel-cape.ts). */
  cape?: CapeKind;
  /** The round lids on the shoulder plates of the shield body; there unless told. */
  discs?: boolean;
  /** Something of their own in how cloth falls on them. */
  seed?: number;
  /** Anything of its look changed, for the robot builder (docs/specs/drive-robot-builder.md). */
  look?: Partial<Look>;
  /** A poncho cut from another cloth. */
  cloak?: PonchoCloth;
  /** Leaves the flat pack off the square chest, for something else on its back. */
  noPack?: boolean;
  /** A hood over its head, whichever it is, cut from this cloth. */
  hood?: Wear;
  /** Something on its back (components/robots/packs.ts). */
  pack?: PackKind;
  /** A big red star in old paint, on its chest or on the back of what it wears. */
  star?: StarPlace;
  /** A round glass dome over its head; the head needs `covered`. */
  dome?: boolean;
  /** Other arms than the ones that go with its chest. */
  arms?: BodyKind;
  /** A head made for this one alone, in place of one from the parts; its paint goes on the body too. */
  own?: { tone: Tone; head: (env: THREE.Texture | null, fine: boolean) => RobotHead };
  /** What only this one has: hung on once the body stands. Gives back what moves it, after each pose. */
  extra?: (body: Fitted) => (t: number, w: number) => void;
}

/** A finished body, and what it is painted and dressed with. */
export interface Fitted extends Omit<Dressed, 'sway'> {
  site: Site;
  /** Metal in here is the robot's own paint. */
  mats: Mats;
  look: Look;
}

/** Trousers of a finer stuff than desert cloth. */
const STUFF: Partial<Record<TrouserCloth, 'leather' | 'denim'>> = {
  leather: 'leather',
  signal: 'denim',
  jeans: 'denim',
  khaki: 'denim',
  officer: 'denim',
  canvas: 'denim',
  fieldgrey: 'denim',
};

/** One of them, whole. */
export function rebelRobot(
  kind: HeadKind,
  env: THREE.Texture | null,
  choice: RobotChoice = {},
  fine = true,
): Dressed {
  const { crate, hands } = choice;
  const recipe = choice.lamp ?? choice.head;
  const { alien } = choice;
  const tone: Tone | undefined =
    choice.own?.tone ??
    (alien && alienTone(alien, choice.skin)) ??
    (recipe && (typeof recipe.tone === 'string' ? TONES[recipe.tone] : recipe.tone));
  const own = LOOKS[kind];
  const look: Look = {
    ...own,
    cut: choice.cut ?? own.cut,
    cloth: choice.cloth ?? own.cloth,
    long: choice.long ?? own.long,
    ...(choice.coat && { jacket: choice.coat.leather, lining: choice.coat.lining }),
    ...(tone && { metal: tone.plate, second: tone.second }),
    ...choice.look,
  };
  const bronze = tone ? { metal: tone.trim, second: '#5d4636' } : look;
  const mats = stuffs(env);
  // A painted robot is painted all over, and its metal shows where that is chipped.
  const p = shop(env, fine, tone?.chrome);
  const paint = tone?.painted || tone?.chrome ? p.skin(tone.painted) : mats.metal;
  const painted = { ...mats, metal: paint };
  const { suit } = choice;
  const thin = !suit && choice.legs === 'thin';
  const b = bones(thin ? THIN_LEG : LEG);
  const { body, biker, army, groovy } = choice;
  // In a vest the arms are as bare as with nothing on.
  const vest = biker ? !cutOf(biker.kind).sleeves : !!groovy && !groovyCut(groovy).sleeves;
  const dressed = !!biker || !!groovy || !!army;
  const bare = vest || (!dressed && !!choice.bare);
  // Buttoned up, there is only cloth.
  const shut = !!army && armyCut(army.kind).closed;
  const cloak = dressed ? undefined : (choice.cloak ?? (choice.poncho && PONCHOS[choice.poncho]));
  const paints = tone ?? { ...TONES.rebel, plate: look.metal, second: look.second, painted: false };
  let fist: THREE.Object3D = b.root;
  if (suit) riderSuit(b, mats, suit);
  if (alien) {
    const { shades, skin } = choice;
    fist = alienFlesh(b, alien, env, fine, { shades, skin, suited: !!suit, bare });
  } else if (suit) fist = b.root;
  else if (!shut && choice.torso) b.chest.add(robotTorso(choice.torso, { p, t: paints }));
  else if (!shut && crate) b.chest.add(crateChest(mats, paint, look, !choice.noPack));
  else if (!shut && !cloak)
    b.chest.add(body ? robotChest(body, painted, look) : rebelPlate(kind, painted, look));
  const bottles = choice.pack === 'air';
  const paintOn = (place: StarPlace) =>
    paintStar(b.chest, [b.head, ...b.arms.map((arm) => arm.group)], place, env, fine);
  // Under an open coat it is on the metal; a coat that is shut has it on the cloth.
  if (choice.star === 'chest' && !shut && !suit) paintOn('chest');
  const { jacket, lining, long = 0 } = look;
  let tails: THREE.Group[] = [];
  // Sleeves are rolled up wherever there is an arm to show, but never an officer's.
  const rolled = biker
    ? armsShow(biker)
    : groovy
      ? forearmsShow(groovy)
      : army
        ? armyRolled(army)
        : !suit && !choice.coat && (!!alien || !!body || !!crate || !!choice.torso || !!hands);
  if (suit) tails = [];
  else if (biker) {
    if (!choice.sewn) bikerJacket(b.chest, b.arms, mats, biker, fine);
  } else if (groovy) groovyClothes(b.chest, b.arms, b.legs, mats, groovy, fine);
  else if (army) tails = armyCoat(b.chest, b.arms, mats, p.skin(true), army, fine);
  else if (cloak) poncho(b.chest, b.arms, mats, cloak, choice.seed ?? 0, fine);
  else if (!bare && lining)
    tails = captainCoat(b.chest, b.arms, mats, jacket, lining, long, rolled, choice.coat?.kind);
  else if (!bare) pilotJacket(b.chest, b.arms, mats, jacket, env, fine, rolled);
  if (choice.star === 'chest' && (shut || suit)) paintOn('chest');
  const slim = !thin && !!choice.slim;
  const boots = !thin && look.cut === 'boots';
  const site = { p, g: b.chest, t: paints };
  if (!suit && !shut && crate && !choice.torso && (thin || slim)) thinWaist(b.chest);
  if (thin) thinLegs(site, b);
  else if (!suit) {
    const own = STUFF[look.cloth];
    const ribbed = look.cloth === 'tobacco' || look.cloth === 'plum';
    const cloths = ribbed
      ? corduroyMats(mats)
      : own
        ? { ...mats, weave: bikerMats(mats, own).soft }
        : mats;
    trousers(b.hips, b.legs, cloths, look.cut, TROUSERS[look.cloth]);
  }
  if (slim) takeIn(b);
  let close: Dressed['close'];
  ([1, -1] as const).forEach((side, i) => {
    if (suit) {
      fist = gloves(b.arms[i], side, mats, RIDER_BLACK.base, '#5a4a3c');
      return;
    }
    if (boots)
      pirateLeg(b.legs[i], side, mats, TROUSERS[look.cloth], slim ? 0.74 : 1, !choice.pads);
    else if (!thin && look.cut === 'biker') bikerBoot(b.legs[i], side, mats, fine);
    else if (!thin && look.cut === 'army') armyBoot(b.legs[i], side, mats, fine);
    else if (!thin && look.cut === 'space') spaceBoot(b.legs[i], side, mats, fine);
    else robotLeg(b.legs[i], painted, look, thin ? THIN_LEG[1] : LEG[1]);
    if (alien) return;
    if (rolled || cloak)
      robotArm(
        b.arms[i],
        side,
        painted,
        choice.arms ?? body ?? 'pistons',
        look,
        !bare,
        !!hands,
        choice.discs,
      );
    if (choice.pads) {
      // As far out as what it lies on: the bare knee, the cloth, the cloth over a boot.
      const cloth = slim ? [0.062, 0.084] : [0.106, 0.12];
      const out = thin ? 0.04 : cloth[boots ? 1 : 0];
      kneePad(site, b.legs[i], mats, choice.pads, out);
    }
    const own = { ...look, second: hands === 'paint' ? look.metal : look.second };
    const [skinned, arms] = typeof hands === 'string' ? [painted, own] : [mats, bronze];
    if (hands && !choice.coat && (!dressed || rolled))
      shellForearm(b.arms[i], skinned, arms.metal, arms.second);
    if (hands)
      close = () =>
        void frameHand(b.arms[i], side, skinned, arms.metal, 0, true).removeFromParent();
    const salutes = !!choice.flat && side === -1;
    fist = hands
      ? frameHand(b.arms[i], side, skinned, arms.metal, salutes ? 0 : undefined)
      : gloves(b.arms[i], side, mats, tone ? '#3a2a1e' : look.second, bronze.metal, salutes);
  });
  b.head.position.set(0, 0.8, 0.018);
  const made = choice.own?.head(env, fine) ?? (recipe && robotHead(recipe, env, fine));
  if (made) b.head.add(made.group);
  else if (!alien) b.head.add(rebelHead(kind, mats, choice, fine));
  if (choice.dome) glassBubble({ ...site, g: b.head });
  if (choice.hood) robotHood(b.head, mats, choice.hood, choice.seed);
  // Asked 2026-12-31: "no red star on chrome bottles at the back". Under them it is on the cloth.
  if (choice.star === 'back' && bottles) paintOn('back');
  if (choice.pack) {
    const pack = new THREE.Group();
    pack.position.z = behind(b.chest);
    const worn = wornOn(b.chest, [b.head, ...b.arms.map((arm) => arm.group)]);
    PACKS[choice.pack]({ ...site, g: pack }, false, worn);
    b.chest.add(join(pack));
  }
  // Last, on whatever else he carries behind him.
  if (choice.star === 'back' && !bottles) paintOn('back');
  const relay = choice.cables && shoulderCables(site, b, choice.cables, !bare && !cloak);
  const whole = { ...b, long: thin ? THIN_LEG : LEG, fist, close };
  const fitted: Fitted = { ...whole, site, mats: painted, look };
  const more = choice.extra?.(fitted);
  return {
    ...whole,
    sway: (t, w) => {
      made?.update(t);
      // The arms hang clear of the loose jacket.
      b.arms.forEach((arm, i) => {
        arm.group.rotation.z += i ? -0.07 : 0.07;
      });
      if (choice.cables === 'arm') relay?.();
      if (army) stride(tails, b.chest, b.legs, t, w);
      else follow(tails, b.legs, t, w, ease(long, 0.2, 0.8));
      more?.(t, w);
    },
    drape: () => {
      layBack(tails);
      fitted.drape?.();
    },
  };
}
