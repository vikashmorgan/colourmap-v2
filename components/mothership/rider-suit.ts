/**
 * The suit of somebody who rides a jet bike (docs/specs/drive-robot-builder.md). Asked 2026-12-27 with a
 * picture of one: "you can make your suit a clothing style that has this style". One piece of heavy cloth
 * from the neck to the boots, padded where you fall; over it a black vest of hard pads, black gloves and
 * boots. On the Hunter's bones (cowboy.ts), and it bends with them.
 */

import * as THREE from 'three';
import type { bones } from '@/components/mothership/cowboy';
import { ARM, type HungLimb } from '@/components/mothership/lantern-suit';
import { type Mats, STEEL } from '@/components/mothership/metals';
import { trousers } from '@/components/mothership/rebel-trousers';
import {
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
  through,
  type Wear,
} from '@/components/mothership/tailor';

type Bones = ReturnType<typeof bones>;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const TURN = Math.PI * 2;
const SIDES = [1, -1] as const;

/** The black of its vest, gloves and boots: old leather, never pure black. */
export const RIDER_BLACK = { base: '#231c18', worn: '#5b4a3d', deep: '#0f0b08' } satisfies Wear;
const SEAM = '#1d1511';
const PALE = '#c9b78f';

const DEEP = 0.76;
/** Half the width of the body in it, at each height over the waist. */
const LINE = through([
  [0.182, -0.02],
  [0.186, 0.08],
  [0.202, 0.2],
  [0.232, 0.33],
  [0.246, 0.43],
  [0.222, 0.52],
  [0.15, 0.583],
  [0.098, 0.612],
]);
const half = (y: number) => {
  let [lo, hi] = [0, 1];
  for (let i = 0; i < 14; i++) {
    const m = (lo + hi) / 2;
    if (LINE(m).y < y) lo = m;
    else hi = m;
  }
  return LINE(lo).x;
};
/** On the vest: `x` metres round it from the middle of the front, at height y. */
const skin = (x: number, y: number, off: number) => {
  const a = x / 0.22;
  const w = half(y) + off;
  return V(Math.sin(a) * w, y, Math.cos(a) * w * DEEP);
};
/** The same, from the middle of the back. */
const spine = (x: number, y: number, off: number) => {
  const q = skin(x, y, off);
  return V(-q.x, q.y, -q.z);
};

/** The body of the suit and the vest over it. */
function chest(p: Piece, dye: Wear) {
  p.add(
    'soft',
    sheet(
      (u, v) => {
        const { x: r, y } = LINE(v);
        const a = u * TURN;
        const [s, c] = [Math.sin(a), Math.cos(a)];
        const w = r + 0.012 * crease(s * 1.6, y * 13, c * 1.6) * ease(y, 0.5, 0.2);
        return V(s * w, y, c * w * DEEP);
      },
      [54, 26],
      dye,
      true,
    ),
  );
  // The vest: down to under the ribs in front, a little longer behind, cut out round the arms.
  const vest = (u: number, v: number) => {
    const a = u * TURN;
    const [s, c] = [Math.sin(a), Math.cos(a)];
    const low = 0.15 - 0.03 * ease(c, 0, -1) + 0.05 * s * s;
    const y = mix(low, 0.604, v);
    const w = half(y) + 0.013 + 0.004 * noise(s * 3, y * 12, c * 3);
    return V(s * w, y, c * w * DEEP);
  };
  p.add('soft', sheet(vest, [60, 22], { ...RIDER_BLACK, edges: [0, 0.05, 0] }, true));
  p.add(
    'soft',
    cord(
      Array.from({ length: 60 }, (_, i) => vest(i / 60, 0)),
      0.0065,
      true,
      6,
      1,
    ),
    '#3a2e26',
  );

  const pad = (o: Point[], on: typeof skin, off: number, thick: number, colour: string) => {
    const cut = { off, thick, bevel: 0.004, fine: 0.03, cuts: 7 };
    p.add('soft', plate(o, on, cut), colour);
  };
  const both = (o: Point[], on: typeof skin, off: number, thick: number, colour: string) => {
    pad(o, on, off, thick, colour);
    pad(
      o.map(([x, y]): Point => [-x, y]),
      on,
      off,
      thick,
      colour,
    );
  };
  // Two hard pads on the breast, and two rows under them.
  both(
    [
      [0.02, 0.505],
      [0.1, 0.52],
      [0.178, 0.47],
      [0.184, 0.4],
      [0.15, 0.352],
      [0.02, 0.34],
    ],
    skin,
    0.018,
    0.018,
    '#43372e',
  );
  for (const y of [0.29, 0.232])
    both(
      [
        [0.02, y + 0.036],
        [0.142, y + 0.046],
        [0.136, y + 0.002],
        [0.02, y - 0.01],
      ],
      skin,
      0.017,
      0.014,
      '#3a2f27',
    );
  // The back: a spine of hard scales, a shoulder blade on each side.
  for (let i = 0; i < 6; i++) {
    const y = 0.5 - i * 0.062;
    const w = 0.052 - Math.abs(i - 1.5) * 0.003;
    pad(
      [
        [-w, y + 0.026],
        [w, y + 0.026],
        [w * 0.82, y - 0.026],
        [0, y - 0.036],
        [-w * 0.82, y - 0.026],
      ],
      spine,
      0.017 + 0.003 * (i % 2),
      0.016,
      '#43372e',
    );
  }
  both(
    [
      [0.072, 0.5],
      [0.168, 0.48],
      [0.178, 0.4],
      [0.12, 0.33],
      [0.076, 0.33],
    ],
    spine,
    0.017,
    0.014,
    '#3a2f27',
  );
  // The zip, and two straps across it with steel clips.
  p.add(
    'metal',
    cord(
      Array.from({ length: 16 }, (_, i) => skin(0, mix(0.17, 0.585, i / 15), 0.017)),
      0.004,
      false,
      5,
      1,
    ),
    '#8a7c6c',
  );
  for (const y of [0.42, 0.268]) {
    p.add(
      'soft',
      strap(
        (t) => skin(mix(-0.2, 0.2, t), y, 0.038),
        (t) => skin(mix(-0.2, 0.2, t), y, 1).setY(0),
        0.022,
        0.005,
        26,
        { base: '#4a3a2c', worn: '#a08058', deep: '#1d140e' },
      ),
    );
    const c = skin(0, y, 0.045);
    p.add('metal', put(new THREE.BoxGeometry(0.042, 0.032, 0.008), [c.x, c.y, c.z]), STEEL);
    p.add('metal', put(new THREE.BoxGeometry(0.02, 0.012, 0.012), [c.x, c.y, c.z]), '#2f2822');
  }
  // A stiff collar, standing.
  p.add(
    'soft',
    sheet(
      (u, v) => {
        const a = u * TURN;
        const [s, c] = [Math.sin(a), Math.cos(a)];
        const w = mix(0.108, 0.08, ease(v, 0, 0.5)) + 0.01 * Math.sin(v * Math.PI);
        const tall = 0.08 + 0.014 * ease(c, 0.4, -0.6);
        return V(s * w, 0.592 + v * tall, c * w * 0.92 + 0.004);
      },
      [40, 10],
      { ...RIDER_BLACK, edges: [0, 0, 0.12] },
      true,
    ),
  );
}

/** A padded sleeve with two pale bands, a black guard on the forearm, and the cuff of the glove. */
function arm(limb: HungLimb, side: 1 | -1, mats: Mats, dye: Wear) {
  const folds = (a: number, y: number) =>
    0.011 * crease(Math.sin(a) * 1.2 + side * 5, y * 15, Math.cos(a) * 1.2) +
    0.005 * noise(Math.sin(a) * 1.5, y * 9 + side * 4, Math.cos(a) * 1.5);
  // Quilted in rows, on the outside only.
  const outer = (a: number) => ease(side * Math.sin(a), 0.1, 0.55);
  const quilt = (a: number, y: number, from: number, to: number) =>
    0.008 *
    (Math.abs(Math.sin(y * 95)) ** 0.6 - 0.4) *
    outer(a) *
    ease(y, from, from + 0.02) *
    ease(y, to, to - 0.02);
  const up = new Piece();
  const line: Point[] = [
    [0.066, -ARM[0] - 0.045],
    [0.073, -ARM[0] + 0.02],
    [0.076, -0.2],
    [0.084, -0.08],
    [0.08, 0],
    [0.056, 0.04],
    [0.01, 0.055],
  ];
  const height = through(line);
  up.add(
    'soft',
    sleeve(
      line,
      [32, 40],
      {
        ...dye,
        dye: (u, v) => {
          const { y } = height(v);
          const on = outer(u * TURN) > 0.1;
          return on && ((y < -0.15 && y > -0.172) || (y < -0.186 && y > -0.2)) ? PALE : dye.base;
        },
      },
      (a, y) => folds(a, y) * mix(1, 0.4, outer(a)) + quilt(a, y, -0.14, 0.03),
    ),
  );
  // A hard cap on the shoulder.
  const cap = (u: number, v: number) => {
    const a = (side * Math.PI) / 2 + (u * 2 - 1) * 1.05;
    const y = mix(-0.075, 0.056, v);
    const r = 0.099 * Math.sqrt(Math.max(0.05, 1 - (Math.max(0, y + 0.01) / 0.082) ** 2));
    return V(Math.sin(a) * r, y - 0.02 * Math.cos((u * 2 - 1) * 1.6) * (1 - v), Math.cos(a) * r);
  };
  up.add('soft', sheet(cap, [22, 14], { ...RIDER_BLACK, edges: [0.06, 0.08, 0.05] }));
  up.into(limb.group, mats, 'sleeve');

  const low = new Piece();
  low.add(
    'soft',
    sleeve(
      [
        [0.054, -0.27],
        [0.063, -0.16],
        [0.072, -0.06],
        [0.072, 0.02],
        [0.03, 0.06],
      ],
      [30, 24],
      dye,
      folds,
    ),
  );
  // From the elbow down the outside of the arm.
  const guard = (u: number, v: number) => {
    const a = (side * Math.PI) / 2 - side * 0.5 + (u * 2 - 1) * mix(0.75, 0.95, v);
    const y = mix(-0.205, 0.035, v);
    const edge = Math.min(1, Math.min(u, 1 - u, v, 1 - v) * 7);
    const r = mix(0.064, 0.077, ease(y, -0.2, -0.05)) + 0.004 + 0.011 * edge ** 0.5;
    return V(Math.sin(a) * r, y, Math.cos(a) * r - 0.006);
  };
  low.add('soft', sheet(guard, [18, 26], { ...RIDER_BLACK, edges: [0.08, 0.06, 0.06] }));
  low.add(
    'soft',
    sleeve(
      [
        [0.044, -0.318],
        [0.058, -0.3],
        [0.066, -0.262],
        [0.074, -0.216],
        [0.071, -0.208],
        [0.06, -0.215],
      ],
      [28, 16],
      { ...RIDER_BLACK, edges: [0, 0, 0.25] },
      (a, y) => 0.004 * noise(Math.sin(a) * 2, y * 20, Math.cos(a) * 2),
    ),
  );
  low.into(limb.low, mats, 'forearm');
}

/** A broad boot with a round toe, on a thick sole. */
export function riderFoot(limb: HungLimb, mats: Mats) {
  const p = new Piece();
  /** Half as wide as it is at `z`, `more` metres wider all round. */
  const wide = (z: number, more = 0) => {
    const [from, to] = [-0.088 - more, 0.178 + more];
    const q = ((z - from) / (to - from)) * 2 - 1;
    return (mix(0.045, 0.057, ease(z, -0.05, 0.1)) + more) * (1 - Math.abs(q) ** 3.6) ** (1 / 2.4);
  };
  const top = through([
    [-0.088, 0.034],
    [-0.04, 0.074],
    [0.02, 0.058],
    [0.09, 0.02],
    [0.178, -0.006],
  ]);
  p.add(
    'soft',
    sheet(
      (u, v) => {
        const z = mix(-0.0879, 0.1779, 0.5 - 0.5 * Math.cos(v * Math.PI));
        const a = u * TURN;
        const [s, c] = [Math.sin(a), Math.cos(a)];
        const w = wide(z);
        const roof = mix(-0.05, top((z + 0.088) / 0.266).y, Math.min(1, w / 0.04));
        const y = mix(-0.052, roof, Math.min(1, Math.max(0, 0.5 + 0.62 * c)));
        return V(Math.sign(s) * Math.abs(s) ** 0.7 * w, y, z);
      },
      [28, 26],
      RIDER_BLACK,
      true,
    ),
  );
  const sole: Point[] = Array.from({ length: 40 }, (_, i) => {
    const z = 0.045 - 0.1385 * Math.cos((i / 20) * Math.PI);
    return [(i < 20 ? 1 : -1) * wide(z, 0.0055), z];
  });
  p.add(
    'soft',
    plate(sole, (x, z, off) => V(x, off - 0.07, z), { off: 0, thick: 0.022, fine: 1 }),
    '#1a120d',
  );
  p.into(limb.tip, mats, 'boot');
}

/** Boots to under the knee, their foot, and a hard pad on the knee. */
function leg(limb: HungLimb, side: 1 | -1, mats: Mats, dye: Wear) {
  const p = new Piece();
  // The cloth goes into the boot.
  p.add(
    'soft',
    sleeve(
      [
        [0.07, -0.2],
        [0.094, -0.15],
        [0.103, -0.08],
        [0.105, 0],
        [0.1, 0.05],
        [0.05, 0.085],
      ],
      [40, 18],
      dye,
      (a, y) => 0.012 * crease(Math.sin(a) * 1.3 + side * 3, y * 12, Math.cos(a) * 1.3),
    ),
  );
  p.add(
    'soft',
    sleeve(
      [
        [0.06, -0.47],
        [0.066, -0.41],
        [0.076, -0.33],
        [0.092, -0.24],
        [0.1, -0.165],
        [0.104, -0.15],
        [0.098, -0.146],
        [0.088, -0.16],
      ],
      [36, 34],
      { ...RIDER_BLACK, edges: [0, 0, 0.06] },
      (a, y) =>
        0.005 * Math.sin(y * 95 + Math.sin(a + side)) * ease(y, -0.34, -0.42) +
        0.004 * noise(Math.sin(a) * 1.8, y * 7 + side, Math.cos(a) * 1.8),
      1.06,
    ),
  );
  // Its shin: one long hard plate.
  const shin = (u: number, v: number) => {
    const a = (u * 2 - 1) * mix(0.62, 0.85, v);
    const y = mix(-0.4, -0.165, v);
    const edge = Math.min(1, Math.min(u, 1 - u, v, 1 - v) * 7);
    const r = mix(0.074, 0.106, ease(y, -0.42, -0.17)) + 0.012 * edge ** 0.5;
    return V(Math.sin(a) * r, y, Math.cos(a) * r * 1.06);
  };
  p.add(
    'soft',
    sheet(shin, [18, 26], { ...RIDER_BLACK, base: '#3a2f27', edges: [0.07, 0.05, 0.05] }),
  );
  const round = (r: number, y: number) => (t: number) =>
    V(Math.sin(t * TURN) * r, y, Math.cos(t * TURN) * r * 1.06);
  const away = (t: number) => V(Math.sin(t * TURN), 0, Math.cos(t * TURN));
  for (const [r, y] of [
    [0.083, -0.345],
    [0.1, -0.225],
  ]) {
    p.add('soft', strap(round(r, y), away, 0.02, 0.006, 28, { base: '#4a3a2c', worn: '#a08058' }));
    p.add(
      'metal',
      put(new THREE.BoxGeometry(0.008, 0.026, 0.026), [side * (r + 0.007), y, 0]),
      STEEL,
    );
  }
  // The knee.
  const knee = (u: number, v: number) => {
    const a = (u * 2 - 1) * 0.86;
    const y = mix(-0.075, 0.1, v);
    const edge = Math.min(1, Math.min(u, 1 - u, v, 1 - v) * 7);
    const r = 0.13 - (y - 0.02) ** 2 * 1.6 + 0.012 * edge ** 0.5;
    return V(Math.sin(a) * r, y, Math.cos(a) * r);
  };
  p.add('soft', sheet(knee, [22, 26], { ...RIDER_BLACK, edges: [0.07, 0.07, 0.07] }));
  p.into(limb.low, mats, 'shin');
  riderFoot(limb, mats);
}

/** Dresses a robot in one, dyed like `dye`. */
export function riderSuit(b: Bones, mats: Mats, cloth: Wear) {
  // One even colour, only a little rubbed: heavy cloth, not leather.
  const dye: Wear = { ...cloth, folds: 0.4 };
  const p = new Piece();
  chest(p, dye);
  p.into(b.chest, mats, 'suit');
  trousers(b.hips, b.legs, { ...mats, weave: mats.soft }, 'boots', { ...dye, deep: SEAM });
  SIDES.forEach((side, i) => {
    arm(b.arms[i], side, mats, dye);
    leg(b.legs[i], side, mats, dye);
  });
}
