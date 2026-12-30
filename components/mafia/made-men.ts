/**
 * Two of the old school (docs/specs/drive-mafia-made-men.md): the new Boss of the Robot Mafia, and the
 * gunman who stands beside him. Black robots in good cloth, hats straight, sunglasses, Tommy guns.
 *
 * Asked 2026-12-27: "a mafia robot with that machine gun, with that old school Tommy gun", "the other
 * big boss is to be completely redefined … hats not too tilted, sunglasses, real old school mafia and
 * Tommy gun. Black robot."
 *
 * Both stand on the gang's bones (components/tower/robots.ts), so whatever moves the gang moves them.
 */

import type * as THREE from 'three';
import { leaves } from '@/components/croc/head';
import {
  body,
  carve,
  egg,
  type P3,
  rod,
  type Solid,
  skinOf,
  smooth,
} from '@/components/dali/solids';
import { box } from '@/components/pirates/paint';
import {
  type Body,
  CHEST,
  type Frame,
  HEAD,
  HIPS,
  LIMBS,
  type Reach,
  type TowerPose,
  TowerRobot,
} from '@/components/tower/robots';
import { type Coat, type Form, PI, type Smith, V } from '@/components/tower/smith';
import { bossHead, gunmanHead } from './heads';
import { M, mafiaSkin } from './skin';
import { FOREGRIP, GRIP, tommyGun } from './tommy';

const LEGS = LIMBS + 6;
const sides = [1, -1] as const;
type P2 = [number, number];

/* ── Cutting cloth ────────────────────────────────────────── */

/** How far (x, y) is outside a flat outline; under 0 is inside. */
export function outline(pts: P2[]) {
  return (x: number, y: number) => {
    let d = Infinity;
    let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [ax, ay] = pts[i];
      const [bx, by] = pts[j];
      const [ex, ey] = [bx - ax, by - ay];
      const t = Math.max(0, Math.min(1, ((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey)));
      d = Math.min(d, Math.hypot(x - ax - ex * t, y - ay - ey * t));
      if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
    }
    return inside ? -d : d;
  };
}
export const mirror = (pts: P2[], s: number): P2[] => pts.map(([x, y]) => [x * s, y]);

/** A piece of cloth laid on the front of a body: cut to an outline, `thick` proud of it. */
export const laid = (on: Solid, pts: P2[], thick: number, soft = 0.006): Solid => {
  const o = outline(pts);
  return (x, y, z) =>
    carve(Math.max(on(x, y, z) - thick, 0.02 - z, -0.05 - on(x, y, z)), o(x, y), soft);
};

/** Striped wool: every point is told how far round the cloth it lies. */
export function wool(
  m: Smith,
  f: Solid,
  [lo, hi]: [P3, P3],
  h: number,
  coat: Coat,
  across: (x: number, y: number, z: number) => number,
) {
  const g = skinOf(f, lo, hi, h);
  const p = g.attributes.position;
  m.add(
    g,
    coat,
    new Float32Array(p.count).map((_, i) => across(p.getX(i), p.getY(i), p.getZ(i))),
  );
}
export const round =
  (r: number) =>
  (x: number, _: number, z: number): number =>
    Math.abs(Math.atan2(x, z)) * r;
/** On a lapel the stripe runs with its edge. */
export const along =
  (dx: number, dy: number) =>
  (x: number, y: number): number =>
    1 + Math.abs(x) * dy - y * dx;

export const plain = (m: Smith, f: Solid, [lo, hi]: [P3, P3], h: number, coat: Coat) =>
  m.add(skinOf(f, lo, hi, h), coat);

export const front = (f: Solid, x: number, y: number, out = 0) =>
  leaves(f, V(x, y, 0), V(0, 0, 1), 0.7).add(V(0, 0, out));

export function button(m: Smith, f: Solid, x: number, y: number, r: number, coat: Coat) {
  const at = front(f, x, y);
  const way = V(at.x * 1.3, 0, at.z).normalize();
  m.at(at, [0, Math.atan2(way.x, way.z), 0], () => {
    m.ball(r, coat, V(0, 0, 0.002), V(1, 1, 0.42));
    m.at(V(0, 0, r * 0.3), [0, 0, 0], () => m.ring(r * 0.72, r * 0.14, coat));
  });
}

/* ── Iron hands ───────────────────────────────────────────── */

/** `ear`: two fingers straight, the others in the palm. */
export type Hold = 'gun' | 'easy' | 'ear';
/** How far from the wrist the middle of a closed hand is, before `k`. */
export const REACH = 0.083;

/** A black hand with brass at its joints. Closed, it goes round y with the fingers ahead (+z). */
export function hand(m: Smith, s: number, k: number, hold: Hold) {
  const h = m.fine > 0.6 ? 0.0055 : 0.016;
  m.ball(0.031 * k, M.brass);
  m.at(V(), [hold === 'easy' ? 0 : -PI / 2, 0, 0], () => {
    const palm = body([
      [rod([0, -0.012 * k, 0], [s * 0.012 * k, -0.035 * k, 0], 0.028 * k, 0.03 * k), 0],
      [
        box([s * 0.026 * k, -0.062 * k, 0], [0.0145 * k, 0.034 * k, 0.045 * k], 0.013 * k),
        0.02 * k,
      ],
    ]);
    plain(
      m,
      palm,
      [
        [-0.08 * k, -0.12 * k, -0.08 * k],
        [0.08 * k, 0.04 * k, 0.08 * k],
      ],
      h,
      M.iron,
    );
    for (let i = 0; i < 4; i++) {
      const z = (0.0355 - i * 0.0237) * k;
      const l = [0.96, 1.05, 1, 0.86][i];
      const line: P2[] =
        hold === 'ear' && i < 2
          ? [
              [0.026, -0.096],
              [0.023, -0.136 * l],
              [0.012, -0.17 * l],
              [-0.004, -0.198 * l],
            ]
          : hold !== 'easy'
            ? [
                [0.027, -0.095],
                [0.02, -0.095 - 0.023 * l],
                [-0.016, -0.095 - 0.021 * l],
                [-0.0305, -0.088],
                [-0.024, -0.066],
              ]
            : [
                [0.024, -0.097],
                [0.02, -0.135 * l],
                [-0.004, -0.163 * l],
                [-0.028, -0.17 * l],
              ];
      const p = line.map(([x, y]) => V(s * x * k, y * k, z * (hold === 'easy' ? 1.06 : 1)));
      for (let j = 0; j < p.length - 1; j++) {
        const r = (0.0112 - j * 0.0007) * k;
        m.bar(p[j], p[j + 1], r, r * 0.94, M.iron, 12);
        m.ball(r * 1.07, j === 0 ? M.iron : M.brass, p[j]);
      }
      m.ball(0.0092 * k, M.iron, p[p.length - 1]);
    }
    const thumb: P3[] =
      hold !== 'easy'
        ? [
            [0.012, -0.03, 0.036],
            [-0.022, -0.05, 0.053],
            [-0.036, -0.08, 0.042],
          ]
        : [
            [0.01, -0.03, 0.038],
            [-0.004, -0.068, 0.066],
            [-0.018, -0.1, 0.06],
          ];
    const t = thumb.map(([x, y, z]) => V(s * x * k, y * k, z * k));
    m.bar(t[0], t[1], 0.0142 * k, 0.0125 * k, M.iron, 12);
    m.bar(t[1], t[2], 0.0122 * k, 0.0102 * k, M.iron, 12);
    m.ball(0.0132 * k, M.brass, t[1]);
    m.ball(0.0102 * k, M.iron, t[2]);
  });
}

/** The gun in his right hand. `g` is how big it is beside him. */
export function armed(m: Smith, k: number, g: number, trim: Coat) {
  m.at(gunAt(k, g), [0, 0, 0], () => tommyGun(m, trim), V(g, g, g));
}
const gunAt = (k: number, g: number) => V(0, 0, REACH * k).addScaledVector(GRIP, -g);

/* ── From the belt down ───────────────────────────────────── */

export interface Legs {
  /** Trouser half-widths: hip, knee, hem. */
  wide: [number, number, number];
  seat: P3;
  /** Where the legs part, under the hips. */
  fork: number;
  coat: Coat;
  shoe: number;
  spats: boolean;
  /** Bell bottoms: narrow to under the knee, then wide over the shoe, without a turn-up. */
  bell?: boolean;
}

/**
 * The seat of the trousers. The cloth stays whole down to `fork` and ends there in a short level piece,
 * like jeans, not pulled up into a V (asked 2026-12-27: "a bit of a horizontal line … a little horizontal
 * gap that's a bit lower"). It narrows on the way down, so that it runs into the thighs with no edge.
 */
function seatOf(F: Frame, L: Legs): Solid {
  const w = L.wide[0];
  const [rx, ry, rz] = L.seat;
  const cloth: Solid = (x, y, z) => {
    const u = smooth(0, L.fork, y);
    const [a, b] = [rx + (F.hip.x - rx) * u, rz + (w * 0.86 - rz) * u];
    return (
      (((Math.abs(x) / a) ** 2.6 + (Math.abs(z) / b) ** 2.6) ** (1 / 2.6) - 1) * Math.min(a, b)
    );
  };
  const cut: Solid = (x, y, z) => carve(carve(cloth(x, y, z), L.fork - y, 0.012), y - ry, 0.03);
  return body([
    [cut, 0],
    [rod([-F.hip.x, F.hip.y - 0.02, 0], [F.hip.x, F.hip.y - 0.02, 0], w * 0.98), 0.03],
  ]);
}
/** Half as wide as the level piece between the legs is. */
const LEVEL = 0.026;

/** How much of the cloth at a point goes with the left thigh and with the right; the rest stays put. */
export function pull(x: number, y: number, z: number, fork: number): [number, number] {
  // What he sits on stays with the hips longer than the front does.
  const behind = smooth(0.02, -0.07, z);
  const thigh = smooth(0.03 + behind * (fork * 0.5 - 0.03), fork * (0.9 + 0.25 * behind), y);
  // The middle goes half with both, down to where they part.
  const apart = Math.max(smooth(0, 0.09, Math.abs(x)), smooth(fork - 0.005, fork - 0.03, y));
  const other = 0.3 * thigh * (1 - apart);
  const own = thigh * apart + other;
  return x > 0 ? [own, other] : [other, own];
}

export function trousers(m: Smith, F: Frame, L: Legs, h: number) {
  const [w0, w1, w2] = L.wide;
  /** A pressed crease, ahead and behind. */
  const pressed =
    (f: Solid): Solid =>
    (x, y, z) =>
      f(x, y, z) - 0.013 * Math.exp(-((x / 0.022) ** 2));
  const thigh = pressed(rod([0, 0, 0], [0, -F.thigh, 0], w0, w1));
  // A little flat on the inside at the top, which leaves room for the other one.
  const inner: Solid = (x, y, z) =>
    carve(
      thigh(Math.abs(x) - F.hip.x, y - F.hip.y, z),
      LEVEL - Math.abs(x) - 0.05 * smooth(-0.28, -0.44, y),
      0.012,
    );
  // Seat and thighs are one cloth, which bends at the hips.
  const hips = body([
    [seatOf(F, L), 0],
    [inner, 0.03],
  ]);
  const b = L.seat[0] + 0.1;
  const ways = sides.map((s, i) => m.along(LEGS + i * 3, V(-F.hip.x * s, -F.hip.y, 0)));
  m.soft(
    HIPS,
    ways,
    (x, y, z) => pull(x, y, z, L.fork),
    () =>
      wool(
        m,
        hips,
        [
          [-b - 0.1, F.hip.y - F.thigh - w1 - 0.02, -b],
          [b + 0.1, 0.24, b],
        ],
        h * 1.4,
        L.coat,
        (x, y, z) => round(w1)(Math.abs(x) - F.hip.x, y, z),
      ),
  );
  // Under it he is round, for when he crouches and the cloth folds.
  const [rx, ry, rz] = L.seat;
  m.on(HIPS, () => m.ball(1, M.black, V(0, -0.01, 0), V(rx * 0.93, ry * 0.95, rz * 0.9)));
  sides.forEach((s, i) => {
    const bone = LEGS + i * 3;
    m.on(bone + 1, () => {
      if (L.bell) {
        bellLeg(m, F, L, h);
        return;
      }
      const hem = -F.shin * 0.93;
      const leg = pressed(rod([0, 0, 0], [0, -F.shin, 0], w1, w2));
      const cuff: Solid = (x, y, z) =>
        Math.max(leg(x, y, z) - 0.013, Math.abs(y - hem - 0.028) - 0.03);
      const r = Math.max(w1, w2) + 0.045;
      wool(
        m,
        (x, y, z) => Math.min(Math.max(leg(x, y, z), hem - y), cuff(x, y, z) - 0.002),
        [
          [-r, hem - 0.02, -r],
          [r, w1 + 0.02, r],
        ],
        h * 1.2,
        L.coat,
        round(w1),
      );
    });
    m.on(LEGS + 6 + i, () => shoe(m, s, L.shoe, L.spats, h));
  });
}

function bellLeg(m: Smith, F: Frame, L: Legs, h: number) {
  const [, w1, w2] = L.wide;
  const hem = -F.shin - 0.012;
  const leg: Solid = (x, y, z) => {
    const u = Math.min(1, Math.max(0, y / hem));
    const a = Math.atan2(x, z);
    const r = w1 + (w2 - w1) * u ** 1.9 + 0.007 * u * u * Math.sin(a * 6 + 0.4);
    return Math.hypot(x, z * (1 - 0.12 * u), Math.max(0, y)) - r;
  };
  const crease: Solid = (x, y, z) => leg(x, y, z) - 0.01 * Math.exp(-((x / 0.02) ** 2));
  const r = Math.max(w1, w2) + 0.045;
  wool(
    m,
    // Cut a little higher ahead, where it breaks over the shoe.
    (x, y, z) => carve(crease(x, y, z), hem + 0.14 * Math.max(0, z) - y, 0.014),
    [
      [-r, hem - 0.02, -r],
      [r, w1 + 0.02, r],
    ],
    h * 1.2,
    L.coat,
    round(w1),
  );
}

/** A long leather shoe; the boss's are in two colours. */
function shoe(m: Smith, s: number, k: number, two: boolean, h: number) {
  const f = body([
    [rod([0, 0.045 * k, -0.012 * k], [0, 0.0, -0.02 * k], 0.04 * k, 0.05 * k), 0],
    [egg([s * 0.004 * k, 0.002, 0.075 * k], [0.054 * k, 0.045 * k, 0.11 * k]), 0.045 * k],
    [egg([s * 0.006 * k, -0.008, 0.165 * k], [0.043 * k, 0.03 * k, 0.06 * k]), 0.03 * k],
  ]);
  const at: [P3, P3] = [
    [-0.09 * k, -0.05, -0.1 * k],
    [0.09 * k, 0.17 * k, 0.26 * k],
  ];
  const upper: Solid = (x, y, z) => Math.max(f(x, y, z), -0.026 - y);
  plain(m, upper, at, h * 0.8, M.shoe);
  if (two)
    // The pale saddle between a black toe and a black heel.
    plain(
      m,
      (x, y, z) =>
        Math.max(f(x, y, z) - 0.0035, -0.02 - y, z - (0.125 * k - y * 0.35), 0.0 * k - y * 0.3 - z),
      at,
      h * 0.8,
      M.spat,
    );
  const sole: Solid = (x, y, z) => Math.max(f(x, 0, z) - 0.008, Math.abs(y + 0.034) - 0.0095);
  plain(m, sole, at, h * 0.7, M.glass);
  m.block([0.085 * k, 0.02, 0.07 * k], V(0, -0.037, -0.045 * k), M.glass, 0.2);
  for (let i = 0; i < 4; i++) {
    const p = leaves(f, V(0, 0.02, (0.03 + i * 0.022) * k), V(0, 1, 0.35), 0.3 * k);
    m.bar(
      p.clone().add(V(-0.018 * k, 0, 0)),
      p.clone().add(V(0.018 * k, 0, 0)),
      0.0032,
      0.0032,
      M.glass,
      6,
    );
  }
}

/** A shirt collar and a tie on a chest whose neck comes out at (0, y, z). */
export function collarAndTie(
  m: Smith,
  chest: Solid,
  [y, z, r]: P3,
  tie: Coat,
  [wide, low]: P2,
  h: number,
) {
  const base = body([
    [chest, 0],
    [rod([0, y - 0.1, z - 0.012], [0, y + 0.05, z], r * 1.04, r * 0.97), 0.03],
  ]);
  const stand: Solid = (x, u, w) =>
    Math.max(
      Math.abs(Math.hypot(x, w - z) - r) - 0.0105,
      Math.abs(u - y - 0.02 + (w - z) * 0.3) - 0.05,
    );
  plain(
    m,
    stand,
    [
      [-r - 0.04, y - 0.09, z - r - 0.04],
      [r + 0.04, y + 0.13, z + r + 0.04],
    ],
    h * 0.6,
    M.shirt,
  );
  const k = r / 0.1;
  for (const s of sides)
    plain(
      m,
      laid(
        base,
        mirror(
          [
            [0.006 * k, y + 0.02],
            [0.05 * k, y + 0.038],
            [0.11 * k, y + 0.03],
            [0.118 * k, y - 0.045],
            [0.075 * k, y - 0.1],
          ],
          s,
        ),
        0.016,
      ),
      [
        [-0.16 * k, y - 0.14, 0],
        [0.16 * k, y + 0.08, z + r + 0.1],
      ],
      h * 0.75,
      M.shirt,
    );
  const top = y - 0.005;
  // The knot, and the blade with a dimple under it.
  plain(
    m,
    laid(
      base,
      [
        [-0.024 * k, top],
        [0.024 * k, top],
        [0.015 * k, top - 0.05],
        [-0.015 * k, top - 0.05],
      ],
      0.034,
      0.016,
    ),
    [
      [-0.06, top - 0.08, 0],
      [0.06, top + 0.03, z + r + 0.12],
    ],
    h * 0.7,
    tie,
  );
  const blade = laid(
    base,
    [
      [-0.012 * k, top - 0.04],
      [0.012 * k, top - 0.04],
      [wide, low + 0.05],
      [0, low],
      [-wide, low + 0.05],
    ],
    0.017,
    0.01,
  );
  plain(
    m,
    (x, u, w) =>
      blade(x, u, w) + 0.008 * Math.exp(-((x / 0.008) ** 2)) * smooth(top - 0.14, top - 0.05, u),
    [
      [-wide - 0.03, low - 0.03, 0],
      [wide + 0.03, top, 0.7],
    ],
    h * 0.75,
    tie,
  );
}

/* ── The Boss ─────────────────────────────────────────────── */

export const BOSS: Frame = {
  scale: 2.6,
  waist: 0.17,
  neck: V(0, 0.555, 0.045),
  arms: sides.map((s) => ({ at: V(s * 0.385, 0.42, 0), upper: 0.36, fore: 0.37 })),
  hip: V(0.155, -0.04, 0),
  thigh: 0.41,
  shin: 0.42,
  heel: 0,
};
export const BOSS_HAND = 1.5;
const BOSS_GUN = 1.22;

/** Shoulders like a bank, and a chest that fills the coat. */
const BARREL = body([
  [egg([0, 0.27, 0.035], [0.375, 0.3, 0.275]), 0],
  [rod([-0.31, 0.435, 0], [0.31, 0.435, 0], 0.115), 0.09],
  [egg([0, 0.02, 0.03], [0.32, 0.27, 0.262]), 0.1],
  [egg([0, -0.12, 0.028], [0.322, 0.3, 0.264]), 0.06],
  [egg([0, 0.5, 0.02], [0.2, 0.09, 0.14]), 0.08],
]);
/** The jacket is cut open down to its first button. */
const OPENING = outline([
  [0.012, 0.13],
  [0.13, 0.56],
  [0.13, 0.8],
  [-0.13, 0.8],
  [-0.13, 0.56],
  [-0.035, 0.13],
]);
const JACKET: Solid = (x, y, z) => carve(BARREL(x, y, z), -Math.max(OPENING(x, y), 0.0 - z), 0.008);
/** Under it, from the waist to the middle of the thigh. */
const SKIRT: Solid = (x, y, z) => {
  const u = smooth(0.18, -0.24, y);
  const [rx, rz] = [0.312 + 0.066 * u, 0.254 + 0.066 * u];
  const d = (Math.hypot(x / rx, (z - 0.025) / rz) - 1) * rz;
  return Math.max(d, -d - 0.04, y - 0.19, -0.235 - y);
};

function bossSuit(m: Smith, h: number, over = true) {
  const box3: [P3, P3] = [
    [-0.47, -0.16, -0.34],
    [0.47, 0.66, 0.4],
  ];
  const across = round(0.33);
  m.on(CHEST, () => {
    // The shirt shows in the opening.
    const shirt: Solid = (x, y, z) =>
      Math.max(BARREL(x, y, z) + 0.012, Math.abs(x) - 0.17, 0.08 - y, -z);
    plain(
      m,
      shirt,
      [
        [-0.2, 0.05, -0.02],
        [0.2, 0.62, 0.36],
      ],
      h,
      M.shirt,
    );
    collarAndTie(
      m,
      (x, y, z) => BARREL(x, y, z) + 0.012,
      [0.545, 0.035, 0.108],
      M.oxblood,
      [0.045, 0.06],
      h,
    );
    wool(m, (x, y, z) => Math.max(JACKET(x, y, z), -0.13 - y), box3, h * 1.2, M.suit, across);
    // The left front laps over the right.
    wool(
      m,
      laid(
        BARREL,
        [
          [-0.115, -0.14],
          [-0.115, 0.1],
          [-0.03, 0.145],
          [0.03, 0.15],
          [0.2, 0.16],
          [0.2, -0.14],
        ],
        0.0085,
      ),
      box3,
      h,
      M.suit,
      across,
    );
    // Wide lapels that come to a point.
    for (const s of sides) {
      const gorge: P2[] = [
        [s > 0 ? -0.02 : 0.03, 0.125],
        [0.128, 0.555],
        [0.17, 0.5],
        [0.285, 0.475],
        [0.262, 0.39],
      ];
      wool(m, laid(BARREL, mirror(gorge, s), 0.019), box3, h, M.suit, along(0.32, 0.95));
      wool(
        m,
        laid(
          BARREL,
          mirror(
            [
              [0.105, 0.5],
              [0.105, 0.66],
              [0.2, 0.62],
              [0.225, 0.498],
              [0.172, 0.512],
              [0.146, 0.5],
            ],
            s,
          ),
          0.022,
        ),
        box3,
        h,
        M.suit,
        along(0.95, 0.32),
      );
    }
    // The collar goes on round his neck.
    const roll = Array.from({ length: 15 }, (_, i) => {
      const a = PI * 0.42 + (i / 14) * PI * 1.16;
      return V(Math.sin(a) * 0.142, 0.565 - 0.03 * Math.cos(a), 0.03 + Math.cos(a) * 0.142);
    });
    m.tube(roll, 0.028, M.black, { seg: 50, sides: 12 });
    for (const [x, y] of [
      [0.088, 0.05],
      [-0.088, 0.05],
      [0.088, -0.06],
      [-0.088, -0.06],
    ])
      button(m, (a, b, c) => BARREL(a, b, c) - 0.008, x, y, 0.0165, M.gold);
    // A dark red handkerchief.
    plain(
      m,
      laid(
        BARREL,
        [
          [0.195, 0.285],
          [0.2, 0.335],
          [0.222, 0.318],
          [0.24, 0.345],
          [0.254, 0.318],
          [0.275, 0.325],
          [0.272, 0.285],
        ],
        0.02,
        0.004,
      ),
      [
        [0.15, 0.25, 0],
        [0.32, 0.38, 0.4],
      ],
      h * 0.7,
      M.oxblood,
    );
    wool(
      m,
      laid(
        BARREL,
        [
          [0.185, 0.26],
          [0.185, 0.29],
          [0.285, 0.298],
          [0.285, 0.268],
        ],
        0.024,
        0.003,
      ),
      [
        [0.15, 0.22, 0],
        [0.33, 0.34, 0.4],
      ],
      h * 0.7,
      M.suit,
      across,
    );
    if (over) overcoat(m);
  });
  m.on(HIPS, () => {
    const at: [P3, P3] = [
      [-0.46, -0.27, -0.36],
      [0.46, 0.22, 0.4],
    ];
    wool(m, SKIRT, at, h * 1.3, M.suit, across);
    const deep: Solid = (x, y, z) => {
      const u = smooth(0.18, -0.24, y);
      return (Math.hypot(x / (0.312 + 0.066 * u), (z - 0.025) / (0.254 + 0.066 * u)) - 1) * 0.27;
    };
    wool(
      m,
      (x, y, z) =>
        Math.max(
          laid(
            deep,
            [
              [-0.115, 0.17],
              [0.2, 0.17],
              [0.2, -0.232],
              [-0.09, -0.232],
              [-0.115, -0.2],
            ],
            0.0085,
          )(x, y, z),
          -deep(x, y, z) - 0.03,
        ),
      at,
      h * 1.1,
      M.suit,
      across,
    );
    for (const s of sides)
      wool(
        m,
        laid(
          deep,
          mirror(
            [
              [0.16, -0.0],
              [0.29, 0.012],
              [0.292, -0.048],
              [0.165, -0.06],
            ],
            s,
          ),
          0.017,
          0.004,
        ),
        at,
        h * 0.9,
        M.suit,
        across,
      );
  });
}

/** A black overcoat over his shoulders, his arms not in it. */
function overcoat(m: Smith) {
  const hang: Form = (a, e) => {
    const u = (1 - e) / 2;
    // Out over the shoulder first, then straight down in a few deep folds.
    const over = Math.min(1, u / 0.3);
    const down = Math.max(0, u - 0.24) / 0.76;
    const fold = 1 + 0.05 * down * Math.sin(a * 9 + 0.6) + 0.02 * down * Math.sin(a * 17);
    const out = Math.sin((over * PI) / 2);
    const top = Math.cos((over * PI) / 2);
    return V(
      Math.sin(a) * (0.14 + 0.375 * out + 0.075 * down) * fold,
      0.4 + 0.2 * top ** 0.75 - 0.98 * down,
      -0.015 + Math.cos(a) * (0.125 + 0.075 * out + 0.2 * down) * fold,
    );
  };
  const open = (w: number) => 0.8 + 0.74 * smooth(0.72, 0.36, w) + 0.1 * smooth(0.3, -1, w);
  m.plate(hang, (w) => [open(w), 2 * PI - open(w)], [-1, 1], 0.02, M.black, { nu: 130, nv: 90 });
  // Its dark collar lies flat on the shoulders and stands a little behind his neck.
  const fall: Form = (a, e) => {
    const u = (1 - e) / 2;
    const back = Math.max(0, -Math.cos(a));
    return V(
      Math.sin(a) * (0.145 + 0.17 * u),
      0.622 + 0.05 * back * (1 - u) - 0.03 * u - 0.022 * u * u,
      -0.015 + Math.cos(a) * (0.13 + 0.1 * u),
    );
  };
  m.plate(fall, (w) => [0.86 - 0.1 * w, 2 * PI - 0.86 + 0.1 * w], [-1, 1], 0.022, M.ribbon, {
    nu: 80,
    nv: 18,
  });
}

function bossArm(m: Smith, i: number, F: Frame, h: number, hold: Hold = i ? 'gun' : 'easy') {
  const s = sides[i];
  const { upper, fore } = F.arms[i];
  const bone = LIMBS + i * 3;
  m.on(bone, () =>
    wool(
      m,
      body([
        [rod([-s * 0.02, 0.0, 0], [0, -upper, 0], 0.113, 0.095), 0],
        [egg([0, -0.02, 0], [0.113, 0.11, 0.118]), 0.05],
      ]),
      [
        [-0.2, -upper - 0.13, -0.18],
        [0.2, 0.17, 0.18],
      ],
      h * 1.3,
      M.suit,
      round(0.115),
    ),
  );
  m.on(bone + 1, () => {
    const end = -fore * 0.8;
    const f = rod([0, 0, 0], [0, -fore, 0], 0.099, 0.077);
    wool(
      m,
      (x, y, z) => Math.max(f(x, y, z), end - y),
      [
        [-0.13, end - 0.03, -0.13],
        [0.13, 0.13, 0.13],
      ],
      h * 1.2,
      M.suit,
      round(0.09),
    );
    m.bar(V(0, end + 0.03, 0), V(0, end - 0.034, 0), 0.071, 0.069, M.shirt, 28);
    m.ball(0.0115, M.gold, V(s * 0.071, end - 0.017, 0), V(0.6, 1, 1));
    for (let b = 0; b < 3; b++)
      m.ball(
        0.008,
        M.gold,
        V(s * 0.03, end + 0.022 + b * 0.024, -0.079 - b * 0.0012),
        V(1, 1, 0.5),
      );
    m.bar(V(0, end, 0), V(0, -fore, 0), 0.044, 0.04, M.blued, 20);
  });
  m.on(bone + 2, () => {
    hand(m, s, BOSS_HAND, hold);
  });
}

const BOSS_LEGS: Legs = {
  wide: [0.152, 0.118, 0.108],
  seat: [0.3, 0.19, 0.245],
  fork: -0.27,
  coat: M.suit,
  shoe: 1.5,
  spats: true,
};
/** The Boss's own suit on another as broad, without the overcoat and in plain shoes. */
export function broadSuit(
  m: Smith,
  F: Frame,
  h: number,
  holds: [Hold, Hold],
  legs: Partial<Legs> = {},
) {
  bossSuit(m, h, false);
  holds.forEach((hold, i) => {
    bossArm(m, i, F, h, hold);
  });
  trousers(m, F, { ...BOSS_LEGS, spats: false, ...legs }, h);
}

/** The Boss; at table he leaves his gun with his men. */
export function boss(m: Smith, F: Frame, gun = true) {
  const h = m.fine > 0.6 ? 0.0085 : 0.021;
  m.on(HEAD, () => bossHead(m, gun ? M.steel : M.blued));
  bossSuit(m, h);
  sides.forEach((_, i) => {
    bossArm(m, i, F, h);
  });
  trousers(m, F, BOSS_LEGS, h);
  if (gun) m.on(LIMBS + 5, () => armed(m, BOSS_HAND, BOSS_GUN, M.gold));
}

/* ── The gunman ───────────────────────────────────────────── */

export const GUNMAN: Frame = {
  scale: 2.35,
  waist: 0.15,
  neck: V(0, 0.525, 0.02),
  arms: sides.map((s) => ({ at: V(s * 0.255, 0.42, 0), upper: 0.33, fore: 0.33 })),
  hip: V(0.1, -0.04, 0),
  thigh: 0.46,
  shin: 0.47,
  heel: 0,
};
export const GUNMAN_HAND = 1.18;
export const GUNMAN_GUN = 1.12;

export const LEAN = body([
  [egg([0, 0.29, 0.015], [0.235, 0.24, 0.165]), 0],
  [rod([-0.2, 0.425, -0.005], [0.2, 0.425, -0.005], 0.075), 0.07],
  [egg([0, 0.03, 0.01], [0.178, 0.24, 0.138]), 0.09],
  [egg([0, 0.475, 0.005], [0.12, 0.07, 0.085]), 0.05],
]);
const VEST_V = outline([
  [0, 0.2],
  [0.115, 0.52],
  [0.115, 0.8],
  [-0.115, 0.8],
  [-0.115, 0.52],
]);
const VEST_HEM = outline([
  [-0.4, -0.085],
  [-0.115, -0.1],
  [-0.05, -0.17],
  [0, -0.095],
  [0.05, -0.17],
  [0.115, -0.1],
  [0.4, -0.085],
  [0.4, 0.8],
  [-0.4, 0.8],
]);
const VEST: Solid = (x, y, z) => {
  const d = LEAN(x, y, z);
  const arm = Math.hypot((Math.abs(x) - 0.268) * 1.25, (y - 0.37) * 0.78, z * 0.95) - 0.125;
  return carve(
    carve(
      Math.max(d - 0.015, -d - 0.03, z > 0 ? VEST_HEM(x, y) : -0.085 - y),
      -Math.max(VEST_V(x, y), -z),
      0.006,
    ),
    -arm,
    0.006,
  );
};

export function gunmanChest(m: Smith, h: number) {
  const box3: [P3, P3] = [
    [-0.32, -0.19, -0.24],
    [0.32, 0.6, 0.27],
  ];
  m.on(CHEST, () => {
    // Tucked in: behind, it ends under the waistcoat, also when he bends.
    plain(
      m,
      (x, y, z) => Math.max(LEAN(x, y, z), (z < 0 ? -0.07 : -0.14) - y),
      box3,
      h * 1.2,
      M.shirt,
    );
    collarAndTie(m, LEAN, [0.505, 0.012, 0.074], M.ribbon, [0.027, 0.12], h * 0.85);
    wool(m, VEST, box3, h * 0.9, M.suit, round(0.2));
    const on: Solid = (x, y, z) => LEAN(x, y, z) - 0.015;
    m.tube(
      [0.2, 0.1, 0.0, -0.09].map((y) => front(on, 0.014, y)),
      0.0028,
      M.black,
      { seg: 20, sides: 6 },
    );
    for (let i = 0; i < 5; i++) button(m, on, 0, 0.165 - i * 0.058, 0.0095, M.brass);
    for (const s of sides)
      m.tube(
        [
          [0.075, 0.03],
          [0.105, 0.036],
          [0.135, 0.042],
        ].map(([x, y]) => front(on, x * s, y, 0.001)),
        0.0045,
        M.black,
        { seg: 12, sides: 6 },
      );
    // His watch is in the pocket.
    m.chain(
      Array.from({ length: 9 }, (_, i) => {
        const t = i / 8;
        return front(
          on,
          0.008 + 0.095 * t,
          0.045 - 0.045 * Math.sin(t * PI) * 1.1 - 0.008 * t,
          0.008,
        );
      }),
      0.0088,
      M.gold,
    );
  });
}

/** The robot's own forearm, from the elbow to the wrist. */
export function bareForearm(m: Smith, s: number, fore: number, h: number) {
  // The elbow: a black drum with a brass cap on each side.
  m.at(V(), [0, 0, PI / 2], () => {
    m.turned(
      [
        [0, -0.046],
        [0.036, -0.044],
        [0.045, -0.034],
        [0.045, 0.034],
        [0.036, 0.044],
        [0, 0.046],
      ],
      M.iron,
      32,
    );
    for (const y of [-0.045, 0.045])
      m.turned(
        [
          [0, y - 0.004],
          [0.022, y - 0.003],
          [0.022, y + 0.003],
          [0, y + 0.004],
        ],
        M.brass,
        24,
      );
  });
  const shell = body([
    [rod([0, -0.07, 0], [0, -fore * 0.82, 0], 0.05, 0.034), 0],
    [egg([0, -fore * 0.36, -0.006], [0.056, 0.095, 0.058]), 0.04],
  ]);
  // Open along the inside, where the rods run.
  const cut: Solid = (x, y, z) =>
    carve(
      shell(x, y, z),
      -box([-s * 0.06, -fore * 0.5, 0], [0.034, fore * 0.24, 0.0135], 0.012)(x, y, z),
      0.007,
    );
  plain(
    m,
    cut,
    [
      [-0.09, -fore - 0.02, -0.09],
      [0.09, 0.0, 0.09],
    ],
    h * 0.7,
    M.iron,
  );
  for (const z of [-0.0065, 0.0065])
    m.bar(
      V(-s * 0.03, -fore * 0.24, z),
      V(-s * 0.028, -fore * 0.78, z),
      0.0052,
      0.0052,
      M.steel,
      10,
    );
  m.bar(V(0, 0, 0), V(0, -fore, 0), 0.025, 0.024, M.blued, 18);
  m.at(V(0, -fore * 0.88, 0), [PI / 2, 0, 0], () => m.ring(0.036, 0.0065, M.brass));
  m.at(V(0, -fore * 0.93, 0), [PI / 2, 0, 0], () => m.ring(0.031, 0.006, M.blued));
}

/** White sleeves rolled above the elbow, and under them the robot. */
/** `sleeve`: only the shirt's, for an arm that somebody else makes. */
export function gunmanArm(
  m: Smith,
  i: number,
  F: Frame,
  h: number,
  hold: Hold = 'gun',
  sleeve = false,
) {
  const s = sides[i];
  const { upper, fore } = F.arms[i];
  const bone = LIMBS + i * 3;
  m.on(bone, () => {
    const roll = -upper * 0.8;
    const f = body([
      [rod([-s * 0.012, 0.0, 0], [0, roll, 0], 0.077, 0.07), 0],
      [egg([0, roll * 0.7, -0.004], [0.079, 0.07, 0.079]), 0.04],
    ]);
    // It puffs above and below the garter.
    const tied: Solid = (x, y, z) =>
      Math.max(f(x, y, z) + 0.011 * Math.exp(-(((y - roll * 0.42) / 0.018) ** 2)), roll - y);
    plain(
      m,
      tied,
      [
        [-0.12, roll - 0.03, -0.11],
        [0.12, 0.1, 0.11],
      ],
      h,
      M.shirt,
    );
    m.at(V(0, roll * 0.42, 0), [PI / 2, 0, 0], () => {
      for (const z of [-0.007, 0, 0.007])
        m.at(V(0, 0, z), [0, 0, 0], () => m.ring(0.067, 0.0062, M.ribbon));
    });
    for (const [y, r, t] of [
      [0.012, 0.069, 0.0135],
      [-0.012, 0.0715, 0.0145],
    ])
      m.at(V(0, roll + y, 0), [PI / 2 + 0.05, 0, 0], () => m.ring(r, t, M.shirt));
    m.bar(V(0, roll + 0.03, 0), V(0, -upper, 0), 0.044, 0.036, M.iron, 24);
  });
  if (sleeve) return;
  m.on(bone + 1, () => bareForearm(m, s, fore, h));
  m.on(bone + 2, () => hand(m, s, GUNMAN_HAND, hold));
}

export const GUNMAN_LEGS: Legs = {
  wide: [0.1, 0.082, 0.082],
  seat: [0.18, 0.15, 0.136],
  fork: -0.205,
  coat: M.black,
  shoe: 1.18,
  spats: false,
};

function gunman(m: Smith, F: Frame) {
  const h = m.fine > 0.6 ? 0.0068 : 0.017;
  m.on(HEAD, () => gunmanHead(m));
  gunmanChest(m, h);
  sides.forEach((_, i) => {
    gunmanArm(m, i, F, h);
  });
  trousers(m, F, GUNMAN_LEGS, h);
  m.on(LIMBS + 5, () => armed(m, GUNMAN_HAND, GUNMAN_GUN, M.steel));
}

/* ── How they stand ───────────────────────────────────────── */

export type MadeMan = 'boss' | 'gunman';
export const MADE_MEN: Record<MadeMan, Body> = {
  boss: { frame: BOSS, build: (m, F) => boss(m, F), skin: mafiaSkin },
  gunman: { frame: GUNMAN, build: gunman, skin: mafiaSkin },
};
const HOLDS: Record<MadeMan, P2> = {
  boss: [BOSS_HAND, BOSS_GUN],
  gunman: [GUNMAN_HAND, GUNMAN_GUN],
};

const reach = (at: P3, pole: P3, grip?: P3): Reach => ({
  at: V(...at),
  pole: V(...pole),
  ...(grip && { grip: V(...grip).normalize() }),
});

/** What he does with the gun; `two` puts his left hand on its front grip. */
export interface Stance {
  pose: TowerPose;
  two: boolean;
}
export type StanceName = 'easy' | 'ready' | 'aim';

export const STANCES: Record<MadeMan, Record<StanceName, Stance>> = {
  boss: {
    /** The gun low in one hand, the other at his coat. */
    easy: {
      two: false,
      pose: {
        hips: V(0.02, 0.87, 0),
        turn: [0, 0.12, -0.02],
        chest: [-0.05, 0.03, 0.02],
        head: [0.05, -0.12, 0],
        hands: [
          reach([0.22, 1.21, 0.405], [1, -0.55, -0.35]),
          reach([-0.5, 0.98, 0.36], [-1, -0.1, -0.8], [-0.27, 0.88, 0.38]),
        ],
        feet: [reach([0.27, 0.05, 0.1], [0.42, 0, 1]), reach([-0.24, 0.05, -0.04], [-0.4, 0, 1])],
      },
    },
    ready: {
      two: true,
      pose: {
        hips: V(0, 0.87, 0),
        turn: [0, -0.15, 0],
        chest: [0, 0.05, 0],
        head: [0.04, 0.1, 0],
        hands: [
          reach([0.2, 1.2, 0.5], [0.9, -0.9, -0.3], [0.7, 0.4, 0.6]),
          reach([-0.32, 1.02, 0.34], [-1, -0.3, -0.6], [0.7, 0.42, 0.55]),
        ],
        feet: [reach([0.27, 0.05, 0.12], [0.4, 0, 1]), reach([-0.25, 0.05, -0.06], [-0.4, 0, 1])],
      },
    },
    aim: {
      two: true,
      pose: {
        hips: V(0, 0.84, 0),
        turn: [0.02, -0.4, 0],
        chest: [0.06, -0.15, 0],
        head: [0.02, 0.5, 0],
        hands: [
          reach([0.1, 1.2, 0.7], [0.9, -0.9, 0], [0, 0, 1]),
          reach([-0.27, 1.12, 0.2], [-1, -0.4, -0.5], [0.06, 0.02, 1]),
        ],
        feet: [reach([0.27, 0.05, 0.24], [0.2, 0, 1]), reach([-0.25, 0.05, -0.16], [-0.6, 0, 1])],
      },
    },
  },
  gunman: {
    easy: {
      two: false,
      pose: {
        hips: V(-0.03, 0.99, 0),
        turn: [0, -0.1, 0.03],
        chest: [-0.02, -0.04, -0.03],
        head: [0.05, 0.2, 0],
        hands: [
          reach([0.3, 0.93, 0.14], [0.8, 0, -0.8], [0, 0, 1]),
          reach([-0.32, 1.12, 0.3], [-0.9, -0.5, -0.5], [-0.2, 1, 0.3]),
        ],
        feet: [reach([0.2, 0.05, 0.12], [0.35, 0, 1]), reach([-0.13, 0.05, -0.03], [-0.25, 0, 1])],
      },
    },
    /** Across his chest, both hands on it. */
    ready: {
      two: true,
      pose: {
        hips: V(-0.02, 0.985, 0),
        turn: [0, -0.2, 0.02],
        chest: [0, -0.05, -0.02],
        head: [0.04, 0.28, 0],
        hands: [
          reach([0.16, 1.2, 0.36], [0.9, -0.9, -0.3], [0.7, 0.4, 0.6]),
          reach([-0.2, 1.08, 0.25], [-1, -0.35, -0.5], [0.74, 0.3, 0.6]),
        ],
        feet: [reach([0.21, 0.05, 0.13], [0.35, 0, 1]), reach([-0.15, 0.05, -0.05], [-0.4, 0, 1])],
      },
    },
    aim: {
      two: true,
      pose: {
        hips: V(0, 0.94, 0),
        turn: [0.03, -0.5, 0],
        chest: [0.08, -0.1, 0],
        head: [0.02, 0.58, 0],
        hands: [
          reach([0.1, 1.2, 0.6], [0.9, -0.9, 0], [0, 0, 1]),
          reach([-0.18, 1.2, 0.22], [-1, -0.5, -0.4], [0.05, 0, 1]),
        ],
        feet: [reach([0.18, 0.05, 0.26], [0.1, 0, 1]), reach([-0.16, 0.05, -0.2], [-0.7, 0, 1])],
      },
    },
  },
};

/** Stands him so; a second hand on the gun goes exactly to its front grip. */
export const take = (r: TowerRobot, who: MadeMan, { pose, two }: Stance) =>
  hold(r, who, pose, two ? 1 : 0);

/** The same with the left hand only part of the way to the gun: `near` 0 its own place, 1 the grip. */
export function hold(r: TowerRobot, who: MadeMan, pose: TowerPose, near: number) {
  r.pose(pose);
  if (near < 0.001) return;
  const [k, g] = HOLDS[who];
  const right = r.bones[LIMBS + 5];
  const at = gunAt(k, g)
    .addScaledVector(FOREGRIP, g)
    .add(V(0, 0, -REACH * k))
    .applyQuaternion(right.quaternion)
    .add(right.position);
  const [left, gun] = pose.hands;
  const grip = gun.grip && (left.grip ?? gun.grip).clone().lerp(gun.grip, near).normalize();
  r.pose({ ...pose, hands: [{ ...left, at: at.lerp(left.at, 1 - near), grip }, gun] });
}

/** One of them, ready to stand in a scene: feet on y 0, facing +z, metres. */
export function madeMan(who: MadeMan, env: THREE.Texture | null = null, fine = 1): TowerRobot {
  const r = new TowerRobot(MADE_MEN[who], env, fine);
  take(r, who, STANCES[who].easy);
  return r;
}
