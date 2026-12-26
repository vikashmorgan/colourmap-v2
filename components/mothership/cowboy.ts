/**
 * The Hunter, the Rebels' cowboy (docs/specs/drive-mothership.md, "The Rebels"). Asked 2026-12-26:
 * "we already have a cowboy in the rebels, but he's not super well done". Built from his picture of
 * 2026-12-19: a wide, worn desert hat, a dark plated mask with one glowing orange line across the
 * visor, round ear pieces, a big turned-up collar over a scarf, and a long leather coat. A rifle on
 * his back, a pistol low on his hip.
 *
 * Built on Lantern's bones (1.8 m tall, in metres, before `rebels.ts` scales it). +z is the way he
 * faces, +x his left.
 */

import * as THREE from 'three';
import {
  ARM,
  HIP_JOINT,
  type HungLimb,
  LEG,
  SHOULDER,
  SOLE,
} from '@/components/mothership/lantern-suit';
import {
  clamp,
  cord,
  crease,
  ease,
  mix,
  noise,
  Piece,
  type Point,
  patch,
  plate,
  put,
  type Stuff,
  sheet,
  sleeve,
  strap,
  stuffs,
  through,
  type Wear,
} from '@/components/mothership/tailor';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
export type Mats = Record<Stuff, THREE.Material>;

const COAT: Wear = { base: '#6b4125', worn: '#bd8a55', deep: '#2e1a0f' };
const HAT: Wear = { base: '#7a4c2b', worn: '#c39360', deep: '#3a2112' };
/** The Rebels' dyes, faded by sun and sand. */
export const DYE = {
  burgundy: '#592a29',
  ochre: '#8a653a',
  cream: '#a59373',
  dusk: '#392b29',
} as const;
const SCARF: Wear = {
  base: DYE.burgundy,
  worn: '#8f5a4a',
  deep: '#2c0d10',
  dye: (_, v) => (Math.abs(((v * 9) % 1) - 0.5) < 0.09 ? DYE.cream : DYE.burgundy),
};
export const CLOTH: Wear = { base: '#43352a', worn: '#80674f', deep: '#1c1511' };
const BOOT: Wear = { base: '#3f2617', worn: '#96663d', deep: '#1a0f09' };
export const BELT: Wear = { base: '#2f1c11', worn: '#8a5d38', deep: '#140b06', edges: [0, 0, 0] };
export const BRONZE = '#7a5a40';
export const DARK = '#2b211b';
export const STEEL = '#8d8074';
const LINE = '#ff9a3c';

/** A Rebel in his clothes, on bones that `rebels.ts` moves. */
export interface Dressed {
  root: THREE.Group;
  hips: THREE.Group;
  chest: THREE.Group;
  head: THREE.Group;
  legs: [HungLimb, HungLimb];
  arms: [HungLimb, HungLimb];
  fist: THREE.Object3D;
  /** After the pose: what hangs loose follows the legs, `w` how much he walks. */
  sway(t: number, w: number): void;
}

/** Bones like Lantern's, with nothing on them yet. */
export function bones(): Omit<Dressed, 'sway' | 'fist'> {
  const root = new THREE.Group();
  const hips = new THREE.Group();
  hips.position.y = SOLE + LEG[0] + LEG[1] - HIP_JOINT[1];
  root.add(hips);
  const chest = new THREE.Group();
  hips.add(chest);
  const head = new THREE.Group();
  chest.add(head);
  const limb = ([l0, l1]: [number, number]): HungLimb => {
    const group = new THREE.Group();
    const low = new THREE.Group();
    const tip = new THREE.Group();
    low.position.y = -l0;
    tip.position.y = -l1;
    low.add(tip);
    group.add(low);
    return { group, low, tip };
  };
  const legs = [1, -1].map((s) => {
    const leg = limb(LEG);
    leg.group.position.set(s * HIP_JOINT[0], HIP_JOINT[1], 0);
    hips.add(leg.group);
    return leg;
  }) as [HungLimb, HungLimb];
  const arms = [1, -1].map((s) => {
    const arm = limb(ARM);
    arm.group.position.set(s * SHOULDER[0], SHOULDER[1], 0);
    chest.add(arm.group);
    return arm;
  }) as [HungLimb, HungLimb];
  return { root, hips, chest, head, legs, arms };
}

/** Puts a gloved hand on an arm; gives back the middle of what it holds. */
export function gloves(
  arm: HungLimb,
  side: 1 | -1,
  mats: Mats,
  glove: string,
  knuckles: string,
): THREE.Object3D {
  const piece = new Piece();
  // The back of the hand faces out, the fingers hang half closed, the thumb is in front.
  const at = (x: number, y: number, z: number): [number, number, number] => [side * x, y, z];
  const bone = (r: number, l: number, p: [number, number, number], curl: number, out = 0) =>
    put(new THREE.CapsuleGeometry(r, l, 4, 8), p, [out, 0, -side * curl]);
  piece.add(
    'soft',
    put(
      new THREE.SphereGeometry(0.044, 16, 12),
      at(0, -0.045, 0.002),
      [0, 0, 0],
      [0.55, 1.2, 0.95],
    ),
    glove,
  );
  piece.add('soft', put(new THREE.CylinderGeometry(0.03, 0.036, 0.06, 14), at(0, 0.012, 0)), glove);
  for (let i = 0; i < 4; i++) {
    const z = 0.032 - i * 0.0205;
    const long = [0.03, 0.034, 0.031, 0.024][i];
    const y = -0.084 + Math.abs(i - 1.2) * 0.004;
    piece.add('soft', bone(0.0112, long, at(0.001, y - long * 0.4, z), 0.28), glove);
    piece.add(
      'soft',
      bone(0.0102, long * 0.75, at(-0.018, y - long * 1.25, z * 0.96), 0.95),
      glove,
    );
    piece.add('soft', bone(0.0095, long * 0.5, at(-0.041, y - long * 1.28, z * 0.94), 1.9), glove);
    piece.add(
      'metal',
      put(
        new THREE.SphereGeometry(0.0125, 10, 6),
        at(0.009, y + 0.006, z),
        [0, 0, 0],
        [0.7, 1, 0.9],
      ),
      knuckles,
    );
  }
  piece.add('soft', bone(0.0125, 0.034, at(-0.012, -0.05, 0.044), 0.35, -0.5), glove);
  piece.add('soft', bone(0.0112, 0.026, at(-0.022, -0.082, 0.056), 0.45, -0.1), glove);
  // A hard piece over the back of the hand.
  piece.add(
    'metal',
    put(
      new THREE.SphereGeometry(0.034, 14, 8),
      at(0.012, -0.038, 0.001),
      [0, 0, 0],
      [0.5, 1.05, 0.95],
    ),
    knuckles,
  );
  piece.into(arm.tip, mats, 'hand');
  const fist = new THREE.Group();
  fist.position.y = -0.062;
  fist.name = side === 1 ? 'left fist' : 'right fist';
  arm.tip.add(fist);
  return fist;
}

/** Trousers tucked in tall boots. */
export function legWear(
  leg: HungLimb,
  side: 1 | -1,
  mats: Mats,
  cloth: Wear,
  boot: Wear,
  spur = true,
) {
  const crumple = (k: number) => (a: number, y: number) =>
    0.006 * noise(Math.sin(a) * 1.6 + side * 9, y * 13, Math.cos(a) * 1.6) +
    k * crease(Math.sin(a) * 1.3 + side * 3, y * 15, Math.cos(a) * 1.3);
  const upper = new Piece();
  upper.add(
    'weave',
    sleeve(
      [
        [0.088, -LEG[0] - 0.05],
        [0.094, -LEG[0] + 0.02],
        [0.097, -0.3],
        [0.108, -0.14],
        [0.1, 0],
        [0.06, 0.06],
      ],
      [28, 24],
      cloth,
      crumple(0.012),
    ),
  );
  upper.into(leg.group, mats, 'thigh');
  const low = new Piece();
  low.add(
    'weave',
    sleeve(
      [
        [0.08, -0.2],
        [0.092, -0.1],
        [0.09, 0],
        [0.082, 0.05],
        [0.03, 0.08],
      ],
      [28, 14],
      cloth,
      crumple(0.012),
    ),
  );
  // The boot's shaft: loose at the top, slouched into rings at the ankle.
  low.add(
    'soft',
    sleeve(
      [
        [0.064, -LEG[1] - 0.01],
        [0.069, -0.4],
        [0.082, -0.3],
        [0.095, -0.2],
        [0.104, -0.12],
        [0.099, -0.115],
      ],
      [30, 26],
      { ...boot, edges: [0, 0, 0.1] },
      (a, y) =>
        0.007 * Math.sin(y * 95 + 1.2 * Math.sin(a + side)) * ease(y, -0.26, -0.4) +
        0.005 * crease(Math.sin(a), y * 11, Math.cos(a)),
      1.08,
    ),
  );
  // A shin plate, strapped on.
  const shin = (x: number, y: number, off: number) => {
    const r = mix(0.078, 0.108, ease(y, -0.38, -0.13)) + off;
    return V(Math.sin(x / 0.1) * r, y, Math.cos(x / 0.1) * r * 1.08);
  };
  low.add(
    'metal',
    plate(
      [
        [-0.055, -0.13],
        [-0.075, -0.17],
        [-0.058, -0.32],
        [-0.02, -0.375],
        [0.02, -0.375],
        [0.058, -0.32],
        [0.075, -0.17],
        [0.055, -0.13],
        [0.02, -0.105],
        [-0.02, -0.105],
      ],
      shin,
      { off: 0.006 },
    ),
    BRONZE,
  );
  for (const y of [-0.19, -0.31])
    low.add(
      'soft',
      strap(
        (t) => shin(0.1 * Math.PI * 2 * t, y, 0.0),
        (t) => V(Math.sin(t * Math.PI * 2), 0, Math.cos(t * Math.PI * 2)),
        0.022,
        0.01,
        26,
        BELT,
      ),
    );
  // The knee: a small hard cap.
  low.add(
    'metal',
    plate(
      [
        [-0.05, 0.04],
        [-0.06, -0.01],
        [-0.03, -0.06],
        [0.03, -0.06],
        [0.06, -0.01],
        [0.05, 0.04],
        [0, 0.06],
      ],
      (x, y, off) => {
        const r = 0.1 + off - y * y * 4;
        return V(Math.sin(x / 0.1) * r, y, Math.cos(x / 0.1) * r);
      },
      { off: 0.004 },
    ),
    BRONZE,
  );
  low.into(leg.low, mats, 'shin');

  // The foot: long and pointed, on a sole with a heel.
  const foot = new Piece();
  const top = through([
    [-0.095, 0.03],
    [-0.06, 0.068],
    [0, 0.062],
    [0.07, 0.022],
    [0.14, -0.008],
    [0.19, -0.03],
  ]);
  const wide = through([
    [-0.1, 0.02],
    [-0.07, 0.044],
    [0, 0.046],
    [0.08, 0.052],
    [0.14, 0.042],
    [0.2, 0.006],
  ]);
  foot.add(
    'soft',
    sheet(
      (u, v) => {
        const a = u * Math.PI * 2;
        const z = mix(-0.095, 0.2, v);
        const w = Math.max(0.004, wide(v).y);
        const h = top(v).y;
        const low0 = -0.048;
        const s = Math.sin(a);
        const c = Math.cos(a);
        const y = mix(low0, h, clamp(0.5 + 0.5 * c + 0.12 * (1 - s * s)));
        return V(
          Math.sign(s) * Math.abs(s) ** 0.8 * w,
          y + 0.004 * Math.sin(z * 130) * ease(z, 0.0, 0.03) * ease(z, 0.1, 0.06) * c,
          z,
        );
      },
      [22, 20],
      { ...boot, folds: 0.6, dust: (p) => 0.55 * ease(p.y, 0.02, -0.05) },
      true,
    ),
  );
  const print = (grow: number): Point[] => {
    const pts: Point[] = [];
    for (let i = 0; i <= 10; i++) {
      const v = i / 10;
      pts.push([Math.max(0.006, wide(v).y) + grow, mix(-0.1, 0.205, v)]);
    }
    return [...pts, ...pts.map(([x, z]): Point => [-x, z]).reverse()];
  };
  const flat = (y: number) => (x: number, z: number, off: number) => V(x, y + off, z);
  foot.add('soft', plate(print(0.001), flat(-0.06), { off: 0, thick: 0.01, fine: 1 }), '#1c120c');
  foot.add(
    'soft',
    put(new THREE.CylinderGeometry(0.044, 0.038, 0.03, 16), [0, -0.055, -0.06], [0, 0, 0]),
    '#1c120c',
  );
  if (spur) spurs(foot);
  foot.into(leg.tip, mats, 'boot');
}

/** A yoke round the heel, and its little star. */
function spurs(foot: Piece) {
  foot.add(
    'metal',
    put(
      new THREE.TorusGeometry(0.052, 0.005, 6, 20, Math.PI),
      [0, 0.005, -0.052],
      [-Math.PI / 2, 0, 0],
    ),
    STEEL,
  );
  foot.add(
    'metal',
    put(new THREE.CylinderGeometry(0.004, 0.004, 0.05, 6), [0, 0.005, -0.125], [Math.PI / 2, 0, 0]),
    STEEL,
  );
  const star: Point[] = Array.from({ length: 16 }, (_, i) => {
    const r = i % 2 ? 0.01 : 0.024;
    return [Math.sin((i * Math.PI) / 8) * r, Math.cos((i * Math.PI) / 8) * r];
  });
  foot.add(
    'metal',
    plate(star, (x, y, off) => V(off - 0.002, y + 0.005, x - 0.155), {
      off: 0,
      thick: 0.003,
      bevel: 0.001,
      fine: 1,
    }),
    STEEL,
  );
}

/** A creased leather sleeve, a deep cuff turned back over the glove. */
function sleeves(arm: HungLimb, side: 1 | -1, mats: Mats) {
  const folds = (deepest: number) => (a: number, y: number) =>
    0.012 * crease(Math.sin(a) * 1.2 + side * 5, y * 16, Math.cos(a) * 1.2) * deepest +
    0.006 * noise(Math.sin(a) * 1.5, y * 9 + side * 4, Math.cos(a) * 1.5);
  const up = new Piece();
  up.add(
    'soft',
    sleeve(
      [
        [0.066, -ARM[0] - 0.045],
        [0.074, -ARM[0] + 0.02],
        [0.077, -0.2],
        [0.084, -0.08],
        [0.078, 0],
        [0.045, 0.045],
        [0.01, 0.055],
      ],
      [28, 26],
      COAT,
      folds(1),
    ),
  );
  up.into(arm.group, mats, 'sleeve');
  const low = new Piece();
  low.add(
    'soft',
    sleeve(
      [
        [0.058, -0.25],
        [0.063, -0.16],
        [0.073, -0.06],
        [0.072, 0.02],
        [0.03, 0.06],
      ],
      [28, 18],
      COAT,
      folds(1),
    ),
  );
  low.add(
    'soft',
    sleeve(
      [
        [0.05, -0.292],
        [0.076, -0.288],
        [0.08, -0.28],
        [0.08, -0.215],
        [0.074, -0.205],
        [0.06, -0.207],
      ],
      [28, 14],
      { ...COAT, edges: [0, 0.32, 0.3] },
      (a, y) => 0.004 * noise(Math.sin(a) * 2, y * 20, Math.cos(a) * 2),
    ),
  );
  const round = (r: number, y: number) => (t: number) =>
    V(Math.sin(t * Math.PI * 2) * r, y, Math.cos(t * Math.PI * 2) * r);
  const away = (t: number) => V(Math.sin(t * Math.PI * 2), 0, Math.cos(t * Math.PI * 2));
  low.add('soft', strap(round(0.08, -0.247), away, 0.02, 0.006, 26, BELT));
  low.add(
    'metal',
    put(
      new THREE.TorusGeometry(0.015, 0.0035, 4, 4),
      [side * 0.089, -0.247, 0],
      [0, Math.PI / 2, Math.PI / 4],
    ),
    STEEL,
  );
  low.into(arm.low, mats, 'forearm');
}

/** The coat over the chest, its cape, collar and scarf, and what he carries on his back. */
function coatTop(chest: THREE.Group, mats: Mats) {
  const p = new Piece();
  const DEEP = 0.72;
  const body = through([
    [0.186, 0.02],
    [0.182, 0.1],
    [0.205, 0.22],
    [0.245, 0.36],
    [0.262, 0.46],
    [0.2, 0.55],
    [0.1, 0.6],
  ]);
  // The shirt, seen where the coat stands open.
  p.add(
    'weave',
    sleeve(
      [
        [0.172, 0],
        [0.17, 0.1],
        [0.19, 0.22],
        [0.225, 0.36],
        [0.235, 0.46],
        [0.17, 0.55],
        [0.06, 0.6],
      ],
      [36, 18],
      CLOTH,
      (a, y) => 0.008 * crease(Math.sin(a) * 1.4, y * 9, Math.cos(a) * 1.4),
      DEEP,
    ),
  );
  const open = (v: number) => mix(0.16, 0.6, ease(v, 0.1, 0.95));
  p.add(
    'soft',
    sheet(
      (u, v) => {
        const gap = open(v);
        const a = gap + u * (Math.PI * 2 - gap * 2);
        const { x: r, y } = body(v);
        const [s, c] = [Math.sin(a), Math.cos(a)];
        const lip = 0.012 * Math.max(0, 1 - Math.min(u, 1 - u) / 0.03);
        const w =
          r +
          0.004 +
          lip +
          0.014 * crease(s * 1.5 + 3, y * 7, c * 1.5) +
          0.012 * Math.sin(a * 9 + y * 6) * ease(y, 0.28, 0.02);
        return V(s * w, y, c * w * DEEP);
      },
      [60, 20],
      { ...COAT, edges: [0.03, 0, 0] },
    ),
  );
  // The short cape of a desert coat, over the shoulders.
  const cape = through([
    [0.1, 0.612],
    [0.19, 0.6],
    [0.3, 0.558],
    [0.375, 0.47],
    [0.405, 0.36],
    [0.418, 0.27],
  ]);
  const drape = (a: number, v: number, off = 0) => {
    const { x: r, y } = cape(v);
    const [s, c] = [Math.sin(a), Math.cos(a)];
    const loose = ease(v, 0.25, 1);
    const w =
      r +
      off +
      loose * (0.02 * Math.sin(a * 11 + 2 * noise(a * 2, 3)) + 0.014 * noise(a * 5, v * 4, 2)) +
      0.013 * crease(s * 2.2, v * 4, c * 2.2);
    const deep = mix(0.8, 0.62, ease(v, 0.1, 0.8));
    // Longer over the arms than on the chest and the back.
    const hang = loose * 0.035 * Math.cos(a * 2);
    return V(s * w, y + hang + 0.008 * noise(a * 14, 9) * ease(v, 0.85, 1), c * w * deep);
  };
  p.add(
    'soft',
    sheet((u, v) => drape(0.42 + u * (Math.PI * 2 - 0.84), v), [80, 18], {
      ...COAT,
      base: '#74482a',
      edges: [0.018, 0, 0.09],
    }),
  );
  // Its rolled hem gives it a thickness.
  const hem = Array.from({ length: 73 }, (_, i) =>
    drape(0.42 + (i / 72) * (Math.PI * 2 - 0.84), 1),
  );
  p.add('soft', cord(hem, 0.0055, false, 5, 1), '#a87746');

  // The scarf: wound three times, hanging in a fold on his chest.
  for (const [y, r, fat, dip] of [
    [0.655, 0.095, 0.034, 0.02],
    [0.625, 0.118, 0.04, 0.05],
    [0.592, 0.138, 0.042, 0.095],
  ]) {
    p.add(
      'weave',
      sheet(
        (u, v) => {
          const a = v * Math.PI * 2;
          const b = u * Math.PI * 2;
          const front = Math.max(0, Math.cos(a)) ** 2;
          const f =
            fat *
            (1 + 0.3 * noise(b * 1.3 + Math.sin(a) * 1.4, Math.cos(a) * 1.4, y * 40)) *
            (1 - 0.12 * Math.sin(b * 5 + 4 * noise(Math.sin(a) * 1.4, Math.cos(a) * 1.4, y * 9)));
          const w = r + Math.cos(b) * f * 0.8 + front * dip * 0.22;
          return V(
            Math.sin(a) * w,
            y + Math.sin(b) * f - front * dip,
            Math.cos(a) * w * 0.95 + front * 0.012,
          );
        },
        [14, 54],
        { ...SCARF, folds: 1.6 },
        true,
      ),
    );
  }

  // The big turned-up collar: high behind the head, folding out into two long points.
  const collar = (u: number, v: number, off = 0) => {
    const s = u * 2 - 1;
    const a = Math.PI + s * (Math.PI - 0.5);
    const [sx, cz] = [Math.sin(a), Math.cos(a)];
    const front = ease(Math.abs(s), 0.5, 1);
    const tip = ease(Math.abs(s), 0.8, 0.97);
    const from = V(sx * 0.15, 0.6 - 0.035 * front, cz * 0.135 + 0.012 * front);
    const stand = V(sx * (0.02 + 0.05 * v), 0.175, cz * (0.02 + 0.05 * v)).multiplyScalar(v);
    const long = mix(0.12, 0.215, tip);
    const fall = V(
      Math.sign(sx || 1) * long * v * 0.92,
      0.085 * Math.sin(Math.min(1, v * 1.15) * Math.PI * 0.8) - 0.115 * v * v,
      0.13 * v * (1 - 0.3 * v),
    );
    from.addScaledVector(stand, 1 - front).addScaledVector(fall, front);
    from.y += 0.007 * noise(a * 3, v * 5, 4) * v + off;
    from.x += 0.01 * noise(a * 2.5, v * 3, 8) * v;
    return from;
  };
  p.add(
    'soft',
    sheet((u, v) => collar(u, v), [64, 14], { ...COAT, base: '#80502f', edges: [0.02, 0, 0.16] }),
  );
  const rim = [
    ...[0.15, 0.5].map((v) => collar(0, v)),
    ...Array.from({ length: 49 }, (_, i) => collar(i / 48, 1)),
    ...[0.5, 0.15].map((v) => collar(1, v)),
  ];
  p.add('soft', cord(rim, 0.005, false, 5, 1), '#b98650');

  // Across the chest: a bandolier of glowing cells, from the left shoulder to the right hip.
  const over = (t: number, off = 0) => {
    const x = mix(0.2, -0.155, t);
    const y = mix(0.5, 0.045, t);
    const r = body(clamp((y - 0.02) / 0.58)).x + mix(0.03, -0.012, ease(t, 0.86, 1)) + off;
    return V(x, y, Math.sqrt(Math.max(0.0009, r * r - x * x)) * DEEP + 0.012);
  };
  p.add(
    'soft',
    strap(over, (t) => over(t).setY(0), 0.05, 0.01, 22, { ...BELT, edges: [0, 0, 0] }),
  );
  for (let i = 0; i < 6; i++) {
    const at = over(0.38 + i * 0.09, 0.012);
    const shell = (r: number, l: number) =>
      put(new THREE.CylinderGeometry(r, r, l, 10), [at.x, at.y, at.z], [-0.12, 0, -0.75]);
    p.add('metal', shell(0.0115, 0.044), STEEL);
    p.add('glow', shell(0.0122, 0.012), LINE, 1.1);
  }

  // Left shoulder: a strap and a buckle over the cape, as in his picture.
  for (const at of [0.95, 1.25]) {
    const on = (t: number) => drape(at + (t - 0.5) * 0.08, mix(0.12, 0.99, t), 0.004);
    p.add(
      'soft',
      strap(on, (t) => V(Math.sin(at), 1.2 - t, Math.cos(at)), 0.028, 0.007, 14, BELT),
    );
    const b = drape(at, 0.52, 0.016);
    p.add(
      'metal',
      put(new THREE.TorusGeometry(0.022, 0.004, 4, 4), [b.x, b.y, b.z], [-0.35, at, Math.PI / 4]),
      STEEL,
    );
  }

  // The long rifle on his back, its ribbed barrel over the left shoulder.
  const rifle = new THREE.Matrix4().compose(
    V(-0.02, 0.32, -0.285),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(0.12, 0, -0.62)),
    V(1, 1, 1),
  );
  const gun = (stuff: Stuff, g: THREE.BufferGeometry, colour: string, bright = 1) =>
    p.add(stuff, g.applyMatrix4(rifle), colour, bright);
  const turned = (line: Point[]) =>
    new THREE.LatheGeometry(
      line.map(([r, y]) => new THREE.Vector2(r, y)),
      14,
    );
  gun('metal', put(new THREE.CylinderGeometry(0.012, 0.014, 0.62, 12), [0, 0.42, 0]), DARK);
  const ribs: Point[] = [];
  for (let i = 0; i <= 12; i++) ribs.push([i % 2 ? 0.026 : 0.019, 0.3 + i * 0.013]);
  gun('metal', turned(ribs), BRONZE);
  gun(
    'metal',
    turned([
      [0.012, 0.7],
      [0.021, 0.705],
      [0.021, 0.755],
      [0.01, 0.76],
    ]),
    BRONZE,
  );
  gun(
    'metal',
    put(new THREE.CapsuleGeometry(0.03, 0.26, 4, 12), [0, 0.1, 0], [0, 0, 0], [0.8, 1, 1.15]),
    DARK,
  );
  gun('metal', put(new THREE.CylinderGeometry(0.017, 0.017, 0.17, 12), [0, 0.16, -0.05]), BRONZE);
  gun(
    'glow',
    put(new THREE.CylinderGeometry(0.0175, 0.0175, 0.008, 12), [0, 0.22, -0.05]),
    LINE,
    1.2,
  );
  gun(
    'soft',
    plate(
      [
        [-0.03, -0.06],
        [0.03, -0.06],
        [0.055, -0.36],
        [-0.035, -0.38],
        [-0.045, -0.3],
        [-0.02, -0.16],
      ],
      (x, y, off) => V(off - 0.02, y, x),
      { off: 0, thick: 0.034, bevel: 0.006, fine: 1 },
    ),
    '#5a321a',
  );
  p.into(chest, mats, 'coat');
}

/** The long skirts of the coat, one to each side, split in front and behind so he can stride. */
export function skirts(
  hips: THREE.Group,
  mats: Mats,
  wear: Wear,
  long: number,
  armed: boolean,
): [THREE.Group, THREE.Group] {
  return ([1, -1] as const).map((side) => {
    const hung = new THREE.Group();
    hung.position.y = 0.06;
    const p = new Piece();
    const fall = through([
      [0.205, 0.01],
      [0.236, -0.1],
      [0.262, -0.375 * long],
      [0.285, -0.69 * long],
      [0.32, -long],
    ]);
    const at = (u: number, v: number) => {
      const { x: r, y } = fall(v);
      // From the front edge round to the split behind.
      const a = mix(0.24 + 0.3 * v, Math.PI + 0.12 * (1 - v), u);
      const k = ease(v, 0.02, 0.6);
      const w =
        r +
        k * 0.03 * Math.sin(a * 7.5 + 1.6 * noise(a * 1.7, v * 1.2, side)) +
        k * 0.02 * noise(a * 3, v * 3, side + 5) +
        0.013 * crease(a * 1.9, v * 5.5, side + 2);
      const rag = ease(v, 0.93, 1) * (0.028 * noise(a * 9, side * 4) + 0.012 * noise(a * 31, side));
      return V(side * Math.sin(a) * w, y + rag, Math.cos(a) * w * mix(0.8, 0.94, v));
    };
    p.add(
      'soft',
      sheet(at, [44, 28], {
        ...wear,
        edges: [0.012, 0, 0.05],
        dust: (q) =>
          0.6 * ease(q.y, -0.45, -0.85) * (0.7 + 0.5 * noise(q.x * 22, q.y * 22, q.z * 22)),
      }),
    );
    const edge = [
      ...Array.from({ length: 16 }, (_, i) => at(0, i / 15)),
      ...Array.from({ length: 30 }, (_, i) => at((i + 1) / 30, 1)),
    ];
    p.add('soft', cord(edge, 0.005, false, 5, 1), '#a87746');
    if (armed && side === -1) holster(p);
    // Mended with what there was.
    if (armed && side === 1)
      patch(p, at, [0.16, 0.34], [0.5, 0.66], {
        base: DYE.burgundy,
        worn: '#8f5a4a',
        deep: '#2c0d10',
      });
    if (armed && side === -1)
      patch(p, at, [0.62, 0.78], [0.62, 0.76], {
        base: DYE.ochre,
        worn: '#b08a58',
        deep: '#4c3010',
      });
    p.into(hung, mats, 'skirt');
    hips.add(hung);
    return hung;
  }) as [THREE.Group, THREE.Group];
}

/** A knee coming up pushes its side of the coat; the wind of the walk lifts it behind. */
export function follow(tails: THREE.Group[], legs: HungLimb[], t: number, w: number) {
  tails.forEach((tail, i) => {
    tail.rotation.x = legs[i].group.rotation.x * 0.42 + w * (0.07 + 0.03 * Math.sin(t * 13 + i));
    tail.rotation.z = (i ? -1 : 1) * (0.012 * Math.sin(t * 1.1 + i) + 0.05 * w);
  });
}

/** The pistol, low on his right side, outside the coat. */
function holster(p: Piece) {
  const place = new THREE.Matrix4().compose(
    V(-0.285, -0.2, 0.05),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.1, 0, -0.1)),
    V(1.15, 1.15, 1.15),
  );
  const flat = (deep: number) => (x: number, y: number, off: number) => V(-off - deep, y, x);
  const add = (s: Stuff, g: THREE.BufferGeometry, c: string, b = 1) =>
    p.add(s, g.applyMatrix4(place), c, b);
  add(
    'soft',
    plate(
      [
        [-0.05, 0.05],
        [0.05, 0.05],
        [0.046, -0.06],
        [0.028, -0.2],
        [-0.014, -0.205],
        [-0.035, -0.08],
      ],
      flat(0.0),
      { off: 0, thick: 0.04, bevel: 0.008, fine: 1 },
    ),
    '#4a2b18',
  );
  add(
    'soft',
    plate(
      [
        [-0.055, 0.0],
        [0.055, 0.0],
        [0.054, -0.026],
        [-0.05, -0.026],
      ],
      flat(-0.004),
      {
        off: 0,
        thick: 0.05,
        bevel: 0.003,
        fine: 1,
      },
    ),
    '#8a5d38',
  );
  add(
    'metal',
    put(
      new THREE.CylinderGeometry(0.008, 0.008, 0.006, 10),
      [-0.052, -0.013, 0],
      [0, 0, Math.PI / 2],
    ),
    STEEL,
  );
  // The grip leans back over it, with the hammer and a lit cell.
  add(
    'soft',
    plate(
      [
        [-0.024, 0.06],
        [0.012, 0.056],
        [-0.03, 0.15],
        [-0.07, 0.135],
      ],
      flat(0.006),
      {
        off: 0,
        thick: 0.026,
        bevel: 0.006,
        fine: 1,
      },
    ),
    '#6b3b1e',
  );
  add('metal', put(new THREE.CylinderGeometry(0.024, 0.024, 0.06, 14), [-0.02, 0.05, 0.02]), DARK);
  add(
    'glow',
    put(new THREE.CylinderGeometry(0.0247, 0.0247, 0.006, 14), [-0.02, 0.07, 0.02]),
    LINE,
    1.1,
  );
}

/** The belts: one at the waist over the coat, one hanging low to the pistol. */
function belts(hips: THREE.Group, mats: Mats) {
  const p = new Piece();
  const ring = (t: number, r: number, y: number, slope: number) => {
    const a = t * Math.PI * 2;
    return V(
      Math.sin(a) * r,
      y + slope * Math.sin(a) + 0.004 * Math.sin(a * 3),
      Math.cos(a) * r * 0.76,
    );
  };
  const away = (t: number) => V(Math.sin(t * Math.PI * 2), 0, Math.cos(t * Math.PI * 2) / 0.76);
  p.add(
    'soft',
    strap((t) => ring(t, 0.2, 0.06, 0), away, 0.058, 0.014, 48, BELT),
  );
  p.add(
    'soft',
    strap((t) => ring(t, 0.272, -0.05, 0.055), away, 0.044, 0.012, 48, {
      ...BELT,
      base: '#47291a',
    }),
  );
  const front = (x: number, y: number, off: number) => V(x, y + 0.06, 0.165 + off - x * x * 2);
  const frame: Point[] = [
    [-0.045, 0.034],
    [0.045, 0.034],
    [0.05, 0.02],
    [0.05, -0.02],
    [0.045, -0.034],
    [-0.045, -0.034],
    [-0.05, -0.02],
    [-0.05, 0.02],
  ];
  p.add('metal', plate(frame, front, { off: 0, thick: 0.01 }), BRONZE);
  p.add(
    'metal',
    plate(
      frame.map(([x, y]) => [x * 0.66, y * 0.6]),
      front,
      { off: 0.012, thick: 0.006 },
    ),
    DARK,
  );
  p.add('glow', put(new THREE.BoxGeometry(0.036, 0.005, 0.004), [0, 0.06, 0.188]), LINE, 1.1);
  // Two pouches on the low belt, on his left.
  for (const a of [0.8, 1.35]) {
    const at = ring(a / (Math.PI * 2), 0.298, -0.075, 0.055);
    const bag = put(
      new THREE.CapsuleGeometry(0.034, 0.035, 5, 14),
      [0, 0, 0],
      [0, 0, 0],
      [1.1, 1, 0.62],
    );
    p.add('soft', put(bag, [at.x, at.y, at.z], [0, a, 0]), '#5a3620');
    const flap = put(
      new THREE.SphereGeometry(0.04, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.5),
      [0, 0.012, 0],
      [0, 0, 0],
      [1.05, 1, 0.68],
    );
    p.add('soft', put(flap, [at.x, at.y, at.z], [0, a, 0]), '#7a4c2c');
  }
  p.into(hips, mats, 'belt');
}

/** His face: a dark visor with one glowing line, over a jaw of plates; a round piece at each ear. */
function mask(p: Piece) {
  // The head under it all, as half its width and depth at each height, chin to crown.
  const line = through([
    [0.045, -0.135],
    [0.062, -0.12],
    [0.073, -0.08],
    [0.083, -0.02],
    [0.09, 0.04],
    [0.09, 0.09],
    [0.07, 0.14],
    [0.02, 0.16],
  ]);
  const wide = (y: number) => {
    let [lo, hi] = [0, 1];
    for (let i = 0; i < 14; i++) {
      const m = (lo + hi) / 2;
      if (line(m).y < y) lo = m;
      else hi = m;
    }
    return line(lo).x;
  };
  /** On the face, `a` round from the nose, at height y: the front leans forward to a flat chin. */
  const on = (a: number, y: number, off: number) => {
    const r = wide(clamp(y, -0.13, 0.155));
    const [s, c] = [Math.sin(a), Math.cos(a)];
    const jut = c > 0 ? 1.28 - 0.1 * ease(y, -0.02, -0.12) : 1.22;
    // Square it a little: flat cheeks, a ridge in front.
    const k = 1 / (Math.abs(s) ** 2.6 + Math.abs(c) ** 2.6) ** (1 / 2.6);
    const w = r * mix(1, k, 0.55);
    return V(s * (w + off), y, c * (w * jut + off));
  };
  p.add(
    'metal',
    sheet(
      (u, v) => {
        const y = line(v).y;
        return on(u * Math.PI * 2, y, -0.004);
      },
      [40, 24],
      { base: DARK, worn: '#5b4738', deep: '#120d0a' },
      true,
    ),
  );
  const R = 0.1;
  const face = (x: number, y: number, off: number) => on(x / R, y, off);
  const both = (
    outline: Point[],
    bend: { off?: number; thick?: number; bevel?: number },
    colour: string,
    stuff: Stuff = 'metal',
  ) => {
    p.add(stuff, plate(outline, face, bend), colour);
    p.add(
      stuff,
      plate(
        outline.map(([x, y]) => [-x, y]),
        face,
        bend,
      ),
      colour,
    );
  };
  // The visor: one smooth curved glass from ear to ear, down to a blunt point.
  p.add(
    'glass',
    plate(
      [
        [-0.128, 0.078],
        [0.128, 0.078],
        [0.135, 0.05],
        [0.11, 0.004],
        [0.05, -0.022],
        [0, -0.03],
        [-0.05, -0.022],
        [-0.11, 0.004],
        [-0.135, 0.05],
      ],
      face,
      { off: 0.012, thick: 0.004, bevel: 0.003, fine: 0.022 },
    ),
    '#3a1c0c',
  );
  // The line of light, thinner to its ends.
  const beam = (off: number) =>
    Array.from({ length: 25 }, (_, i) => {
      const x = mix(-0.112, 0.112, i / 24);
      return face(x, 0.034 - 0.006 * (x / 0.11) ** 2, off);
    });
  p.add('glow', cord(beam(0.0195), 0.0046, false, 6, 1), LINE, 2);
  p.add('glow', cord(beam(0.0215), 0.0022, false, 6, 1), '#ffe0b0', 1.6);
  // Brow and cheeks.
  p.add(
    'metal',
    plate(
      [
        [-0.14, 0.108],
        [0.14, 0.108],
        [0.142, 0.08],
        [0.05, 0.07],
        [0, 0.064],
        [-0.05, 0.07],
        [-0.142, 0.08],
      ],
      face,
      { off: 0.014, thick: 0.007 },
    ),
    BRONZE,
  );
  both(
    [
      [0.108, -0.002],
      [0.142, 0.044],
      [0.168, 0.03],
      [0.158, -0.052],
      [0.1, -0.07],
      [0.078, -0.03],
    ],
    { off: 0.01, thick: 0.008 },
    BRONZE,
  );
  both(
    [
      [0.018, -0.036],
      [0.064, -0.024],
      [0.084, -0.066],
      [0.066, -0.092],
      [0.03, -0.084],
    ],
    { off: 0.01, thick: 0.009 },
    '#5d4636',
  );
  both(
    [
      [0.034, -0.094],
      [0.07, -0.1],
      [0.104, -0.078],
      [0.12, -0.1],
      [0.08, -0.128],
      [0.034, -0.13],
    ],
    { off: 0.008, thick: 0.009 },
    BRONZE,
  );
  // The snout: a narrow plate, three slots in it, and a chin guard.
  p.add(
    'metal',
    plate(
      [
        [-0.016, -0.034],
        [0.016, -0.034],
        [0.026, -0.086],
        [0.014, -0.098],
        [-0.014, -0.098],
        [-0.026, -0.086],
      ],
      face,
      { off: 0.016, thick: 0.009 },
    ),
    BRONZE,
  );
  for (const y of [-0.05, -0.063, -0.076])
    p.add(
      'metal',
      plate(
        [
          [-0.011, y + 0.003],
          [0.011, y + 0.003],
          [0.012, y - 0.003],
          [-0.012, y - 0.003],
        ],
        face,
        { off: 0.0255, thick: 0.002, bevel: 0.0005 },
      ),
      '#0c0907',
    );
  p.add(
    'metal',
    plate(
      [
        [-0.03, -0.1],
        [0.03, -0.1],
        [0.032, -0.13],
        [0.018, -0.14],
        [-0.018, -0.14],
        [-0.032, -0.13],
      ],
      face,
      { off: 0.014, thick: 0.01 },
    ),
    '#5d4636',
  );
  // Round ear pieces: a wide dish, rings, and a boss.
  for (const s of [1, -1]) {
    const ear = new THREE.LatheGeometry(
      (
        [
          [0, 0.036],
          [0.013, 0.036],
          [0.016, 0.03],
          [0.02, 0.028],
          [0.024, 0.034],
          [0.03, 0.034],
          [0.032, 0.024],
          [0.042, 0.022],
          [0.046, 0.028],
          [0.054, 0.026],
          [0.056, 0.012],
          [0.05, 0],
          [0.04, -0.01],
        ] as Point[]
      ).map(([r, y]) => new THREE.Vector2(r, y)),
      30,
    );
    p.add('metal', put(ear, [s * 0.098, 0.03, -0.018], [0, 0, (-s * Math.PI) / 2]), BRONZE);
    p.add(
      'glow',
      put(
        new THREE.TorusGeometry(0.0225, 0.0018, 5, 30),
        [s * 0.128, 0.03, -0.018],
        [0, Math.PI / 2, 0],
      ),
      LINE,
      1,
    );
    p.add(
      'metal',
      put(new THREE.CapsuleGeometry(0.011, 0.045, 4, 10), [s * 0.1, -0.045, 0.01], [0.55, 0, 0]),
      DARK,
    );
  }
}

/** The hat: a wide brim that curls up at its sides, a pinched crown, a band with a buckle. */
function hat(): Piece {
  const g = new Piece();
  const crownY = through([
    [0.118, 0],
    [0.114, 0.05],
    [0.108, 0.11],
    [0.098, 0.15],
    [0.07, 0.172],
    [0.035, 0.168],
    [0.002, 0.16],
  ]);
  // Crown: an oval, creased from front to back, pinched on both sides in front.
  const crown = (u: number, v: number) => {
    const a = u * Math.PI * 2;
    const { x: r, y } = crownY(v);
    const [s, c] = [Math.sin(a), Math.cos(a)];
    const top = ease(v, 0.45, 0.8);
    const x = s * r;
    const z = c * r * 1.24;
    const pinch =
      0.034 *
      ease(v, 0.3, 0.62) *
      ease(v, 1, 0.75) *
      Math.exp(-(((a > Math.PI ? Math.PI * 2 - a : a) - 0.62) ** 2) / 0.09);
    const dent = top * 0.05 * Math.exp(-((x / 0.034) ** 2)) * ease(z, 0.13, 0.05);
    return V(
      x * (1 - pinch / 0.1),
      y - dent + 0.018 * ease(z, -0.02, 0.13) * top + 0.004 * noise(x * 26, y * 26, z * 26),
      z * (1 - (pinch * 0.4) / 0.1),
    );
  };
  g.add('soft', sheet(crown, [44, 22], { ...HAT, folds: 1.1 }, true));
  // Brim: out to 0.33 at the sides, more in front and behind, bent down over the eyes.
  const brim = (u: number, v: number, under = 0) => {
    const a = u * Math.PI * 2;
    const [s, c] = [Math.sin(a), Math.cos(a)];
    const r = mix(0.108, 0.325 + 0.012 * noise(s * 1.7 + 4, c * 1.7), v);
    const side = s * s;
    const y =
      0.085 * v ** 2.2 * side ** 1.4 -
      0.028 * v ** 1.7 * (1 - side) +
      0.012 * v * noise(s * 1.5, c * 1.5 + 3, 1) +
      0.003 * noise(s * r * 24, c * r * 24, 6);
    return V(
      s * r * (1 - 0.05 * v * side),
      y - under * (0.007 - 0.003 * v),
      c * r * mix(1.22, 1.08, v),
    );
  };
  g.add(
    'soft',
    sheet((u, v) => brim(u, v), [72, 14], { ...HAT, edges: [0, 0, 0.1] }, true),
  );
  g.add(
    'soft',
    sheet(
      (u, v) => brim(u, v, 1),
      [72, 10],
      { ...HAT, base: '#5d3820', edges: [0, 0, 0.12] },
      true,
    ),
  );
  const edge = Array.from({ length: 72 }, (_, i) => brim(i / 72, 1, 0.5));
  g.add('soft', cord(edge, 0.0055, true, 6, 1), '#a4713f');
  // The band, its cord, a buckle on the left, and frayed ends on the right.
  const round = (t: number, y: number, off: number) => {
    const a = t * Math.PI * 2;
    return V(Math.sin(a) * (0.118 + off), y, Math.cos(a) * (0.118 + off) * 1.24);
  };
  const away = (t: number) => V(Math.sin(t * Math.PI * 2), 0, Math.cos(t * Math.PI * 2));
  g.add(
    'soft',
    strap((t) => round(t, 0.026, 0), away, 0.036, 0.007, 44, {
      base: DYE.burgundy,
      worn: '#8f5a4a',
      deep: '#2c0d10',
    }),
  );
  for (const y of [0.016, 0.037])
    g.add(
      'soft',
      cord(
        Array.from({ length: 40 }, (_, i) => round(i / 40, y, 0.0085)),
        0.0025,
        true,
        5,
        1,
      ),
      '#9a6c40',
    );
  const b = round(0.17, 0.028, 0.013);
  g.add(
    'metal',
    put(new THREE.TorusGeometry(0.026, 0.0045, 4, 4), [b.x, b.y, b.z], [0, 1, Math.PI / 4]),
    STEEL,
  );
  g.add(
    'metal',
    put(new THREE.BoxGeometry(0.004, 0.04, 0.005), [b.x, b.y, b.z], [0, 1, Math.PI / 2]),
    STEEL,
  );
  for (const [t, l] of [
    [0.83, 0.03],
    [0.845, 0.046],
    [0.86, 0.036],
  ]) {
    const f = round(t, 0.028, 0.009);
    g.add(
      'soft',
      put(
        new THREE.BoxGeometry(0.009, l, 0.004),
        [f.x, f.y - l * 0.2, f.z],
        [0.1, t * Math.PI * 2, 0.12],
      ),
      '#b98650',
    );
  }
  return g;
}

/** The whole cowboy. */
export function cowboy(env: THREE.Texture | null): Dressed {
  const mats = stuffs(env);
  const b = bones();
  coatTop(b.chest, mats);
  belts(b.hips, mats);
  const tails = skirts(b.hips, mats, COAT, 0.8, true);
  let fist: THREE.Object3D = b.root;
  ([1, -1] as const).forEach((side, i) => {
    legWear(b.legs[i], side, mats, CLOTH, BOOT);
    sleeves(b.arms[i], side, mats);
    fist = gloves(b.arms[i], side, mats, '#3f2717', '#6a4e38');
  });
  b.head.position.set(0, 0.79, 0.022);
  const face = new Piece();
  mask(face);
  face.into(b.head, mats, 'mask');
  // Pulled low, a little to one side.
  const lid = new THREE.Group();
  lid.position.set(0, 0.103, -0.006);
  lid.rotation.set(0.03, 0, -0.07);
  hat().into(lid, mats, 'hat');
  b.head.add(lid);
  return {
    ...b,
    fist,
    sway: (t, w) => follow(tails, b.legs, t, w),
  };
}
