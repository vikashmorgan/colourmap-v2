/**
 * Bodyguards (docs/specs/drive-bodyguards.md): men in black suits with a coiled wire from the ear into the
 * collar, two fingers on it, the head bent to what they hear. For the Robot Mafia, for Crocodile Jack, and
 * two in heavy coats for the communists. One carries a suitcase, one a Tommy gun.
 */

import * as THREE from 'three';
import { jackHead, leaves, SHUT } from '@/components/croc/head';
import { JACK, jackSkin } from '@/components/croc/skin';
import { carve, egg, type P3, rod, type Solid, smooth } from '@/components/dali/solids';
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
import { jacket } from './family';
import { BOSS_FACE, broadHead, earOf, GUNMAN_FACE, guestHead } from './heads';
import {
  along,
  armed,
  BOSS,
  BOSS_HAND,
  broadSuit,
  button,
  collarAndTie,
  GUNMAN,
  GUNMAN_GUN,
  GUNMAN_HAND,
  GUNMAN_LEGS,
  type Hold,
  hand,
  hold as holdGun,
  LEAN,
  laid,
  mirror,
  outline,
  plain,
  REACH,
  round,
  STANCES,
  trousers,
  wool,
} from './made-men';
import { M, mafiaSkin } from './skin';

export const GUARDS = [
  'agent',
  'hat',
  'pale',
  'broad',
  'crocodile',
  'ushanka',
  'leather',
  'suitcase',
  'tommy',
] as const;
export type Guard = (typeof GUARDS)[number];
const sides = [1, -1] as const;
/** The left hand rests, the right one has two fingers for the ear. */
const HOLDS: [Hold, Hold] = ['easy', 'ear'];

/* ── The earpiece ─────────────────────────────────────────── */

const WIRE: Coat = { colour: '#d8ccb0', paint: 7 };

/** A telephone's coil along a line. */
function coil(m: Smith, line: THREE.Vector3[], r: number, thick: number, step: number, coat: Coat) {
  const c = new THREE.CatmullRomCurve3(line);
  const turns = Math.round(c.getLength() / step);
  const each = m.fine > 0.6 ? 12 : 7;
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= turns * each; i++) {
    const u = i / (turns * each);
    const way = c.getTangentAt(u);
    const x = V(0, 0, 1).addScaledVector(way, -way.z).normalize();
    const y = way.clone().cross(x);
    const a = u * turns * PI * 2;
    // It winds up out of the straight wire, and back into it.
    const k = r * smooth(0, 0.06, u) * smooth(1, 0.94, u);
    pts.push(
      c
        .getPointAt(u)
        .addScaledVector(x, Math.cos(a) * k)
        .addScaledVector(y, Math.sin(a) * k),
    );
  }
  m.tube(pts, thick, coat, { seg: Math.round(pts.length / m.fine), sides: 8 });
}

/** From the right ear, over it and down behind it, then coiled into the collar. `k` is how big he is. */
function earpiece(m: Smith, F: Frame, ear: THREE.Vector3, neck: number, k: number, coat = WIRE) {
  const collar = m.along(CHEST, F.neck);
  const p = (x: number, y: number, z: number) => ear.clone().add(V(-x * k, y * k, z * k));
  const from = p(-0.004, -0.052, -0.05);
  const into = V(-neck * 0.78, -0.012 * k, -neck * 1.12);
  m.soft(
    HEAD,
    [collar],
    (_, y) => [smooth(0.09 * k, 0.0, y)],
    () => {
      m.ball(0.0145 * k, coat, p(0.002, 0, 0), V(0.8, 1, 1));
      m.ball(0.0075 * k, M.blued, p(0.013, 0, 0), V(0.6, 1, 1));
      m.tube(
        [
          p(0.008, 0.008, 0),
          p(0.013, 0.032, -0.008),
          p(0.0, 0.046, -0.028),
          p(-0.008, 0.026, -0.047),
          p(-0.008, -0.02, -0.052),
          from,
        ],
        0.0038 * k,
        coat,
        { seg: 40, sides: 8 },
      );
      const mid = from
        .clone()
        .lerp(into, 0.5)
        .add(V(-0.01 * k, 0, -0.012 * k));
      coil(m, [from, mid, into], 0.0105 * k, 0.0033 * k, 0.0098 * k, coat);
    },
  );
}

/* ── Heavy coats ──────────────────────────────────────────── */

interface Great {
  coat: Coat;
  collar: Coat;
  buttons: Coat;
  tie: Coat;
  /** A belt over it instead of a second row of buttons. */
  belt?: Coat;
}
const HEAVY: Solid = (x, y, z) => LEAN(x, y, z) - 0.042;
const NECKLINE = outline([
  [0.0, 0.2],
  [0.088, 0.5],
  [0.088, 0.8],
  [-0.088, 0.8],
  [-0.088, 0.5],
  [-0.03, 0.2],
]);
const COATED: Solid = (x, y, z) => {
  const d = HEAVY(x, y, z);
  return carve(Math.max(d, -d - 0.04, -0.13 - y), -Math.max(NECKLINE(x, y), -z), 0.008);
};
/** The skirt of it, over the hips and down to under the knee. */
const SKIRT_FROM = 0.1;
const SKIRT_TO = -0.62;
const skirt = (a: number, u: number, out = 0) => {
  const k = 1 + out;
  const r = 1 + 0.34 * u + 0.045 * u * Math.sin(a * 7 + 0.5);
  return V(
    Math.sin(a) * 0.205 * r * k,
    SKIRT_FROM + (SKIRT_TO - SKIRT_FROM) * u,
    Math.cos(a) * (0.17 + 0.085 * Math.sin(Math.min(1, u * 1.6) * (PI / 2))) * r * k + 0.012,
  );
};

function greatcoat(m: Smith, h: number, g: Great) {
  const all: [P3, P3] = [
    [-0.38, -0.18, -0.3],
    [0.38, 0.64, 0.33],
  ];
  m.on(CHEST, () => {
    plain(m, (x, y, z) => Math.max(LEAN(x, y, z), 0.1 - y, Math.abs(x) - 0.15), all, h, M.shirt);
    collarAndTie(m, LEAN, [0.505, 0.012, 0.074], g.tie, [0.03, 0.16], h * 0.85);
    wool(m, COATED, all, h * 1.1, g.coat, round(0.24));
    // One side laps far over the other.
    const lap: [number, number][] = [
      [-0.085, -0.14],
      [-0.085, 0.19],
      [-0.03, 0.215],
      [0.14, 0.215],
      [0.14, -0.14],
    ];
    wool(m, laid(HEAVY, lap, 0.009), all, h, g.coat, round(0.24));
    for (const s of sides) {
      const lapel: [number, number][] = [
        [s > 0 ? -0.02 : 0.03, 0.195],
        [0.086, 0.5],
        [0.15, 0.475],
        [0.232, 0.43],
        [0.205, 0.33],
      ];
      wool(m, laid(HEAVY, mirror(lapel, s), 0.016), all, h * 0.9, g.coat, along(0.3, 0.95));
    }
    // A collar turned up round his neck.
    const up: Form = (a, u) =>
      V(
        Math.sin(a) * (0.118 + 0.022 * u),
        0.5 + 0.105 * u - 0.05 * Math.max(0, Math.cos(a)) * (1 - u),
        0.004 + Math.cos(a) * (0.112 + 0.026 * u),
      );
    m.plate(up, (w) => [0.72 + 0.12 * w, 2 * PI - 0.72 - 0.12 * w], [-0.4, 1], 0.022, g.collar, {
      nu: 90,
      nv: 16,
    });
    const rows = g.belt ? [0.062] : [0.1, -0.045];
    for (const x of rows)
      for (const y of [0.13, 0.03, -0.07])
        button(m, (a, b, c) => HEAVY(a, b, c) - 0.008, x, y, 0.0135, g.buttons);
    // The one sign he wears: a small red star on the lapel.
    const at = laid(
      HEAVY,
      [
        [0.1, 0.36],
        [0.2, 0.36],
        [0.2, 0.46],
        [0.1, 0.46],
      ],
      0.02,
    );
    const pin = leaves(at, V(0.143, 0.41, 0), V(0, 0, 1), 0.6);
    m.at(pin.add(V(0, 0, 0.002)), [-0.35, 0.35, 0], () => star(m, 0.02));
  });
  m.on(HIPS, () => {
    m.plate((a, e) => skirt(a, (1 - e) / 2), [-PI, PI], [-1, 1], 0.014, g.coat, {
      nu: 110,
      nv: 40,
    });
    // The edge where it closes.
    m.plate((a, e) => skirt(a, (1 - e) / 2, 0.045), [-0.42, 0.75], [-0.995, 1], 0.012, g.coat, {
      nu: 40,
      nv: 40,
    });
    for (const s of sides)
      m.plate(
        (a, e) => skirt(a, 0.2 + (1 - e) * 0.05, 0.05),
        s > 0 ? [0.85, 1.5] : [-1.5, -0.85],
        [-1, 1],
        0.014,
        g.coat,
        { nu: 24, nv: 8 },
      );
    if (g.belt) {
      m.plate(
        (a, e) => skirt(a, 0.0, 0.15).setY(0.075 + e * 0.028),
        [-PI, PI],
        [-1, 1],
        0.012,
        g.belt,
        { nu: 90, nv: 8 },
      );
      m.at(skirt(0.05, 0, 0.21).setY(0.075), [0, 0.05, 0], () =>
        m.tube(
          [V(-0.038, -0.036), V(0.038, -0.036), V(0.038, 0.036), V(-0.038, 0.036)],
          0.0055,
          g.buttons,
          { seg: 60, sides: 8, closed: true },
        ),
      );
    }
  });
  sides.forEach((s, i) => {
    const { upper, fore } = GUNMAN.arms[i];
    const bone = LIMBS + i * 3;
    m.on(bone, () =>
      wool(
        m,
        (x, y, z) =>
          Math.min(
            rod([-s * 0.012, 0, 0], [0, -upper, 0], 0.097, 0.082)(x, y, z),
            egg([0, -0.005, 0], [0.1, 0.092, 0.104])(x, y, z),
          ),
        [
          [-0.15, -upper - 0.12, -0.14],
          [0.15, 0.14, 0.14],
        ],
        h * 1.2,
        g.coat,
        round(0.1),
      ),
    );
    m.on(bone + 1, () => {
      const end = -fore * 0.84;
      const f = rod([0, 0, 0], [0, -fore, 0], 0.082, 0.068);
      const cuff: Solid = (x, y, z) =>
        Math.max(f(x, y, z) - 0.012, Math.abs(y - end - 0.045) - 0.043);
      wool(
        m,
        (x, y, z) => Math.min(Math.max(f(x, y, z), end - y), cuff(x, y, z)),
        [
          [-0.12, end - 0.03, -0.12],
          [0.12, 0.12, 0.12],
        ],
        h * 1.1,
        g.coat,
        round(0.08),
      );
      m.bar(V(0, end + 0.02, 0), V(0, -fore, 0), 0.034, 0.03, M.blued, 16);
    });
    m.on(bone + 2, () => hand(m, s, GUNMAN_HAND, HOLDS[i]));
  });
}

const RED: Coat = { colour: '#a3150f', paint: 7 };
function star(m: Smith, r: number) {
  const pts = Array.from({ length: 10 }, (_, i): [number, number] => {
    const a = (i / 10) * PI * 2;
    const k = i % 2 ? r * 0.42 : r;
    return [Math.sin(a) * k, Math.cos(a) * k];
  });
  m.cut(pts, r * 0.3, RED);
  m.ball(r * 0.2, M.gold, V(0, 0, r * 0.2), V(1, 1, 0.6));
}

/** Grey curled lamb with its flaps tied up, the red star ahead. */
function furHat(m: Smith) {
  const f = GUNMAN_FACE;
  const [rx, rz] = [f.head[0] + 0.014, f.head[1] + 0.014];
  const h = m.fine > 0.6 ? 0.0045 : 0.012;
  const curl = (x: number, y: number, z: number) =>
    0.0032 * Math.sin(x * 330 + 3 * Math.sin(z * 150)) * Math.sin(y * 360 + 3 * Math.sin(x * 140)) +
    0.0024 * Math.sin(z * 310 + 4 * Math.sin(y * 120));
  const oval = (x: number, z: number, k: number) =>
    (Math.hypot(x / (rx * k), z / (rz * k)) - 1) * rx * k;
  const crown: Solid = (x, y, z) =>
    carve(oval(x, z, 1.02 - 0.5 * Math.max(0, y - 0.1)), Math.abs(y - 0.065) - 0.075, 0.05);
  // The flaps: a thick band, higher at the sides than ahead.
  const band: Solid = (x, y, z) => {
    const side = Math.min(1, Math.abs(x) / rx);
    const top = 0.082 + 0.034 * side;
    return carve(oval(x, z, 1.17), Math.max(y - top, -0.012 - y), 0.03);
  };
  m.at(V(0, f.band, -0.004), [0.03, 0, 0], () => {
    plain(
      m,
      (x, y, z) => Math.min(crown(x, y, z), band(x, y, z)) + curl(x, y, z),
      [
        [-rx * 1.35, -0.04, -rz * 1.35],
        [rx * 1.35, 0.18, rz * 1.35],
      ],
      h,
      { colour: '#35312b', paint: 4 },
    );
    m.at(V(0, 0.04, rz * 1.17 + 0.006), [0, 0, 0], () => star(m, 0.03));
  });
}

/* ── Who they are ─────────────────────────────────────────── */

const GREY: Great = {
  coat: { colour: '#3b3a33', paint: 4 },
  collar: { colour: '#2a2823', paint: 4 },
  buttons: M.brass,
  tie: { colour: '#7a1210', paint: 5 },
};
const LEATHER: Great = {
  coat: { colour: '#120d0b', paint: 7 },
  collar: { colour: '#0d0908', paint: 7 },
  buttons: M.blued,
  tie: M.ribbon,
  belt: { colour: '#1c110b', paint: 7 },
};
/** No stripes, nothing that shines: the Boss's cut in plain black. */
const QUIET = (c: Coat): Coat => {
  if (c === M.suit) return M.black;
  if (c === M.oxblood) return M.ribbon;
  if (c === M.gold) return M.blued;
  return c;
};
/** The same in what Jack's skin can draw: black wool, a white shirt, and his own dark scales for hands. */
const JACKS = (c: Coat): Coat => {
  if (c === M.shirt) return { colour: '#a39a86', paint: JACK.wool.paint };
  if (c === M.iron || c === M.brass) return { colour: '#3f521c', paint: JACK.scales.paint };
  if (c === M.shoe || c === M.glass || c === M.blued) return JACK.shade;
  if (c === M.oxblood || c === M.gold) return { colour: '#0b0a0a', paint: JACK.shade.paint };
  return { colour: '#0b0a0a', paint: JACK.wool.paint };
};
/** A crocodile's head beside a man's body. */
const SNOUT = 0.86;
/** Behind his cheek: where a crocodile hears. */
const CROC_EAR = leaves(SHUT, V(0, 0.2, -0.05), V(-1, 0, 0), 0.5);

const PLAIN = {
  hat: false,
  shape: 'square',
  rim: M.blued,
  metal: M.iron,
  ribs: M.blued,
  pane: 0.034,
} as const;
/** How big a cell of the cloth is (m): for a picture, for a computer, or for one in a crowd on a phone. */
const fineness = (m: Smith, wide = false) =>
  (m.fine > 0.6 ? 0.0068 : m.fine > 0.35 ? 0.017 : 0.0275) * (wide ? 1.24 : 1);

/** An old leather case with brass corners, its handle in his closed left hand. */
function suitcase(m: Smith) {
  const [long, high, thick] = CASE;
  const hide: Coat = { colour: '#3a1a10', paint: 7 };
  // Upright in the hand's own frame: the handle along y, the case hanging along z.
  m.on(LIMBS + 2, () =>
    m.at(V(0, 0, REACH * GUNMAN_HAND), [-PI / 2, 0, 0], () => {
      m.tube(
        [V(0, -0.04, 0.085), V(0, -0.004, 0.07), V(0, -0.004, -0.07), V(0, -0.04, -0.085)],
        0.0095,
        hide,
        { seg: 24, sides: 8 },
      );
      const y = -0.04 - high / 2;
      m.block([thick, high, long], V(0, y, 0), hide, 0.1);
      // Where it opens, two straps' locks, and the corners.
      m.block([0.008, high + 0.006, long + 0.006], V(0, y, 0), M.blued, 0.3);
      m.both((s) => {
        m.block([0.034, 0.03, 0.03], V(0, -0.044, s * long * 0.33), M.gold, 0.25);
        for (const e of sides)
          for (const f of sides)
            m.ball(
              0.017,
              M.gold,
              V(e * (thick / 2 - 0.013), y + f * (high / 2 - 0.013), s * (long / 2 - 0.013)),
            );
      });
    }),
  );
}
/** How long, high and thick (m). */
const CASE = [0.5, 0.34, 0.12] as const;

/** One in a black suit of one row of buttons, or in a heavy coat. */
const slim =
  (
    head: (m: Smith) => void,
    coat: Great | null,
    { wire = WIRE, holds = HOLDS, carries = (_: Smith) => {} } = {},
  ) =>
  (m: Smith, F: Frame) => {
    const h = fineness(m);
    m.on(HEAD, () => head(m));
    if (coat) greatcoat(m, h, coat);
    else jacket(m, h, M.black, M.ribbon, holds);
    trousers(m, F, GUNMAN_LEGS, h);
    earpiece(m, F, earOf(GUNMAN_FACE, -1), GUNMAN_FACE.neck, 1, wire);
    carries(m);
  };

const HEADROOM: Frame = { ...BOSS, neck: V(0, 0.57, 0.06) };
const BODIES: Record<Guard, Body> = {
  agent: { frame: GUNMAN, skin: mafiaSkin, build: slim((m) => guestHead(m, PLAIN), null) },
  hat: {
    frame: GUNMAN,
    skin: mafiaSkin,
    build: slim((m) => guestHead(m, { ...PLAIN, hat: true }), null),
  },
  pale: {
    frame: GUNMAN,
    skin: mafiaSkin,
    build: slim(
      (m) => guestHead(m, { ...PLAIN, shape: 'round', metal: M.steel, ribs: M.iron }),
      null,
      { wire: { colour: '#1a1816', paint: 7 } },
    ),
  },
  broad: {
    frame: BOSS,
    skin: mafiaSkin,
    build(m, F) {
      m.dye = QUIET;
      m.on(HEAD, () => broadHead(m));
      broadSuit(m, F, fineness(m, true), HOLDS);
      m.dye = null;
      earpiece(m, F, earOf(BOSS_FACE, -1), BOSS_FACE.neck, 1.3);
    },
  },
  crocodile: {
    frame: HEADROOM,
    skin: jackSkin,
    build(m, F) {
      m.on(HEAD, () =>
        m.at(
          V(),
          [0, 0, 0],
          () =>
            jackHead(
              m,
              m.fine > 0.8 ? 0.007 : m.fine > 0.5 ? 0.0135 : m.fine > 0.35 ? 0.024 : 0.035,
            ),
          V(SNOUT, SNOUT, SNOUT),
        ),
      );
      m.dye = JACKS;
      broadSuit(m, F, fineness(m, true), HOLDS);
      m.dye = null;
      earpiece(m, F, CROC_EAR.clone().multiplyScalar(SNOUT), 0.19, 1.45, {
        colour: '#efe3c4',
        paint: JACK.wool.paint,
      });
    },
  },
  ushanka: {
    frame: GUNMAN,
    skin: mafiaSkin,
    build: slim((m) => {
      guestHead(m, { ...PLAIN, metal: M.steel, ribs: M.iron });
      furHat(m);
    }, GREY),
  },
  leather: {
    frame: GUNMAN,
    skin: mafiaSkin,
    build: slim((m) => guestHead(m, { ...PLAIN, hat: true, shape: 'round' }), LEATHER),
  },
  suitcase: {
    frame: GUNMAN,
    skin: mafiaSkin,
    build: slim((m) => guestHead(m, { ...PLAIN, hat: true, shape: 'round' }), null, {
      holds: ['gun', 'ear'],
      carries: suitcase,
    }),
  },
  tommy: {
    frame: GUNMAN,
    skin: mafiaSkin,
    build: slim((m) => guestHead(m, PLAIN), null, {
      holds: ['gun', 'gun'],
      carries: (m) => m.on(LIMBS + 5, () => armed(m, GUNMAN_HAND, GUNMAN_GUN, M.steel)),
    }),
  },
};

/* ── What they do ─────────────────────────────────────────── */

export type Duty = 'watch' | 'listen' | 'report';
/** Seconds of each, one after the other. */
export const ROUND: [Duty, number][] = [
  ['watch', 6],
  ['listen', 5.5],
  ['report', 4],
  ['listen', 3],
];
export const ROUND_LONG = ROUND.reduce((a, [, s]) => a + s, 0);
const CHANGE = 0.9;

/** How much of each he does at second `t` of his round; together always 1. */
export function dutyAt(t: number): Record<Duty, number> {
  const out: Record<Duty, number> = { watch: 0, listen: 0, report: 0 };
  let s = ((t % ROUND_LONG) + ROUND_LONG) % ROUND_LONG;
  let i = 0;
  while (s >= ROUND[i][1]) s -= ROUND[i++][1];
  const [now, long] = ROUND[i];
  const next = ROUND[(i + 1) % ROUND.length][0];
  const k = smooth(long - CHANGE, long, s);
  out[now] += 1 - k;
  out[next] += k;
  return out;
}

interface Build {
  /** Where the earpiece is, from the start of his neck. */
  ear: THREE.Vector3;
  hand: number;
  hips: number;
  wide: number;
  /** In front of him, where his hands meet: how far ahead. */
  belly: number;
  /** Where he speaks, from the start of his neck. */
  mouth: P3;
}
const SLIM: Build = {
  ear: earOf(GUNMAN_FACE, -1),
  hand: GUNMAN_HAND,
  hips: 0.985,
  wide: 0.16,
  belly: 0.25,
  mouth: [-0.03, -0.05, 0.21],
};
const COAT: Build = { ...SLIM, hips: 1.008, belly: 0.3 };
const BROAD: Build = {
  ear: earOf(BOSS_FACE, -1),
  hand: BOSS_HAND,
  hips: 0.87,
  wide: 0.23,
  belly: 0.4,
  mouth: [-0.04, -0.03, 0.28],
};
const BUILDS: Record<Guard, Build> = {
  agent: SLIM,
  hat: SLIM,
  pale: SLIM,
  broad: BROAD,
  crocodile: { ...BROAD, ear: CROC_EAR.clone().multiplyScalar(SNOUT), mouth: [0.04, -0.2, 0.42] },
  ushanka: COAT,
  leather: COAT,
  suitcase: SLIM,
  tommy: SLIM,
};
/** From the wrist to the tips of his two straight fingers, before `hand`. */
const TIPS = 0.196;
/** How far the two lie to the thumb's side of the wrist. */
const BETWEEN = 0.024;

const mix = (d: Record<Duty, number>, watch: number, listen: number, report: number) =>
  d.watch * watch + d.listen * listen + d.report * report;

/** `look` is how far round to his left he turns his head, `t` lets him breathe. */
export function guardPose(
  r: TowerRobot,
  who: Guard,
  d: Record<Duty, number>,
  look = 0,
  t = 0,
): TowerPose {
  if (who === 'tommy') return gunPose(d, look, t);
  const carries = who === 'suitcase';
  // The hand with the case never goes to his mouth: he only listens.
  if (carries) d = { watch: d.watch, listen: d.listen + d.report, report: 0 };
  const b = BUILDS[who];
  const F = r.frame;
  const busy = 1 - d.watch;
  const breath = 0.006 * Math.sin(t * 1.5);
  const nod = 0.03 * busy * Math.sin(t * 2.3) * Math.sin(t * 0.7);
  const turn: P3 = [0, mix(d, 0.16 * look, 0.1, 0.05), 0];
  const chest: P3 = [mix(d, -0.03, 0.07, 0.1) + breath, 0, mix(d, 0, 0.05, 0.04)];
  // Down, and over toward the hand.
  const head: P3 = [
    mix(d, 0.02, 0.32, 0.3) + nod,
    look * (1 - 0.55 * busy) - mix(d, 0, 0.16, 0.05),
    mix(d, 0, 0.27, 0.18),
  ];
  const hips = V(0, b.hips, 0);
  const q = (e: P3) => new THREE.Quaternion().setFromEuler(new THREE.Euler(...e, 'YXZ'));
  const qh = q(turn);
  const qc = qh.clone().multiply(q(chest));
  const qn = qc.clone().multiply(q(head));
  const neck = F.neck
    .clone()
    .applyQuaternion(qc)
    .add(V(0, F.waist, 0).applyQuaternion(qh))
    .add(hips);
  const inHead = (p: THREE.Vector3) => p.clone().applyQuaternion(qn).add(neck);

  // Two fingers on the earpiece, from ahead and below.
  const point = V(0.55, 0.66, -0.5).normalize().applyQuaternion(qc);
  const thumb = V(0, 0.4, -1).applyQuaternion(qc);
  thumb.addScaledVector(point, -thumb.dot(point)).normalize();
  const toEar = inHead(b.ear.clone().add(V(-0.014 * b.hand, 0, 0)))
    .addScaledVector(point, -TIPS * b.hand)
    .addScaledVector(thumb, -BETWEEN * b.hand);
  const fold = b.hips - 0.05;
  const low: Reach = {
    at: V(-0.055, fold + 0.02, b.belly),
    pole: V(-1, -0.1, -0.35),
    grip: V(0.86, -0.42, 0.12),
    up: V(0.2, 0.5, 0.8),
  };
  if (carries) {
    low.at.set(F.arms[1].at.x - 0.1, b.hips - 0.1, 0.07);
    low.pole.set(-1, 0, -1);
    (low.grip as THREE.Vector3).set(0.08, -1, 0.12).normalize();
    (low.up as THREE.Vector3).set(0, 0.12, 1).normalize();
  }
  const up = busy;
  const right: Reach = {
    at: low.at
      .clone()
      .lerp(toEar, up)
      .add(V(-0.1, 0, 0.16).multiplyScalar(4 * up * (1 - up))),
    pole: low.pole.clone().lerp(V(-1, -0.75, 0.35), up),
    grip: (low.grip as THREE.Vector3).clone().lerp(point, up).normalize(),
    up: (low.up as THREE.Vector3).clone().lerp(thumb, up).normalize(),
  };
  // The left one lies on the right, hangs, or brings the cuff to his mouth.
  const over = V(0.075, fold + 0.035, b.belly + 0.045);
  const hang = V(F.arms[0].at.x + 0.1, b.hips - 0.1, 0.07);
  const cuff = inHead(V(...b.mouth));
  const left: Reach = carries
    ? {
        at: V(F.arms[0].at.x + 0.13, b.hips - 0.09, 0.05),
        pole: V(1, 0, -1),
        grip: V(0, -1, 0.05).normalize(),
        up: V(0, 0.05, 1).normalize(),
      }
    : {
        at: V()
          .addScaledVector(over, d.watch)
          .addScaledVector(hang, d.listen)
          .addScaledVector(cuff, d.report),
        pole: V(1, mix(d, -0.1, 0, -0.45), mix(d, -0.35, -1, 0)),
      };
  const foot = (s: number): Reach => ({
    at: V(s * b.wide, 0.05, s * 0.025),
    pole: V(s * 0.28, 0, 1),
  });
  return { hips, turn, chest, head, hands: [left, right], feet: [foot(1), foot(-1)] };
}

/** Both hands on the gun: he swings it with his eyes, and only bends his head to what he hears. */
function gunPose(d: Record<Duty, number>, look: number, t: number): TowerPose {
  const { pose } = STANCES.gunman.ready;
  const busy = 1 - d.watch;
  const way = look * (1 - 0.6 * busy);
  const swing = 0.4 * way;
  const about = (v: THREE.Vector3 | null | undefined) =>
    v?.clone().applyAxisAngle(V(0, 1, 0), swing);
  const breath = 0.006 * Math.sin(t * 1.5);
  const [hx, hy, hz] = pose.head as P3;
  const [tx, ty, tz] = pose.turn as P3;
  const [cx, cy, cz] = pose.chest as P3;
  return {
    ...pose,
    turn: [tx, ty + swing, tz],
    chest: [cx + breath + 0.05 * busy, cy, cz],
    head: [hx + 0.24 * busy, hy + 0.6 * way, hz + 0.2 * busy],
    hands: pose.hands.map((h) => ({
      ...h,
      at: about(h.at) as THREE.Vector3,
      pole: about(h.pole) as THREE.Vector3,
      grip: about(h.grip as THREE.Vector3),
    })),
  };
}

/** Where he looks when nobody is near: to one side, a while, then to the other. */
export const scan = (t: number) => 0.8 * Math.tanh(2.2 * Math.sin(t * 1.05));

/** One of them, on his feet, looking along +z, and never quite still. */
export class Bodyguard {
  readonly robot: TowerRobot;
  private look = 0;

  constructor(
    readonly who: Guard,
    env: THREE.Texture | null = null,
    fine = 1,
    /** Where in his round he starts, so that no two do the same. */
    private readonly shift = 0,
    twin?: Bodyguard,
  ) {
    this.robot = new TowerRobot(BODIES[who], env, fine, twin?.robot);
    this.update(0);
  }

  get group(): THREE.Group {
    return this.robot.group;
  }

  /** `you`: how far round to his left you are, or null when you are far off. */
  update(t: number, you: number | null = null, dt = 0) {
    const s = t + this.shift;
    const want = you === null ? scan(s) : Math.max(-0.9, Math.min(0.9, you));
    this.look += (want - this.look) * (dt ? Math.min(1, dt * 3) : 1);
    this.stand(dutyAt(s), this.look, s);
  }

  /** Holds him in one thing he does, for a picture. */
  hold(duty: Duty, look = 0) {
    const d: Record<Duty, number> = { watch: 0, listen: 0, report: 0 };
    d[duty] = 1;
    this.stand(d, look);
  }

  private stand(d: Record<Duty, number>, look: number, t = 0) {
    const pose = guardPose(this.robot, this.who, d, look, t);
    if (this.who === 'tommy') holdGun(this.robot, 'gunman', pose, 1);
    else this.robot.pose(pose);
  }

  dispose() {
    this.robot.dispose();
  }
}
