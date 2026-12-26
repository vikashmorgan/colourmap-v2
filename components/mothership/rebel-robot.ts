/**
 * The bare robots of the Rebels (docs/specs/drive-mothership.md, "The Rebels"), asked 2026-12-26 with
 * a picture of the Hunter: "Show me more robot heads like that without the cowboy hat … also like
 * without clothes under the jacket, so it's all like robotic breastplate, and without the scarf, just
 * to see variations." One of the heads of `rebel-heads.ts`, a plated neck and chest, and an open jacket.
 *
 * On the Hunter's bones and in his cut: 1.8 m tall before `rebels.ts` scales it, +z the way he faces.
 */

import * as THREE from 'three';
import {
  BELT,
  bones,
  bootFoot,
  type Dressed,
  DYE,
  follow,
  gloves,
} from '@/components/mothership/cowboy';
import { type HungLimb, LEG, SOLE } from '@/components/mothership/lantern-suit';
import { BRONZE, DARK, type Mats, STEEL } from '@/components/mothership/metals';
import { type BodyKind, robotArm, robotChest } from '@/components/mothership/rebel-body';
import { type HeadChoice, type HeadKind, rebelHead } from '@/components/mothership/rebel-heads';
import { captainCoat, pilotJacket } from '@/components/mothership/rebel-jackets';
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

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export type PlateKind = 'plates' | 'keel';

interface Look {
  plate: PlateKind;
  jacket: Wear;
  /** The captain's coat has a lining, turned out on its lapels, and tails this long (m). */
  lining?: Wear;
  long?: number;
  metal: string;
  second: string;
  /** A round of black glass over the heart. */
  glass?: boolean;
  /** Trousers and pirate boots, in place of bare robot legs. */
  dressed?: boolean;
}

const dyed = (base: string, worn: string, deep: string): Wear => ({ base, worn, deep });
/** Each head with the chest and the jacket it is shown on. */
export const LOOKS: Record<HeadKind, Look> = {
  plain: {
    plate: 'plates',
    jacket: dyed('#6b4125', '#bd8a55', '#2e1a0f'),
    metal: BRONZE,
    second: '#5d4636',
  },
  swept: {
    plate: 'keel',
    jacket: dyed('#5a2a26', '#a5664f', '#230d0c'),
    lining: dyed('#8a5f34', '#c8995f', '#3c2712'),
    long: 0.66,
    metal: STEEL,
    second: '#4a4038',
    glass: true,
  },
  fin: {
    plate: 'keel',
    jacket: dyed('#7a5a36', '#c19a66', '#33220f'),
    metal: '#80583a',
    second: '#4e3626',
  },
  tall: {
    plate: 'keel',
    jacket: dyed('#4a3a2c', '#8d7152', '#1b130d'),
    lining: dyed('#5a2a26', '#a5664f', '#230d0c'),
    long: 0.84,
    metal: '#4c4038',
    second: '#7a5a40',
    glass: true,
  },
  lone: {
    plate: 'plates',
    jacket: dyed('#8a5a30', '#cf9c62', '#3b2210'),
    lining: dyed('#4a2a1a', '#9a6c42', '#1d100a'),
    long: 0.62,
    metal: '#8a6a48',
    second: '#54402f',
    dressed: true,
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
};

/**
 * The plated chest and neck. Its origin is the waist; the neck hole is at 0.6, the shoulders at 0.5,
 * so any jacket made for these bones goes over it.
 */
export function rebelPlate(kind: HeadKind, mats: Mats): THREE.Group {
  const g = new THREE.Group();
  const look = LOOKS[kind];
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

/** The bare hips: a dark bowl, a plate in front and one on each side, over the ball of each joint. */
function pelvis(hips: THREE.Group, mats: Mats, { metal, second, dressed }: Look) {
  const p = new Piece();
  const round = (x: number, y: number, off: number) => {
    const a = x / 0.17;
    const r = mix(0.115, 0.172, ease(y, -0.12, 0.03)) + off;
    return V(Math.sin(a) * r, y, Math.cos(a) * r * 0.78);
  };
  p.add(
    'metal',
    sheet(
      (u, v) => round(u * Math.PI * 2 * 0.17, mix(-0.13, 0.05, v), 0),
      [36, 10],
      { base: '#1d1612', worn: '#43352a', deep: '#0b0806' },
      true,
    ),
  );
  // A plain belt, with nothing on it that shines.
  p.add(
    'soft',
    strap(
      (t) => round(t * Math.PI * 2 * 0.17, 0.036, 0.008),
      (t) => V(Math.sin(t * Math.PI * 2), 0, Math.cos(t * Math.PI * 2) / 0.78),
      0.046,
      0.01,
      44,
      BELT,
    ),
  );
  if (!dressed) {
    const cut = { off: 0.008, thick: 0.011, bevel: 0.0025, fine: 0.022, cuts: 9 };
    p.add(
      'metal',
      plate(
        [
          [-0.066, 0.004],
          [0.066, 0.004],
          [0.05, -0.05],
          [0.024, -0.118],
          [-0.024, -0.118],
          [-0.05, -0.05],
        ],
        round,
        cut,
      ),
      metal,
    );
    const hip: Point[] = [
      [0.09, 0.004],
      [0.3, 0.004],
      [0.29, -0.044],
      [0.2, -0.07],
      [0.1, -0.046],
    ];
    for (const o of [hip, mirror(hip)]) p.add('metal', plate(o, round, cut), second);
  }
  p.into(hips, mats, 'pelvis');
}

/** Bare robot legs: a dark core and pistons, plates on thigh and shin, a round joint at the knee. */
function robotLeg(leg: HungLimb, mats: Mats, { metal, second }: Look) {
  const core: Wear = { base: '#221a15', worn: '#4a3a2e', deep: '#0d0a08' };
  const tube = (line: Point[]) => sleeve(line, [18, 12], core);
  const cut = { off: 0.004, thick: 0.01, bevel: 0.0025, fine: 0.024, cuts: 9 };
  const shell =
    (line: (y: number) => number, deep: number) => (x: number, y: number, off: number) => {
      const r = line(y) + off;
      return V(Math.sin(x / 0.08) * r, y, Math.cos(x / 0.08) * r * deep);
    };
  const rod = (p: Piece, from: THREE.Vector3, to: THREE.Vector3, r: number) => {
    const half = from.clone().lerp(to, 0.55);
    p.add('metal', cord([from, from.clone().lerp(half, 0.5), half], r * 1.6, false, 10, 1), second);
    p.add('metal', cord([half, half.clone().lerp(to, 0.5), to], r, false, 8, 1), STEEL);
  };

  const thigh = new Piece();
  thigh.add('metal', put(new THREE.SphereGeometry(0.066, 20, 14), [0, 0, 0]), DARK);
  thigh.add(
    'metal',
    tube([
      [0.034, -LEG[0] + 0.02],
      [0.042, -0.34],
      [0.056, -0.2],
      [0.06, -0.06],
      [0.04, 0.02],
    ]),
  );
  const upper = shell((y) => mix(0.058, 0.084, ease(y, -0.4, -0.12)), 1.02);
  thigh.add(
    'metal',
    plate(
      [
        [-0.068, -0.035],
        [0.068, -0.035],
        [0.094, -0.12],
        [0.08, -0.27],
        [0.044, -0.365],
        [-0.044, -0.365],
        [-0.08, -0.27],
        [-0.094, -0.12],
      ],
      upper,
      cut,
    ),
    metal,
  );
  // A narrower plate behind, and a groove down the front one.
  const behind = (x: number, y: number, off: number) => {
    const q = upper(x, y, off);
    return V(q.x, y, -q.z);
  };
  thigh.add(
    'metal',
    plate(
      [
        [-0.07, -0.07],
        [0.07, -0.07],
        [0.076, -0.2],
        [0.04, -0.33],
        [-0.04, -0.33],
        [-0.076, -0.2],
      ],
      behind,
      cut,
    ),
    second,
  );
  thigh.add(
    'metal',
    plate(
      [
        [-0.009, -0.075],
        [0.009, -0.075],
        [0.013, -0.2],
        [0.007, -0.33],
        [-0.007, -0.33],
        [-0.013, -0.2],
      ],
      upper,
      { ...cut, off: 0.016, thick: 0.004 },
    ),
    second,
  );
  for (const s of [1, -1])
    rod(thigh, V(s * 0.06, -0.2, -0.01), V(s * 0.047, -LEG[0] + 0.03, -0.012), 0.0062);
  thigh.into(leg.group, mats, 'thigh');

  const low = new Piece();
  // The knee: a drum across, a dished cap on each end, and a plate that covers it in front.
  low.add(
    'metal',
    put(new THREE.CylinderGeometry(0.044, 0.044, 0.1, 24), [0, 0, 0], [0, 0, Math.PI / 2]),
    DARK,
  );
  for (const s of [1, -1])
    low.add(
      'metal',
      put(
        new THREE.LatheGeometry(
          (
            [
              [0, 0.012],
              [0.014, 0.012],
              [0.018, 0.006],
              [0.03, 0.006],
              [0.036, 0.013],
              [0.047, 0.01],
              [0.049, 0],
              [0.044, -0.006],
            ] as Point[]
          ).map(([r, y]) => new THREE.Vector2(r, y)),
          26,
        ),
        [s * 0.054, 0, 0],
        [0, 0, (-s * Math.PI) / 2],
      ),
      metal,
    );
  low.add(
    'metal',
    plate(
      [
        [-0.034, 0.052],
        [0.034, 0.052],
        [0.05, 0.012],
        [0.036, -0.044],
        [0, -0.062],
        [-0.036, -0.044],
        [-0.05, 0.012],
      ],
      (x, y, off) => {
        const r = 0.06 + off - y * y * 5;
        return V(Math.sin(x / 0.075) * r, y, Math.cos(x / 0.075) * r);
      },
      cut,
    ),
    metal,
  );
  low.add(
    'metal',
    tube([
      [0.03, -LEG[1] + 0.01],
      [0.034, -0.36],
      [0.046, -0.2],
      [0.044, -0.08],
      [0.034, -0.02],
    ]),
  );
  const shin = shell((y) => mix(0.044, 0.07, ease(y, -0.42, -0.14)), 1.12);
  low.add(
    'metal',
    plate(
      [
        [-0.05, -0.078],
        [0, -0.09],
        [0.05, -0.078],
        [0.086, -0.15],
        [0.066, -0.29],
        [0.036, -0.405],
        [-0.036, -0.405],
        [-0.066, -0.29],
        [-0.086, -0.15],
      ],
      shin,
      cut,
    ),
    metal,
  );
  low.add(
    'metal',
    plate(
      [
        [-0.056, -0.1],
        [0.056, -0.1],
        [0.07, -0.16],
        [0.04, -0.27],
        [-0.04, -0.27],
        [-0.07, -0.16],
      ],
      (x, y, off) => {
        const q = shin(x, y, off + 0.006);
        return V(q.x, y, -q.z);
      },
      cut,
    ),
    second,
  );
  rod(low, V(0, -0.24, -0.052), V(0, -LEG[1] - 0.012, -0.056), 0.007);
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

const TROUSERS: Wear = {
  base: '#4a3a30',
  worn: '#8d7152',
  deep: '#1f1712',
  // Faded stripes, down the leg.
  dye: (u) => (Math.abs(((u * 9) % 1) - 0.5) < 0.13 ? DYE.burgundy : '#4a3a30'),
};
const PAD: Wear = { base: '#6a4126', worn: '#c08d5a', deep: '#2b180d', edges: [0.06, 0.06, 0.06] };
const BUCKET: Wear = { base: '#3b2416', worn: '#93643c', deep: '#170d07' };

/**
 * Loose trousers gathered into bucket boots, with a padded knee ("pirate pants and pirate boots kind
 * of vibes … I like how the pants have knee patches, but you can make that better").
 */
export function pirateLeg(leg: HungLimb, side: 1 | -1, mats: Mats) {
  const folds = (k: number) => (a: number, y: number) =>
    0.008 * noise(Math.sin(a) * 1.6 + side * 9, y * 9, Math.cos(a) * 1.6) +
    k * crease(Math.sin(a) * 1.3 + side * 3, y * 11, Math.cos(a) * 1.3);
  const upper = new Piece();
  upper.add(
    'weave',
    sleeve(
      [
        [0.1, -LEG[0] - 0.05],
        [0.112, -LEG[0] + 0.02],
        [0.116, -0.3],
        [0.114, -0.14],
        [0.1, 0],
        [0.06, 0.06],
      ],
      [54, 26],
      TROUSERS,
      folds(0.014),
    ),
  );
  upper.into(leg.group, mats, 'thigh');

  const low = new Piece();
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
      TROUSERS,
      folds(0.014),
    ),
  );
  // The knee pad: thick leather in five quilted bands, stitched all round, a rivet at each corner.
  const knee = (u: number, v: number, off = 0) => {
    const a = mix(-0.92, 0.92, u);
    const y = mix(-0.1, 0.085, v);
    const edge = Math.min(1, Math.min(u, 1 - u, v, 1 - v) * 9);
    const quilt = Math.abs(Math.sin(v * Math.PI * 5)) ** 0.6;
    const r = 0.126 - (y + 0.02) ** 2 * 3.2 + (0.004 + 0.011 * quilt) * edge ** 0.5 + off;
    return V(Math.sin(a) * r, y, Math.cos(a) * r);
  };
  low.add(
    'soft',
    sheet((u, v) => knee(u, v), [26, 44], PAD),
  );
  const rim = [
    ...Array.from({ length: 14 }, (_, i) => knee(i / 14, 0)),
    ...Array.from({ length: 14 }, (_, i) => knee(1, i / 14)),
    ...Array.from({ length: 14 }, (_, i) => knee(1 - i / 14, 1)),
    ...Array.from({ length: 14 }, (_, i) => knee(0, 1 - i / 14)),
  ];
  low.add('soft', cord(rim, 0.0045, true, 6, 1), '#a87746');
  for (const u of [0.1, 0.9])
    for (const v of [0.1, 0.9]) {
      const c = knee(u, v, 0.001);
      low.add('metal', put(new THREE.SphereGeometry(0.0085, 12, 8), [c.x, c.y, c.z]), BRONZE);
    }
  for (let i = 0; i < 9; i++)
    for (const v of [0.03, 0.97]) {
      const [a, b] = [
        knee(0.18 + i * 0.08, v - 0.028, 0.003),
        knee(0.18 + i * 0.08, v + 0.028, 0.003),
      ];
      low.add('soft', cord([a, a.clone().lerp(b, 0.5), b], 0.0016, false, 5, 1), '#e2cfa4');
    }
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
  low.into(leg.low, mats, 'shin');
  bootFoot(leg, mats, BUCKET, false);
}

/** What can be chosen for one of them: its head's, another chest with its arms, and its jacket. */
export interface RobotChoice extends HeadChoice {
  /** One of rebel-body.ts, whose arms show: the jacket's sleeves are rolled up, or it is off. */
  body?: BodyKind;
  bare?: boolean;
}

/** One of them, whole. */
export function rebelRobot(
  kind: HeadKind,
  env: THREE.Texture | null,
  choice: RobotChoice = {},
  fine = true,
): Dressed {
  const look = LOOKS[kind];
  const mats = stuffs(env);
  const b = bones();
  const { body, bare = false } = choice;
  b.chest.add(body ? robotChest(body, mats, look) : rebelPlate(kind, mats));
  const { jacket, lining, long = 0 } = look;
  let tails: THREE.Group[] = [];
  if (!bare && lining) tails = captainCoat(b.chest, b.arms, mats, jacket, lining, long, !!body);
  else if (!bare) pilotJacket(b.chest, b.arms, mats, jacket, env, fine, !!body);
  pelvis(b.hips, mats, look);
  let fist: THREE.Object3D = b.root;
  ([1, -1] as const).forEach((side, i) => {
    if (look.dressed) pirateLeg(b.legs[i], side, mats);
    else robotLeg(b.legs[i], mats, look);
    if (body) robotArm(b.arms[i], side, mats, body, look, !bare);
    fist = gloves(b.arms[i], side, mats, look.second, look.metal);
  });
  b.head.position.set(0, 0.8, 0.018);
  b.head.add(rebelHead(kind, mats, choice, fine));
  return {
    ...b,
    fist,
    sway: (t, w) => {
      // The arms hang clear of the loose jacket.
      b.arms.forEach((arm, i) => {
        arm.group.rotation.z += i ? -0.07 : 0.07;
      });
      follow(tails, b.legs, t, w, ease(long, 0.2, 0.8));
    },
  };
}
