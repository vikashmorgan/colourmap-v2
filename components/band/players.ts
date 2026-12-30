/**
 * Three musicians for the story (docs/specs/drive-band.md). They stand on the bones of the Robot Mafia
 * (components/tower/robots.ts); their hands are their own, because each finger has to find its place.
 *
 *   const man = musician('solace', env);
 *   man.play({ t, breath, level, keys });
 */

import * as THREE from 'three';
import { body, carve, egg, type P3, rod, type Solid, smooth } from '@/components/dali/solids';
import { laid, mirror, plain, round, trousers, wool } from '@/components/mafia/made-men';
import { fringe, type Strand } from '@/components/mothership/fringe';
import { mesh } from '@/components/pirates/paint';
import { ring, type Shop, shop, turned } from '@/components/robots/kit';
import {
  CHEST,
  type Frame,
  HEAD,
  HIPS,
  LIMBS,
  type Reach,
  type TowerPose,
  TowerRobot,
} from '@/components/tower/robots';
import { type Coat, PI, type Smith, V } from '@/components/tower/smith';
import { AlienHand } from './alien-hand';
import { alienHead } from './alien-head';
import { type Feel, feel } from './feel';
import { electricGuitar, fret, type Guitar, STRINGS, steelGuitar } from './guitars';
import { Hand, type HandShape } from './hands';
import { type BandHead, bandHead, type HeadKind } from './heads';
import { type Horn, PEARLS, saxophone, TIP } from './horn';
import { B, bandSkin } from './skin';

export type Musician = 'solace' | 'delta' | 'afro';
export const MUSICIANS: Musician[] = ['solace', 'delta', 'afro'];

/** What he is doing at one moment. The gestures (see `feel`) come by themselves unless they are given. */
export interface Playing extends Partial<Feel> {
  t: number;
  /** How full his bellows are, 0 to 1. */
  breath?: number;
  /** How loud it is now, 0 to 1. */
  level?: number;
  /** The horn: left index to ring, right index to ring; 1 is down. */
  keys?: number[];
  /** The guitars: which fret the index finger is at, and where the picking hand is, -1 to 1. */
  fret?: number;
  strum?: number;
  /** Lids, 0 open to 1 shut. */
  lids?: number;
  /** How long a beat is, in seconds. */
  beat?: number;
}

type P2 = [number, number];
type Moment = Playing & Feel;
const sides = [1, -1] as const;
const FRAME: Frame = {
  scale: 2.35,
  waist: 0.15,
  neck: V(0, 0.525, 0.02),
  arms: sides.map((s) => ({ at: V(s * 0.235, 0.42, 0), upper: 0.355, fore: 0.355 })),
  hip: V(0.1, -0.04, 0),
  thigh: 0.46,
  shin: 0.47,
  heel: 0,
};
const HEAD_AT = V(0, 0.235, 0);
const HEAD_SIZE = 1.2;
const PALM = 1.2;

/* ── Clothes ──────────────────────────────────────────────── */

export const LEAN = body([
  [egg([0, 0.29, 0.015], [0.225, 0.24, 0.158]), 0],
  [rod([-0.19, 0.425, -0.005], [0.19, 0.425, -0.005], 0.072), 0.07],
  [egg([0, 0.03, 0.01], [0.172, 0.24, 0.134]), 0.09],
  [egg([0, 0.475, 0.005], [0.12, 0.07, 0.085]), 0.05],
]);
const at3 = (y0: number): [P3, P3] => [
  [-0.36, y0, -0.3],
  [0.36, 0.62, 0.32],
];

/** Cloth on the chest whose lower part hangs with the hips, so that he can bend. */
function drape(m: Smith, build: () => void) {
  const hips = m.along(HIPS, V(0, FRAME.waist, 0));
  m.soft(CHEST, [hips], (_x, y) => [0.92 * smooth(0.2, -0.12, y)], build);
}

/** A jacket hanging open: `edge` is how far from the middle its front is at each height, down from the neck. */
function jacket(m: Smith, h: number, cloth: Coat, hem: number, edge: P2[]) {
  const worn = body([
    [(x, y, z) => LEAN(x, y, z) - 0.03, 0],
    [
      (x, y, z) => {
        const u = smooth(0.12, hem, y);
        const [a, b] = [0.2 + 0.055 * u, 0.158 + 0.055 * u];
        // Soft folds, more of them lower down.
        const fold = 0.007 * u * Math.sin(Math.atan2(x, z) * 9 + 1);
        return Math.max((Math.hypot(x / a, (z - 0.012) / b) - 1) * b - fold, y - 0.12, hem - y);
      },
      0.06,
    ],
  ]);
  const wide = (y: number) => {
    let i = 0;
    while (i < edge.length - 2 && y < edge[i + 1][1]) i++;
    const [[x0, y0], [x1, y1]] = [edge[i], edge[i + 1]];
    return x0 + (x1 - x0) * Math.max(0, Math.min(1.3, (y - y0) / (y1 - y0)));
  };
  const f: Solid = (x, y, z) => {
    const d = worn(x, y, z);
    // Never thinner than the cells it is made of, or it has holes.
    const shell = Math.max(d, -d - Math.max(0.02, h * 1.9), hem - y);
    const open = Math.max(Math.abs(x) - wide(y), -z);
    const throat = Math.max(Math.hypot(x, z - 0.012) - 0.09, 0.44 - y);
    return carve(carve(shell, -open, 0.012), -throat, 0.012);
  };
  drape(m, () => wool(m, f, at3(hem - 0.03), h, cloth, round(0.21)));
  return { worn };
}

/** Creases round an elbow: they run across the arm and gather on its inside. */
const crease = (x: number, y: number, z: number, at: number, reach: number) =>
  0.0036 *
  Math.exp(-(((y - at) / reach) ** 2)) *
  (0.3 + 0.7 * smooth(-0.05, 0.05, z)) *
  Math.sin(y * 84 + 2.4 * Math.sin(Math.atan2(x, z) * 1.5 + y * 21) + x * 26);

/** Sleeves down to the wrist, or rolled at the elbow over bare iron. */
function sleeve(
  m: Smith,
  i: number,
  h: number,
  cloth: Coat,
  rolled: boolean,
  cuff?: Coat,
  bell = 0,
) {
  const s = sides[i];
  const { upper, fore } = FRAME.arms[i];
  const bone = LIMBS + i * 3;
  const end = rolled ? -upper * 0.74 : -upper;
  m.on(bone, () => {
    const f = body([
      [rod([-s * 0.012, 0.004, 0], [0, -upper * 0.5, 0], 0.084, 0.068), 0],
      [rod([0, -upper * 0.45, 0], [0, end, 0], 0.066, rolled ? 0.068 : 0.06), 0.05],
    ]);
    const folds: Solid = (x, y, z) =>
      Math.max(
        f(x, y, z) +
          crease(x, y, z, rolled ? end : -upper * 0.8, 0.1) +
          crease(x, y, z, -0.06, 0.05) * 0.6,
        rolled ? end - y : -9,
      );
    wool(
      m,
      folds,
      [
        [-0.13, end - 0.09, -0.13],
        [0.13, 0.11, 0.13],
      ],
      h * 0.9,
      cloth,
      round(0.075),
    );
    if (!rolled) return;
    for (const [y, r] of [
      [0.014, 0.066],
      [-0.012, 0.069],
    ])
      m.at(V(0, end + y, 0), [PI / 2 + 0.05, 0, 0], () => m.ring(r, 0.0145, cloth));
    m.bar(V(0, end + 0.03, 0), V(0, -upper, 0), 0.044, 0.034, B.iron, 24);
  });
  m.on(bone + 1, () => {
    if (rolled) {
      m.at(V(), [0, 0, PI / 2], () =>
        m.turned(
          [
            [0, -0.046],
            [0.034, -0.044],
            [0.042, -0.033],
            [0.042, 0.033],
            [0.034, 0.044],
            [0, 0.046],
          ],
          B.iron,
          32,
        ),
      );
      // A lean forearm: full under the elbow, thin at the wrist.
      plain(
        m,
        body([
          [rod([0, -0.05, 0], [0, -fore * 0.9, 0], 0.041, 0.027), 0],
          [egg([s * 0.006, -fore * 0.3, -0.006], [0.05, 0.1, 0.05]), 0.045],
        ]),
        [
          [-0.09, -fore, -0.09],
          [0.09, 0.02, 0.09],
        ],
        h * 0.8,
        B.iron,
      );
      for (const y of [0.88, 0.915])
        m.at(V(0, -fore * y, 0), [PI / 2, 0, 0], () => m.ring(0.0285, 0.005, B.brass));
    } else {
      const low = -fore * 0.85;
      const f = body([
        [rod([0, 0, 0], [0, -fore * 0.5, 0], 0.061 + 0.007 * bell, 0.055 + 0.011 * bell), 0],
        [
          rod([0, -fore * 0.45, 0], [0, -fore, 0], 0.054 + 0.011 * bell, 0.047 + 0.045 * bell),
          0.04,
        ],
      ]);
      // Open at the wrist, with a hem.
      const arm: Solid = (x, y, z) =>
        f(x, y, z) +
        crease(x, y, z, -0.05, 0.085) +
        0.5 * crease(x, y, z, low + 0.05, 0.06) -
        0.003 * smooth(low + 0.03, low + 0.02, y);
      const bore: Solid = (x, y, z) =>
        Math.max(
          Math.hypot(x, z) - 0.041 - 0.033 * bell * smooth(low + 0.12, low, y),
          y - low - 0.06 - 0.06 * bell,
        );
      wool(
        m,
        (x, y, z) => carve(Math.max(arm(x, y, z), low - y), -bore(x, y, z), 0.004),
        [
          [-0.12, low - 0.02, -0.12],
          [0.12, 0.09, 0.12],
        ],
        h * 0.9,
        cloth,
        round(0.06),
      );
      if (cuff) {
        m.bar(V(0, low + 0.04, 0), V(0, low - 0.024, 0), 0.0395, 0.0405, cuff, 32);
        m.ball(0.0065, B.brass, V(s * 0.041, low - 0.012, 0));
        for (const k of [0, 1, 2])
          m.ball(0.0062, B.brass, V(0, low + 0.018 + k * 0.022, -0.054), V(1, 1, 0.6));
      }
    }
    if (!bell) m.bar(V(0, -0.05, 0), V(0, -fore, 0), 0.024, 0.021, B.blued, 18);
  });
}

function belt(m: Smith, coat: Coat, buckle: number) {
  m.on(HIPS, () => {
    const pts = Array.from({ length: 24 }, (_, i) => {
      const a = (i / 24) * PI * 2;
      return V(Math.sin(a) * 0.18, 0.115, 0.004 + Math.cos(a) * 0.145);
    });
    m.at(
      V(0, -0.115 * 1.2, 0),
      [0, 0, 0],
      () => m.tube(pts, 0.013, coat, { seg: 90, sides: 8, closed: true }),
      V(1, 2.2, 1),
    );
    m.at(V(0, 0.115, 0.158), [0, 0, 0], () => {
      m.ring(buckle, buckle * 0.17, B.brass);
      m.ball(buckle * 0.75, B.brass, V(), V(1, 1, 0.25));
    });
  });
}

const LEGS = { seat: [0.18, 0.15, 0.138] as P3, fork: -0.205 };

function solaceBody(m: Smith) {
  const h = m.fine > 0.6 ? 0.0068 : 0.016;
  // A cage of iron, open in front, where his bellows hang.
  const hole: Solid = (x, y, z) =>
    Math.max(Math.abs(x) - 0.146, 0.03 - z, Math.abs(y - 0.2) - 0.24);
  drape(m, () => {
    plain(
      m,
      (x, y, z) => Math.max(carve(LEAN(x, y, z), -hole(x, y, z), 0.008), -0.08 - y),
      at3(-0.2),
      h,
      B.iron,
    );
    m.both((s) =>
      m.bar(V(s * 0.146, 0.02, 0.085), V(s * 0.146, 0.41, 0.1), 0.0075, 0.0075, B.brass, 14),
    );
  });
  // A band of black silk round his middle, over the end of the cage.
  drape(m, () =>
    plain(
      m,
      (x, y, z) => {
        const d = Math.min(LEAN(x, y, z), (Math.hypot(x / 0.172, (z - 0.01) / 0.134) - 1) * 0.134);
        const pleat = 0.0025 * Math.sin(y * 190);
        return Math.max(d - 0.011 - pleat, -d - 0.012, Math.abs(y + 0.045) - 0.085);
      },
      at3(-0.16),
      h * 0.85,
      B.ribbon,
    ),
  );
  const { worn } = jacket(m, h, B.ivory, -0.36, [
    [0.098, 0.6],
    [0.12, 0.36],
    [0.125, 0.06],
    [0.15, -0.12],
    [0.215, -0.36],
  ]);
  drape(m, () => {
    for (const s of sides) {
      const edge: P2[] = [
        [0.095, 0.56],
        [0.12, 0.36],
        [0.124, 0.05],
        [0.135, 0.02],
        [0.168, 0.16],
        [0.196, 0.32],
        [0.188, 0.42],
        [0.15, 0.56],
      ];
      plain(m, laid(worn, mirror(edge, s), 0.012), at3(-0.02), h * 0.72, B.ribbon);
      // A pocket, and one button that is still there.
      plain(
        m,
        laid(
          worn,
          mirror(
            [
              [0.15, -0.13],
              [0.235, -0.115],
              [0.24, -0.15],
              [0.155, -0.165],
            ],
            s,
          ),
          0.012,
          0.004,
        ),
        at3(-0.3),
        h * 0.8,
        B.ivory,
      );
      // His bow tie is undone and hangs.
      const end = s > 0 ? 0.28 : 0.235;
      m.at(
        V(),
        [0, 0, 0],
        () => {
          const line = [
            [0.035, 0.53, 0.112],
            [0.062, 0.47, 0.166],
            [0.07, 0.38, 0.2],
            [0.076, end, 0.21],
          ];
          m.tube(
            line.map(([x, y, z]) => V((s * x) / 1.9, y, z / 0.45)),
            0.0085,
            B.oxblood,
            { seg: 30, sides: 10 },
          );
        },
        V(1.9, 1, 0.45),
      );
    }
    m.at(V(0, 0.535, 0.02), [PI / 2 + 0.1, 0, 0], () => m.ring(0.088, 0.013, B.oxblood));
    const roll = Array.from({ length: 15 }, (_, i) => {
      const a = PI * 0.36 + (i / 14) * PI * 1.28;
      return V(Math.sin(a) * 0.118, 0.535 - 0.022 * Math.cos(a), 0.008 + Math.cos(a) * 0.112);
    });
    m.tube(roll, 0.022, B.ribbon, { seg: 50, sides: 12 });
  });
  sides.forEach((_, i) => {
    sleeve(m, i, h, B.ivory, false, B.shirt);
  });
  trousers(
    m,
    FRAME,
    { wide: [0.1, 0.08, 0.078], ...LEGS, coat: B.black, shoe: 1.2, spats: true },
    h,
  );
}

function deltaBody(m: Smith) {
  const h = m.fine > 0.6 ? 0.0068 : 0.016;
  const shirt: Solid = (x, y, z) =>
    LEAN(x, y, z) - 0.008 + 0.004 * Math.sin(x * 40 + y * 25) * smooth(0.2, -0.1, y);
  drape(m, () => {
    const v: Solid = (x, y, z) =>
      Math.max(Math.abs(x) - 0.05 * smooth(0.36, 0.52, y), 0.36 - y, -z);
    plain(m, (x, y, z) => Math.max(LEAN(x, y, z), -0.08 - y), at3(-0.14), h * 1.5, B.iron);
    plain(
      m,
      (x, y, z) =>
        carve(Math.max(shirt(x, y, z), -shirt(x, y, z) - 0.02, -0.17 - y), -v(x, y, z), 0.006),
      at3(-0.2),
      h,
      B.linen,
    );
    for (const s of sides) {
      plain(
        m,
        laid(
          shirt,
          mirror(
            [
              [0.02, 0.5],
              [0.06, 0.56],
              [0.13, 0.52],
              [0.09, 0.43],
              [0.045, 0.45],
            ],
            s,
          ),
          0.012,
        ),
        at3(0.35),
        h * 0.8,
        B.linen,
      );
      // Braces, front and back.
      const strap = (z: 1 | -1): Solid => {
        const f = laid(
          (x, y, q) => shirt(x, y, q * z),
          mirror(
            [
              [0.085, 0.56],
              [0.112, 0.56],
              [0.118, 0.1],
              [0.108, -0.17],
              [0.08, -0.17],
              [0.09, 0.1],
            ],
            s,
          ),
          0.009,
          0.003,
        );
        return (x, y, q) => f(x, y, q * z);
      };
      for (const z of sides) plain(m, strap(z), at3(-0.2), h * 0.8, B.strap);
      m.ball(0.013, B.brass, V(s * 0.104, 0.05, 0.165), V(1, 1, 0.5));
    }
    m.tube(
      [V(0, 0.35, 0.192), V(0, 0.2, 0.186), V(0, 0.05, 0.158), V(0, -0.1, 0.13)],
      0.003,
      B.brown,
      { seg: 20, sides: 6 },
    );
  });
  sides.forEach((_, i) => {
    sleeve(m, i, h, B.linen, true);
  });
  belt(m, B.strap, 0.02);
  trousers(
    m,
    FRAME,
    { wide: [0.104, 0.088, 0.082], ...LEGS, coat: B.brown, shoe: 1.22, spats: false },
    h,
  );
}

/** The suede jacket of the electric man: where it ends, and how far it hangs open. */
const HEM = -0.24;
const EDGE: P2[] = [
  [0.1, 0.6],
  [0.135, 0.36],
  [0.145, 0.06],
  [0.165, -0.1],
  [0.19, HEM],
];

function afroBody(m: Smith) {
  // A little coarser on a phone than the other two: his head and hands cost more.
  const h = m.fine > 0.6 ? 0.0068 : m.fine > 0.5 ? 0.016 : 0.019;
  const shirt: Solid = (x, y, z) => LEAN(x, y, z) - 0.009;
  drape(m, () => {
    // Open far down over his bare chest, which comes with the head (`alien-head.ts`).
    const v: Solid = (x, y, z) =>
      Math.max(Math.abs(x) - 0.062 * smooth(0.27, 0.54, y), 0.26 - y, -z);
    wool(
      m,
      (x, y, z) =>
        carve(
          Math.max(shirt(x, y, z), -shirt(x, y, z) - Math.max(0.02, h * 1.9), -0.17 - y),
          -v(x, y, z),
          0.006,
        ),
      at3(-0.2),
      h,
      B.flowers,
      round(0.2),
    );
    // A chain with a round piece of a clock on it.
    m.chain(
      Array.from({ length: 13 }, (_, i) => {
        const t = (i / 12) * 2 - 1;
        return V(t * 0.075, 0.33 + 0.2 * Math.abs(t) ** 1.5, 0.186 - 0.07 * Math.abs(t) ** 2.2);
      }),
      0.0075,
      B.brass,
    );
    m.at(V(0, 0.305, 0.196), [0, 0, 0], () => {
      m.ring(0.021, 0.004, B.gold);
      m.ball(0.006, B.gold);
      m.bar(V(0, -0.02, 0), V(0, 0.02, 0), 0.002, 0.002, B.gold, 6);
      m.bar(V(-0.02, 0, 0), V(0.02, 0, 0), 0.002, 0.002, B.gold, 6);
    });
  });
  const { worn } = jacket(m, h, B.velvet, HEM, EDGE);
  drape(m, () => {
    // Two big pointed collars, the shirt's over the jacket's. Nothing else is sewn on it.
    for (const s of sides) {
      wool(
        m,
        laid(
          worn,
          mirror(
            [
              [0.1, 0.56],
              [0.125, 0.42],
              [0.215, 0.315],
              [0.25, 0.4],
              [0.17, 0.57],
            ],
            s,
          ),
          0.013,
        ),
        at3(0.25),
        h * 0.85,
        B.velvet,
        round(0.2),
      );
      wool(
        m,
        laid(
          worn,
          mirror(
            [
              [0.06, 0.57],
              [0.085, 0.43],
              [0.15, 0.325],
              [0.19, 0.44],
              [0.13, 0.58],
            ],
            s,
          ),
          0.022,
        ),
        at3(0.26),
        h * 0.8,
        B.flowers,
        (x, y) => x * 0.8 - y * 0.6,
      );
    }
  });
  sides.forEach((_, i) => {
    sleeve(m, i, h, B.velvet, false, undefined, 1);
  });
  belt(m, B.strap, 0.03);
  trousers(
    m,
    FRAME,
    { wide: [0.1, 0.08, 0.15], ...LEGS, coat: B.tan, shoe: 1.15, spats: false },
    h,
  );
}

/** Long strings of the same suede: round the hem, down both arms and over the back. */
function fringes(robot: TowerRobot, env: THREE.Texture | null, fine: boolean): THREE.Mesh[] {
  // Lighter than the jacket: each string has its own edge in the light.
  const tone = '#5e1040';
  const hem: Strand[] = [];
  const n = 150;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * PI * 2;
    const [x, z] = [Math.sin(a) * 0.256, 0.012 + Math.cos(a) * 0.214];
    if (z > 0 && Math.abs(x) < EDGE[EDGE.length - 1][0] + 0.004) continue;
    hem.push({
      root: V(x, HEM + 0.012 + FRAME.waist, z),
      out: V(x, 0, z),
      long: 0.29 + 0.02 * Math.sin(i * 7.3),
      // Close to him in front, where the guitar hangs.
      stand: z > 0 ? 0.02 : 0.14,
      wide: 0.0062,
    });
  }
  const yoke: Strand[] = [];
  for (let i = 0; i <= 110; i++) {
    const x = (i / 55 - 1) * 0.225;
    const y = 0.3 - 0.07 * (1 - Math.abs(x) / 0.225);
    for (const face of sides) {
      // On the back all the way across, in front only where the jacket is.
      if (face > 0 && Math.abs(x) < 0.15) continue;
      let z = 0.34 * face;
      while (z * face > 0 && LEAN(x, y, z) > 0.034) z -= 0.002 * face;
      yoke.push({ root: V(x, y, z), out: V(0, 0, face), long: 0.18, stand: 0.3, wide: 0.0062 });
    }
  }
  const made = [
    fringe(robot.bones[HIPS], hem, tone, env, fine),
    fringe(robot.bones[CHEST], yoke, tone, env, fine),
  ];
  sides.forEach((s, i) => {
    const { upper, fore } = FRAME.arms[i];
    const bone = LIMBS + i * 3;
    /** A seam down the arm, on the side that is underneath while he plays. */
    const line = (
      b: number,
      to: number,
      r: (u: number) => number,
      count: number,
      from: number,
    ): Strand[] => {
      const under = V(0, -1, 0).applyQuaternion(robot.bones[b].quaternion.clone().invert());
      const out = under
        .setY(0)
        .normalize()
        .add(V(s * 0.35, 0, -0.2))
        .normalize();
      return Array.from({ length: count }, (_, k) => {
        const u = k / (count - 1);
        const root = out.clone().multiplyScalar(r(u));
        root.y = from + (to - from) * u;
        return { root, out, long: 0.2 + 0.012 * Math.sin(k * 5.1), stand: 0.04, wide: 0.0062 };
      });
    };
    made.push(
      fringe(
        robot.bones[bone],
        line(bone, -upper, (u) => 0.08 - 0.02 * u, 52, -0.04),
        tone,
        env,
        fine,
      ),
      fringe(
        robot.bones[bone + 1],
        line(bone + 1, -fore * 0.84, (u) => 0.063 + 0.018 * u * u, 46, 0),
        tone,
        env,
        fine,
      ),
    );
  });
  // The body keeps the light off the strings behind it; they are too thin for a shadow of their own.
  for (const f of made) {
    f.receiveShadow = f !== made[1];
    f.castShadow = false;
  }
  return made;
}

/* ── What moves by itself ─────────────────────────────────── */

/** Leather bellows between two brass plates: they go down and out as he breathes in. */
function bellows(p: Shop) {
  const g = new THREE.Group();
  const s = { p };
  const lathe = (n: number) => {
    const line: P2[] = [];
    for (let i = 0; i <= n * 2; i++) line.push([i % 2 ? 1 : 0.8, -i / (n * 2)]);
    const geo = new THREE.LatheGeometry(
      line.map(([r, y]) => new THREE.Vector2(r, y)),
      p.n(64),
    ).toNonIndexed();
    geo.computeVertexNormals();
    return geo;
  };
  const leather = p.pad('#7a1d12').clone();
  leather.side = THREE.DoubleSide;
  leather.roughness = 0.5;
  const skin = mesh(lathe(9), leather, g);
  const rims = Array.from({ length: 9 }, () => {
    const o = ring(s, g, 1, 0.022, 0, p.worn('#c08f3c', false, 0.3));
    o.rotation.x = PI / 2;
    return o;
  });
  const plate = () => {
    const o = new THREE.Group();
    g.add(o);
    const t = turned(
      s,
      o,
      [
        [0, -0.012],
        [0.99, -0.012],
        [1.03, -0.006],
        [1.03, 0.006],
        [0.99, 0.012],
        [0, 0.012],
      ],
      p.worn('#b98a52', false, 0.28),
      56,
    );
    t.rotation.x = -PI / 2;
    return o;
  };
  const [top, low] = [plate(), plate()];
  g.position.set(0, 0.42, 0.052);
  const set = (b: number) => {
    const [r, d, long] = [0.128 + 0.008 * b, 0.112 + 0.012 * b, 0.27 + 0.1 * b];
    skin.scale.set(r, long, d);
    rims.forEach((o, i) => {
      o.position.y = -((i * 2 + 1) / 18) * long;
      o.scale.set(r, d, 0.13);
    });
    for (const o of [top, low]) o.scale.set(r * 1.02, 1, d * 1.02);
    low.position.y = -long;
  };
  set(0.4);
  return { group: g, set };
}

const shape = (a: number, b: number, c: number): HandShape['fingers'][number] => [a, b, c];
const basis = (y: THREE.Vector3, z: THREE.Vector3) => {
  const up = y.clone().normalize();
  const out = z.clone().addScaledVector(up, -z.dot(up)).normalize();
  return new THREE.Quaternion().setFromRotationMatrix(
    new THREE.Matrix4().makeBasis(up.clone().cross(out), up, out),
  );
};
const reach = (at: THREE.Vector3, pole: P3): Reach => ({ at, pole: V(...pole) });

const LOOKS = {
  solace: {
    build: solaceBody,
    head: 'solace',
    hand: { plate: '#8f6a3c', joint: '#2a211c', tip: '#b98a52' },
  },
  delta: {
    build: deltaBody,
    head: 'delta',
    hand: { plate: '#3a322d', joint: '#a87a3c', tip: '#5a4c42' },
  },
  afro: {
    build: afroBody,
    /** No robot: the blue alien, with a head and hands of his own. */
    head: null,
    hand: null,
  },
} as const;

export class Player {
  readonly group = new THREE.Group();
  readonly robot: TowerRobot;
  readonly head: BandHead;
  readonly hands: [Hand, Hand] | [AlienHand, AlienHand];
  readonly horn: Horn | null = null;
  readonly guitar: Guitar | null = null;
  private lungs: ReturnType<typeof bellows> | null = null;
  /** The fringes of his jacket. */
  strings: THREE.Mesh[] = [];
  private loud = 0;
  private last = 0;
  private tool: THREE.Group;
  private cord: THREE.Mesh | null = null;
  /** The parts that are not of its one skin, in the same space as its bones. */
  private own = new THREE.Group();

  constructor(
    readonly who: Musician,
    env: THREE.Texture | null = null,
    fine = 1,
    head?: HeadKind,
  ) {
    const look = LOOKS[who];
    const p = shop(env, fine > 0.6);
    // His own shoulders: they rise as he breathes.
    const frame = { ...FRAME, arms: FRAME.arms.map((a) => ({ ...a, at: a.at.clone() })) };
    this.robot = new TowerRobot({ frame, build: look.build, skin: bandSkin }, env, fine);
    this.group.add(this.robot.group);
    this.robot.group.add(this.own);
    if (look.head) {
      this.head = bandHead(head ?? look.head, env, fine > 0.6);
      this.head.group.scale.setScalar(HEAD_SIZE);
      this.head.group.position.copy(HEAD_AT);
      this.robot.bones[HEAD].add(this.head.group);
    } else this.head = alienHead(this.robot, LEAN, env, fine > 0.5);
    this.hands = look.hand
      ? [new Hand(p, 1, look.hand, PALM), new Hand(p, -1, look.hand, PALM)]
      : [new AlienHand(1, env, fine > 0.5, PALM), new AlienHand(-1, env, fine > 0.5, PALM)];
    if (who === 'solace') {
      this.horn = saxophone(p);
      this.tool = this.horn.group;
      this.tool.scale.setScalar(1.12);
      this.lungs = bellows(p);
      this.robot.bones[CHEST].add(this.lungs.group);
    } else {
      this.guitar = who === 'delta' ? steelGuitar(p) : electricGuitar(p);
      this.tool = this.guitar.group;
      this.tool.scale.setScalar(1.12);
    }
    if (who === 'delta') {
      // The neck of a bottle on his little finger.
      const o = (this.hands[0] as Hand).finger(3, 1);
      const tube = mesh(
        new THREE.CylinderGeometry(0.0145, 0.0155, 0.052, 28, 1, true),
        p.clear().clone(),
        o,
      );
      (tube.material as THREE.MeshPhysicalMaterial).color.set('#7fc79a');
      (tube.material as THREE.MeshPhysicalMaterial).opacity = 0.45;
      tube.position.y = 0.02;
    }
    this.own.add(this.tool);
    for (const h of this.hands) this.tool.add(h.group);
    if (who !== 'delta')
      this.cord = mesh(
        new THREE.BufferGeometry(),
        p.pad(who === 'solace' ? '#15100e' : '#7a3a16'),
        this.own,
      );
    this.own.traverse((o) => {
      if (o instanceof THREE.Mesh && !(o.material as THREE.Material).transparent)
        o.castShadow = o.receiveShadow = true;
    });
    this.play({ t: 0 });
    if (who === 'afro') this.strings = fringes(this.robot, env, fine > 0.6);
  }

  /** The place of a point in a bone's space, in the space the bones are in. */
  private from(bone: number, at: THREE.Vector3) {
    const b = this.robot.bones[bone];
    return at.clone().applyQuaternion(b.quaternion).add(b.position);
  }
  /** Moves a hand, as it is, so that the tip of finger `i` is at `at` on the instrument. */
  private touch(h: Hand | AlienHand, i: number, at: THREE.Vector3) {
    h.group.position.add(at.clone().sub(h.tip(i)));
  }
  private wrists(): [THREE.Vector3, THREE.Vector3] {
    this.tool.updateMatrix();
    return [0, 1].map((i) =>
      this.hands[i].group.position.clone().applyMatrix4(this.tool.matrix),
    ) as [THREE.Vector3, THREE.Vector3];
  }

  /** Lifts and pushes his shoulders, left and right. */
  private shrug(up: [number, number], ahead: [number, number]) {
    this.robot.frame.arms.forEach((a, i) => {
      a.at.copy(FRAME.arms[i].at).add(V(0, 0.028 * up[i], 0.03 * ahead[i]));
    });
  }

  /** Pulls the instrument in when a hand on it is further away than its arm is long. */
  private pull() {
    for (const i of [0, 1]) {
      const { at, upper, fore } = this.robot.frame.arms[i];
      const way = this.from(CHEST, at).sub(this.wrists()[i]);
      const far = way.length() - (upper + fore) * 0.985;
      if (far > 0) this.tool.position.addScaledVector(way.normalize(), far);
    }
    this.tool.updateMatrix();
  }

  play(s: Playing) {
    // The body follows the loudness slowly; a note starts at once, a man of iron does not.
    const level = s.level ?? 0;
    const step = s.t - this.last;
    this.loud =
      step < 0 || step > 1 ? level : this.loud + (level - this.loud) * (1 - Math.exp(-step * 2));
    this.last = s.t;
    const moment = { ...feel(s.t, this.loud, s.beat), ...s };
    if (this.who === 'solace') this.blow(moment);
    else if (this.who === 'delta') this.pluck(moment);
    else this.wail(moment);
    this.head.shine(s.level ?? 0, s.t);
  }

  /** The saxophonist: the horn is a part of him, so it goes where his whole body goes. */
  private blow({
    t,
    breath = 0.4,
    level = 0,
    keys = [1, 1, 0, 0, 0, 0],
    lids = 0.55,
    lift,
    sway,
    turn,
    dip,
    tap,
    rest,
  }: Moment) {
    const up = Math.max(0, lift);
    const down = Math.max(0, -lift);
    this.shrug(
      [0.9 * breath + 0.5 * up - 0.3 * sway, 0.9 * breath + 0.5 * up + 0.3 * sway],
      [0.7 * down - 0.6 * up, 0.7 * down - 0.6 * up],
    );
    const pose = {
      // Back on his heels with his belly out, or folded over the bell with his knees deep.
      hips: V(
        0.075 * sway,
        0.975 - 0.035 * Math.abs(sway) - 0.11 * dip - 0.03 * down,
        0.1 * up - 0.09 * down,
      ),
      turn: [-0.2 * up + 0.2 * down, 0.3 * turn, -0.07 * sway] as P3,
      chest: [0.02 - 0.24 * up + 0.32 * down, 0.26 * turn, 0.12 * sway] as P3,
      head: [
        0.1 - 0.2 * up + 0.12 * down - 0.1 * rest,
        -0.05 - 0.22 * turn,
        0.07 * sway + 0.04 * Math.sin(t * 0.9),
      ] as P3,
      hands: [reach(V(0.3, 1.3, 0.3), [0.8, -1, -0.5]), reach(V(-0.3, 1.2, 0.3), [-1, -0.5, -0.6])],
      feet: [
        reach(V(0.2, 0.05, 0.16), [0.4 + 0.2 * sway, 0, 1]),
        reach(V(-0.2, 0.05 + 0.035 * tap * (1 - up), -0.08), [-0.45 + 0.2 * sway, 0, 1]),
      ],
    };
    this.robot.pose(pose);
    const tool = this.tool;
    const mouth = this.from(HEAD, this.head.mouth.clone().multiplyScalar(HEAD_SIZE).add(HEAD_AT));
    // Loud and high he swings the bell up and out; low, it hangs between his knees.
    const q = this.robot.bones[CHEST].quaternion
      .clone()
      .slerp(this.robot.bones[HEAD].quaternion, 0.5);
    tool.quaternion
      .copy(q)
      .multiply(
        new THREE.Quaternion().setFromEuler(
          new THREE.Euler(
            0.1 - 0.34 * up - 0.1 * down + 0.2 * rest,
            0.1 - 0.14 * turn,
            -0.2 - 0.12 * sway,
            'YXZ',
          ),
        ),
      );
    tool.position
      .copy(mouth)
      .sub(TIP.clone().multiplyScalar(1.12).applyQuaternion(tool.quaternion));
    // Between two phrases it comes out of his mouth.
    tool.position.add(
      V(0.0, -0.1, 0.07).multiplyScalar(rest).applyQuaternion(this.robot.bones[CHEST].quaternion),
    );
    this.horn?.press(keys);
    if (this.horn) this.horn.glow.value = level;
    const [left, right] = this.hands;
    left.group.position.set(0.082, -0.128, -0.082);
    left.group.quaternion.copy(basis(V(-0.3, 0.16, 1), V(-1, 0, -0.2)));
    right.group.position.set(-0.088, -0.366, -0.075);
    right.group.quaternion.copy(basis(V(0.3, 0.12, 1), V(1, 0, -0.2)));
    for (const h of this.hands) h.group.scale.setScalar(1 / 1.12);
    // A finger that is up stands well clear of its key.
    const down1 = (k: number) => shape(0.02 + 0.3 * k, 0.92 + 0.22 * k, 0.5 + 0.22 * k);
    const little = shape(0.02, 0.62, 0.4);
    const thumb: [number, number, number] = [0.9, 0.55, 0.3];
    // Where the hands are is measured with every key down, so that they stay when a finger lifts.
    const held = { fingers: [1, 1, 1, 1].map(down1), thumb };
    left.shape(held);
    this.touch(left, 1, PEARLS[1].clone().add(V(0.002, 0, 0.002)));
    right.shape(held);
    this.touch(right, 1, PEARLS[4].clone().add(V(-0.002, 0, 0.002)));
    left.shape({ fingers: [down1(keys[0]), down1(keys[1]), down1(keys[2]), little], thumb });
    right.shape({ fingers: [down1(keys[3]), down1(keys[4]), down1(keys[5]), little], thumb });
    const [a, b] = this.wrists();
    // His elbows are wings: out and up when he lifts, close when he bends.
    const wing = 0.75 * up - 0.35 * down;
    const chest = this.robot.bones[CHEST].quaternion;
    pose.hands = [
      { at: a, pole: V(1, -0.75 + wing + 0.25 * sway, -0.25).applyQuaternion(chest) },
      { at: b, pole: V(-1, -0.6 + wing - 0.25 * sway, -0.45).applyQuaternion(chest) },
    ];
    this.robot.pose(pose);
    this.lungs?.set(breath);
    this.head.lids(lids);
    // The cord from his neck to the ring on the horn.
    const hook = V(0, -0.2, -0.045).applyMatrix4(tool.matrix);
    this.lace(
      [
        this.from(CHEST, V(0.085, 0.54, 0.0)),
        this.from(CHEST, V(0.09, 0.47, 0.15)),
        hook,
        this.from(CHEST, V(-0.09, 0.47, 0.15)),
        this.from(CHEST, V(-0.085, 0.54, 0.0)),
      ],
      0.0048,
    );
  }

  /** The Delta man: he sits, rocks a little and keeps time with his foot. */
  private pluck({
    t,
    level = 0,
    fret: at = 5,
    strum = 0,
    lids = 0.4,
    lift,
    sway,
    turn,
    tap,
  }: Moment) {
    const up = Math.max(0, lift);
    const down = Math.max(0, -lift);
    this.shrug([0.4 * up + 0.3 * tap, 0.4 * up - 0.4 * strum * level], [0.3 * down, 0.3 * down]);
    this.neck(
      { at, strum, level, t, lids, off: 0, slide: true },
      {
        hips: V(0, 0.6, -0.12),
        turn: [0.02 - 0.05 * up, 0.05 * turn, 0.02 * sway],
        chest: [0.15 - 0.2 * up + 0.12 * down, 0.05 + 0.09 * turn, 0.05 * sway],
        head: [0.04 - 0.22 * up + 0.14 * down + 0.07 * tap, 0.2 - 0.1 * turn, 0.09 * sway],
        hands: [],
        feet: [
          reach(V(0.2, 0.05, 0.36), [0.3, 0.6, 1]),
          reach(V(-0.19, 0.05 + 0.05 * tap, 0.3), [-0.35, 0.6, 1]),
        ],
      },
      {
        hang: V(-0.05, 0.03, 0.29),
        tilt: [-0.14, -0.2, 0.3 + 0.08 * up],
        elbow: [0.65, -1, -0.15],
      },
    );
  }

  /** The electric man: the guitar hangs low, everything over it is loose. */
  private wail({
    t,
    level = 0,
    fret: at = 5,
    strum = 0,
    lids = 0.4,
    lift,
    sway,
    turn,
    dip,
    tap,
    swing,
  }: Moment) {
    const up = Math.max(0, lift);
    const down = Math.max(0, -lift);
    this.shrug(
      [0.7 * up - 0.4 * sway, 0.3 * up + 0.5 * sway + swing],
      [0.5 * down - 0.4 * up, 0.5 * down - 0.5 * swing],
    );
    this.neck(
      { at, strum, level, t, lids, off: swing, slide: false },
      {
        // His hips lead and his shoulders come after them.
        hips: V(0.1 * sway, 0.935 - 0.13 * dip - 0.04 * Math.abs(sway), 0.13 * up - 0.06 * down),
        turn: [-0.24 * up + 0.12 * down, -0.12 + 0.34 * turn, -0.11 * sway],
        chest: [0.04 - 0.3 * up + 0.26 * down, 0.02 - 0.18 * turn, 0.17 * sway + 0.05],
        head: [
          0.1 - 0.34 * up + 0.22 * down + 0.13 * tap * (1 - up),
          0.16 - 0.25 * turn,
          -0.06 - 0.16 * sway,
        ],
        hands: [],
        feet: [
          reach(V(0.31, 0.05, 0.2), [0.55 + 0.25 * sway, 0, 1]),
          reach(V(-0.27, 0.05 + 0.04 * tap * (1 - up), -0.12), [-0.5 + 0.25 * sway, 0, 1]),
        ],
      },
      {
        hang: V(0.0, -0.2, 0.295),
        tilt: [-0.1 - 0.14 * up, -0.16 - 0.1 * turn, 0.36 + 0.4 * up - 0.1 * down - 0.06 * sway],
        elbow: [1, -0.7 + 0.5 * up, -0.1],
      },
    );
  }

  /** Both guitarists: the hands find the strings, and the arms follow the hands. */
  private neck(
    {
      at,
      strum,
      level,
      t,
      lids,
      off,
      slide,
    }: {
      at: number;
      strum: number;
      level: number;
      t: number;
      lids: number;
      off: number;
      slide: boolean;
    },
    pose: TowerPose,
    { hang, tilt, elbow }: { hang: THREE.Vector3; tilt: P3; elbow: P3 },
  ) {
    pose.hands = [reach(V(0.4, 1.1, 0.3), elbow), reach(V(-0.1, 1.1, 0.3), [-1, 0.1, -0.5])];
    this.robot.pose(pose);
    const tool = this.tool;
    const chest = this.robot.bones[CHEST];
    tool.position.copy(this.from(CHEST, hang));
    tool.quaternion
      .copy(chest.quaternion)
      .multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(...tilt, 'YXZ')));
    tool.updateMatrix();
    const [left, right] = this.hands;
    for (const h of this.hands) h.group.scale.setScalar(1 / 1.12);
    // Under and behind the neck, the fingers up over the edge and down on the strings.
    left.group.position.set(fret(at) + 0.012, -0.118, -0.062);
    left.group.quaternion.copy(basis(V(0.12, 0.55, 0.8), V(0, 0.82, -0.55)));
    const shake = 0.06 * Math.sin(t * 34) * level;
    const press = (k: number) => shape(0.02 + 0.16 * k + shake, 1.1 + 0.3 * k, 0.85 + 0.2 * k);
    left.shape({
      fingers: slide
        ? [press(0.2), press(0.4), press(0), shape(-0.05, 0.75, 0.45)]
        : [press(1), press(0.1), press(1), press(-0.3)],
      thumb: [1.15, 0.25, 0.1],
    });
    this.touch(left, 1, V(fret(at) - 0.012, slide ? 0.012 : 0.004, STRINGS + 0.007));
    // The wrist turns with every stroke.
    const flick = 0.3 * strum;
    right.group.position.set(-0.115, 0.12 - 0.028 * strum, STRINGS + 0.062);
    right.group.quaternion.copy(
      basis(V(0.62, -0.72 - flick, -0.12), V(0.05, 0.05 + 0.2 * strum, -1)),
    );
    const open = (k: number) =>
      shape(k - 0.12 * strum - 0.35 * off, 0.62 + (k - 0.42) * 1.1 - 0.35 * off, 0.32 - 0.1 * off);
    right.shape({
      fingers: [open(0.42), open(0.5), open(0.56), open(0.52)],
      thumb: [0.6 - 0.3 * off, 0.35, 0.2],
    });
    this.touch(
      right,
      0,
      V(-0.045, 0.012 - 0.045 * strum, STRINGS + 0.006 + 0.01 * Math.abs(strum)),
    );
    this.pull();
    if (off > 0) {
      // Thrown up over his shoulder: out to the side first, then high.
      const inv = tool.matrix.clone().invert();
      const u = Math.min(1, off);
      const out = this.from(CHEST, V(-0.62, 0.2, 0.34)).applyMatrix4(inv);
      const high = this.from(CHEST, V(-0.46, 1.0, 0.1)).applyMatrix4(inv);
      const start = right.group.position.clone();
      right.group.position
        .copy(start.multiplyScalar((1 - u) ** 2))
        .addScaledVector(out, 2 * u * (1 - u))
        .addScaledVector(high, u * u);
      const raised = tool.quaternion
        .clone()
        .invert()
        .multiply(chest.quaternion)
        .multiply(basis(V(-0.1, 1, 0.1), V(0.2, 0, -1)));
      right.group.quaternion.slerp(raised, smooth(0.1, 0.9, u));
    }
    const [a, b] = this.wrists();
    pose.hands = [
      { at: a, pole: V(...elbow).applyQuaternion(chest.quaternion) },
      { at: b, pole: V(-1, 0.05 - 0.4 * off, -0.55 + 0.3 * off).applyQuaternion(chest.quaternion) },
    ];
    this.robot.pose(pose);
    this.hands.forEach((h, i) => {
      if (!(h instanceof AlienHand)) return;
      // The skin of his forearm runs up into the sleeve, to the elbow.
      h.group.updateMatrix();
      const into = tool.matrix.clone().multiply(h.group.matrix).invert();
      h.follow(this.robot.bones[LIMBS + i * 3 + 1].position.clone().applyMatrix4(into));
    });
    this.head.lids(lids);
    if (this.cord) {
      const m = tool.matrix;
      this.lace(
        [
          V(-0.27, 0.0, -0.02).applyMatrix4(m),
          this.from(CHEST, V(-0.225, 0.08, -0.12)),
          this.from(CHEST, V(-0.04, 0.36, -0.2)),
          this.from(CHEST, V(0.13, 0.52, -0.09)),
          this.from(CHEST, V(0.165, 0.5, 0.07)),
          this.from(CHEST, V(0.13, 0.3, 0.215)),
          V(0.24, 0.147, -0.01).applyMatrix4(m),
        ],
        0.0095,
      );
    }
  }

  private lace(line: THREE.Vector3[], r: number) {
    if (!this.cord) return;
    this.cord.geometry.dispose();
    this.cord.geometry = new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(line, false, 'centripetal'),
      60,
      r,
      8,
    );
  }
}

export const musician = (
  who: Musician,
  env: THREE.Texture | null = null,
  fine = 1,
  head?: HeadKind,
) => new Player(who, env, fine, head);
