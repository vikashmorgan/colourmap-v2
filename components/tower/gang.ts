/**
 * The Robot Mafia (docs/specs/drive-radio-tower.md): the gangsters of the desert, who took the radio
 * tower. Six bodies you can tell apart by their outline alone. The Hose: hood, round lamps, a thick
 * hose. The Boxer: his head is his chest. The Bell: a round window that floats. The Hat: thin, under
 * a wide aerial. The Valve: a glowing glass body. The Don: a mountain of iron, one gold chain.
 *
 * Asked 2026-12-26: "badass gangsters", "with hoods", "bosses sitting with gold chains", and
 * "arms and breasts are cool. Don't copy them exactly". The Don again the same evening:
 * "They need to be more simple … Use the robot things we have", no brow, and "Black glass but that
 * brown metal around good for his body".
 */

import * as THREE from 'three';
import { body, egg, rod } from '@/components/dali/solids';
import { box } from '@/components/pirates/paint';
import {
  arm,
  type Body,
  bellows,
  CHEST,
  type Frame,
  fist,
  guard,
  HEAD,
  HIPS,
  LIMBS,
  pauldron,
  piston,
  type Reach,
  rifle,
  type TowerPose,
  TowerRobot,
  whips,
} from './robots';
import { bump, type CoatName, ease, type Form, form, PI, type Smith, V } from './smith';

export type GangKind = 'hose' | 'boxer' | 'bell' | 'hat' | 'valve' | 'don' | 'boss';

const LEGS = LIMBS + 6;
const sides = [1, -1] as const;
const swell =
  (f: Form, k: number): Form =>
  (a, e) =>
    f(a, e).multiplyScalar(k);

/* ── Cloth ────────────────────────────────────────────────── */

/** A hood round a head `r` wide, its middle here: deep over the brow, falling back to a point. */
function hood(m: Smith, r: number, coat: CoatName, deep = 1) {
  const f: Form = (a, e) => {
    const front = Math.cos(a);
    const fold = 0.035 * Math.sin(a * 7 + e * 2.5) * (1 - 0.8 * ease(0.4, 1.4, e));
    const k = r * (1.2 + fold + 0.28 * ease(-0.1, -1.1, e));
    const p = V(
      Math.sin(a) * Math.cos(e) * k * 1.02,
      Math.sin(e) * r * 1.26,
      Math.cos(a) * Math.cos(e) * k * 1.12,
    );
    // Over the brow it hangs forward; behind, it is dragged down by its own weight.
    p.z += r * 0.42 * deep * ease(0.1, 0.9, front) * ease(-0.2, 0.7, e);
    p.y += r * 0.1 * ease(0.2, 1, front) * ease(0.4, 1.1, e);
    const back = ease(0.1, 1, -front) * ease(0.2, 1.1, e);
    p.z -= r * 0.5 * back;
    p.y += r * 0.16 * back;
    return p;
  };
  const open = (w: number) => 0.92 - 0.12 * ease(-0.3, 0.3, w) - 0.8 * ease(0.28, 0.6, w);
  m.plate(
    f,
    (w) => [open(w), 2 * PI - open(w)],
    (u) => [-1.12 + 0.1 * u * u, 1.55],
    0.014,
    coat,
    {
      nu: 84,
      nv: 48,
    },
  );
}

/** Cloth hung round a body from `y0` down to `y1`, open in front by `gap` to each side. */
function drape(
  m: Smith,
  [x0, z0]: [number, number],
  [x1, z1]: [number, number],
  [y0, y1]: [number, number],
  gap: number | ((u: number) => number),
  coat: CoatName,
  { folds = 9, depth = 0.05, torn = 0.03, thick = 0.012 } = {},
) {
  const open = typeof gap === 'function' ? gap : () => gap;
  const f: Form = (a, e) => {
    const u = (1 - e) / 2;
    const fold =
      1 +
      depth * u * (Math.sin(a * folds + 0.8 * Math.sin(a * 3)) + 0.5 * Math.sin(a * folds * 2.3));
    const x = (x0 + (x1 - x0) * u) * fold;
    const z = (z0 + (z1 - z0) * u) * fold;
    const hem = u * torn * (Math.sin(a * 13) + Math.sin(a * 5.3 + 1));
    return V(Math.sin(a) * x, y0 + (y1 - y0) * u + hem, Math.cos(a) * z);
  };
  m.plate(f, (w) => [open((1 - w) / 2), 2 * PI - open((1 - w) / 2)], [-1, 1], thick, coat, {
    nu: 96,
    nv: 26,
  });
}

/* ── Iron ─────────────────────────────────────────────────── */

/** A round lamp of an eye in a deep ring, looking along +z. */
function lens(m: Smith, r: number, lit: CoatName = 'lamp', bolts = 6) {
  m.at(V(), [PI / 2, 0, 0], () =>
    m.turned(
      [
        [r * 1.2, -r * 0.9],
        [r * 1.34, -r * 0.2],
        [r * 1.34, r * 0.18],
        [r * 1.18, r * 0.34],
        [r * 1.0, r * 0.3],
        [r * 0.95, r * 0.02],
      ],
      'steel',
      36,
      0.5,
    ),
  );
  m.ball(r * 0.97, lit, V(0, 0, 0), V(1, 1, 0.3), 0.9);
  for (let i = 0; i < bolts; i++) {
    const a = (i / bolts) * PI * 2 + 0.3;
    m.ball(r * 0.09, 'brass', V(Math.cos(a) * r * 1.2, Math.sin(a) * r * 1.2, r * 0.3));
  }
}

/** A small round gauge or valve, looking along +z. */
function dial(m: Smith, r: number, coat: CoatName, lit?: CoatName) {
  m.at(V(), [PI / 2, 0, 0], () =>
    m.turned(
      [
        [r, -r],
        [r * 1.08, 0],
        [r, r * 0.35],
        [r * 0.78, r * 0.4],
        [r * 0.72, r * 0.22],
        [0, r * 0.2],
      ],
      coat,
      24,
      0.5,
    ),
  );
  if (lit) m.ball(r * 0.5, lit, V(0, 0, r * 0.22), V(1, 1, 0.3));
  else m.bar(V(-r * 0.5, 0, r * 0.42), V(r * 0.5, 0, r * 0.42), r * 0.1, r * 0.1, 'iron', 6);
}

/** A forearm like a drum: the shells they are proud of. */
function gauntlet(
  m: Smith,
  bone: number,
  a: Frame['arms'][number],
  side: number,
  k: number,
  coats: [CoatName, CoatName],
) {
  m.on(bone, () => {
    m.ball(0.062 * k, 'steel');
    m.bar(V(), V(0, -a.upper, 0), 0.036 * k, 0.03 * k, 'iron');
    piston(m, V(0, -0.05, 0.05 * k), V(0, -a.upper * 0.9, 0.045 * k), 0.013 * k);
    piston(m, V(0, -0.05, -0.05 * k), V(0, -a.upper * 0.9, -0.045 * k), 0.013 * k);
    m.at(V(0, -a.upper * 0.16, 0), [0, side * 1.2, 0], () =>
      guard(m, 0.085 * k, 0.06 * k, 0, -a.upper * 0.55, coats[1], 1.25, 0.014),
    );
  });
  m.on(bone + 1, () => {
    m.at(V(), [0, 0, PI / 2], () =>
      m.turned(
        [
          [0, -0.06 * k],
          [0.044 * k, -0.056 * k],
          [0.052 * k, 0],
          [0.044 * k, 0.056 * k],
          [0, 0.06 * k],
        ],
        'steel',
        24,
      ),
    );
    m.bar(V(), V(0, -a.fore, 0), 0.034 * k, 0.034 * k, 'iron');
    const f: Form = (t, e) => {
      const u = (1 - e) / 2;
      const r = k * (0.058 + 0.036 * ease(0, 0.55, u) - 0.014 * ease(0.7, 1, u));
      return V(
        Math.sin(t) * r,
        -a.fore * (0.14 + 0.78 * u),
        Math.cos(t) * r * (1 + 0.12 * Math.max(0, Math.cos(t))),
      );
    };
    // Two halves, bolted, with a gap where the works show.
    m.plate(f, [-1.38, 1.38], [-1, 1], 0.016, coats[0], { nu: 26, nv: 22 });
    m.plate(f, [1.62, 2 * PI - 1.62], [-0.9, 0.92], 0.016, coats[1], { nu: 26, nv: 22 });
    for (const y of [0.24, 0.84])
      m.at(V(0, -a.fore * y, 0), [PI / 2, 0, 0], () => m.ring(0.082 * k, 0.007 * k, 'steel'));
    for (const y of [0.36, 0.5, 0.64])
      sides.forEach((s) => {
        m.ball(0.008 * k, 'brass', V(s * 0.096 * k, -a.fore * y, 0));
      });
  });
}

/** A straight leg on a flat boot. */
function leg(m: Smith, i: number, F: Frame, k: number, coats: [CoatName, CoatName]) {
  const s = sides[i];
  const bone = LEGS + i * 3;
  const joint = (r: number) =>
    m.at(V(), [0, 0, PI / 2], () =>
      m.turned(
        [
          [0, -r],
          [r * 0.95, -r * 0.92],
          [r * 1.08, 0],
          [r * 0.95, r * 0.92],
          [0, r],
        ],
        'steel',
        24,
      ),
    );
  m.on(bone, () => {
    joint(0.058 * k);
    m.bar(V(), V(0, -F.thigh, 0), 0.042 * k, 0.034 * k, 'iron');
    guard(m, 0.088 * k, 0.062 * k, -0.04, -F.thigh * 0.84, coats[0], 1.5, 0.016);
    piston(m, V(0, -0.06, -0.06 * k), V(0, -F.thigh * 0.92, -0.05 * k), 0.015 * k);
    m.tube(
      [
        V(s * 0.05 * k, -0.02, -0.03),
        V(s * 0.09 * k, -F.thigh * 0.5, -0.04),
        V(s * 0.04 * k, -F.thigh, -0.03),
      ],
      0.009 * k,
      'rubber',
      { seg: 14, sides: 7 },
    );
  });
  m.on(bone + 1, () => {
    joint(0.05 * k);
    m.plate(form(0.066 * k, 0.075 * k, 0.074 * k), [-1.1, 1.1], [-0.9, 0.9], 0.014, coats[1], {
      nu: 16,
      nv: 14,
    });
    m.bar(V(), V(0, -F.shin, 0), 0.034 * k, 0.028 * k, 'iron');
    guard(m, 0.066 * k, 0.056 * k, -0.08, -F.shin * 0.94, coats[0], 1.7, 0.015);
    piston(m, V(0, -0.05, -0.05 * k), V(0, -F.shin * 0.9, -0.05 * k), 0.012 * k);
  });
  m.on(LEGS + 6 + i, () => {
    m.ball(0.045 * k, 'steel');
    m.block([0.1 * k, 0.045, 0.19 * k], V(0, -0.028, 0.045 * k), 'iron', 0.25);
    m.plate(form(0.062 * k, 0.07 * k, 0.12 * k), [-1.5, 1.5], [0, 1.1], 0.014, coats[1], {
      nu: 18,
      nv: 10,
    });
    m.block([0.085 * k, 0.05, 0.06 * k], V(0, -0.025, -0.07 * k), 'iron', 0.25);
  });
}

/** The gang's own gun: short, with a round drum under it. Along z, held at the grip. */
function drumGun(m: Smith, coat: CoatName = 'iron') {
  m.block([0.05, 0.075, 0.3], V(0, 0.055, 0.06), coat, 0.2);
  m.block([0.03, 0.1, 0.035], V(0, -0.02, 0), 'rubber', 0.3);
  m.tube([V(0, 0.05, -0.08), V(0, 0.03, -0.2), V(0, -0.02, -0.33)], 0.017, 'wrap', { seg: 10 });
  m.block([0.035, 0.12, 0.03], V(0, -0.03, -0.34), 'iron', 0.3);
  // The drum was a coil of the tower's.
  m.at(V(0, -0.045, 0.14), [0, PI / 2, 0], () =>
    dialDrum(m, 0.085, coat === 'gold' ? 'gold' : 'oxide'),
  );
  m.bar(V(0, 0.06, 0.2), V(0, 0.06, 0.58), 0.016, 0.014, coat === 'gold' ? coat : 'steel');
  for (let i = 0; i < 8; i++)
    m.at(V(0, 0.06, 0.26 + i * 0.03), [0, 0, 0], () =>
      m.ring(0.024, 0.006, i % 2 ? 'brass' : 'iron'),
    );
  m.bar(V(0, 0.06, 0.55), V(0, 0.06, 0.62), 0.026, 0.022, 'iron');
  m.ball(0.011, 'red', V(0, 0.06, 0.62));
  m.at(V(0, 0.0, 0.3), [0, 0, 0], () =>
    m.bar(V(0, 0.03, 0), V(0, -0.07, 0.01), 0.014, 0.017, 'rubber'),
  );
}
function dialDrum(m: Smith, r: number, coat: CoatName) {
  m.at(V(), [PI / 2, 0, 0], () =>
    m.turned(
      [
        [0, -r * 0.42],
        [r * 0.9, -r * 0.42],
        [r, -r * 0.3],
        [r, r * 0.3],
        [r * 0.9, r * 0.42],
        [r * 0.5, r * 0.42],
        [r * 0.45, r * 0.34],
        [0, r * 0.34],
      ],
      coat,
      36,
      0.55,
    ),
  );
  m.at(V(0, 0, r * 0.4), [0, 0, 0], () => m.ring(r * 0.7, r * 0.06, 'brass'));
}

/* ── The Hose: hood, round lamps, and the air he does not need ── */

const HOSE: Frame = {
  scale: 1.95,
  waist: 0.15,
  neck: V(0, 0.53, 0.05),
  arms: sides.map((s) => ({ at: V(s * 0.27, 0.42, 0), upper: 0.32, fore: 0.34 })),
  hip: V(0.12, -0.04, 0),
  thigh: 0.45,
  shin: 0.46,
  heel: 0,
};

/** The mask: a ship's bell for a skull, two lamps not quite a pair, and the snout. */
function gasMask(m: Smith, r: number, lit: CoatName) {
  const skull = form(r, r * 1.16, r * 1.1, (p) => {
    p.x *= 1 - 0.26 * ease(0, r, -p.y);
  });
  const f = (k: number) => swell(skull, k);
  m.plate(f(0.92), [-PI, PI], [-1.5, 1.5], 0.004, 'iron');
  m.plate(f(1), [-PI, PI], [0.3, 1.5], 0.014, 'cream', { nu: 48 });
  // The seam over the crown, riveted.
  const seam = Array.from({ length: 12 }, (_, i) => f(1.05)(0, 0.35 + (i / 11) * 2.3));
  m.tube(seam, r * 0.055, 'steel', { seg: 40, sides: 8 });
  for (let i = 0; i < 7; i++)
    sides.forEach((s) => {
      m.ball(r * 0.045, 'brass', f(1.07)(s * 0.36, 0.5 + i * 0.13));
    });
  m.plate(f(1.08), [-1.5, 1.5], [0.3, 0.46], 0.016, 'iron', { nu: 36 });
  m.plate(f(1), [-1.5, 1.5], [-1.0, 0.3], 0.014, 'iron', { nu: 36 });
  m.both((s) => {
    m.at(f(1.0)(s * 0.45, 0.06), [0, s * 0.34, 0], () => lens(m, r * (s > 0 ? 0.36 : 0.3), lit));
    // Cheeks: little filters like fists.
    m.at(f(1.0)(s * 1.0, -0.55), [0.3, s * 0.95, 0], () => {
      dial(m, r * 0.24, 'steel');
      m.at(V(0, 0, r * 0.12), [0, 0, 0], () => m.ring(r * 0.15, r * 0.03, 'brass'));
    });
  });
  // The snout, and three taps on it.
  m.at(V(0, -r * 0.62, r * 0.98), [0.62, 0, 0], () => {
    m.at(V(), [PI / 2, 0, 0], () =>
      m.turned(
        [
          [r * 0.52, -r * 0.4],
          [r * 0.5, 0],
          [r * 0.42, r * 0.1],
          [r * 0.44, r * 0.16],
          [r * 0.44, r * 0.5],
          [r * 0.36, r * 0.58],
          [r * 0.2, r * 0.6],
          [0, r * 0.6],
        ],
        'oxide',
        36,
        0.5,
      ),
    );
    m.at(V(0, 0, r * 0.3), [0, 0, 0], () => m.ring(r * 0.45, r * 0.035, 'steel'));
    m.at(V(0, r * 0.17, r * 0.6), [0, 0, 0], () => dial(m, r * 0.11, 'brass'));
    m.both((s) =>
      m.at(V(s * r * 0.17, -r * 0.1, r * 0.6), [0, 0, 0], () => dial(m, r * 0.11, 'steel', 'red')),
    );
  });
}

function hose(m: Smith, F: Frame) {
  m.on(HEAD, () => {
    bellows(m, -0.08, 0.05, 0.06);
    m.at(V(0, 0.17, 0.03), [0, 0, 0], () => {
      gasMask(m, 0.125, 'lamp');
      m.halo(V(0.05, 0.01, 0.17), 0.24, '#ffa040');
      m.halo(V(-0.05, 0.01, 0.17), 0.2, '#ffa040');
      hood(m, 0.15, 'hood');
      m.hose(
        [
          V(0.0, -0.13, 0.19),
          V(-0.05, -0.23, 0.235),
          V(-0.18, -0.27, 0.2),
          V(-0.3, -0.13, 0.08),
          V(-0.31, 0.0, -0.1),
          V(-0.2, -0.12, -0.27),
          V(-0.1, -0.24, -0.3),
        ],
        0.043,
        'rubber',
        30,
      );
    });
  });
  m.on(CHEST, () => {
    breast(m, 0.24, 0.22, 0.155, 0.32);
    belly(m, 0.075);
    // The tank on his back.
    m.at(V(0, 0.14, -0.23), [0, 0, 0], () => {
      m.turned(tank(0.095, 0.34), 'oxide', 32, 0.5);
      for (const y of [0.07, 0.27])
        m.at(V(0, y, 0), [PI / 2, 0, 0], () => m.ring(0.1, 0.01, 'steel'));
      m.at(V(0, 0.36, 0), [0, 0, 0], () => m.bar(V(), V(0, 0.05, 0), 0.03, 0.02, 'brass'));
    });
    // A short mantle, thrown open.
    m.at(V(0, 0.44, -0.01), [0, 0, 0], () =>
      drape(m, [0.16, 0.13], [0.42, 0.27], [0.1, -0.2], (u) => 0.62 + 0.35 * u, 'hood', {
        folds: 8,
        depth: 0.045,
      }),
    );
  });
  m.on(HIPS, () => {
    belt(m, 0.15);
    m.at(V(0, 0.04, 0), [0, 0, 0], () =>
      drape(m, [0.17, 0.13], [0.33, 0.32], [0.02, -0.66], (u) => 1.0 + 0.15 * u, 'coat', {
        folds: 7,
        depth: 0.1,
      }),
    );
  });
  sides.forEach((s, i) => {
    gauntlet(m, LIMBS + i * 3, F.arms[i], s, 1, ['cream', 'iron']);
    m.on(LIMBS + i * 3 + 2, () => fist(m, s, 1.25));
    leg(m, i, F, 1, ['iron', 'cream']);
  });
  m.on(LIMBS + 5, () => m.at(V(0, -0.09, 0), [0, 0, 0], () => drumGun(m), V(1.25, 1.25, 1.25)));
}

const tank = (r: number, h: number): [number, number][] => [
  [0.001, -0.01],
  [r * 0.7, 0],
  [r, r * 0.45],
  [r, h - r * 0.45],
  [r * 0.7, h],
  [0.001, h + 0.01],
];

/** A bare breastplate, `y` up the chest: two great plates, ribs under them, a red light between. */
function breast(m: Smith, rx: number, ry: number, rz: number, y: number, coat: CoatName = 'cream') {
  m.at(V(0, y, 0), [0, 0, 0], () => {
    const c = form(rx, ry, rz, (p, a) => {
      p.x *= 1 - 0.42 * ease(0, ry, -p.y);
      // Two strong halves, and the valley between them.
      const side = Math.min(1, Math.abs(a) / 0.75);
      p.z +=
        Math.max(0, Math.cos(a)) *
        rz *
        0.24 *
        bump(p.y - ry * 0.18, ry * 0.42) *
        Math.sin(side * PI * 0.5);
    });
    const f = (k: number) => swell(c, k);
    m.plate(f(0.9), [-PI, PI], [-1.4, 1.4], 0.004, 'iron');
    m.both((s) => {
      m.plate(
        f(1),
        (w) => {
          const [a, b] = [0.09 + 0.12 * ease(-0.2, -1, w), 1.32];
          return s > 0 ? [a, b] : [-b, -a];
        },
        (u) => [-0.2 - 0.14 * (1 - u * u), 0.92],
        0.02,
        coat,
        { nu: 30, nv: 24 },
      );
      m.plate(f(1), s > 0 ? [1.42, 2.95] : [-2.95, -1.42], [-0.75, 0.85], 0.016, coat, { nu: 26 });
      for (let i = 0; i < 3; i++) {
        const e = -0.5 - i * 0.23;
        m.plate(
          f(0.99),
          s > 0 ? [0.14, 1.25] : [-1.25, -0.14],
          [e - 0.08, e + 0.08],
          0.016,
          i % 2 ? 'steel' : 'iron',
          { nu: 20, nv: 6 },
        );
      }
      for (const [a, e] of [
        [0.3, 0.75],
        [1.12, 0.66],
        [1.15, -0.02],
      ])
        m.ball(0.009, 'brass', f(1.08)(s * a, e));
    });
    m.at(f(1.0)(0, 0.1), [0, 0, 0], () => {
      m.at(V(0, 0, 0.004), [0, 0, 0], () => dial(m, rz * 0.2, 'steel', 'red'));
      m.halo(V(0, 0, 0.05), 0.2);
    });
  });
}

function belly(m: Smith, r: number) {
  for (let i = 0; i < 5; i++)
    m.at(V(0, -0.07 + i * 0.045, 0), [0, 0, 0], () =>
      m.turned(
        [
          [r * 0.86, -0.014],
          [r * 1.06, 0],
          [r * 0.86, 0.014],
        ],
        i % 2 ? 'steel' : 'rubber',
        26,
      ),
    );
  m.both((s) => piston(m, V(s * r * 1.35, -0.08, 0.03), V(s * r * 1.6, 0.16, 0.05), 0.015));
}

function belt(m: Smith, r: number) {
  m.block([r * 1.3, 0.1, r * 0.95], V(0, -0.01, 0), 'iron', 0.25);
  m.at(V(0, 0.02, 0), [0, 0, 0], () =>
    m.turned(
      [
        [r * 0.7, -0.035],
        [r * 0.92, -0.028],
        [r * 0.95, 0.02],
        [r * 0.7, 0.03],
      ],
      'oxide',
      32,
      0.6,
    ),
  );
  m.at(V(0, 0, r * 0.94), [0, 0, 0], () => dial(m, 0.038, 'brass'));
  m.facet(
    form(r * 0.8, 0.15, r * 0.7),
    [
      [-0.5, -0.1],
      [0.5, -0.1],
      [0.3, -1.1],
      [-0.3, -1.1],
    ],
    0.014,
    'iron',
  );
}

/* ── The Boxer: no head but his chest ─────────────────────── */

const BOXER: Frame = {
  scale: 2.25,
  waist: 0.14,
  neck: V(0, 0.36, 0.06),
  arms: sides.map((s) => ({ at: V(s * 0.4, 0.44, 0), upper: 0.36, fore: 0.46 })),
  hip: V(0.17, -0.03, 0),
  thigh: 0.34,
  shin: 0.34,
  heel: 0,
};

function boxer(m: Smith, F: Frame) {
  const c = form(0.33, 0.34, 0.25, (p) => {
    p.x *= 1 - 0.42 * ease(0, 0.34, -p.y);
    p.z *= 1 - 0.25 * ease(0.05, 0.34, -p.y);
    p.y -= 0.06 * ease(0.15, 0.34, p.y);
  });
  const f = (k: number) => swell(c, k);
  m.on(CHEST, () => {
    m.at(V(0, 0.34, 0), [0, 0, 0], () => {
      m.plate(f(0.86), [-PI, PI], [-1.5, 1.5], 0.004, 'iron', { nu: 40 });
      // A boiler's front: the brow, the slot he looks out of, and the jaw.
      m.plate(f(1), [-1.2, 1.2], (u) => [0.36 + 0.06 * u * u, 1.35], 0.026, 'cream', {
        nu: 44,
        nv: 24,
      });
      m.plate(f(1), [-1.2, 1.2], (u) => [-0.72, 0.1 + 0.05 * u * u], 0.026, 'cream', {
        nu: 44,
        nv: 24,
      });
      m.plate(f(0.98), [1.28, 2 * PI - 1.28], [-0.8, 1.2], 0.02, 'iron', { nu: 60, nv: 24 });
      m.plate(f(1.05), [-1.12, 1.12], [0.3, 0.42], 0.022, 'iron', { nu: 40, nv: 8 });
      m.plate(f(1.0), [-0.9, 0.9], [-1.15, -0.78], 0.018, 'oxide', { nu: 30, nv: 10 });
      // A stripe down one side of him, and the bolts of the boiler.
      m.plate(f(1.055), [0.62, 0.86], [-0.66, 0.04], 0.006, 'oxide', { nu: 8, nv: 18 });
      for (let i = 0; i < 9; i++) {
        const a = -1.08 + i * 0.27;
        m.ball(0.013, 'steel', f(1.09)(a, -0.6));
        m.ball(0.013, 'steel', f(1.09)(a, 0.95 - 0.1 * Math.abs(a)));
      }
      // The grille he breathes through.
      for (let i = -3; i <= 3; i++) {
        const [a, b] = [f(1.075)(i * 0.09, -0.2), f(1.075)(i * 0.09, -0.46)];
        m.bar(a, b, 0.008, 0.008, 'iron', 8);
      }
      // Two pipes over the shoulder, one bent.
      m.tube([V(-0.13, 0.2, -0.16), V(-0.15, 0.36, -0.18), V(-0.14, 0.46, -0.2)], 0.036, 'steel', {
        seg: 14,
        sides: 14,
      });
      m.tube([V(-0.03, 0.2, -0.18), V(-0.02, 0.34, -0.2), V(0.04, 0.42, -0.26)], 0.03, 'iron', {
        seg: 14,
        sides: 14,
      });
    });
    // The champion's chain, and what he won.
    const loop = Array.from({ length: 15 }, (_, i) => {
      const a = -2.3 + (i / 14) * 4.6;
      return f(1.13)(a, -0.22 + 1.12 * ease(0, 1.5, Math.abs(a))).add(V(0, 0.34, 0));
    });
    m.chain(loop, 0.022, 'gold');
    m.at(V(0, 0.2, 0.3), [0.16, 0, 0], () => {
      dial(m, 0.056, 'gold');
    });
    belly(m, 0.1);
    m.both((s) =>
      m.at(V(s * 0.4, 0.47, 0), [0, 0, -s * 0.1], () =>
        pauldron(m, s, 0.16, ['cream', 'iron'], 0.018, 0.4),
      ),
    );
  });
  m.on(HEAD, () => {
    // His eyes run on a rail behind the slot.
    m.both((s) => {
      m.ball(s > 0 ? 0.034 : 0.027, 'red', V(s * 0.085, 0.06, 0.158), V(1, 1, 0.5));
      m.halo(V(s * 0.085, 0.06, 0.24), 0.22);
    });
    m.block([0.34, 0.02, 0.03], V(0, 0.03, 0.14), 'steel');
  });
  m.on(HIPS, () => {
    belt(m, 0.19);
    // His trunks: two flaps of old cloth.
    m.at(V(0, 0.0, 0), [0, 0, 0], () =>
      drape(m, [0.19, 0.16], [0.27, 0.24], [0.03, -0.26], 0.35, 'hood', { folds: 10, depth: 0.06 }),
    );
  });
  sides.forEach((s, i) => {
    gauntlet(m, LIMBS + i * 3, F.arms[i], s, 1.62, ['cream', 'iron']);
    m.on(LIMBS + i * 3 + 2, () => {
      mitt(m, s);
    });
    leg(m, i, F, 1.25, ['iron', 'cream']);
  });
}

/** A fist like an anvil, wrapped for the ring; its knuckles look along -y. */
function mitt(m: Smith, side: number) {
  m.ball(0.075, 'steel');
  const f = form(0.105, 0.14, 0.125, (p) => {
    p.y -= 0.15;
    p.x *= 1 - 0.18 * ease(-0.12, -0.02, p.y);
  });
  m.at(V(), [0, 0, 0], () => {
    const c = form(0.105, 0.14, 0.125);
    m.at(V(0, -0.15, 0), [0, 0, 0], () => {
      m.plate(c, [-PI, PI], [-1.5, 1.5], 0.006, 'iron', { nu: 40, nv: 24 });
      // Four knuckles in iron the ring has polished.
      for (let i = 0; i < 4; i++) {
        const z = 0.078 - i * 0.052;
        m.ball(
          0.034,
          'steel',
          V(side * 0.03, -0.118 + Math.abs(i - 1.5) * 0.012, z),
          V(1.25, 0.8, 0.8),
        );
        m.bar(V(-side * 0.02, -0.13, z), V(-side * 0.088, -0.075, z), 0.026, 0.022, 'iron', 12);
        m.ball(0.024, 'iron', V(-side * 0.09, -0.07, z));
      }
      m.tube(
        [V(-side * 0.02, 0.06, 0.12), V(-side * 0.07, -0.01, 0.13), V(-side * 0.115, -0.06, 0.08)],
        0.027,
        'iron',
        { seg: 14, sides: 12 },
      );
    });
  });
  // Old cloth, wound from the wrist to the knuckles, each turn a little askew.
  for (let j = 0; j < 8; j++) {
    const e = 0.95 - j * 0.2;
    const pts = Array.from({ length: 16 }, (_, i) => {
      const a = (i / 16) * PI * 2;
      return f(a, e + 0.1 * Math.sin(a + j * 2.1)).multiply(V(1.06, 1, 1.06));
    });
    m.tube(pts, 0.0165, 'wrap', { seg: 60, sides: 8, closed: true });
  }
  m.tube(
    [V(side * 0.09, -0.06, -0.07), V(side * 0.13, -0.13, -0.14), V(side * 0.11, -0.26, -0.13)],
    0.011,
    'wrap',
    { seg: 14 },
  );
}

/* ── The Bell: a round window, two arms and nothing under it ── */

const BELL: Frame = {
  scale: 1.95,
  waist: 0.07,
  neck: V(0, 0.28, 0.06),
  arms: sides.map((s) => ({ at: V(s * 0.25, 0.2, 0), upper: 0.34, fore: 0.4 })),
  hip: V(0.1, 0, 0),
  thigh: 0.4,
  shin: 0.4,
  heel: 0,
};

function bell(m: Smith, F: Frame) {
  m.on(HEAD, () => {
    m.at(V(0, 0.2, 0), [0, 0, 0], () => {
      const c = form(0.25, 0.27, 0.25, (p) => {
        p.x *= 1 - 0.2 * ease(0.02, 0.27, -p.y);
      });
      const f = (k: number) => swell(c, k);
      m.plate(f(0.95), [-PI, PI], [-1.5, 1.5], 0.004, 'iron', { nu: 40 });
      m.plate(f(1), [0.86, 2 * PI - 0.86], [-1.2, 1.5], 0.02, 'cream', { nu: 70, nv: 34 });
      m.plate(f(1), [-0.86, 0.86], [0.78, 1.5], 0.02, 'cream', { nu: 24, nv: 14 });
      m.plate(f(1), [-0.86, 0.86], [-1.3, -0.72], 0.02, 'oxide', { nu: 24, nv: 14 });
      // The window: a ship's porthole, and one small light a long way in.
      m.at(V(0, 0.01, 0.165), [-0.04, 0, 0], () => {
        m.at(V(), [PI / 2, 0, 0], () =>
          m.turned(
            [
              [0.2, -0.07],
              [0.222, 0.02],
              [0.222, 0.06],
              [0.2, 0.084],
              [0.176, 0.08],
              [0.168, 0.04],
            ],
            'steel',
            56,
            0.5,
          ),
        );
        m.ball(0.172, 'glass', V(0, 0, 0.032), V(1, 1, 0.38));
        m.at(V(0.03, 0.02, 0.098), [0, 0, 0], () => {
          m.ring(0.05, 0.007, 'red');
          m.ball(0.017, 'red', V(0, 0, 0), V(1, 1, 0.4));
        });
        m.halo(V(0.03, 0.02, 0.14), 0.36);
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * PI * 2;
          m.at(V(Math.cos(a) * 0.211, Math.sin(a) * 0.211, 0.07), [0, 0, a], () =>
            m.block([0.026, 0.018, 0.026], V(), i % 5 ? 'brass' : 'iron', 0.25),
          );
        }
      });
      // A lifting eye on top, a grille, and two rods bent by the wind.
      m.at(V(0, 0.285, -0.02), [0, 0.5, 0], () => m.ring(0.04, 0.011, 'steel'));
      whips(m, V(0.13, 0.2, -0.12), [
        [0.05, 0.27, -0.1],
        [0.08, 0.16, -0.12],
      ]);
      m.both((s) =>
        m.at(V(s * 0.235, -0.02, -0.02), [0, (s * PI) / 2, 0], () => {
          dial(m, 0.066, 'iron');
          m.at(V(0, 0, 0.03), [0, 0, 0], () => m.ring(0.04, 0.007, 'red'));
        }),
      );
    });
  });
  m.on(CHEST, () => {
    m.at(V(0, 0.18, 0), [0, 0, 0], () => {
      const c = form(0.2, 0.13, 0.14);
      m.plate(swell(c, 0.9), [-PI, PI], [-1.4, 1.4], 0.004, 'iron');
      m.both((s) => m.plate(c, s > 0 ? [0.12, 2.8] : [-2.8, -0.12], [-0.7, 0.8], 0.018, 'cream'));
      m.tube([c(0, 0.6), swell(c, 1.02)(0, 0), c(0, -0.6)], 0.008, 'red', { seg: 14 });
    });
    m.both((s) =>
      m.at(V(s * 0.27, 0.23, 0), [0, 0, -s * 0.15], () =>
        pauldron(m, s, 0.115, ['oxide', 'cream'], 0.014, 1),
      ),
    );
    m.turned(
      [
        [0.13, 0.1],
        [0.15, 0.06],
        [0.12, 0.0],
        [0.075, -0.05],
        [0.06, -0.06],
      ],
      'iron',
      36,
      0.4,
    );
    // A rag knotted round where his neck would be.
    m.at(V(0, 0.27, 0.02), [0, 0, 0], () =>
      drape(m, [0.16, 0.14], [0.23, 0.2], [0.05, -0.1], (u) => 0.1 + 0.3 * u, 'hood', {
        folds: 9,
        depth: 0.07,
      }),
    );
  });
  m.on(HIPS, () => {
    // His spine goes on without him: clay and cable, down to a point, and heat under it.
    m.at(V(0, 0.2, 0), [PI, 0, 0], () => m.insulators(5, 0.072, 0.066));
    m.at(V(0, -0.13, 0), [PI, 0, 0], () => m.insulators(4, 0.05, 0.05));
    m.at(V(0, -0.33, 0), [PI, 0, 0], () => {
      m.turned(
        [
          [0.03, 0],
          [0.045, 0.02],
          [0.03, 0.09],
          [0.004, 0.17],
        ],
        'steel',
        20,
        0.6,
      );
    });
    m.halo(V(0, -0.5, 0), 0.5, '#ff6a20');
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * PI * 2 + 0.4;
      const l = 0.32 + 0.13 * ((i * 7) % 3);
      m.tube(
        [
          V(Math.sin(a) * 0.07, 0.12, Math.cos(a) * 0.07),
          V(Math.sin(a) * 0.12, -0.08, Math.cos(a) * 0.12),
          V(Math.sin(a + 0.4) * 0.07, -l * 0.8, Math.cos(a + 0.4) * 0.09),
          V(Math.sin(a + 0.9) * 0.1, -l * 1.25, Math.cos(a + 0.9) * 0.1 - 0.05),
        ],
        i % 2 ? 0.012 : 0.008,
        i % 3 ? 'rubber' : 'brass',
        { seg: 26, sides: 7 },
      );
    }
    // Four little jets hold him up.
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * PI * 2 + PI / 4;
      m.at(V(Math.sin(a) * 0.13, 0.1, Math.cos(a) * 0.13), [0, 0, 0], () => {
        m.turned(
          [
            [0.02, 0.06],
            [0.034, 0.03],
            [0.045, -0.06],
            [0.036, -0.06],
            [0.02, 0],
          ],
          'iron',
          18,
        );
        m.ball(0.03, 'ember', V(0, -0.045, 0), V(1, 0.6, 1));
      });
    }
  });
  sides.forEach((s, i) => {
    gauntlet(m, LIMBS + i * 3, F.arms[i], s, 1.35, ['cream', 'oxide']);
    m.on(LIMBS + i * 3 + 2, () => openHand(m, s, 1.75));
  });
}

/** A great open hand, its fingers bent to take hold of something. */
function openHand(m: Smith, side: number, k: number) {
  m.ball(0.036 * k, 'steel');
  m.block([0.045 * k, 0.09 * k, 0.095 * k], V(0, -0.06 * k, 0), 'cream', 0.25);
  for (let i = 0; i < 4; i++) {
    const z = (0.036 - i * 0.024) * k;
    const long = [0.95, 1.06, 1, 0.82][i];
    const at = (x: number, y: number) =>
      V(-side * x * k, -0.1 * k - y * k * long, z * (1 + y * 2.4));
    const [a, b, c] = [at(0.0, 0.0), at(0.008, 0.045), at(0.035, 0.08)];
    m.bar(a, b, 0.012 * k, 0.011 * k, 'iron', 10);
    m.bar(b, c, 0.0105 * k, 0.007 * k, 'steel', 10);
    m.ball(0.0125 * k, 'steel', b);
  }
  m.bar(
    V(0, -0.045 * k, 0.045 * k),
    V(-side * 0.02 * k, -0.075 * k, 0.085 * k),
    0.013 * k,
    0.012 * k,
    'iron',
    10,
  );
  m.bar(
    V(-side * 0.02 * k, -0.075 * k, 0.085 * k),
    V(-side * 0.05 * k, -0.11 * k, 0.085 * k),
    0.011 * k,
    0.007 * k,
    'steel',
    10,
  );
}

/* ── The Hat: thin, long coat, a wide aerial for a hat ─────── */

const HAT: Frame = {
  scale: 2.0,
  waist: 0.13,
  neck: V(0, 0.5, 0.02),
  arms: sides.map((s) => ({ at: V(s * 0.2, 0.41, 0), upper: 0.33, fore: 0.34 })),
  hip: V(0.09, -0.03, 0),
  thigh: 0.5,
  shin: 0.52,
  heel: 0,
};

function hat(m: Smith, F: Frame) {
  m.on(HEAD, () => {
    bellows(m, -0.06, 0.1, 0.034, 5);
    m.at(V(0, 0.18, 0.03), [0.06, 0, 0], () => {
      // The head is a lamp housing: long, narrow, one lens.
      const c = form(0.075, 0.115, 0.105);
      m.plate(swell(c, 0.92), [-PI, PI], [-1.5, 1.5], 0.004, 'iron');
      m.plate(c, [0.7, 2 * PI - 0.7], [-1.1, 1.3], 0.012, 'cream', { nu: 44 });
      m.plate(c, [-0.66, 0.66], [-1.25, -0.42], 0.013, 'iron');
      m.at(V(0, 0.018, 0.088), [0, 0, 0], () => {
        lens(m, 0.046, 'red', 5);
        m.halo(V(0, 0, 0.05), 0.34);
      });
      for (let i = -2; i <= 2; i++)
        m.bar(V(i * 0.013, -0.055, 0.1), V(i * 0.012, -0.09, 0.075), 0.0035, 0.0035, 'steel', 6);
      // The hat: a wide flat aerial, a crown of old valves, and everything it hears.
      m.at(V(0, 0.105, -0.005), [0.05, 0, -0.1], () => {
        m.turned(
          [
            [0.001, -0.004],
            [0.12, -0.004],
            [0.235, -0.018],
            [0.25, -0.01],
            [0.247, 0.0],
            [0.15, 0.014],
            [0.1, 0.02],
          ],
          'iron',
          56,
          0.55,
        );
        m.turned(
          [
            [0.1, 0.012],
            [0.096, 0.07],
            [0.08, 0.098],
            [0.03, 0.09],
            [0.001, 0.084],
          ],
          'coat',
          40,
        );
        m.turned(
          [
            [0.103, 0.016],
            [0.104, 0.042],
            [0.099, 0.044],
          ],
          'oxide',
          40,
          0.4,
        );
        m.at(V(0, -0.012, 0), [PI / 2, 0, 0], () => m.ring(0.18, 0.004, 'brass'));
        for (const [a, h, r] of [
          [2.2, 0.32, 0.005],
          [2.7, 0.22, 0.0045],
          [3.3, 0.4, 0.005],
          [3.9, 0.17, 0.0045],
        ]) {
          const p = V(Math.sin(a) * 0.17, 0.006, Math.cos(a) * 0.17);
          m.bar(p, p.clone().add(V(0, 0.035, 0)), 0.012, 0.01, 'glaze', 12);
          m.bar(p, p.clone().add(V(-0.02, h, -0.05)), r, r * 0.6, 'steel', 7);
          m.ball(0.009, h > 0.3 ? 'red' : 'brass', p.clone().add(V(-0.02, h, -0.05)));
        }
        m.tube(
          [V(0.17, -0.01, -0.06), V(0.16, -0.1, -0.05), V(0.09, -0.17, -0.05)],
          0.006,
          'rubber',
          { seg: 16 },
        );
      });
    });
  });
  m.on(CHEST, () => {
    breast(m, 0.175, 0.2, 0.115, 0.31);
    belly(m, 0.055);
    // The long coat, open on his ribs, its collar up.
    m.at(V(0, 0.46, -0.01), [0, 0, 0], () => {
      drape(m, [0.13, 0.115], [0.24, 0.17], [0.05, -0.38], (u) => 0.75 + 0.1 * u, 'coat', {
        folds: 8,
        depth: 0.03,
        torn: 0,
      });
      m.at(V(0, 0.03, -0.01), [0, 0, 0], () =>
        drape(m, [0.17, 0.15], [0.115, 0.1], [0.12, -0.02], 0.85, 'coat', {
          folds: 5,
          depth: 0.02,
          torn: 0,
        }),
      );
    });
  });
  m.on(HIPS, () => {
    belt(m, 0.115);
    m.at(V(0, 0.1, 0), [0, 0, 0], () =>
      drape(m, [0.18, 0.14], [0.31, 0.34], [0.05, -0.92], (u) => 0.78 + 0.3 * u, 'coat', {
        folds: 8,
        depth: 0.09,
        torn: 0.04,
      }),
    );
  });
  sides.forEach((s, i) => {
    arm(m, LIMBS + i * 3, F.arms[i], s, 1.12, 'cream');
    leg(m, i, F, 0.8, ['iron', 'cream']);
  });
  m.on(LIMBS + 5, () => m.at(V(0, -0.075, 0), [0, 0, 0], () => rifle(m)));
}

/* ── The Valve: a glass body with the fire still in it ─────── */

const VALVE: Frame = {
  scale: 1.8,
  waist: 0.1,
  neck: V(0, 0.4, 0),
  arms: sides.map((s) => ({ at: V(s * 0.29, 0.13, 0.02), upper: 0.32, fore: 0.36 })),
  hip: V(0.13, -0.02, 0),
  thigh: 0.33,
  shin: 0.33,
  heel: 0,
};

function valve(m: Smith, F: Frame) {
  m.on(CHEST, () => {
    // The pot he is planted in.
    m.turned(
      [
        [0.05, -0.1],
        [0.17, -0.07],
        [0.235, 0.02],
        [0.25, 0.14],
        [0.262, 0.16],
        [0.262, 0.2],
        [0.24, 0.215],
        [0.2, 0.215],
      ],
      'iron',
      56,
      0.5,
    );
    const c: Form = (a, e) => {
      const r = 0.252 + 0.012 * Math.cos(e);
      return V(Math.sin(a) * r, 0.055 + e * 0.075, Math.cos(a) * r);
    };
    m.plate(c, [-1.1, 1.1], [-1, 0.9], 0.02, 'cream', { nu: 34 });
    m.plate(c, [1.75, 2 * PI - 1.75], [-1, 0.9], 0.02, 'oxide', { nu: 34 });
    // His whole face is a dial on the pot.
    m.at(V(0.07, 0.055, 0.275), [0, 0.25, 0], () => dial(m, 0.05, 'steel', 'red'));
    m.at(V(-0.09, 0.055, 0.262), [0, -0.35, 0], () => dial(m, 0.036, 'brass'));
    m.halo(V(0.07, 0.055, 0.31), 0.2);
    // Inside: mica discs, a grid of wire, and the glowing heart of an old valve.
    const y = 0.22;
    for (const h of [0.06, 0.36])
      m.at(V(0, y + h, 0), [0, 0, 0], () =>
        m.turned(
          [
            [0.02, 0],
            [0.135, 0],
            [0.135, 0.008],
            [0.02, 0.008],
          ],
          'brass',
          40,
          0.3,
        ),
      );
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * PI * 2;
      m.bar(
        V(Math.sin(a) * 0.112, y - 0.02, Math.cos(a) * 0.112),
        V(Math.sin(a) * 0.112, y + 0.4, Math.cos(a) * 0.112),
        0.006,
        0.006,
        'steel',
        8,
      );
    }
    const coil = Array.from({ length: 110 }, (_, i) => {
      const a = i * 0.62;
      return V(Math.sin(a) * 0.078, y + 0.075 + i * 0.0025, Math.cos(a) * 0.078);
    });
    m.tube(coil, 0.0055, 'ember', { seg: 420, sides: 6 });
    m.bar(V(0, y + 0.04, 0), V(0, y + 0.38, 0), 0.032, 0.028, 'lamp', 18);
    m.halo(V(0, y + 0.2, 0), 0.95, '#ff7a28');
    m.at(V(0, y + 0.37, 0), [0, 0, 0], () =>
      m.turned(
        [
          [0.03, 0],
          [0.05, 0.015],
          [0.02, 0.06],
          [0.001, 0.065],
        ],
        'steel',
        20,
      ),
    );
    const glass = new THREE.LatheGeometry(
      [
        [0.205, 0.2],
        [0.225, 0.26],
        [0.232, 0.4],
        [0.222, 0.52],
        [0.18, 0.61],
        [0.11, 0.665],
        [0.045, 0.69],
        [0.02, 0.72],
        [0.001, 0.735],
      ].map(([r, h]) => new THREE.Vector2(r, h)),
      56,
    );
    m.dome(glass, null);
    // Two straps over the glass, as he has been dropped before.
    for (const a of [0.55, 0.55 + PI / 2])
      m.at(V(), [0, a, 0], () =>
        m.tube(
          [
            V(-0.232, 0.19, 0),
            V(-0.243, 0.4, 0),
            V(-0.2, 0.6, 0),
            V(0, 0.7, 0),
            V(0.2, 0.6, 0),
            V(0.243, 0.4, 0),
            V(0.232, 0.19, 0),
          ],
          0.0085,
          'steel',
          { seg: 60, sides: 8 },
        ),
      );
    whips(m, V(-0.17, 0.2, -0.2), [
      [-0.06, 0.55, -0.12],
      [-0.1, 0.34, -0.1],
    ]);
    m.both((s) =>
      m.at(V(s * 0.29, 0.15, 0.01), [0, 0, -s * 0.2], () =>
        pauldron(m, s, 0.1, ['cream', 'iron'], 0.014, 0.5),
      ),
    );
  });
  m.on(HIPS, () => belt(m, 0.14));
  sides.forEach((s, i) => {
    gauntlet(m, LIMBS + i * 3, F.arms[i], s, s > 0 ? 1.1 : 1.3, ['cream', 'oxide']);
    m.on(LIMBS + i * 3 + 2, () => (s > 0 ? openHand(m, s, 1.3) : fist(m, s, 1.4)));
    leg(m, i, F, 1.05, ['iron', 'cream']);
  });
  m.on(LIMBS + 5, () => m.at(V(0, -0.1, 0), [0, 0, 0], () => drumGun(m), V(1.35, 1.35, 1.35)));
}

/* ── The Don ──────────────────────────────────────────────── */

/** The bell skull of the shared robot heads, as a form looked at from its middle. */
const BELL_SKULL = body([
  [egg([0, 0.03, -0.012], [0.086, 0.098, 0.1]), 0],
  [box([0, -0.03, 0.03], [0.07, 0.085, 0.064], 0.04), 0.05],
  [rod([-0.02, -0.108, 0.05], [0.02, -0.108, 0.05], 0.022), 0.03],
]);
/** Where a line from `from` along `way` leaves it. */
function skin(from: THREE.Vector3, way: THREE.Vector3): THREE.Vector3 {
  let [near, far] = [0, 0.3];
  for (let i = 0; i < 24; i++) {
    const t = (near + far) / 2;
    if (BELL_SKULL(from.x + way.x * t, from.y + way.y * t, from.z + way.z * t) < 0) near = t;
    else far = t;
  }
  return from.clone().addScaledVector(way, near);
}

/** The Don's head: a smooth skull of his body's own brown metal, one face of black glass, and a
 * loudspeaker for each ear. No brow. */
function bossHead(m: Smith) {
  const all: Form = (az, el) =>
    skin(V(), V(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)));
  const front: Form = (x, y) => skin(V(x, y, 0), V(0, 0, 1));
  m.plate(all, [-PI, PI], [-1.55, 1.55], 0.004, 'iron', { nu: 90, nv: 70 });
  // The glass: a window with round corners, and a dark frame round it.
  const [half, high, mid] = [0.057, 0.058, 0.018];
  const round = (w: number) => (1 - Math.abs(w) ** 4) ** 0.25;
  m.plate(
    front,
    (w) => [-half * round(w * 0.995), half * round(w * 0.995)],
    [mid - high, mid + high],
    0.009,
    'glass',
    { nu: 50, nv: 50 },
  );
  const turn = (i: number) => {
    const t = (i / 48) * PI * 2 - PI / 2;
    const [c, s] = [Math.cos(t), Math.sin(t)];
    const k = (Math.abs(c) ** 4 + Math.abs(s) ** 4) ** -0.25;
    return front(c * k * (half + 0.002), mid + s * k * (high + 0.002)).add(V(0, 0, 0.003));
  };
  m.tube(
    Array.from({ length: 50 }, (_, i) => turn(i)),
    0.0062,
    'iron',
    { seg: 120, sides: 9 },
  );
  m.both((s) => {
    const x = skin(V(0, 0.012, -0.012), V(s, 0, 0)).x - s * 0.002;
    m.at(V(x, 0.012, -0.012), [0, 0, (-s * PI) / 2], () => {
      m.turned(
        [
          [0, -0.012],
          [0.05, -0.012],
          [0.05, 0.012],
          [0.068, 0.02],
          [0.068, 0.034],
          [0.064, 0.038],
          [0.056, 0.038],
          [0.052, 0.028],
        ],
        'iron',
        44,
      );
      m.turned(
        [
          [0.055, 0.032],
          [0.05, 0.037],
          [0.045, 0.031],
          [0.034, 0.02],
          [0.022, 0.012],
          [0.02, 0.02],
          [0.012, 0.026],
          [0, 0.028],
        ],
        'rubber',
        36,
      );
    });
  });
}

const DON: Frame = {
  scale: 2.6,
  waist: 0.17,
  neck: V(0, 0.6, 0.11),
  arms: sides.map((s) => ({ at: V(s * 0.45, 0.47, 0), upper: 0.36, fore: 0.41 })),
  hip: V(0.18, -0.04, 0),
  thigh: 0.41,
  shin: 0.42,
  heel: 0,
};

function don(m: Smith, F: Frame) {
  m.on(HEAD, () => {
    bellows(m, -0.13, 0.13, 0.1, 0);
    m.at(V(0, 0.26, 0.03), [0, 0, 0], () => bossHead(m), V(1.5, 1.5, 1.5));
  });
  m.on(CHEST, () => {
    breast(m, 0.43, 0.32, 0.29, 0.33, 'iron');
    belly(m, 0.17);
    // One heavy chain.
    m.chain(
      [
        V(-0.22, 0.58, -0.14),
        ...Array.from({ length: 11 }, (_, i) => {
          const u = 1 - i / 10;
          const s = Math.sin(PI * u);
          return V(Math.cos(PI * u) * 0.27, 0.62 - 0.3 * s ** 0.85, 0.08 + 0.31 * s ** 0.4);
        }),
        V(0.22, 0.58, -0.14),
      ],
      0.036,
      'gold',
    );
    m.both((s) =>
      m.at(V(s * 0.44, 0.5, -0.01), [0, 0, -s * 0.16], () =>
        pauldron(m, s, 0.215, ['iron', 'cream'], 0.024, 0.6),
      ),
    );
    // The cloak, open over the chest.
    m.at(V(0, 0.5, -0.07), [0, 0, 0], () =>
      drape(m, [0.34, 0.2], [0.74, 0.5], [0.09, -0.95], (u) => 1.62 + 0.12 * u, 'hood', {
        folds: 11,
        depth: 0.05,
        torn: 0.035,
      }),
    );
  });
  m.on(HIPS, () => {
    belt(m, 0.27);
    m.at(V(0, 0, 0.27), [0, 0, 0], () => dial(m, 0.07, 'gold'));
    m.at(V(0, 0.08, -0.03), [0, 0, 0], () =>
      drape(m, [0.31, 0.26], [0.42, 0.38], [0.0, -0.6], (u) => 0.95 + 0.25 * u, 'coat', {
        folds: 8,
        depth: 0.07,
        torn: 0.03,
      }),
    );
  });
  sides.forEach((s, i) => {
    gauntlet(m, LIMBS + i * 3, F.arms[i], s, 1.75, ['iron', 'cream']);
    m.on(LIMBS + i * 3 + 1, () => {
      m.at(V(0, -F.arms[i].fore * 0.94, 0), [PI / 2, 0, 0], () => m.ring(0.088, 0.017, 'gold'));
    });
    m.on(LIMBS + i * 3 + 2, () => openHand(m, s, 1.75));
    leg(m, i, F, 1.6, ['iron', 'cream']);
  });
}

/** The Don on his feet, with a drum gun all of gold. */
function boss(m: Smith, F: Frame) {
  don(m, F);
  m.on(LIMBS + 5, () =>
    m.at(V(0, -0.09, 0), [0, 0, 0], () => drumGun(m, 'gold'), V(1.6, 1.6, 1.6)),
  );
}

export const GANG: Record<GangKind, Body> = {
  hose: { frame: HOSE, build: hose },
  boxer: { frame: BOXER, build: boxer },
  bell: { frame: BELL, build: bell },
  hat: { frame: HAT, build: hat },
  valve: { frame: VALVE, build: valve },
  don: { frame: DON, build: don },
  boss: { frame: DON, build: boss },
};

/** One of them, ready to stand in a scene: feet on y 0, facing +z, metres. */
export function gangster(kind: GangKind, env: THREE.Texture | null = null, fine = 1): TowerRobot {
  const r = new TowerRobot(GANG[kind], env, fine);
  r.pose(GANG_POSES[kind][0]);
  return r;
}

/* ── How they stand ───────────────────────────────────────── */

type P3 = [number, number, number];
const hand = (at: P3, pole: P3, grip?: P3): Reach => ({
  at: V(...at),
  pole: V(...pole),
  ...(grip && { grip: V(...grip).normalize() }),
});
const pose = (
  hips: P3,
  turn: P3,
  chest: P3,
  head: P3,
  hands: [Reach, Reach],
  feet: [Reach, Reach],
): TowerPose => ({ hips: V(...hips), turn, chest, head, hands, feet });

/** Each one's own way of standing; the Don's second is how he sits. */
export const GANG_POSES: Record<GangKind, TowerPose[]> = {
  hose: [
    pose(
      [0.03, 0.95, 0],
      [0, 0.18, -0.03],
      [0.05, 0.05, 0.03],
      [0.02, -0.25, 0.04],
      [
        hand([0.2, 1.08, 0.42], [0.8, -0.6, -0.4], [0.72, 0.25, 0.7]),
        hand([-0.14, 0.98, 0.34], [-1, -0.2, -0.5], [0.72, 0.25, 0.7]),
      ],
      [hand([0.24, 0.05, 0.12], [0.3, 0, 1]), hand([-0.19, 0.05, -0.08], [-0.35, 0, 1])],
    ),
  ],
  boxer: [
    pose(
      [0, 0.68, 0],
      [0.1, 0.3, 0],
      [0.12, 0.1, 0],
      [0, -0.3, 0],
      [
        hand([0.4, 1.12, 0.56], [0.9, -0.7, -0.2], [-0.6, 0.6, 0.3]),
        hand([-0.22, 1.02, 0.52], [-0.9, -0.7, -0.2], [0.6, 0.6, 0.3]),
      ],
      [hand([0.27, 0.05, 0.26], [0.35, 0, 1]), hand([-0.28, 0.05, -0.2], [-0.6, 0, 1])],
    ),
  ],
  bell: [
    pose(
      [0, 1.05, 0],
      [0.16, -0.12, 0.05],
      [-0.04, 0, 0],
      [-0.12, 0.2, -0.05],
      [
        hand([0.5, 0.82, 0.36], [1, 0.4, -0.5], [0.3, 0.2, 1]),
        hand([-0.52, 0.96, 0.42], [-1, 0.3, -0.6], [-0.3, 0.4, 1]),
      ],
      [hand([0.1, 0.4, 0], [0, 0, 1]), hand([-0.1, 0.4, 0], [0, 0, 1])],
    ),
  ],
  hat: [
    pose(
      [-0.03, 1.05, 0],
      [0, -0.22, 0.04],
      [0.02, -0.06, -0.05],
      [0.12, 0.4, -0.02],
      [
        hand([0.27, 0.92, 0.26], [0.8, 0, -0.8], [-0.4, 0.5, 0.75]),
        hand([-0.24, 1.22, 0.24], [-0.9, -0.5, -0.3], [0.12, 1, 0.12]),
      ],
      [hand([0.2, 0.05, 0.16], [0.3, 0, 1]), hand([-0.14, 0.05, -0.04], [-0.2, 0, 1])],
    ),
  ],
  valve: [
    pose(
      [0, 0.67, 0],
      [0, 0.16, 0],
      [-0.04, 0.05, 0.02],
      [0, 0, 0],
      [
        hand([0.5, 0.55, 0.16], [0.8, 0.1, -0.8]),
        hand([-0.42, 1.02, 0.36], [-0.7, -0.9, -0.2], [0.25, 0.85, 0.35]),
      ],
      [hand([0.2, 0.05, 0.1], [0.4, 0, 1]), hand([-0.2, 0.05, -0.05], [-0.4, 0, 1])],
    ),
  ],
  boss: [
    pose(
      [0, 0.86, 0],
      [0, 0.2, 0],
      [-0.03, 0.05, 0],
      [0.1, -0.2, 0.04],
      [
        hand([0.24, 0.98, 0.42], [0.9, -0.6, -0.4], [0.7, 0.3, 0.7]),
        hand([-0.2, 0.86, 0.32], [-1, -0.1, -0.5], [0.7, 0.3, 0.7]),
      ],
      [hand([0.27, 0.05, 0.14], [0.4, 0, 1]), hand([-0.25, 0.05, -0.04], [-0.4, 0, 1])],
    ),
  ],
  don: [
    pose(
      [0, 0.85, 0],
      [0.02, 0.22, 0],
      [0.06, 0.04, 0],
      [0.14, -0.24, 0.03],
      [
        hand([0.66, 0.72, 0.2], [1, 0.1, -0.5], [-0.4, 0, 1]),
        hand([-0.62, 0.8, 0.34], [-1, 0.1, -0.4], [0.4, 0.1, 1]),
      ],
      [hand([0.34, 0.05, 0.2], [0.5, 0, 1]), hand([-0.33, 0.05, -0.06], [-0.6, 0, 1])],
    ),
    pose(
      [0, 0.52, -0.1],
      [-0.16, 0, 0],
      [0.05, 0.08, -0.05],
      [0.16, -0.14, 0.1],
      [
        hand([0.52, 0.74, 0.24], [0.9, -0.2, -0.4], [0.1, 0.1, 1]),
        hand([-0.46, 0.6, 0.36], [-0.9, 0.2, -0.3], [0, -0.2, 1]),
      ],
      [hand([0.34, 0.05, 0.42], [0.6, 0.6, 1]), hand([-0.3, 0.05, 0.5], [-0.6, 0.6, 1])],
    ),
  ],
};

/* ── How the two who come at you move ─────────────────────── */

const AIR: [Reach, Reach] = [hand([0.1, 0.4, 0], [0, 0, 1]), hand([-0.1, 0.4, 0], [0, 0, 1])];
interface Moves {
  ready: TowerPose;
  duck: TowerPose;
  wind: TowerPose;
  fly: TowerPose;
  strike: TowerPose;
  hurt: TowerPose;
}
const moves = (
  k: Record<keyof Moves, [P3, P3, P3, P3, [Reach, Reach], [Reach, Reach]]>,
): Moves => ({
  ready: pose(...k.ready),
  duck: pose(...k.duck),
  wind: pose(...k.wind),
  fly: pose(...k.fly),
  strike: pose(...k.strike),
  hurt: pose(...k.hurt),
});

export const BELL_MOVES: Moves = moves({
  ready: [
    [0, 1.16, 0],
    [0.16, 0, 0],
    [-0.04, 0, 0],
    [-0.12, 0, 0],
    [hand([0.5, 0.9, 0.36], [1, 0.4, -0.5]), hand([-0.5, 0.9, 0.36], [-1, 0.4, -0.5])],
    AIR,
  ],
  // Low behind its cover, its tail laid out behind it.
  duck: [
    [0, 0.42, -0.12],
    [0.95, 0, 0],
    [0, 0, 0],
    [-0.75, 0, 0],
    [hand([0.42, 0.3, 0.36], [1, 0.3, -0.6]), hand([-0.42, 0.3, 0.36], [-1, 0.3, -0.6])],
    AIR,
  ],
  // Both arms drawn back, the light in its glass on you.
  wind: [
    [0, 1.3, -0.2],
    [-0.35, 0, 0],
    [-0.1, 0, 0],
    [0.3, 0, 0],
    [hand([0.66, 1.75, -0.2], [1, -0.4, -0.8]), hand([-0.66, 1.75, -0.2], [-1, -0.4, -0.8])],
    AIR,
  ],
  fly: [
    [0, 1.2, 0.1],
    [0.8, 0, 0],
    [0, 0, 0],
    [-0.6, 0, 0],
    [hand([0.42, 1.5, 0.85], [1, 0.2, -0.3]), hand([-0.42, 1.5, 0.85], [-1, 0.2, -0.3])],
    AIR,
  ],
  strike: [
    [0, 0.95, 0.12],
    [0.6, 0, 0],
    [0.1, 0, 0],
    [-0.4, 0, 0],
    [hand([0.16, 0.8, 0.75], [1, 0.3, 0]), hand([-0.16, 0.8, 0.75], [-1, 0.3, 0])],
    AIR,
  ],
  hurt: [
    [0, 1.0, -0.15],
    [-0.45, 0.3, 0.3],
    [0, 0, 0],
    [-0.3, 0.3, 0.2],
    [hand([0.6, 1.1, 0.1], [1, 0.2, -0.5]), hand([-0.45, 0.6, 0.1], [-1, 0.2, -0.5])],
    AIR,
  ],
});

const GUARD: [Reach, Reach] = [
  hand([0.32, 1.16, 0.56], [0.9, -0.7, -0.2], [-0.6, 0.6, 0.3]),
  hand([-0.26, 1.02, 0.54], [-0.9, -0.7, -0.2], [0.6, 0.6, 0.3]),
];
const PLANTED: [Reach, Reach] = [
  hand([0.27, 0.05, 0.24], [0.35, 0, 1]),
  hand([-0.28, 0.05, -0.18], [-0.6, 0, 1]),
];
export const BOXER_MOVES: Moves = moves({
  ready: [[0, 0.68, 0], [0.14, 0.15, 0], [0.12, 0.05, 0], [0, -0.1, 0], GUARD, PLANTED],
  duck: [
    [0, 0.42, -0.05],
    [0.3, 0, 0],
    [0.2, 0, 0],
    [-0.2, 0, 0],
    [
      hand([0.3, 0.78, 0.5], [0.9, -0.5, -0.2], [-0.6, 0.6, 0.3]),
      hand([-0.3, 0.7, 0.5], [-0.9, -0.5, -0.2], [0.6, 0.6, 0.3]),
    ],
    PLANTED,
  ],
  // The right goes back as far as it will go.
  wind: [
    [0, 0.62, -0.12],
    [0.05, -0.6, 0],
    [0.05, -0.5, 0],
    [0, 0.6, 0],
    [
      hand([0.2, 1.08, 0.6], [0.9, -0.6, 0], [-0.6, 0.6, 0.3]),
      hand([-0.62, 1.12, -0.42], [-0.8, 0.3, -0.6], [0.4, 0.8, 0.1]),
    ],
    PLANTED,
  ],
  fly: [
    [0, 0.72, 0.15],
    [0.25, 0.1, 0],
    [0.15, 0.2, 0],
    [0, -0.1, 0],
    [
      hand([0.34, 1.0, 0.45], [0.9, -0.6, -0.2], [-0.6, 0.6, 0.3]),
      hand([-0.3, 1.2, 0.6], [-0.9, 0.1, -0.2], [0.2, 0.9, 0.1]),
    ],
    [hand([0.24, 0.1, 0.4], [0.2, 0, 1]), hand([-0.24, 0.2, -0.35], [-0.2, 0, 1])],
  ],
  strike: [
    [0, 0.62, 0.2],
    [0.35, 0.5, 0],
    [0.2, 0.45, 0],
    [0, -0.6, 0],
    [
      hand([0.42, 1.0, 0.2], [0.9, -0.5, -0.5], [-0.6, 0.6, 0.3]),
      hand([0.02, 1.02, 0.98], [-0.9, 0.2, 0], [0.1, 1, 0]),
    ],
    PLANTED,
  ],
  hurt: [
    [0, 0.62, -0.12],
    [-0.25, -0.35, 0.12],
    [-0.1, -0.2, 0],
    [0, 0.2, 0],
    [hand([0.55, 0.9, 0.3], [0.9, -0.4, -0.4]), hand([-0.5, 0.8, 0.25], [-0.9, -0.4, -0.4])],
    PLANTED,
  ],
});
