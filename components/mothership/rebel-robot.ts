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
  belts,
  bones,
  CLOTH,
  coatTop,
  type Dressed,
  follow,
  gloves,
  legWear,
  skirts,
  sleeves,
} from '@/components/mothership/cowboy';
import { BRONZE, DARK, LINE, type Mats, STEEL } from '@/components/mothership/metals';
import { type HeadKind, rebelHead } from '@/components/mothership/rebel-heads';
import {
  clamp,
  cord,
  ease,
  mix,
  Piece,
  type Point,
  plate,
  put,
  sheet,
  stuffs,
  through,
  type Wear,
} from '@/components/mothership/tailor';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export type PlateKind = 'plates' | 'keel' | 'ribs';

interface Look {
  plate: PlateKind;
  jacket: Wear;
  /** How far down the jacket goes, from the belt (m). */
  long: number;
  metal: string;
  second: string;
}

const leather = (base: string, worn: string, deep: string): Wear => ({ base, worn, deep });
/** Each head with the chest and the jacket it is shown on. */
export const LOOKS: Record<HeadKind, Look> = {
  plain: {
    plate: 'plates',
    jacket: leather('#6b4125', '#bd8a55', '#2e1a0f'),
    long: 0.8,
    metal: BRONZE,
    second: '#5d4636',
  },
  swept: {
    plate: 'keel',
    jacket: leather('#5a2a26', '#a5664f', '#230d0c'),
    long: 0.5,
    metal: STEEL,
    second: '#4a4038',
  },
  fin: {
    plate: 'ribs',
    jacket: leather('#7a5a36', '#c19a66', '#33220f'),
    long: 0.42,
    metal: '#80583a',
    second: '#4e3626',
  },
  tall: {
    plate: 'keel',
    jacket: leather('#4a3a2c', '#8d7152', '#1b130d'),
    long: 0.8,
    metal: '#4c4038',
    second: '#7a5a40',
  },
  lone: {
    plate: 'plates',
    jacket: leather('#8a5a30', '#cf9c62', '#3b2210'),
    long: 0.45,
    metal: '#8a6a48',
    second: '#54402f',
  },
  blade: {
    plate: 'ribs',
    jacket: leather('#49241f', '#8f5a4a', '#1a0a08'),
    long: 0.8,
    metal: '#6a5546',
    second: '#3a2f28',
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

/** A round light set in a dish, like his ear pieces: over the heart, not in the middle. */
function heart(p: Piece, x: number, y: number, r: number, off: number) {
  const at = skin(x, y, off);
  const turn: [number, number, number] = [0, x / 0.2, 0];
  const dish = (geo: THREE.BufferGeometry) => put(geo, [at.x, at.y, at.z], turn);
  p.add('metal', dish(new THREE.TorusGeometry(r, r * 0.22, 8, 32)), BRONZE);
  p.add('metal', dish(new THREE.CircleGeometry(r, 28)), '#15100c');
  p.add('glow', dish(new THREE.TorusGeometry(r * 0.62, r * 0.09, 6, 30)), LINE, 1.5);
  p.add('metal', dish(new THREE.SphereGeometry(r * 0.32, 12, 8)), STEEL);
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
    heart(p, 0.125, 0.425, 0.027, 0.041);
  },
  // One cuirass with a ridge down its middle, slots to breathe at its sides, and a ringed waist.
  keel(p, { metal, second }) {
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
    heart(p, 0.105, 0.44, 0.022, 0.044);
  },
  // Curved ribs over a dark core, cables and two pistons: the one who shows his works.
  ribs(p, { metal, second }) {
    lay(
      p,
      [
        [0.02, 0.535],
        [0.1, 0.55],
        [0.2, 0.52],
        [0.215, 0.475],
        [0.12, 0.468],
        [0.02, 0.485],
      ],
      metal,
      0.012,
      0.014,
    );
    lay(
      p,
      [
        [-0.024, 0.54],
        [0.024, 0.54],
        [0.02, 0.4],
        [0.028, 0.24],
        [0, 0.2],
        [-0.028, 0.24],
        [-0.02, 0.4],
      ],
      second,
      0.02,
      0.014,
      false,
    );
    for (let i = 0; i < 5; i++) {
      const y = 0.44 - i * 0.048;
      for (const s of [1, -1]) {
        const rib = Array.from({ length: 12 }, (_, k) => {
          const t = k / 11;
          const x = mix(0.02, 0.3, t);
          // They sink into the core before they reach the jacket.
          const off = mix(0.022, -0.012, ease(x, 0.13, 0.24));
          return skin(s * x, y + 0.035 * Math.sin(t * 2.2) - 0.02, off);
        });
        p.add('metal', cord(rib, 0.0105, false, 8, 2), i % 2 ? second : metal);
      }
    }
    for (const s of [1, -1]) {
      // A piston from the hip to the lowest rib, and the cables beside it.
      const [low, high] = [skin(s * 0.1, 0.01, 0.018), skin(s * 0.078, 0.215, 0.018)];
      p.add('metal', cord([low, low.clone().lerp(high, 0.5), high], 0.0085, false, 10, 2), STEEL);
      p.add(
        'metal',
        cord(
          [low, low.clone().lerp(high, 0.28), low.clone().lerp(high, 0.55)],
          0.0145,
          false,
          10,
          2,
        ),
        second,
      );
      for (const x of [0.03, 0.05, 0.135, 0.155]) {
        const cable = [0.23, 0.15, 0.08, 0.0].map((y, k) =>
          skin(s * (x + 0.008 * Math.sin(k * 2 + x * 40)), y, 0.008),
        );
        p.add('metal', cord(cable, 0.0062, false, 7, 4), x === 0.05 ? '#6b2a26' : '#1c1511');
      }
    }
    heart(p, 0.09, 0.375, 0.024, 0.03);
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

/** One of them, whole. */
export function rebelRobot(kind: HeadKind, env: THREE.Texture | null): Dressed {
  const look = LOOKS[kind];
  const mats = stuffs(env);
  const b = bones();
  b.chest.add(rebelPlate(kind, mats));
  coatTop(b.chest, mats, look.jacket);
  belts(b.hips, mats);
  const tails = skirts(b.hips, mats, look.jacket, look.long, false);
  let fist: THREE.Object3D = b.root;
  ([1, -1] as const).forEach((side, i) => {
    legWear(b.legs[i], side, mats, CLOTH, { base: '#3f2617', worn: '#96663d', deep: '#1a0f09' });
    sleeves(b.arms[i], side, mats, look.jacket);
    fist = gloves(b.arms[i], side, mats, look.second, look.metal);
  });
  b.head.position.set(0, 0.8, 0.018);
  b.head.add(rebelHead(kind, mats));
  return { ...b, fist, sway: (t, w) => follow(tails, b.legs, t, w, ease(look.long, 0.3, 0.8)) };
}
