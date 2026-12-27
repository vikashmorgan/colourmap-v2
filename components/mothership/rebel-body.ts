/**
 * Other chests and arms for the bare robots (docs/specs/drive-mothership.md, "The bare robots").
 * Asked 2026-12-26 with a set of robot drawings and long coats: "Inspirations. Arms and breasts are
 * cool. Don't copy them exactly". Ours: a narrow waist of rings under a broad chest, big shells on
 * the forearms, and sleeves rolled up over the bare arms.
 *
 * On Lantern's bones: the waist is at 0, the shoulders at 0.5, the neck hole at 0.6.
 */

import * as THREE from 'three';
import { BELT, DYE } from '@/components/mothership/cowboy';
import { ARM, type HungLimb } from '@/components/mothership/lantern-suit';
import { BRONZE, DARK, type Mats, STEEL } from '@/components/mothership/metals';
import {
  clamp,
  cord,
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
  through,
  type Wear,
} from '@/components/mothership/tailor';

export type BodyKind = 'grille' | 'shield' | 'bands' | 'pistons';
export const BODY_KINDS: BodyKind[] = ['grille', 'shield', 'bands', 'pistons'];

export interface Tones {
  metal: string;
  second: string;
}

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const CORE: Wear = { base: '#1d1612', worn: '#43352a', deep: '#0b0806' };
const BLACK = '#0f0b08';
const mirror = (o: Point[]) => o.map(([x, y]): Point => [-x, y]);
const TURN = Math.PI * 2;

/** Half the chest's width at each height: a broad cage that closes in to a waist you could hold. */
const cage = through([
  [0.082, 0.17],
  [0.128, 0.195],
  [0.182, 0.26],
  [0.216, 0.36],
  [0.22, 0.45],
  [0.196, 0.52],
  [0.12, 0.575],
  [0.07, 0.6],
]);
const DEEP = 0.8;
const half = (y: number) => {
  let [lo, hi] = [0, 1];
  for (let i = 0; i < 14; i++) {
    const m = (lo + hi) / 2;
    if (cage(m).y < y) lo = m;
    else hi = m;
  }
  return cage(lo).x;
};
type Skin = (x: number, y: number, off: number) => THREE.Vector3;
/** On the cage: `x` metres round it from the middle of the front, at height y, `off` above it. */
const skin: Skin = (x, y, off) => {
  const a = x / 0.2;
  const w = half(clamp(y, 0.172, 0.598)) + off;
  return V(Math.sin(a) * w, y, Math.cos(a) * w * DEEP);
};
const back: Skin = (x, y, off) => {
  const q = skin(x, y, off);
  return V(q.x, y, -q.z);
};
const CUT = { off: 0.008, thick: 0.014, bevel: 0.003, fine: 0.024, cuts: 9 };
const both = (p: Piece, o: Point[], colour: string, on = skin, cut: Partial<typeof CUT> = {}) => {
  for (const q of [o, mirror(o)]) p.add('metal', plate(q, on, { ...CUT, ...cut }), colour);
};
const ring = (n: number, at: (a: number) => THREE.Vector3) =>
  Array.from({ length: n }, (_, i) => at((i / n) * TURN));
const disc = (x: number, y: number, r: number, n = 32): Point[] =>
  Array.from({ length: n }, (_, i): Point => {
    const a = (i / n) * TURN;
    return [x + Math.cos(a) * r, y + Math.sin(a) * r];
  });
/** A round-headed screw, or a plain stud. */
const stud = (p: Piece, on: Skin, x: number, y: number, off: number, colour = STEEL) => {
  const c = on(x, y, off);
  p.add('metal', put(new THREE.SphereGeometry(0.0075, 10, 8), [c.x, c.y, c.z]), colour);
};
/** A polished rod in its thicker sleeve. */
const piston = (p: Piece, a: THREE.Vector3, b: THREE.Vector3, r: number, colour: string) => {
  const m = a.clone().lerp(b, 0.55);
  p.add('metal', cord([a, a.clone().lerp(m, 0.5), m], r * 1.7, false, 12, 1), colour);
  p.add('metal', cord([m, m.clone().lerp(b, 0.5), b], r, false, 10, 1), STEEL);
};

/** The narrow waist: a stack of rings with a cable at each side. */
function waist(p: Piece, { second }: Tones, rods: boolean) {
  p.add(
    'metal',
    sleeve(
      [
        [0.07, -0.02],
        [0.062, 0.1],
        [0.078, 0.2],
      ],
      [28, 10],
      CORE,
    ),
  );
  for (let i = 0; i < 6; i++) {
    const y = 0.022 + i * 0.028;
    const r = 0.083 - 0.012 * Math.sin((i / 5) * Math.PI);
    p.add(
      'metal',
      cord(
        ring(32, (a) => V(Math.sin(a) * r, y, Math.cos(a) * r * 0.9)),
        0.0125,
        true,
        9,
        1,
      ),
      i % 2 ? second : DARK,
    );
  }
  for (const s of [1, -1]) {
    if (rods) {
      piston(p, V(s * 0.125, 0.035, 0.05), V(s * 0.15, 0.25, 0.075), 0.0095, second);
      piston(p, V(s * 0.125, 0.035, -0.05), V(s * 0.14, 0.25, -0.07), 0.0095, second);
    } else {
      const bow = [V(s * 0.1, 0.03, 0.03), V(s * 0.128, 0.11, 0.03), V(s * 0.125, 0.23, 0.03)];
      p.add('metal', cord(bow, 0.0105, false, 9, 6), DARK);
    }
  }
}

const CHEST: Record<Exclude<BodyKind, 'bands'>, (p: Piece, t: Tones) => void> = {
  // Two shells that meet on a slant, and a round grille over one breast.
  grille(p, { metal, second }) {
    const seam = (y: number) => mix(-0.055, 0.02, ease(y, 0.2, 0.54));
    const side = (s: 1 | -1): Point[] => {
      const inner = [0.53, 0.45, 0.37, 0.29, 0.212].map((y): Point => [seam(y) + s * 0.005, y]);
      const outer: Point[] = [
        [s * 0.12, 0.225],
        [s * 0.215, 0.3],
        [s * 0.262, 0.4],
        [s * 0.225, 0.5],
        [s * 0.11, 0.542],
      ];
      return [...inner, ...outer];
    };
    p.add('metal', plate(side(1), skin, CUT), metal);
    p.add('metal', plate(side(-1), skin, CUT), metal);
    const [x, y, r] = [0.098, 0.392, 0.066];
    p.add('metal', plate(disc(x, y, r), skin, { ...CUT, off: 0.022, thick: 0.004 }), BLACK);
    const rim = ring(40, (a) => skin(x + Math.cos(a) * r, y + Math.sin(a) * r, 0.03));
    p.add('metal', cord(rim, 0.0085, true, 10, 1), second);
    for (let i = -3; i <= 3; i++) {
      const h = i * 0.0165;
      const w = Math.sqrt(r * r - h * h) - 0.004;
      const bar = [-1, -0.5, 0, 0.5, 1].map((k) => skin(x + k * w, y + h, 0.031));
      p.add('metal', cord(bar, 0.0042, false, 8, 2), second);
    }
    // A hatch on the other side.
    const hatch: Point[] = [
      [-0.15, 0.44],
      [-0.075, 0.45],
      [-0.075, 0.37],
      [-0.1, 0.345],
      [-0.15, 0.345],
    ];
    p.add('metal', plate(hatch, skin, { ...CUT, off: 0.022, thick: 0.005 }), second);
    stud(p, skin, -0.138, 0.432, 0.033);
    stud(p, skin, -0.138, 0.358, 0.033);
  },
  // One smooth shield with a raised lip round it, and a single slot to breathe.
  shield(p, { metal, second }) {
    const line: Point[] = [
      [0, 0.542],
      [0.09, 0.542],
      [0.17, 0.52],
      [0.21, 0.43],
      [0.19, 0.32],
      [0.115, 0.235],
      [0, 0.2],
    ];
    const whole = [...line, ...mirror(line).reverse().slice(1, -1)];
    p.add('metal', plate(whole, skin, { ...CUT, off: 0.014, thick: 0.018 }), metal);
    p.add(
      'metal',
      cord(
        whole.map(([x, y]) => skin(x * 0.97, mix(0.37, y, 0.975), 0.034)),
        0.0075,
        true,
        9,
        5,
      ),
      second,
    );
    const slot: Point[] = [
      [-0.05, 0.318],
      [0.05, 0.318],
      [0.036, 0.292],
      [-0.036, 0.292],
    ];
    p.add('metal', plate(slot, skin, { ...CUT, off: 0.036, thick: 0.003, fine: 0.012 }), BLACK);
    p.add(
      'metal',
      cord(
        slot.map(([x, y]) => skin(x, y, 0.04)),
        0.0042,
        true,
        7,
        1,
      ),
      second,
    );
    // Side plates behind its edge.
    both(
      p,
      [
        [0.215, 0.5],
        [0.3, 0.48],
        [0.3, 0.3],
        [0.215, 0.29],
      ],
      second,
    );
  },
  // Short breast plates over an open middle, with a pair of pistons that carry the chest.
  pistons(p, { metal, second }) {
    both(
      p,
      [
        [0.034, 0.53],
        [0.12, 0.545],
        [0.22, 0.505],
        [0.262, 0.42],
        [0.235, 0.345],
        [0.13, 0.325],
        [0.062, 0.36],
        [0.034, 0.41],
      ],
      metal,
    );
    both(
      p,
      [
        [0.07, 0.31],
        [0.14, 0.302],
        [0.225, 0.322],
        [0.195, 0.255],
        [0.12, 0.218],
        [0.06, 0.225],
      ],
      second,
    );
    // The breastbone: a rod down the middle in three collars.
    const bone = [0.53, 0.46, 0.38, 0.3, 0.215].map((y) => skin(0, y, 0.012));
    p.add('metal', cord(bone, 0.013, false, 12, 4), STEEL);
    for (const y of [0.5, 0.41, 0.32, 0.235]) {
      const c = skin(0, y, 0.012);
      p.add(
        'metal',
        put(new THREE.CylinderGeometry(0.0205, 0.0205, 0.026, 20), [c.x, c.y, c.z]),
        second,
      );
    }
    for (const s of [1, -1])
      for (const y of [0.49, 0.365]) stud(p, skin, s * 0.055, y + 0.02, 0.024);
  },
};

/** Bands that lap over each other from the chest to the hips, under a slanting belt with pouches. */
function bands(p: Piece, { metal, second }: Tones) {
  const wide = through([
    [0.17, -0.02],
    [0.16, 0.08],
    [0.172, 0.18],
    [0.206, 0.3],
    [0.22, 0.42],
    [0.2, 0.51],
    [0.12, 0.575],
    [0.07, 0.6],
  ]);
  const at = (a: number, v: number, off: number) => {
    const { x: r, y } = wide(v);
    return V(Math.sin(a) * (r + off), y, Math.cos(a) * (r + off) * 0.76);
  };
  p.add(
    'metal',
    sheet((u, v) => at(u * TURN, v, -0.004), [48, 24], CORE, true),
  );
  const ROWS = 6;
  for (let i = 0; i < ROWS; i++) {
    const [v0, v1] = [0.02 + i * 0.112, 0.02 + (i + 1) * 0.112 + 0.026];
    // Each stands out at its lower edge, over the one under it, and dips in the middle.
    p.add(
      'metal',
      sheet(
        (u, v) => {
          const a = mix(-1.75, 1.75, u);
          const dip = 0.028 * Math.exp(-((a / 0.5) ** 2));
          const lip = 0.004 * Math.sin(clamp(v * 9) * Math.PI);
          const c = at(a, clamp(mix(v0, v1, v) - dip, 0, 1), 0.006 + 0.016 * (1 - v) + lip);
          return v < 0.02 ? c.multiply(V(0.95, 1, 0.95)) : c;
        },
        [40, 14],
        {
          base: i % 2 ? second : metal,
          worn: '#c09468',
          deep: '#241811',
          edges: [0.03, 0.1, 0.02],
        },
      ),
    );
  }
  // A collar plate over the top.
  p.add(
    'metal',
    sheet(
      (u, v) => at(u * TURN, mix(0.72, 0.93, v), 0.014 - 0.006 * v),
      [48, 10],
      { base: metal, worn: '#c09468', deep: '#241811', edges: [0, 0.08, 0.02] },
      true,
    ),
  );
  // The belt over the shoulder, and what it carries.
  const sling = (t: number, off = 0.034) => {
    const a = mix(-0.62, 0.95, t);
    return at(a, mix(0.86, 0.12, t), off);
  };
  const out = (t: number) => {
    const c = sling(t);
    return V(c.x, 0, c.z);
  };
  p.add(
    'soft',
    strap((t) => sling(t), out, 0.042, 0.007, 36, BELT),
  );
  for (const t of [0.42, 0.56, 0.7]) {
    const [c, o] = [sling(t, 0.052), out(t)];
    const turn = Math.atan2(o.x, o.z);
    p.add(
      'soft',
      put(
        new THREE.CapsuleGeometry(0.02, 0.03, 6, 14),
        [c.x, c.y, c.z],
        [0, turn, 0],
        [1.2, 1, 0.8],
      ),
      BELT.worn as string,
    );
    const s = sling(t, 0.07);
    p.add('metal', put(new THREE.SphereGeometry(0.006, 8, 6), [s.x, s.y + 0.004, s.z]), BRONZE);
  }
}

/** The chest and neck of one of them, in place of the ones in rebel-robot.ts. */
export function robotChest(kind: BodyKind, mats: Mats, tones: Tones): THREE.Group {
  const g = new THREE.Group();
  const p = new Piece();
  const { metal, second } = tones;
  if (kind === 'bands') bands(p, tones);
  else {
    p.add(
      'metal',
      sheet((u, v) => skin(u * TURN * 0.2, cage(v).y, 0), [48, 24], CORE, true),
    );
    waist(p, tones, kind === 'pistons');
    CHEST[kind](p, tones);
    // The back: a spine of short plates between two shoulder blades.
    both(
      p,
      [
        [0.03, 0.52],
        [0.13, 0.53],
        [0.22, 0.47],
        [0.2, 0.36],
        [0.1, 0.29],
        [0.03, 0.31],
      ],
      metal,
      back,
    );
    for (let i = 0; i < 6; i++) {
      const c = back(0, 0.24 + i * 0.052, 0.014);
      p.add(
        'metal',
        put(new THREE.SphereGeometry(0.02, 14, 10), [c.x, c.y, c.z], [0, 0, 0], [1, 1.05, 0.8]),
        i % 2 ? second : DARK,
      );
    }
  }
  const throat = ring(32, (a) =>
    V(Math.sin(a) * 0.1, 0.578 - 0.012 * Math.cos(a), Math.cos(a) * 0.086),
  );
  p.add('metal', cord(throat, 0.0165, true, 10, 1), metal);
  for (let i = 0; i < 6; i++)
    p.add(
      'metal',
      put(
        new THREE.TorusGeometry(0.056 - 0.002 * i, 0.0115, 8, 28),
        [0, 0.585 + i * 0.0185, 0.006],
        [Math.PI / 2, 0, 0],
      ),
      i % 2 ? second : DARK,
    );
  p.into(g, mats, 'chest');
  return g;
}

/** A shell round an arm: rounded square across, its outline (radius, height) from the bottom up. */
const shell = (line: Point[], colour: string, square = 3.2, deep = 1.12) => {
  const at = through(line);
  return sheet(
    (u, v) => {
      const a = u * TURN;
      const [s, c] = [Math.sin(a), Math.cos(a)];
      const k = 1 / (Math.abs(s) ** square + Math.abs(c) ** square) ** (1 / square);
      const { x: r, y } = at(v);
      return V(s * k * r, y, c * k * r * deep);
    },
    [40, 36],
    { base: colour, worn: '#c09468', deep: '#2b211b', edges: [0, 0.05, 0.05] },
    true,
  );
};
/** A turned drum across the joint, with a dished cap on each end. */
const drum = (p: Piece, r: number, wide: number, colour: string) => {
  p.add(
    'metal',
    put(new THREE.CylinderGeometry(r, r, wide, 24), [0, 0, 0], [0, 0, Math.PI / 2]),
    DARK,
  );
  const line = [
    [0, 0.011],
    [r * 0.35, 0.011],
    [r * 0.45, 0.004],
    [r * 0.75, 0.004],
    [r * 0.88, 0.012],
    [r * 1.12, 0.008],
    [r * 1.14, -0.004],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  for (const s of [1, -1])
    p.add(
      'metal',
      put(new THREE.LatheGeometry(line, 24), [(s * wide) / 2, 0, 0], [0, 0, (-s * Math.PI) / 2]),
      colour,
    );
};
/** A groove round an arm. */
const groove = (p: Piece, r: number, y: number, colour = BLACK, thick = 0.004) =>
  p.add(
    'metal',
    cord(
      ring(40, (a) => {
        const [s, c] = [Math.sin(a), Math.cos(a)];
        const k = 1 / (Math.abs(s) ** 3.2 + Math.abs(c) ** 3.2) ** (1 / 3.2);
        return V(s * k * r, y, c * k * r * 1.12);
      }),
      thick,
      true,
      7,
      1,
    ),
    colour,
  );

const WRAP: Wear = { base: DYE.burgundy, worn: '#a5664f', deep: '#230d0c' };

/** One bare arm, from the ball of the shoulder to the wrist. */
export function robotArm(
  arm: HungLimb,
  side: 1 | -1,
  mats: Mats,
  kind: BodyKind,
  { metal, second }: Tones,
  /** Under a sleeve there is no cap on the shoulder. */
  covered = false,
  /** Only down to the elbow: another forearm goes on. */
  half = false,
  /** A round lid on the outside of the big shoulder plate. */
  discs = true,
) {
  const up = new Piece();
  const low = new Piece();
  const [l0, l1] = ARM;
  up.add('metal', put(new THREE.SphereGeometry(0.066, 22, 16), [0, 0, 0]), DARK);
  // The shoulder: a cap over the ball, open underneath.
  const big = kind === 'shield' ? 1.2 : 1;
  if (!covered)
    up.add(
      'metal',
      sheet(
        (u, v) => {
          const a = u * TURN;
          const b = mix(0.02, 1.85, v);
          const r = (0.088 + 0.005 * Math.sin(clamp((1 - v) * 8) * Math.PI)) * big;
          return V(
            Math.sin(b) * Math.sin(a) * r * 0.95 + side * 0.012,
            Math.cos(b) * r + 0.004,
            Math.sin(b) * Math.cos(a) * r,
          ).applyAxisAngle(V(0, 0, 1), -side * 0.45);
        },
        [36, 20],
        { base: metal, worn: '#c09468', deep: '#2b211b', edges: [0, 0, 0.06] },
        true,
      ),
    );
  if (kind === 'shield' && !covered && discs) {
    // A round lid on the outside, with a slot across it.
    up.add(
      'metal',
      put(
        new THREE.CylinderGeometry(0.05, 0.056, 0.022, 28),
        [side * 0.11, 0.012, 0],
        [0, 0, Math.PI / 2],
      ),
      second,
    );
    up.add(
      'metal',
      put(new THREE.BoxGeometry(0.006, 0.012, 0.074), [side * 0.121, 0.012, 0], [0.7, 0, 0]),
      BLACK,
    );
  }
  const slim = kind === 'pistons' || kind === 'shield';
  up.add(
    'metal',
    sleeve(
      [
        [0.03, -l0 + 0.01],
        [0.034, -0.2],
        [0.042, -0.05],
        [0.03, 0],
      ],
      [22, 10],
      CORE,
    ),
  );
  if (slim) {
    piston(up, V(side * 0.03, -0.075, 0.034), V(side * 0.024, -l0 + 0.03, 0.03), 0.0085, second);
    piston(up, V(side * 0.03, -0.075, -0.034), V(side * 0.024, -l0 + 0.03, -0.03), 0.0085, second);
  }
  up.add(
    'metal',
    shell(
      slim
        ? [
            [0.044, -0.205],
            [0.052, -0.198],
            [0.056, -0.15],
            [0.054, -0.1],
            [0.044, -0.094],
          ]
        : [
            [0.044, -0.275],
            [0.054, -0.268],
            [0.06, -0.2],
            [0.064, -0.12],
            [0.056, -0.092],
            [0.046, -0.09],
          ],
      metal,
    ),
  );
  groove(up, slim ? 0.0555 : 0.0605, slim ? -0.165 : -0.205);
  up.into(arm.group, mats, 'arm');
  if (half) return;

  drum(low, 0.036, 0.082, second);
  low.add(
    'metal',
    sleeve(
      [
        [0.028, -l1 + 0.004],
        [0.03, -0.2],
        [0.034, -0.05],
        [0.026, 0],
      ],
      [22, 10],
      CORE,
    ),
  );
  const cuff = () =>
    low.add('metal', put(new THREE.CylinderGeometry(0.038, 0.034, 0.03, 26), [0, -0.305, 0]), DARK);
  if (kind === 'grille') {
    // One long shell, cut by a seam, wider than the arm it covers.
    low.add(
      'metal',
      shell(
        [
          [0.05, -0.296],
          [0.066, -0.29],
          [0.074, -0.23],
          [0.081, -0.14],
          [0.077, -0.07],
          [0.064, -0.05],
          [0.046, -0.048],
        ],
        metal,
      ),
    );
    groove(low, 0.0805, -0.112);
    groove(low, 0.0725, -0.25, second, 0.006);
    for (let i = 0; i < 3; i++)
      low.add(
        'metal',
        put(new THREE.BoxGeometry(0.004, 0.044, 0.007), [side * 0.081, -0.165, (i - 1) * 0.02]),
        BLACK,
      );
    cuff();
  } else if (kind === 'shield') {
    // A heavy one, round and flared, like a bell over the hand.
    low.add(
      'metal',
      shell(
        [
          [0.064, -0.306],
          [0.084, -0.308],
          [0.091, -0.288],
          [0.093, -0.2],
          [0.085, -0.11],
          [0.066, -0.06],
          [0.044, -0.054],
        ],
        metal,
        2.2,
        1.05,
      ),
    );
    for (const [r, y] of [
      [0.0925, -0.262],
      [0.0905, -0.15],
    ])
      low.add(
        'metal',
        cord(
          ring(40, (a) => V(Math.sin(a) * r, y, Math.cos(a) * r * 1.05)),
          0.0055,
          true,
          8,
          1,
        ),
        second,
      );
    cuff();
  } else if (kind === 'bands') {
    // Wound in cloth from the wrist to the elbow, a plate strapped over the outside.
    const wound = (a: number, y: number) => {
      const turns = y * 34 + a / TURN;
      return 0.0055 * Math.abs(Math.sin(turns * Math.PI)) ** 0.5 + 0.003 * noise(a * 2, y * 40);
    };
    low.add(
      'weave',
      sleeve(
        [
          [0.036, -0.302],
          [0.044, -0.294],
          [0.05, -0.2],
          [0.058, -0.1],
          [0.052, -0.045],
          [0.036, -0.04],
        ],
        [36, 90],
        WRAP,
        wound,
      ),
    );
    const guard: Skin = (x, y, off) => {
      const r = mix(0.052, 0.064, ease(y, -0.29, -0.1)) + off;
      const a = x / 0.06;
      return V(side * Math.cos(a) * r, y, Math.sin(a) * r);
    };
    const o: Point[] = [
      [-0.03, -0.07],
      [0, -0.055],
      [0.03, -0.07],
      [0.06, -0.13],
      [0.045, -0.26],
      [0, -0.28],
      [-0.045, -0.26],
      [-0.06, -0.13],
    ];
    low.add('metal', plate(o, guard, { ...CUT, off: 0.006, thick: 0.01 }), metal);
    const spine: Point[] = [
      [-0.008, -0.075],
      [0.008, -0.075],
      [0.012, -0.16],
      [0.006, -0.265],
      [-0.006, -0.265],
      [-0.012, -0.16],
    ];
    low.add('metal', plate(spine, guard, { ...CUT, off: 0.018, thick: 0.005 }), second);
    for (const y of [-0.115, -0.235]) {
      const r = mix(0.056, 0.07, ease(y, -0.29, -0.1)) + 0.012;
      low.add(
        'soft',
        strap(
          (t) => V(Math.sin(t * TURN) * r, y, Math.cos(t * TURN) * r),
          (t) => V(Math.sin(t * TURN), 0, Math.cos(t * TURN)),
          0.02,
          0.005,
          28,
          BELT,
        ),
      );
    }
  } else {
    // Two bones and a rod between them, and a short bracer at the wrist.
    for (const z of [0.03, -0.03])
      low.add(
        'metal',
        cord(
          [V(0, -0.02, z), V(side * 0.006, -0.12, z * 1.25), V(0, -0.25, z * 0.9)],
          0.013,
          false,
          12,
          6,
        ),
        metal,
      );
    piston(low, V(side * 0.026, -0.03, 0), V(side * 0.024, -0.24, 0), 0.0085, second);
    low.add(
      'metal',
      shell(
        [
          [0.044, -0.304],
          [0.056, -0.3],
          [0.062, -0.24],
          [0.064, -0.19],
          [0.056, -0.178],
          [0.04, -0.176],
        ],
        metal,
      ),
    );
    groove(low, 0.062, -0.215, second, 0.006);
    cuff();
  }
  low.into(arm.low, mats, 'forearm');
}

/** A sleeve pushed up over the elbow and rolled, so the robot's arm shows. */
export function rolledSleeve(arm: HungLimb, side: 1 | -1, mats: Mats, leather: Wear, inside: Wear) {
  const p = new Piece();
  const fold = (a: number, y: number) =>
    0.011 * Math.abs(noise(Math.sin(a) * 1.4 + side * 5, y * 17, Math.cos(a) * 1.4)) +
    0.005 * noise(Math.sin(a) * 2, y * 30, Math.cos(a) * 2);
  p.add(
    'soft',
    sleeve(
      [
        [0.088, -0.215],
        [0.094, -0.14],
        [0.098, -0.06],
        [0.09, 0.01],
        [0.05, 0.05],
        [0.01, 0.058],
      ],
      [32, 24],
      leather,
      fold,
    ),
  );
  p.add(
    'soft',
    sleeve(
      [
        [0.078, -0.25],
        [0.1, -0.262],
        [0.113, -0.245],
        [0.115, -0.2],
        [0.106, -0.172],
        [0.088, -0.176],
      ],
      [34, 16],
      { ...inside, edges: [0, 0.05, 0.05] },
      (a, y) => 0.004 * noise(Math.sin(a) * 2, y * 26, Math.cos(a) * 2 + side),
    ),
  );
  p.into(arm.group, mats, 'sleeve');
}
