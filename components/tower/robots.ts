/**
 * The robots that took the radio tower (docs/specs/drive-radio-tower.md). They have mended
 * themselves out of it for thirty years: its cream plates, its iron, its clay insulators, its ears.
 * Four kinds: the lookout who hears you first, the climber who comes down the lattice, the furnace
 * who holds the gate, and the operator who keeps the dish.
 */

import * as THREE from 'three';
import { glowSprite } from '@/components/drive/vehicles';
import { bump, type CoatName, ease, type Form, form, PI, robotSkin, Smith, V } from './smith';

export type TowerRobotKind = 'lookout' | 'climber' | 'furnace' | 'operator';

/** Every robot's bones, each in its own space: a limb runs down -y, its front is +z. */
export const HIPS = 0;
export const CHEST = 1;
export const HEAD = 2;
/** From here on, three to a limb: arms first, then legs. */
export const LIMBS = 3;

export interface Frame {
  /** How tall it is beside a man of 1.8 m. */
  scale: number;
  /** Where its chest turns, over the hips, and its neck, over the chest. */
  waist: number;
  neck: THREE.Vector3;
  /** Where each arm hangs on the chest, and how long its two halves are. */
  arms: { at: THREE.Vector3; upper: number; fore: number }[];
  hip: THREE.Vector3;
  thigh: number;
  shin: number;
  /** The third half of a leg that stands on its toes; 0 for a flat foot. */
  heel: number;
}

export interface Reach {
  at: THREE.Vector3;
  /** The way the elbow (or knee) points. */
  pole: THREE.Vector3;
  /** The way whatever it holds points. */
  grip?: THREE.Vector3;
  /** Where the thumb's side of the hand looks; without it, back along the arm. */
  up?: THREE.Vector3;
}

export interface TowerPose {
  hips: THREE.Vector3;
  turn?: [number, number, number];
  chest?: [number, number, number];
  head?: [number, number, number];
  hands: Reach[];
  feet: Reach[];
}

const FRAMES: Record<TowerRobotKind, Frame> = {
  lookout: {
    scale: 1.75,
    waist: 0.13,
    neck: V(0, 0.5, 0.02),
    arms: [1, -1].map((s) => ({ at: V(s * 0.2, 0.4, 0), upper: 0.31, fore: 0.32 })),
    hip: V(0.1, -0.03, 0),
    thigh: 0.46,
    shin: 0.46,
    heel: 0.26,
  },
  climber: {
    scale: 1.55,
    waist: 0.1,
    neck: V(0, 0.46, 0.09),
    arms: [
      ...[1, -1].map((s) => ({ at: V(s * 0.23, 0.38, -0.02), upper: 0.44, fore: 0.48 })),
      ...[1, -1].map((s) => ({ at: V(s * 0.17, 0.18, 0.04), upper: 0.29, fore: 0.31 })),
    ],
    hip: V(0.1, -0.02, 0),
    thigh: 0.38,
    shin: 0.4,
    heel: 0.2,
  },
  furnace: {
    scale: 2.35,
    waist: 0.16,
    neck: V(0, 0.5, 0.2),
    arms: [1, -1].map((s) => ({ at: V(s * 0.45, 0.42, 0), upper: 0.4, fore: 0.42 })),
    hip: V(0.19, -0.04, 0),
    thigh: 0.4,
    shin: 0.42,
    heel: 0,
  },
  operator: {
    scale: 2.3,
    waist: 0.15,
    neck: V(0, 0.52, 0.01),
    arms: [1, -1].map((s) => ({ at: V(s * 0.265, 0.42, 0), upper: 0.36, fore: 0.37 })),
    hip: V(0.1, -0.03, 0),
    thigh: 0.52,
    shin: 0.54,
    heel: 0,
  },
};

/* ── Shared parts ─────────────────────────────────────────── */

/** A hand closed on whatever it holds, which runs along z through y -0.07. */
export function fist(m: Smith, side: number, k = 1, coat: CoatName = 'iron') {
  m.at(V(0, 0, 0), [0, 0, 0], () => {
    m.ball(0.03 * k, 'steel');
    m.block([0.036 * k, 0.075 * k, 0.085 * k], V(side * 0.03 * k, -0.055 * k, 0), coat, 0.25);
    for (let i = 0; i < 4; i++) {
      const z = (0.033 - i * 0.022) * k;
      m.tube(
        [
          V(side * 0.03 * k, -0.092 * k, z),
          V(side * 0.004 * k, -0.112 * k, z),
          V(-side * 0.03 * k, -0.092 * k, z),
          V(-side * 0.03 * k, -0.062 * k, z),
          V(-side * 0.012 * k, -0.046 * k, z),
        ],
        0.0098 * k,
        i % 2 ? 'steel' : coat,
        { seg: 14, sides: 7 },
      );
    }
    m.tube(
      [
        V(side * 0.03 * k, -0.03 * k, 0.04 * k),
        V(0, -0.028 * k, 0.05 * k),
        V(-side * 0.03 * k, -0.045 * k, 0.03 * k),
      ],
      0.011 * k,
      coat,
      { seg: 10, sides: 7 },
    );
  });
}

/** A piston lying beside a limb. */
export function piston(m: Smith, a: THREE.Vector3, b: THREE.Vector3, r: number) {
  const mid = a.clone().lerp(b, 0.55);
  m.bar(a, mid, r, r, 'iron', 10);
  m.bar(mid, b, r * 0.55, r * 0.55, 'steel', 8);
  m.ball(r * 1.3, 'steel', a);
  m.ball(r * 1.1, 'steel', b);
}

/** A ribbed rubber neck between two heights, with cables beside it. */
export function bellows(m: Smith, y0: number, y1: number, r: number, cables = 4) {
  const n = 7;
  const pts: [number, number][] = [];
  for (let i = 0; i <= n * 2; i++)
    pts.push([r * (i % 2 ? 1 : 0.82), y0 + ((y1 - y0) * i) / (n * 2)]);
  m.turned(pts, 'rubber', 20);
  for (let i = 0; i < cables; i++) {
    const a = (i / cables) * PI * 2 + 0.5;
    const p = (y: number, k: number) => V(Math.sin(a) * r * k, y, Math.cos(a) * r * k);
    m.tube(
      [p(y0 - 0.02, 1.5), p((y0 + y1) / 2, 1.6), p(y1 + 0.01, 1.05)],
      r * 0.13,
      i % 2 ? 'brass' : 'rubber',
      { seg: 12, sides: 6 },
    );
  }
}

/** A small round ear: rings in rings, turned to look out along +x * side. */
function ear(m: Smith, side: number, x: number, y: number, z: number, r: number, lit = true) {
  m.at(V(side * x, y, z), [0, 0, (-side * PI) / 2], () => {
    m.turned(
      [
        [0, -0.02],
        [r, -0.02],
        [r * 1.04, 0.0],
        [r, 0.02],
        [r * 0.82, 0.026],
        [r * 0.78, 0.014],
        [r * 0.6, 0.014],
        [r * 0.55, 0.03],
        [r * 0.2, 0.034],
        [0, 0.034],
      ],
      'steel',
      28,
      0.4,
    );
    if (lit) m.at(V(0, 0.018, 0), [PI / 2, 0, 0], () => m.ring(r * 0.69, r * 0.045, 'red'));
  });
}

/** Rods swept back from a root, each thinner toward its end. */
export function whips(m: Smith, root: THREE.Vector3, rods: [number, number, number][], r = 0.006) {
  rods.forEach(([x, y, z], i) => {
    const from = root.clone().add(V(0, -i * 0.018, -i * 0.016));
    const to = from.clone().add(V(x, y, z));
    const bend = from
      .clone()
      .lerp(to, 0.5)
      .add(V(x * 0.12, -Math.hypot(x, y, z) * 0.05, 0));
    m.at(V(), [0, 0, 0], () => {
      m.bar(from, from.clone().lerp(bend, 0.35), r * 2, r * 1.7, 'brass', 10);
      m.tube([from, bend, to], r, 'iron', { seg: 16, sides: 7 });
      m.ball(r * 1.7, i ? 'steel' : 'red', to);
    });
  });
}

/** A half-round shell over a limb's front, from y0 down to y1. */
export function guard(
  m: Smith,
  r0: number,
  r1: number,
  y0: number,
  y1: number,
  coat: CoatName,
  wide = 1.35,
  thick = 0.014,
) {
  const f: Form = (a, e) => {
    const u = (e + 1) / 2;
    // Beaten to a keel down the front, flared at the top.
    const keel = Math.max(0, 1 - Math.abs(a) / 1.1);
    const r = (r0 + (r1 - r0) * u + 0.22 * r0 * ease(0.22, 0, u)) * (0.93 + 0.27 * keel);
    return V(Math.sin(a) * r, y0 + (y1 - y0) * u + 0.05 * r0 * keel, Math.cos(a) * r * 1.06);
  };
  m.plate(
    f,
    (w) => [-wide * (1 - 0.18 * ease(-0.2, 1, w)), wide * (1 - 0.18 * ease(-0.2, 1, w))],
    (u) => [-1 + 0.16 * u * u, 1 - 0.22 * u * u],
    thick,
    coat,
    { nu: 22, nv: 14 },
  );
}

/** A shoulder: plates laid over each other like shutters, keeled, drawn out to a point behind. */
export function pauldron(
  m: Smith,
  s: number,
  r: number,
  coats: CoatName[],
  thick = 0.013,
  long = 1,
) {
  coats.forEach((coat, i) => {
    const k = 1 - i * 0.1;
    const f: Form = (a, e) => {
      const b = a - (s * PI) / 2;
      const keel = Math.max(0, 1 - Math.abs(b) / 1.3);
      const w = r * k * (0.88 + 0.34 * keel * (0.4 + 0.6 * Math.cos(e)));
      const back = Math.max(0, -Math.cos(a)) * 0.42 * long;
      return V(
        Math.sin(a) * Math.cos(e) * w + s * i * r * 0.17,
        Math.sin(e) * r * 0.86 * k - i * r * 0.42 + back * r * 0.5,
        Math.cos(a) * Math.cos(e) * w * (1 + back),
      );
    };
    const c = (s * PI) / 2;
    m.plate(
      f,
      (w) => [c - 1.62 + 0.25 * w, c + 1.62 - 0.25 * w],
      (u) => [-0.12 - 0.34 * (1 - Math.abs(u)), i ? 0.62 : 1.42],
      thick,
      coat,
      { nu: 34, nv: 16 },
    );
  });
}

/** One leg that stands on its toes: thigh, long shin, high heel and two iron toes. */
function runner(m: Smith, bone: number, F: Frame, side: number, k: number, coat: CoatName) {
  m.on(bone, () => {
    m.at(V(), [0, 0, PI / 2], () =>
      m.turned(
        [
          [0, -0.05 * k],
          [0.05 * k, -0.045 * k],
          [0.056 * k, 0],
          [0.05 * k, 0.045 * k],
          [0, 0.05 * k],
        ],
        'steel',
        22,
      ),
    );
    m.bar(V(0, 0, 0), V(0, -F.thigh, 0), 0.036 * k, 0.026 * k, 'iron');
    guard(m, 0.07 * k, 0.045 * k, -0.05, -F.thigh * 0.86, coat);
    piston(m, V(0, -0.06, -0.055 * k), V(0, -F.thigh * 0.9, -0.05 * k), 0.013 * k);
    m.tube(
      [
        V(side * 0.05 * k, -0.02, -0.03),
        V(side * 0.075 * k, -F.thigh * 0.5, -0.045),
        V(side * 0.03 * k, -F.thigh, -0.03),
      ],
      0.008 * k,
      'rubber',
      { seg: 14, sides: 6 },
    );
  });
  m.on(bone + 1, () => {
    m.at(V(), [0, 0, PI / 2], () =>
      m.turned(
        [
          [0, -0.042 * k],
          [0.045 * k, -0.04 * k],
          [0.05 * k, 0],
          [0.045 * k, 0.04 * k],
          [0, 0.042 * k],
        ],
        'steel',
        22,
      ),
    );
    m.plate(form(0.05 * k, 0.06 * k, 0.058 * k), [-1.1, 1.1], [-0.8, 0.8], 0.012, coat, {
      nu: 14,
      nv: 12,
    });
    m.bar(V(0, 0, 0), V(0, -F.shin, 0), 0.028 * k, 0.018 * k, 'iron');
    m.bar(V(0, -0.04, -0.035 * k), V(0, -F.shin, -0.012), 0.012 * k, 0.012 * k, 'steel', 8);
    guard(m, 0.05 * k, 0.03 * k, -0.09, -F.shin * 0.72, 'iron', 1.1, 0.011);
  });
  m.on(bone + 2, () => {
    m.at(V(), [0, 0, PI / 2], () =>
      m.turned(
        [
          [0, -0.034 * k],
          [0.032 * k, -0.032 * k],
          [0.032 * k, 0.032 * k],
          [0, 0.034 * k],
        ],
        'steel',
        18,
      ),
    );
    m.bar(V(), V(0, -F.heel, 0), 0.024 * k, 0.02 * k, 'iron');
    guard(m, 0.034 * k, 0.03 * k, -0.02, -F.heel * 0.9, coat, 1.2, 0.011);
  });
}

/** Toes and flat feet lie level, so they are a bone of their own (LIMBS + limbs * 3 + side). */
function toes(m: Smith, bone: number, k: number) {
  m.on(bone, () => {
    m.ball(0.03 * k, 'steel');
    for (const a of [-0.32, 0.32])
      m.at(V(), [0, a, 0], () => {
        m.block([0.04 * k, 0.035 * k, 0.12 * k], V(0, -0.012 * k, 0.07 * k), 'iron', 0.2);
        m.at(V(0, -0.01 * k, 0.13 * k), [0, PI / 2, 0], () =>
          m.cut(
            [
              [0.01, 0.018 * k],
              [0, -0.024 * k],
              [-0.085 * k, -0.026 * k],
              [-0.04 * k, 0.012 * k],
            ],
            0.028 * k,
            'steel',
          ),
        );
      });
    m.block([0.032 * k, 0.03 * k, 0.09 * k], V(0, -0.014 * k, -0.055 * k), 'iron', 0.2);
  });
}

/** A thin arm of rods and one shell. */
export function arm(
  m: Smith,
  bone: number,
  a: Frame['arms'][number],
  side: number,
  k: number,
  coat: CoatName,
  hand = 1,
) {
  m.on(bone, () => {
    m.ball(0.052 * k, 'steel');
    m.bar(V(), V(0, -a.upper, 0), 0.03 * k, 0.023 * k, 'iron');
    piston(m, V(0, -0.05, 0.04 * k), V(0, -a.upper * 0.92, 0.034 * k), 0.01 * k);
    m.tube(
      [
        V(side * 0.03 * k, 0, -0.03 * k),
        V(side * 0.06 * k, -a.upper * 0.5, -0.035 * k),
        V(0, -a.upper, -0.034 * k),
      ],
      0.0075 * k,
      'rubber',
      { seg: 14, sides: 6 },
    );
  });
  m.on(bone + 1, () => {
    m.at(V(), [0, 0, PI / 2], () =>
      m.turned(
        [
          [0, -0.04 * k],
          [0.036 * k, -0.038 * k],
          [0.04 * k, 0],
          [0.036 * k, 0.038 * k],
          [0, 0.04 * k],
        ],
        'steel',
        20,
      ),
    );
    m.bar(V(), V(0, -a.fore, 0), 0.026 * k, 0.018 * k, 'iron');
    m.at(V(), [0, side * 0.9, 0], () =>
      guard(m, 0.052 * k, 0.034 * k, -0.035, -a.fore * 0.84, coat, 1.5),
    );
    m.at(V(0, -a.fore * 0.93, 0), [0, 0, 0], () =>
      m.turned(
        [
          [0.024 * k, -0.012],
          [0.03 * k, -0.008],
          [0.03 * k, 0.008],
          [0.024 * k, 0.012],
        ],
        'brass',
        18,
      ),
    );
  });
  if (hand) m.on(bone + 2, () => fist(m, side, hand));
}

/* ── The lookout ──────────────────────────────────────────── */

function lookout(m: Smith, F: Frame) {
  const legs = LIMBS + 6;
  m.on(HEAD, () => {
    bellows(m, -0.05, 0.06, 0.042);
    m.at(V(0, 0.16, 0.015), [0, 0, 0], () => {
      const skull = form(0.104, 0.13, 0.125, (p) => {
        p.x *= 1 - 0.3 * ease(0, 0.13, -p.y);
        p.z *= 1 - 0.12 * ease(0.02, 0.13, -p.y);
      });
      const f =
        (k: number): Form =>
        (a, e) =>
          skull(a, e).multiplyScalar(k);
      m.plate(f(0.9), [-PI, PI], [-1.5, 1.5], 0.004, 'iron');
      // One pane of dark glass from ear to ear, and a red line in it, broken like his signal.
      m.plate(f(1.0), [-1.34, 1.34], (u) => [-0.3 + 0.16 * u * u, 0.52], 0.012, 'glass', {
        nu: 36,
      });
      for (const [a0, a1] of [
        [-1.2, -0.34],
        [-0.2, -0.08],
        [0.06, 0.62],
        [0.76, 0.86],
      ])
        m.tube(
          Array.from({ length: 10 }, (_, i) => f(1.055)(a0 + (i / 9) * (a1 - a0), 0.13)),
          0.0052,
          'red',
          { seg: 20, sides: 6 },
        );
      m.halo(V(0, 0.02, 0.16), 0.34);
      // The crown: two cream plates and the seam between them.
      m.both((s) =>
        m.plate(f(1.03), s > 0 ? [0.05, 2.6] : [-2.6, -0.05], [0.56, 1.35], 0.014, 'cream', {
          nu: 24,
          nv: 12,
        }),
      );
      m.plate(f(1.05), [-1.3, 1.3], [0.47, 0.62], 0.014, 'iron');
      m.plate(f(1.0), [1.5, 2 * PI - 1.5], [-0.9, 0.5], 0.012, 'cream');
      // The jaw: six flat plates, and a grille he never speaks through.
      m.facet(
        f(1.0),
        [
          [-0.2, -0.34],
          [0.2, -0.34],
          [0.26, -1.0],
          [-0.26, -1.0],
        ],
        0.012,
        'cream',
      );
      m.both((s) => {
        m.facet(
          f(1.0),
          [
            [s * 0.27, -0.33],
            [s * 0.86, -0.2],
            [s * 0.86, -0.66],
            [s * 0.34, -1.0],
          ],
          0.011,
          'iron',
        );
        m.facet(
          f(1.0),
          [
            [s * 0.92, -0.18],
            [s * 1.42, 0.0],
            [s * 1.4, -0.6],
            [s * 0.92, -0.64],
          ],
          0.013,
          'cream',
        );
      });
      for (let i = 0; i < 6; i++) {
        const p = f(1.14)(((i % 2) - 0.5) * 0.16, -0.52 - Math.floor(i / 2) * 0.13);
        m.block([0.011, 0.009, 0.008], p, 'glass');
      }
      // An ear on one side; on the other, a little dish he turns to whatever he hears.
      ear(m, -1, 0.112, 0.01, -0.012, 0.05);
      whips(
        m,
        V(-0.128, 0.03, -0.03),
        [
          [-0.05, 0.3, -0.36],
          [-0.04, 0.2, -0.33],
          [-0.03, 0.1, -0.27],
        ],
        0.0048,
      );
      m.at(V(0.128, 0.012, -0.012), [0, 0.95, 0], () => {
        m.bar(V(0, 0, -0.04), V(0, 0, 0.012), 0.022, 0.016, 'steel');
        m.at(V(0, 0, 0.0), [PI / 2, 0, 0], () =>
          m.turned(
            [
              [0.003, 0.012],
              [0.05, 0.02],
              [0.09, 0.045],
              [0.112, 0.074],
              [0.118, 0.074],
              [0.094, 0.036],
              [0.05, 0.007],
              [0.003, 0],
            ],
            'iron',
            40,
            0.6,
          ),
        );
        m.at(V(0, 0, -0.002), [PI / 2, 0, 0], () =>
          m.turned(
            [
              [0.02, 0.0],
              [0.05, 0.004],
              [0.095, 0.031],
              [0.112, 0.055],
            ],
            'cream',
            40,
            0.6,
          ),
        );
        for (let i = 0; i < 3; i++) {
          const a = i * 2.09 + 0.4;
          m.bar(
            V(Math.cos(a) * 0.09, Math.sin(a) * 0.09, 0.05),
            V(0, 0, 0.118),
            0.0032,
            0.0026,
            'iron',
            6,
          );
        }
        m.ball(0.0085, 'red', V(0, 0, 0.118));
      });
      m.both((s) =>
        m.tube(
          [V(s * 0.1, -0.05, -0.03), V(s * 0.115, -0.11, -0.03), V(s * 0.06, -0.17, -0.03)],
          0.009,
          'rubber',
          { seg: 12 },
        ),
      );
    });
  });
  m.on(CHEST, () => {
    m.bar(V(0, -0.1, -0.01), V(0, 0.2, -0.02), 0.04, 0.05, 'iron');
    for (let i = 0; i < 4; i++)
      m.at(V(0, -0.08 + i * 0.045, -0.01), [0, 0, 0], () =>
        m.turned(
          [
            [0.05, -0.012],
            [0.062, 0],
            [0.05, 0.012],
          ],
          i % 2 ? 'brass' : 'rubber',
          22,
        ),
      );
    m.both((s) => piston(m, V(s * 0.085, -0.08, 0.03), V(s * 0.1, 0.16, 0.05), 0.012));
    m.at(V(0, 0.32, 0), [0, 0, 0], () => {
      const c = form(0.185, 0.2, 0.125, (p) => {
        p.x *= 1 - 0.5 * ease(0.02, 0.2, -p.y);
        p.z *= 1 + 0.12 * bump(p.y - 0.05, 0.1);
      });
      const f =
        (k: number): Form =>
        (a, e) =>
          c(a, e).multiplyScalar(k);
      m.plate(f(0.88), [-PI, PI], [-1.4, 1.4], 0.004, 'iron');
      // A breastplate of flat plates round one slit of light.
      m.both((s) => {
        m.facet(
          f(1.0),
          [
            [s * 0.09, 0.62],
            [s * 0.95, 0.72],
            [s * 1.2, 0.12],
            [s * 0.5, -0.12],
            [s * 0.09, 0.02],
          ],
          0.017,
          'cream',
          0.1,
        );
        m.facet(
          f(1.0),
          [
            [s * 0.09, -0.05],
            [s * 0.48, -0.2],
            [s * 0.62, -0.78],
            [s * 0.14, -0.95],
          ],
          0.013,
          'iron',
          0.1,
        );
        m.facet(
          f(1.0),
          [
            [s * 0.55, -0.18],
            [s * 1.25, 0.04],
            [s * 1.35, -0.55],
            [s * 0.68, -0.78],
          ],
          0.013,
          'cream',
          0.1,
        );
        m.plate(f(1.02), s > 0 ? [1.35, 2.7] : [-2.7, -1.35], [-0.5, 0.8], 0.012, 'cream');
      });
      m.tube(
        [f(0.98)(0, 0.52), f(0.99)(0, 0.2), f(0.98)(0, -0.1), f(0.95)(0, -0.7)],
        0.0055,
        'red',
        { seg: 20 },
      );
      // His mark: the tower's old stripe, on one side only.
      m.facet(
        f(1.105),
        [
          [0.56, 0.62],
          [0.7, 0.63],
          [0.8, 0.1],
          [0.66, 0.05],
        ],
        0.006,
        'oxide',
        0.05,
      );
      m.at(V(0, 0.17, 0), [0, 0, 0], () =>
        m.turned(
          [
            [0.07, -0.02],
            [0.085, -0.005],
            [0.085, 0.012],
            [0.06, 0.02],
          ],
          'steel',
          28,
        ),
      );
      // Along his spine, the insulators he stands on when the storms come.
      m.at(V(0, -0.06, -0.14), [0, 0, 0], () => {
        m.block([0.12, 0.26, 0.06], V(0, 0.05, 0), 'iron');
        m.both((s) =>
          m.at(V(s * 0.04, 0.16, -0.01), [-0.75, 0, -s * 0.16], () => {
            m.insulators(4, 0.03, 0.032);
            m.ball(0.013, 'red', V(0, 0.137, 0));
          }),
        );
      });
    });
    m.both((s) =>
      m.at(V(s * 0.195, 0.43, 0), [0, 0, -s * 0.12], () =>
        pauldron(m, s, 0.105, ['cream', s > 0 ? 'oxide' : 'iron', 'cream'], 0.011, 1.4),
      ),
    );
  });
  m.on(HIPS, () => {
    m.block([0.15, 0.085, 0.1], V(0, -0.01, 0), 'iron', 0.25);
    m.facet(
      form(0.13, 0.12, 0.09),
      [
        [-0.6, 0.45],
        [0.6, 0.45],
        [0.3, -0.9],
        [-0.3, -0.9],
      ],
      0.014,
      'cream',
    );
    m.both((s) =>
      m.at(V(s * 0.13, 0.01, 0), [0, s * 1.2, 0], () =>
        m.facet(
          form(0.05, 0.13, 0.03),
          [
            [-0.9, 0.5],
            [0.9, 0.5],
            [0.5, -1.0],
            [-0.5, -1.0],
          ],
          0.012,
          'cream',
        ),
      ),
    );
    for (let i = 0; i < 5; i++) {
      const a = PI + (i - 2) * 0.4;
      m.tube(
        [
          V(Math.sin(a) * 0.1, 0.02, Math.cos(a) * 0.08),
          V(Math.sin(a) * 0.17, -0.12 - (i % 3) * 0.05, Math.cos(a) * 0.15),
          V(Math.sin(a + 0.5) * 0.12, -0.02, Math.cos(a + 0.5) * 0.09),
        ],
        0.007,
        i % 2 ? 'rubber' : 'brass',
        { seg: 18, sides: 6 },
      );
    }
  });
  m.both((s) => {
    const i = s > 0 ? 0 : 1;
    arm(m, LIMBS + i * 3, F.arms[i], s, 1, 'cream');
    runner(m, legs + i * 3, F, s, 1, 'cream');
    toes(m, legs + 6 + i, 1);
  });
  // The long rifle, along the right hand's z.
  m.on(LIMBS + 5, () => m.at(V(0, -0.075, 0), [0, 0, 0], () => rifle(m)));
}

export function rifle(m: Smith) {
  m.block([0.045, 0.085, 0.34], V(0, 0.055, 0.02), 'iron', 0.2);
  m.block([0.05, 0.05, 0.2], V(0, 0.07, 0.03), 'cream', 0.2);
  m.block([0.03, 0.1, 0.035], V(0, -0.02, 0), 'rubber', 0.3);
  // A skeleton stock.
  m.tube([V(0, 0.06, -0.14), V(0, 0.05, -0.28), V(0, 0.03, -0.42)], 0.013, 'iron', { seg: 10 });
  m.tube([V(0, 0.02, -0.14), V(0, -0.02, -0.28), V(0, -0.05, -0.42)], 0.01, 'steel', { seg: 10 });
  m.block([0.035, 0.13, 0.03], V(0, -0.005, -0.43), 'rubber', 0.3);
  const z1 = 1.35;
  m.bar(V(0, 0.07, 0.18), V(0, 0.07, z1), 0.014, 0.011, 'steel');
  m.bar(V(0, 0.04, 0.18), V(0, 0.045, 0.95), 0.008, 0.008, 'iron');
  m.at(V(0, 0.07, 0.24), [PI / 2, 0, 0], () => m.insulators(5, 0.036, 0.045));
  for (let i = 0; i < 9; i++)
    m.at(V(0, 0.07, 0.56 + i * 0.045), [0, 0, 0], () =>
      m.ring(0.024, 0.0068, i % 2 ? 'brass' : 'iron'),
    );
  m.bar(V(0, 0.07, 0.53), V(0, 0.07, 0.95), 0.019, 0.019, 'red', 12);
  m.at(V(0, 0.07, z1 - 0.06), [0, 0, 0], () => {
    m.bar(V(0, 0, 0), V(0, 0, 0.12), 0.024, 0.02, 'iron');
    m.ball(0.012, 'red', V(0, 0, 0.12));
  });
  // The scope is a little ear too.
  m.bar(V(0, 0.14, -0.06), V(0, 0.14, 0.14), 0.02, 0.026, 'iron');
  m.ball(0.02, 'red', V(0, 0.14, 0.138), V(1, 1, 0.4));
  m.block([0.012, 0.05, 0.02], V(0, 0.11, 0.04), 'steel');
}

/* ── The climber ──────────────────────────────────────────── */

function claw(m: Smith, k: number) {
  m.ball(0.04 * k, 'steel');
  m.turned(
    [
      [0, -0.05 * k],
      [0.03 * k, -0.045 * k],
      [0.044 * k, 0],
      [0.03 * k, 0.02 * k],
    ],
    'iron',
    20,
  );
  for (let i = 0; i < 3; i++)
    m.at(V(), [0, (i * PI * 2) / 3, 0], () => {
      m.tube(
        [V(0, -0.03 * k, 0.03 * k), V(0, -0.09 * k, 0.085 * k), V(0, -0.16 * k, 0.07 * k)],
        0.013 * k,
        'iron',
        { seg: 12 },
      );
      m.at(V(0, -0.15 * k, 0.076 * k), [0, -PI / 2, 0], () =>
        m.cut(
          [
            [-0.012 * k, 0.02 * k],
            [0.014 * k, 0.02 * k],
            [-0.004 * k, -0.06 * k],
            [-0.045 * k, -0.105 * k],
            [-0.02 * k, -0.04 * k],
          ],
          0.02 * k,
          'steel',
        ),
      );
    });
}

function climber(m: Smith, F: Frame) {
  const legs = LIMBS + 12;
  m.on(HEAD, () => {
    bellows(m, -0.06, 0.03, 0.045);
    m.at(V(0, 0.09, 0.05), [0, 0, 0], () => {
      m.halo(V(0, -0.02, 0.2), 0.3);
      // A hard hat grown into the skull, and under it three eyes and no face.
      const f = form(0.12, 0.115, 0.15, (p) => {
        p.x *= 1 - 0.35 * ease(0.0, 0.15, p.z) * ease(0.06, -0.06, p.y);
      });
      m.plate((a, e) => f(a, e).multiplyScalar(0.88), [-PI, PI], [-1.5, 1.5], 0.004, 'iron');
      m.plate(f, [-PI, PI], [0.32, 1.568], 0.014, 'cream', { nu: 40 });
      m.plate(
        (a, e) => f(a, e).multiplyScalar(1 + 0.2 * ease(0.42, 0.2, e)),
        [-PI, PI],
        [0.22, 0.36],
        0.009,
        'cream',
        { nu: 44, nv: 8 },
      );
      m.at(V(0, 0, 0), [0, 0, 0], () =>
        m.plate((a, e) => f(a, e).multiplyScalar(1.05), [-0.13, 0.13], [0.5, 1.9], 0.012, 'oxide', {
          nu: 8,
          nv: 26,
        }),
      );
      for (const [x, y, r] of [
        [0, -0.02, 0.043],
        [0.062, 0.012, 0.022],
        [-0.062, 0.012, 0.022],
      ] as const)
        m.at(V(x, y, 0.118 - Math.abs(x) * 0.5), [PI / 2, x * 5, 0], () => {
          m.turned(
            [
              [r * 0.7, 0.0],
              [r * 1.1, 0.012],
              [r * 1.12, 0.04],
              [r * 0.94, 0.044],
              [r * 0.9, 0.02],
              [0, 0.014],
            ],
            'steel',
            26,
            0.4,
          );
          m.ball(r * 0.8, 'glass', V(0, 0.018, 0), V(1, 0.4, 1));
          m.ball(r * 0.36, 'red', V(0, 0.032, 0), V(1, 0.4, 1));
        });
      m.both((s) => {
        m.facet(
          (a, e) => f(a, e).multiplyScalar(1.0),
          [
            [s * 0.35, -0.42],
            [s * 1.2, -0.1],
            [s * 1.15, -0.8],
            [s * 0.4, -1.0],
          ],
          0.012,
          'iron',
        );
        m.at(V(s * 0.045, -0.085, 0.085), [0.5, 0, s * 0.2], () =>
          m.bar(V(), V(0, -0.075, 0.02), 0.014, 0.004, 'steel', 8),
        );
      });
      whips(
        m,
        V(0.1, 0.06, -0.08),
        [
          [0.05, 0.16, -0.3],
          [0.05, 0.08, -0.26],
        ],
        0.0045,
      );
    });
  });
  m.on(CHEST, () => {
    // A bent back of rings, with the insulators standing along it like a mane.
    for (let i = 0; i < 6; i++)
      m.at(V(0, -0.08 + i * 0.05, -0.015), [0, 0, 0], () =>
        m.turned(
          [
            [0.055, -0.018],
            [0.078, 0],
            [0.055, 0.018],
          ],
          i % 2 ? 'steel' : 'rubber',
          22,
        ),
      );
    for (let i = 0; i < 5; i++)
      m.at(
        V(0, 0.02 + i * 0.085, -0.13 - 0.03 * bump(i - 2, 1.6)),
        [-1.15 + i * 0.13, 0, 0],
        () => {
          m.insulators(4 - Math.abs(i - 2) * 0.5, 0.036, 0.036);
        },
      );
    m.at(V(0, 0.28, 0), [0, 0, 0], () => {
      const c = form(0.21, 0.2, 0.14, (p) => {
        p.x *= 1 - 0.45 * ease(0, 0.2, -p.y);
      });
      m.plate((a, e) => c(a, e).multiplyScalar(0.88), [-PI, PI], [-1.4, 1.4], 0.004, 'iron');
      m.plate(c, [-1.3, 1.3], (u) => [0.0 + 0.3 * u * u, 0.85], 0.017, 'cream');
      m.plate(c, [1.45, 2 * PI - 1.45], [-0.2, 0.85], 0.014, 'cream');
      for (let i = 0; i < 4; i++)
        m.plate(
          (a, e) => c(a, e).multiplyScalar(1.0 - i * 0.012),
          [-1.15 + i * 0.1, 1.15 - i * 0.1],
          [-0.2 - i * 0.24, -0.06 - i * 0.24],
          0.012,
          i % 2 ? 'cream' : 'iron',
          { nu: 22, nv: 6 },
        );
      m.at(V(0, 0.055, 0.142), [PI / 2, 0, 0], () => {
        m.turned(
          [
            [0.02, 0],
            [0.045, 0],
            [0.047, 0.012],
            [0.036, 0.016],
            [0.033, 0.006],
            [0, 0.004],
          ],
          'steel',
          26,
          0.4,
        );
        m.ball(0.022, 'red', V(0, 0.006, 0), V(1, 0.4, 1));
      });
    });
    m.both((s) => {
      m.at(V(s * 0.21, 0.42, -0.02), [0, 0, -s * 0.15], () =>
        pauldron(m, s, 0.13, s > 0 ? ['cream', 'iron'] : ['oxide', 'cream'], 0.014, 1.2),
      );
      // A coil of the tower's own line on his hip.
      for (let i = 0; i < 3; i++)
        m.at(V(-0.17, 0.03 - i * 0.012, -0.05 + i * 0.012), [0.2, PI / 2 + 0.1 * i, 0], () =>
          m.ring(0.085 + 0.006 * i, 0.009, 'rubber'),
        );
    });
  });
  m.on(HIPS, () => {
    m.block([0.15, 0.08, 0.1], V(0, 0, 0), 'iron', 0.25);
    m.facet(
      form(0.12, 0.13, 0.09),
      [
        [-0.7, 0.4],
        [0.7, 0.4],
        [0.35, -0.9],
        [-0.35, -0.9],
      ],
      0.013,
      'cream',
    );
  });
  F.arms.forEach((a, i) => {
    const s = i % 2 ? -1 : 1;
    const b = LIMBS + i * 3;
    if (i < 2) {
      arm(m, b, a, s, 1.15, 'cream', 0);
      m.on(b + 2, () => claw(m, 1.1));
    } else {
      arm(m, b, a, s, 0.8, 'iron');
      // A prod for touching live wires, and for touching you.
      m.on(b + 2, () =>
        m.at(V(0, -0.07, 0), [0, 0, 0], () => {
          m.bar(V(0, 0, -0.16), V(0, 0, 0.2), 0.014, 0.014, 'rubber');
          m.at(V(0, 0, 0.2), [PI / 2, 0, 0], () => m.insulators(4, 0.034, 0.034));
          m.both((q) =>
            m.tube([V(0, 0, 0.33), V(q * 0.035, 0, 0.39), V(q * 0.02, 0, 0.5)], 0.007, 'steel', {
              seg: 10,
            }),
          );
          m.tube(
            [V(0.021, 0, 0.48), V(0.0, 0.016, 0.47), V(0.004, -0.012, 0.485), V(-0.021, 0, 0.48)],
            0.0045,
            'ember',
            { seg: 14, sides: 5, glow: 1.4 },
          );
        }),
      );
    }
  });
  m.both((s) => {
    const i = s > 0 ? 0 : 1;
    runner(m, legs + i * 3, F, s, 0.95, 'cream');
    toes(m, legs + 6 + i, 1.05);
  });
}

/* ── The furnace ──────────────────────────────────────────── */

function furnace(m: Smith, F: Frame) {
  const legs = LIMBS + 6;
  m.on(HEAD, () => {
    // No neck: a riveted bucket sunk between the shoulders, one slot across it.
    m.at(V(0, 0.05, 0.02), [0.1, 0, 0], () => {
      const f = form(0.125, 0.13, 0.13, (p) => {
        p.x *= 1 - 0.12 * ease(0, 0.13, -p.y);
      });
      const g =
        (k: number): Form =>
        (a, e) =>
          f(a, e).multiplyScalar(k);
      m.plate(g(0.86), [-PI, PI], [-1.5, 1.5], 0.004, 'iron');
      m.plate(g(1), [-PI, PI], [0.24, 1.568], 0.016, 'cream', { nu: 40 });
      m.plate(g(1.05), [-1.5, 1.5], [0.17, 0.42], 0.022, 'iron');
      m.tube(
        Array.from({ length: 20 }, (_, i) => g(0.93)(-0.95 + i * 0.1, 0.04)),
        0.0115,
        'red',
        { seg: 40 },
      );
      m.plate(g(1), [-1.2, 1.2], (u) => [-1.15, -0.1 - 0.06 * (1 - u * u)], 0.02, 'cream');
      for (let i = 0; i < 5; i++)
        m.tube(
          [g(1.09)(-0.36 + i * 0.18, -0.35), g(1.09)(-0.3 + i * 0.15, -0.85)],
          0.006,
          'glass',
          { seg: 6 },
        );
      m.plate(g(1.07), [-0.1, 0.1], [0.36, 1.7], 0.02, 'oxide', { nu: 8, nv: 24 });
      m.both((s) => ear(m, s, 0.128, 0.0, 0, 0.042, false));
    });
  });
  m.on(CHEST, () => {
    m.at(V(0, 0.27, 0), [0, 0, 0], () => {
      const c = form(0.4, 0.34, 0.31, (p) => {
        p.x *= 1 - 0.32 * ease(0, 0.34, -p.y);
        p.z *= 1 - 0.14 * ease(0.05, 0.34, p.y);
      });
      const g =
        (k: number): Form =>
        (a, e) =>
          c(a, e).multiplyScalar(k);
      m.halo(V(0, -0.03, 0.36), 0.95, '#ff5a14');
      // The boiler, its open door, and the fire he runs on.
      m.plate(g(0.9), [0.72, 2 * PI - 0.72], [-1.5, 1.5], 0.01, 'iron', { nu: 44 });
      m.at(V(0, -0.03, 0.1), [0, 0, 0], () => {
        m.ball(0.17, 'ember', V(), V(1, 1, 0.55), 0.9);
        m.at(V(0, 0, 0.12), [PI / 2, 0, 0], () =>
          m.turned(
            [
              [0.165, 0.02],
              [0.2, 0.02],
              [0.22, 0.05],
              [0.222, 0.11],
              [0.19, 0.125],
              [0.17, 0.11],
              [0.165, 0.02],
            ],
            'steel',
            44,
            0.5,
          ),
        );
        for (let i = 0; i < 6; i++) {
          const x = -0.125 + i * 0.05;
          const h = Math.sqrt(0.175 ** 2 - x * x);
          m.tube([V(x, -h, 0.2), V(x * 1.05, 0, 0.235), V(x, h, 0.2)], 0.0105, 'iron', { seg: 12 });
        }
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * PI * 2;
          m.ball(0.0125, 'brass', V(Math.cos(a) * 0.206, Math.sin(a) * 0.206, 0.237), V(1, 1, 0.6));
        }
      });
      m.both((s) => {
        m.facet(
          g(1.02),
          [
            [s * 0.1, 0.72],
            [s * 1.0, 0.85],
            [s * 1.35, 0.25],
            [s * 0.78, 0.36],
            [s * 0.42, 0.62],
          ],
          0.028,
          'cream',
          0.08,
        );
        m.plate(g(1.0), s > 0 ? [0.86, 2.4] : [-2.4, -0.86], [-0.62, 0.2], 0.022, 'cream');
        m.plate(g(1.01), s > 0 ? [0.8, 1.9] : [-1.9, -0.8], [-1.05, -0.7], 0.018, 'oxide');
      });
      for (let i = 0; i < 3; i++)
        m.plate(
          g(0.97 - i * 0.05),
          [-0.95 + i * 0.1, 0.95 - i * 0.1],
          [-0.98 - i * 0.2, -0.82 - i * 0.2],
          0.018,
          i % 2 ? 'iron' : 'cream',
          { nu: 26, nv: 6 },
        );
      m.plate(g(1.0), [2.4, 2 * PI - 2.4], [-0.7, 0.9], 0.022, 'iron');
      // Two stacks on his back, one shorter, both hot at the lip.
      for (const [x, h, r] of [
        [0.15, 0.62, 0.062],
        [-0.13, 0.46, 0.055],
      ] as const)
        m.at(V(x, 0.05, -0.3), [-0.24, 0, -x * 0.6], () => {
          m.turned(
            [
              [r, 0],
              [r * 0.92, h * 0.6],
              [r * 0.92, h * 0.88],
              [r * 1.2, h * 0.9],
              [r * 1.24, h],
              [r * 0.95, h],
              [r * 0.9, h * 0.8],
            ],
            'iron',
            26,
          );
          for (const y of [0.1, 0.42, 0.7])
            m.at(V(0, h * y, 0), [PI / 2, 0, 0], () => m.ring(r * 1.02, 0.01, 'brass'));
          m.at(V(0, h * 0.86, 0), [0, 0, 0], () =>
            m.turned(
              [
                [0, 0],
                [r * 0.92, 0],
              ],
              'ember',
              20,
            ),
          );
        });
    });
    m.both((s) => {
      // Shoulders like the tower's own shutters: three deep, the top one the biggest.
      m.at(V(s * 0.47, 0.5, 0), [0, 0, -s * 0.3], () => {
        const p = form(0.235, 0.19, 0.25);
        for (let i = 0; i < 3; i++)
          m.plate(
            (a, e) =>
              p(a, e)
                .multiplyScalar(1 - i * 0.07)
                .add(V(s * i * 0.05, -i * 0.085, 0)),
            [-PI, PI],
            [0.1, i ? 0.8 : 1.568],
            0.022,
            i === 1 ? 'iron' : 'cream',
            { nu: 40 },
          );
        if (s > 0)
          m.plate(
            (a, e) => p(a, e).multiplyScalar(1.06),
            [-0.32, 0.32],
            [0.2, 2.6],
            0.012,
            'oxide',
            { nu: 10, nv: 30 },
          );
        for (let i = 0; i < 7; i++) {
          const a = -1.35 + i * 0.45;
          m.ball(0.013, 'brass', p(a + (s * PI) / 2, 0.22).multiplyScalar(1.07));
        }
      });
      m.tube(
        [V(s * 0.2, 0.1, -0.22), V(s * 0.42, 0.12, -0.26), V(s * 0.46, 0.36, -0.12)],
        0.028,
        'rubber',
        { seg: 18 },
      );
    });
    m.bar(V(0, -0.16, 0), V(0, 0.05, 0), 0.13, 0.17, 'iron', 26);
    for (let i = 0; i < 3; i++)
      m.at(V(0, -0.14 + i * 0.05, 0), [PI / 2, 0, 0], () =>
        m.ring(0.145 + i * 0.012, 0.022, 'rubber'),
      );
  });
  m.on(HIPS, () => {
    m.block([0.32, 0.15, 0.2], V(0, -0.01, 0), 'iron', 0.2);
    m.facet(
      form(0.24, 0.24, 0.17),
      [
        [-0.7, 0.35],
        [0.7, 0.35],
        [0.45, -0.8],
        [-0.45, -0.8],
      ],
      0.024,
      'cream',
    );
    m.both((s) =>
      m.at(V(s * 0.24, 0, 0), [0, s * 1.35, 0], () =>
        m.facet(
          form(0.16, 0.3, 0.06),
          [
            [-0.9, 0.35],
            [0.9, 0.35],
            [0.7, -0.85],
            [-0.7, -0.85],
          ],
          0.022,
          'cream',
        ),
      ),
    );
  });
  m.both((s) => {
    const i = s > 0 ? 0 : 1;
    const a = F.arms[i];
    const b = LIMBS + i * 3;
    m.on(b, () => {
      m.ball(0.12, 'steel');
      m.bar(V(), V(0, -a.upper, 0), 0.085, 0.075, 'iron', 20);
      guard(m, 0.115, 0.1, -0.14, -a.upper * 0.9, 'iron', 1.8, 0.018);
      piston(m, V(0, -0.1, -0.11), V(0, -a.upper, -0.09), 0.024);
    });
    m.on(b + 1, () => {
      m.at(V(), [0, 0, PI / 2], () =>
        m.turned(
          [
            [0, -0.105],
            [0.09, -0.1],
            [0.1, 0],
            [0.09, 0.1],
            [0, 0.105],
          ],
          'steel',
          28,
        ),
      );
      m.bar(V(), V(0, -a.fore, 0), 0.08, 0.07, 'iron', 20);
      m.at(V(), [0, s * 0.7, 0], () => {
        guard(m, 0.125, 0.115, -0.08, -a.fore * 0.92, 'cream', 1.9, 0.02);
      });
      for (const y of [0.3, 0.62])
        m.at(V(0, -a.fore * y, 0), [PI / 2, 0, 0], () => m.ring(0.135, 0.012, 'brass'));
      m.tube(
        [
          V(s * -0.06, -0.04, -0.09),
          V(s * -0.12, -a.fore * 0.5, -0.1),
          V(s * -0.04, -a.fore, -0.07),
        ],
        0.018,
        'rubber',
        { seg: 14 },
      );
    });
    m.on(b + 2, () => fist(m, s, 1.75));
    const l = legs + i * 3;
    m.on(l, () => {
      m.ball(0.11, 'steel');
      m.bar(V(), V(0, -F.thigh, 0), 0.095, 0.08, 'iron', 20);
      guard(m, 0.145, 0.115, -0.07, -F.thigh * 0.86, 'cream', 1.5, 0.022);
      piston(m, V(0, -0.06, -0.12), V(0, -F.thigh, -0.1), 0.026);
    });
    m.on(l + 1, () => {
      m.at(V(), [0, 0, PI / 2], () =>
        m.turned(
          [
            [0, -0.11],
            [0.095, -0.105],
            [0.105, 0],
            [0.095, 0.105],
            [0, 0.11],
          ],
          'steel',
          28,
        ),
      );
      m.plate(form(0.12, 0.12, 0.135), [-1.1, 1.1], [-0.75, 0.75], 0.022, 'oxide', {
        nu: 18,
        nv: 14,
      });
      m.bar(V(), V(0, -F.shin, 0), 0.085, 0.09, 'iron', 20);
      guard(m, 0.13, 0.165, -0.11, -F.shin * 0.98, 'cream', 1.7, 0.024);
      piston(m, V(0, -0.05, -0.11), V(0, -F.shin, -0.09), 0.022);
    });
    m.on(legs + 6 + i, () => {
      m.block([0.23, 0.1, 0.2], V(0, -0.02, -0.02), 'iron', 0.2);
      for (const x of [-0.075, 0, 0.075])
        m.block([0.066, 0.075, 0.16], V(x, -0.035, 0.14), x ? 'iron' : 'steel', 0.22);
      m.plate(form(0.15, 0.12, 0.17), [-1.5, 1.5], [0.05, 1.1], 0.018, 'cream');
    });
  });
  // On his left arm, a torn piece of the great dish; in his right hand, a girder with a
  // transformer on its end.
  m.on(LIMBS + 1, () => m.at(V(0.14, -0.3, 0.02), [0, PI / 2, 0], () => shard(m)));
  m.on(LIMBS + 5, () => m.at(V(0, -0.122, 0), [0, 0, 0], () => hammer(m)));
}

/** A torn wedge of the dish: a bowl's skin, its ribs behind, its edge ripped. */
function shard(m: Smith) {
  const bowl: Form = (a, e) => V(a * 0.52, e * 0.72, 0.12 - 0.17 * a * a - 0.13 * e * e);
  const tear = (u: number) =>
    0.07 * Math.sin(u * 9 + 1) + 0.05 * Math.sin(u * 23) + 0.03 * Math.sin(u * 47);
  // Five panels, each a little off its neighbour.
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 3; j++) {
      if (i === 2 && j === 2) continue;
      const a0 = -1 + (i * 2) / 3 + 0.012;
      const a1 = a0 + 2 / 3 - 0.024;
      const e0 = -1 + (j * 2) / 3 + 0.01;
      const e1 = e0 + 2 / 3 - 0.02;
      const lift = 0.004 * ((i * 7 + j * 3) % 4);
      m.plate(
        (a, e) => bowl(a * (1 - 0.18 * ease(0, 1, -e)), e).add(V(0, 0, lift)),
        (w) => [i === 0 ? a0 + tear(w + j * 2) : a0, i === 2 ? a1 + tear(w * 1.3 + j) : a1],
        (u) => [
          j === 0 ? e0 + tear(u + i * 2) : e0,
          j === 2 ? e1 + tear(u * 0.8 + i * 3) * 1.4 : e1,
        ],
        0.012,
        (i + j * 2) % 5 === 3 ? 'oxide' : 'cream',
        { nu: 18, nv: 18 },
      );
    }
  for (const a of [-0.66, 0, 0.66])
    m.tube(
      Array.from({ length: 7 }, (_, k) =>
        bowl(a * (1 - 0.18 * ease(0, 1, 1 - k / 3)), -0.95 + k * 0.31).add(V(0, 0, -0.03)),
      ),
      0.013,
      'iron',
      { seg: 20 },
    );
  for (const e of [-0.6, 0.05, 0.6])
    m.tube(
      Array.from({ length: 7 }, (_, k) => bowl(-0.9 + k * 0.3, e).add(V(0, 0, -0.045))),
      0.011,
      'iron',
      { seg: 20 },
    );
}

function hammer(m: Smith) {
  // The shaft is a latticed girder.
  const z0 = -0.42;
  const z1 = 0.98;
  for (const [x, y] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ])
    m.bar(V(x * 0.028, y * 0.028, z0), V(x * 0.028, y * 0.028, z1), 0.0095, 0.0095, 'iron', 8);
  for (let i = 0; i < 14; i++) {
    const z = z0 + i * 0.1;
    const s = i % 2 ? 1 : -1;
    m.bar(V(-0.028 * s, 0.028, z), V(0.028 * s, 0.028, z + 0.1), 0.005, 0.005, 'steel', 6);
    m.bar(V(0.028, -0.028 * s, z), V(0.028, 0.028 * s, z + 0.1), 0.005, 0.005, 'steel', 6);
    m.bar(V(-0.028, -0.028 * s, z), V(-0.028, 0.028 * s, z + 0.1), 0.005, 0.005, 'steel', 6);
  }
  m.bar(V(0, 0, -0.1), V(0, 0, 0.1), 0.045, 0.045, 'rubber', 16);
  m.at(V(0, 0, z1 + 0.02), [0, 0, 0], () => {
    m.block([0.25, 0.42, 0.24], V(0, 0, 0), 'cream', 0.08);
    m.block([0.265, 0.075, 0.255], V(0, 0.1, 0), 'oxide', 0.1);
    for (let i = 0; i < 6; i++)
      for (const s of [-1, 1])
        m.block([0.02, 0.3, 0.05], V(s * 0.14, -0.02, -0.095 + i * 0.038), 'iron', 0.2);
    m.block([0.29, 0.06, 0.28], V(0, -0.225, 0), 'iron', 0.2);
    m.block([0.29, 0.06, 0.28], V(0, 0.225, 0), 'iron', 0.2);
    for (const x of [-0.075, 0.075])
      m.at(V(x, 0.25, 0), [0, 0, 0], () => {
        m.insulators(4, 0.042, 0.04);
        m.ball(0.022, 'brass', V(0, 0.17, 0));
      });
    m.tube(
      [V(-0.075, 0.42, 0), V(-0.02, 0.45, 0.02), V(0.025, 0.41, -0.02), V(0.075, 0.42, 0)],
      0.006,
      'ember',
      { seg: 20, sides: 5, glow: 1.5 },
    );
  });
}

/* ── The operator ─────────────────────────────────────────── */

function operator(m: Smith, F: Frame) {
  const legs = LIMBS + 6;
  m.on(HEAD, () => {
    bellows(m, -0.08, 0.07, 0.04, 6);
    m.at(V(0, 0.19, 0.02), [0, 0, 0], () => {
      m.halo(V(0, 0, 0.17), 0.2);
      // A long blank mask, and one upright slit where a face would be.
      const f = form(0.092, 0.165, 0.115, (p, a, e) => {
        p.x *= 1 - 0.42 * ease(0.0, 0.165, -p.y);
        p.z += 0.03 * bump(a, 0.5) * bump(e + 0.1, 0.8);
      });
      const g =
        (k: number): Form =>
        (a, e) =>
          f(a, e).multiplyScalar(k);
      m.plate(g(0.86), [-PI, PI], [-1.5, 1.5], 0.004, 'iron');
      m.both((s) =>
        m.plate(
          g(1),
          (w) => (s > 0 ? [0.075 + 0.05 * w * w, 1.25] : [-1.25, -0.075 - 0.05 * w * w]),
          [-1.2, 1.0],
          0.016,
          'cream',
          {
            nu: 26,
            nv: 30,
            swell: (u, w) => 0.008 * bump(w - 0.25, 0.25) * bump(u * s + 0.3, 0.5),
          },
        ),
      );
      m.tube(
        Array.from({ length: 12 }, (_, i) => g(0.95)(0, -0.95 + i * 0.165)),
        0.0068,
        'red',
        { seg: 30 },
      );
      m.plate(g(0.99), [1.35, 2 * PI - 1.35], [-0.9, 1.3], 0.012, 'iron');
      m.both((s) => {
        m.facet(
          g(1.05),
          [
            [s * 0.35, 0.3],
            [s * 1.15, 0.42],
            [s * 1.2, 0.18],
            [s * 0.5, 0.12],
          ],
          0.008,
          'glass',
          0.1,
        );
        ear(m, s, 0.1, 0.02, -0.02, 0.038);
      });
      // Behind it, what is left of a small dish, worn like a saint's.
      m.at(V(0, 0.05, -0.12), [-0.08, 0, 0], () => {
        const R = 0.36;
        const gone = (i: number) => i === 3 || i === 4 || i === 11;
        for (let i = 0; i < 16; i++) {
          const a0 = (i / 16) * PI * 2 + 0.02;
          const a1 = a0 + (PI * 2) / 16 - 0.04;
          const dish: Form = (a, e) => {
            const r = 0.12 + ((R - 0.12) * (e + 1)) / 2;
            return V(Math.sin(a) * r, Math.cos(a) * r, 0.42 * r * r - 0.05);
          };
          m.tube(
            [
              dish(a0 - 0.02, -1),
              dish(a0 - 0.02, 0),
              dish(a0 - 0.02, 1.0 + 0.22 * (i % 2) + (gone(i) ? 0.2 : 0)),
            ],
            0.0055,
            i % 2 ? 'brass' : 'iron',
            { seg: 8, sides: 7 },
          );
          if (gone(i)) continue;
          m.plate(
            dish,
            [a0, a1],
            (u) => [-0.9, 0.9 + (i % 5 === 2 ? -0.5 + 0.12 * Math.sin(u * 14) : 0)],
            0.006,
            i % 7 === 6 ? 'oxide' : 'cream',
            { nu: 8, nv: 14 },
          );
        }
        m.at(V(0, 0, 0.42 * R * R - 0.05), [0, 0, 1.95], () =>
          m.ring(R * 0.955, 0.009, 'steel', 4.9),
        );
        m.at(V(0, 0, -0.045), [0, 0, 0], () => m.ring(0.125, 0.012, 'brass'));
        m.at(V(0, 0, -0.03), [0, 0, 2.05], () => m.ring(0.2, 0.0045, 'red', 4.6));
      });
    });
  });
  m.on(CHEST, () => {
    for (let i = 0; i < 6; i++)
      m.at(V(0, -0.12 + i * 0.045, 0), [0, 0, 0], () =>
        m.turned(
          [
            [0.055, -0.016],
            [0.082, 0],
            [0.055, 0.016],
          ],
          i % 2 ? 'iron' : 'rubber',
          24,
        ),
      );
    // Belly bands, wide at the ribs, narrow at the belt.
    for (let i = 0; i < 4; i++) {
      const band: Form = (a, e) => {
        const r = 0.142 - i * 0.012 + e * 0.012;
        const k = Math.max(0, 1 - Math.abs(a) / 1.2);
        return V(
          Math.sin(a) * r,
          0.13 - i * 0.062 + e * 0.03 - k * 0.035,
          Math.cos(a) * r * (0.72 + 0.16 * k),
        );
      };
      m.plate(band, [-1.9, 1.9], [-1, 1], 0.011, i % 2 ? 'iron' : 'cream', { nu: 34, nv: 8 });
    }
    m.at(V(0, 0.32, 0), [0, 0, 0], () => {
      const c = form(0.215, 0.22, 0.14, (p) => {
        p.x *= 1 - 0.55 * ease(0, 0.22, -p.y);
        p.z *= 1 + 0.1 * bump(p.y - 0.04, 0.1);
      });
      const g =
        (k: number): Form =>
        (a, e) =>
          c(a, e).multiplyScalar(k);
      m.plate(g(0.88), [-PI, PI], [-1.45, 1.4], 0.004, 'iron');
      // Tall narrow plates like organ pipes, closing on a round red light.
      m.both((s) => {
        for (let i = 0; i < 4; i++) {
          const a0 = 0.1 + i * 0.31;
          const r = (x: number): [number, number] =>
            (s > 0 ? [a0, a0 + 0.27] : [-a0 - 0.27, -a0]).map((q) => q * (1 - 0.1 * x)) as [
              number,
              number,
            ];
          m.plate(
            g(1 + 0.012 * (3 - i)),
            (w) => r(-w),
            [-1.0 + i * 0.14, 0.78 - 0.05 * i],
            0.016,
            i === 1 ? 'iron' : 'cream',
            { nu: 12, nv: 26 },
          );
        }
        m.plate(g(1), s > 0 ? [1.42, 2.9] : [-2.9, -1.42], [-0.8, 0.8], 0.014, 'cream');
      });
      m.at(V(0, 0.05, 0.155), [PI / 2, 0, 0], () => {
        m.turned(
          [
            [0.02, 0],
            [0.062, 0],
            [0.066, 0.014],
            [0.054, 0.022],
            [0.048, 0.01],
            [0, 0.006],
          ],
          'brass',
          32,
          0.5,
        );
        m.ball(0.036, 'red', V(0, 0.006, 0), V(1, 0.42, 1));
        m.halo(V(0, 0.05, 0), 0.36);
      });
    });
    // Shoulders of long shutters, swept up and back.
    m.both((s) => {
      m.at(V(s * 0.225, 0.45, 0), [0, 0, s * 0.1], () =>
        pauldron(m, s, 0.165, ['cream', 'iron', 'cream', 'iron'], 0.014, 2.1),
      );
      m.at(V(s * 0.27, 0.52, -0.05), [-0.5, 0, -s * 0.42], () => {
        m.insulators(5, 0.034, 0.036);
        m.bar(V(0, 0.18, 0), V(0, 0.4, -0.02), 0.007, 0.004, 'steel', 8);
        m.ball(0.009, 'red', V(0, 0.4, -0.02));
      });
    });
    m.at(V(0, 0.51, 0), [0, 0, 0], () =>
      m.turned(
        [
          [0.075, -0.02],
          [0.1, 0],
          [0.094, 0.02],
          [0.066, 0.026],
        ],
        'brass',
        32,
      ),
    );
  });
  m.on(HIPS, () => {
    m.at(V(0, 0.03, 0), [0, 0, 0], () =>
      m.turned(
        [
          [0.115, -0.035],
          [0.135, -0.02],
          [0.135, 0.02],
          [0.11, 0.035],
        ],
        'iron',
        36,
      ),
    );
    m.at(V(0, 0.03, 0.135), [PI / 2, 0, 0], () =>
      m.turned(
        [
          [0, 0.02],
          [0.03, 0.02],
          [0.045, 0.008],
          [0.045, 0],
        ],
        'brass',
        26,
      ),
    );
    // A long skirt cut from old awning, slit in front, with cables hanging over it.
    const n = 9;
    for (let i = 0; i < n; i++) {
      const a = 0.42 + (i / (n - 1)) * (2 * PI - 0.84);
      const w = 0.42;
      const long = 0.92 + 0.07 * Math.sin(i * 2.4);
      const skirt: Form = (q, e) => {
        const u = (1 - e) / 2;
        const r =
          0.125 +
          0.2 * Math.max(0, u) ** 1.25 +
          0.022 * u * Math.sin(q * 15 + i) +
          0.012 * Math.sin(q * 9 + u * 4) +
          0.05 * u * u * Math.max(0, -Math.cos(q));
        return V(Math.sin(q) * r, -u * long, Math.cos(q) * r * 0.92 - 0.16 * u * u);
      };
      m.plate(
        skirt,
        (e) => [a - w / 2 - 0.02 * e, a + w / 2 - 0.04 * (1 - e)],
        (u) => [-1 + 0.09 * Math.abs(Math.sin(u * 5 + i)) + 0.05 * Math.sin(u * 17), 1],
        0.007,
        'cloth',
        { nu: 16, nv: 22 },
      );
      if (i % 2 === 0)
        m.tube(
          [
            skirt(a + 0.2, 1).multiplyScalar(1.08),
            skirt(a + 0.24, 0.2).multiplyScalar(1.07),
            skirt(a + 0.14, -0.55).multiplyScalar(1.06),
            skirt(a + 0.2, -0.9),
          ],
          0.0085,
          i % 4 ? 'rubber' : 'brass',
          { seg: 26, sides: 7 },
        );
    }
    m.both((s) =>
      m.at(V(s * 0.085, 0.0, 0.125), [-0.12, s * 0.3, 0], () =>
        m.cut(
          [
            [-0.05, 0.0],
            [0.05, 0.0],
            [0.045, -0.3],
            [0, -0.42],
            [-0.045, -0.3],
          ],
          0.014,
          'cream',
        ),
      ),
    );
  });
  m.both((s) => {
    const i = s > 0 ? 0 : 1;
    const a = F.arms[i];
    arm(m, LIMBS + i * 3, a, s, 1.05, 'cream', 1.1);
    const l = legs + i * 3;
    m.on(l, () => {
      m.ball(0.055, 'steel');
      m.bar(V(), V(0, -F.thigh, 0), 0.042, 0.032, 'iron');
      guard(m, 0.075, 0.05, -0.08, -F.thigh * 0.9, 'cream');
    });
    m.on(l + 1, () => {
      m.ball(0.046, 'steel');
      m.facet(
        form(0.06, 0.09, 0.07),
        [
          [-0.8, 0.5],
          [0.8, 0.5],
          [0.4, -0.8],
          [-0.4, -0.8],
        ],
        0.014,
        'oxide',
      );
      m.bar(V(), V(0, -F.shin, 0), 0.034, 0.026, 'iron');
      guard(m, 0.056, 0.045, -0.09, -F.shin * 0.96, 'cream');
    });
    m.on(legs + 6 + i, () => {
      m.block([0.085, 0.05, 0.12], V(0, -0.025, 0.0), 'iron', 0.25);
      m.block([0.075, 0.04, 0.1], V(0, -0.032, 0.095), 'steel', 0.3);
      m.plate(form(0.055, 0.06, 0.11), [-1.5, 1.5], [0.05, 1.2], 0.011, 'cream');
    });
  });
  m.on(LIMBS + 5, () => m.at(V(0, -0.076, 0), [0, 0, 0], () => glaive(m)));
}

/** The tower's broken tip, and an edge of its last red light. */
function glaive(m: Smith) {
  m.bar(V(0, 0, -0.95), V(0, 0, 0.85), 0.017, 0.015, 'iron');
  m.bar(V(0, 0, -0.14), V(0, 0, 0.14), 0.0215, 0.0215, 'rubber');
  m.at(V(0, 0, -0.95), [0, 0, 0], () =>
    m.bar(V(0, 0, 0.04), V(0, 0, -0.13), 0.022, 0.003, 'steel'),
  );
  for (const z of [-0.6, 0.35, 0.62])
    m.at(V(0, 0, z), [0, 0, 0], () => m.ring(0.022, 0.007, 'brass'));
  m.at(V(0, 0, 0.68), [PI / 2, 0, 0], () => m.insulators(4, 0.044, 0.04));
  // A curved blade lying in y, z; the light runs along its outer edge.
  const edge = (u: number) =>
    V(0, -0.04 + 0.26 * Math.sin(u * 2.1) * (1 - 0.35 * u), 0.8 + 0.72 * u);
  const spine = (u: number) =>
    V(0, 0.02 + 0.2 * Math.sin(u * 2.3 - 0.35) * (1 - 0.3 * u) - 0.075 * (1 - u), 0.86 + 0.66 * u);
  const n = 18;
  const pts: [number, number][] = [];
  for (let i = 0; i <= n; i++) {
    const p = edge(i / n);
    pts.push([-p.z, p.y]);
  }
  for (let i = n - 1; i >= 0; i--) {
    const p = spine(i / n).add(V(0, -0.06, 0));
    pts.push([-p.z, p.y]);
  }
  m.at(V(), [0, PI / 2, 0], () => m.cut(pts, 0.016, 'steel'));
  m.tube(
    Array.from({ length: 14 }, (_, i) => edge(i / 13).add(V(0, 0.012, 0))),
    0.0095,
    'red',
    { seg: 40, glow: 1.2 },
  );
  m.at(V(0, -0.02, 0.84), [0, PI / 2, 0], () =>
    m.cut(
      [
        [0.05, 0.05],
        [-0.06, 0.05],
        [-0.1, -0.12],
        [0.02, -0.06],
      ],
      0.02,
      'iron',
    ),
  );
}

const BUILD: Record<TowerRobotKind, (m: Smith, F: Frame) => void> = {
  lookout,
  climber,
  furnace,
  operator,
};

/* ── Moving ───────────────────────────────────────────────── */

/** Where the middle joint goes: two bones from a, reaching for b, bent toward `pole`. */
function middle(a: THREE.Vector3, b: THREE.Vector3, l0: number, l1: number, pole: THREE.Vector3) {
  const way = b.clone().sub(a);
  const d = Math.min(way.length(), (l0 + l1) * 0.999);
  way.normalize();
  const x = (l0 * l0 - l1 * l1 + d * d) / (2 * d);
  const y = Math.sqrt(Math.max(0, l0 * l0 - x * x));
  const side = pole.clone().addScaledVector(way, -pole.dot(way)).normalize();
  return {
    knee: a.clone().addScaledVector(way, x).addScaledVector(side, y),
    end: a.clone().addScaledVector(way, d),
  };
}

/** Turns a bone so its -y runs along `down` and its +z looks toward `front`. */
function aim(o: THREE.Object3D, down: THREE.Vector3, front: THREE.Vector3) {
  const y = down.clone().normalize().negate();
  const z = front.clone().addScaledVector(y, -front.dot(y));
  if (z.lengthSq() < 1e-8) z.set(0, 1, 0).addScaledVector(y, -y.y);
  z.normalize();
  o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(y.clone().cross(z), y, z));
}

/** A body of its own: its bones' lengths, and what is forged onto them. */
export interface Body {
  frame: Frame;
  build: (m: Smith, F: Frame) => void;
  /** What it is covered in, when that is not the robots' old paint. */
  skin?: (env: THREE.Texture | null, heart: { value: number }) => THREE.Material;
}

/** A robot and its bones. Feet on y 0, facing +z; poses are in a man's size and scaled with it. */
export class TowerRobot {
  readonly group = new THREE.Group();
  readonly frame: Frame;
  /** 1 when it lives, 0 when its lights are out. */
  readonly heart = { value: 1 };
  readonly bones: THREE.Bone[] = [];
  private mesh: THREE.SkinnedMesh;
  private kin: Smith['kin'];
  /** The soft light round its eyes and its heart. */
  readonly halos: THREE.Object3D[] = [];

  constructor(
    readonly kind: TowerRobotKind | Body,
    env: THREE.Texture | null = null,
    fine = 1,
    /** Another of the same kind: they share one shape and one skin, and each has his own bones. */
    twin?: TowerRobot,
  ) {
    const { frame, build, skin }: Body =
      typeof kind === 'string' ? { frame: FRAMES[kind], build: BUILD[kind] } : kind;
    this.frame = frame;
    const n = LIMBS + this.frame.arms.length * 3 + 8;
    const smith = new Smith(fine, n);
    if (!twin) build(smith, this.frame);
    this.kin = twin?.kin ?? smith.kin;
    for (let i = 0; i < n; i++) this.bones.push(new THREE.Bone());
    for (const h of smith.halos) {
      const s = glowSprite(h.colour, h.size, 0.55);
      s.position.copy(h.at);
      this.bones[h.bone].add(s);
      this.halos.push(s);
    }
    for (const g of smith.glass) this.bones[g.bone].add(g.mesh);
    const kin = this.kin.map(({ bone, at }) => {
      const b = new THREE.Bone();
      b.position.copy(at);
      this.bones[bone].add(b);
      return b;
    });
    const all = [...this.bones, ...kin];
    const geo = twin?.mesh.geometry ?? smith.finish();
    this.mesh = new THREE.SkinnedMesh(
      geo,
      twin?.mesh.material ?? (skin ?? robotSkin)(env, this.heart),
    );
    this.mesh.add(...this.bones);
    this.mesh.bind(
      new THREE.Skeleton(
        all,
        all.map(() => new THREE.Matrix4()),
      ),
      new THREE.Matrix4(),
    );
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.group.add(this.mesh);
    this.group.scale.setScalar(this.frame.scale);
    this.pose(stand(this.frame));
  }

  get triangles(): number {
    return (this.mesh.geometry.index as THREE.BufferAttribute).count / 3;
  }

  pose(p: TowerPose) {
    const F = this.frame;
    const b = this.bones;
    const q = (t?: [number, number, number]) =>
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...(t ?? [0, 0, 0]), 'YXZ'));
    b[HIPS].position.copy(p.hips);
    b[HIPS].quaternion.copy(q(p.turn));
    b[CHEST].position.copy(V(0, F.waist, 0).applyQuaternion(b[HIPS].quaternion).add(p.hips));
    b[CHEST].quaternion.copy(q(p.turn)).multiply(q(p.chest));
    b[HEAD].position.copy(
      F.neck.clone().applyQuaternion(b[CHEST].quaternion).add(b[CHEST].position),
    );
    b[HEAD].quaternion.copy(b[CHEST].quaternion).multiply(q(p.head));
    F.arms.forEach((a, i) => {
      const r = p.hands[i];
      const from = a.at.clone().applyQuaternion(b[CHEST].quaternion).add(b[CHEST].position);
      const { knee, end } = middle(from, r.at, a.upper, a.fore, r.pole);
      const k = LIMBS + i * 3;
      const front = r.pole.clone().negate();
      b[k].position.copy(from);
      aim(b[k], knee.clone().sub(from), front);
      b[k + 1].position.copy(knee);
      aim(b[k + 1], end.clone().sub(knee), front);
      b[k + 2].position.copy(end);
      const z = (r.grip ?? end.clone().sub(knee)).clone().normalize();
      const y = end.clone().sub(knee).normalize();
      if (r.grip) {
        // What it holds keeps its line exactly; the wrist gives.
        const y0 = r.up ? r.up.clone() : y.negate();
        const up = y0.addScaledVector(z, -y0.dot(z)).normalize();
        b[k + 2].quaternion.setFromRotationMatrix(
          new THREE.Matrix4().makeBasis(up.clone().cross(z), up, z),
        );
      } else aim(b[k + 2], y, front);
    });
    const legs = LIMBS + F.arms.length * 3;
    p.feet.forEach((r, i) => {
      const s = i ? -1 : 1;
      const from = V(F.hip.x * s, F.hip.y, F.hip.z)
        .applyQuaternion(b[HIPS].quaternion)
        .add(p.hips);
      const heel = F.heel
        ? r.at
            .clone()
            .add(
              r.pole
                .clone()
                .setY(0)
                .normalize()
                .multiplyScalar(-F.heel * 0.62),
            )
            .add(V(0, F.heel * 0.78, 0))
        : r.at;
      const { knee, end } = middle(from, heel, F.thigh, F.shin, r.pole);
      const k = legs + i * 3;
      b[k].position.copy(from);
      aim(b[k], knee.clone().sub(from), r.pole);
      b[k + 1].position.copy(knee);
      aim(b[k + 1], end.clone().sub(knee), r.pole);
      b[k + 2].position.copy(end);
      if (F.heel) aim(b[k + 2], r.at.clone().sub(end), r.pole);
      const f = b[legs + 6 + i];
      f.position.copy(F.heel ? r.at : end);
      aim(f, V(0, -1, 0), r.grip ?? r.pole);
    });
  }

  dispose() {
    this.mesh.traverse((o) => {
      if (o !== this.mesh && o instanceof THREE.Mesh) {
        o.geometry.dispose();
        (o.material as THREE.Material).dispose();
      }
    });
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
  }
}

/** Standing at rest, its weight on one leg. */
export function stand(F: Frame): TowerPose {
  const leg = F.thigh + F.shin + F.heel * 0.7;
  const foot = 0.05;
  return {
    hips: V(0, leg * 0.96 + foot - F.hip.y, 0),
    hands: F.arms.map((a, i) => ({
      at: V((i % 2 ? -1 : 1) * (a.at.x ? Math.abs(a.at.x) + 0.14 : 0.2), leg * 0.98 + 0.05, 0.14),
      pole: V(i % 2 ? -0.5 : 0.5, 0, -1),
    })),
    feet: [1, -1].map((s) => ({
      at: V(s * (F.hip.x + 0.05), foot, s * 0.06),
      pole: V(s * 0.25, 0, 1),
    })),
  };
}
