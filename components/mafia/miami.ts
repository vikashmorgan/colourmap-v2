/**
 * The Miami crew (docs/specs/drive-miami-crew.md): the men who party at Crocodile Jack's, on the roof
 * and in the jazz cellar. Asked 2026-12-30: "Miami Vice characters … especially the clothing", bell
 * bottoms, bandanas, "a bit of like 60s mafia", "using elements from what we have, but developing on it".
 *
 * They stand on the Robot Mafia's bones and wear its cut in linen, prints and pastels. A new one is a
 * line in CREW; how they move is miami-moves.ts.
 */

import type * as THREE from 'three';
import { F } from '@/components/aliens/flesh';
import { ALIENS, type AlienName, alienArm, alienHead } from '@/components/aliens/looks';
import { jackHead, leaves } from '@/components/croc/head';
import { JACK } from '@/components/croc/skin';
import { body, carve, egg, type P3, rod, type Solid, smooth } from '@/components/dali/solids';
import {
  type Body,
  CHEST,
  type Frame,
  HEAD,
  HIPS,
  LIMBS,
  TowerRobot,
} from '@/components/tower/robots';
import { type Coat, PI, type Smith, V } from '@/components/tower/smith';
import {
  BOSS_FACE,
  broadHead,
  type Face,
  fedora,
  GUNMAN_FACE,
  guestHead,
  type Shape,
} from './heads';
import {
  along,
  BOSS,
  BOSS_HAND,
  bareForearm,
  broadSuit,
  button,
  front,
  GUNMAN,
  GUNMAN_HAND,
  GUNMAN_LEGS,
  gunmanArm,
  gunmanChest,
  type Hold,
  hand,
  LEAN,
  laid,
  mirror,
  outline,
  plain,
  pull,
  REACH,
  round,
  trousers,
  wool,
} from './made-men';
import { M, mafiaSkin } from './skin';

const LEGS = LIMBS + 6;
const sides = [1, -1] as const;
type P2 = [number, number];
const of = (coat: Coat, colour: string): Coat => ({ colour, paint: coat.paint });

/* ── What they wear ───────────────────────────────────────── */

/** `suit` open over a shirt or a tee, `camp` a loose printed shirt, `vest` a waistcoat and rolled
 * sleeves, `double` a double-breasted suit for the big ones. */
type Top = 'suit' | 'camp' | 'vest' | 'double';
type Scarf = 'head' | 'band' | 'neck';

export interface Look {
  /** One of the blue aliens (components/aliens) in these clothes: a face, hair and arms of his own, and
   * no glasses, because his eyes are the best of him. */
  alien?: AlienName;
  /** What he is made of, and his joints. */
  metal: Coat;
  joints?: Coat;
  top: Top;
  /** The suit, or the waistcoat. */
  suit?: Coat;
  shirt: Coat;
  /** The collar, when it is not cut from the same cloth. */
  collar?: Coat;
  /** A round neck instead of the long open collar. */
  tee?: boolean;
  tie?: Coat;
  trousers: Coat;
  shoes: Coat;
  glasses?: Shape;
  lens?: Coat;
  rim?: Coat;
  scarf?: Scarf;
  scarfs?: Coat;
  hat?: Coat;
  band?: Coat;
  chain?: boolean;
  moustache?: boolean;
  kind?: 'broad' | 'crocodile';
}

const LINEN = (c: string) => of(M.linen, c);
const PLAIN = (c: string) => of(M.shirt, c);
const SILK = (c: string) => of(M.ribbon, c);
const LEATHER = (c: string) => of(M.shoe, c);
const LENS = (c: string) => of(M.glass, c);
const BANDANA = (c: string) => of(M.bandana, c);
const ENAMEL = (c: string) => of(M.enamel, c);
const WHITE = LEATHER('#d6cbb6');

/** What shows of him under his shirt is his own skin. */
const alien = (who: AlienName): Pick<Look, 'alien' | 'metal'> => ({
  alien: who,
  metal: { colour: ALIENS[who].face.skin, paint: F.skin },
});

export const CREW = {
  /** An alien with his leaves combed back: flamingo pink linen, a turquoise tee, sleeves pushed up. */
  flamingo: {
    ...alien('quiff'),
    top: 'suit',
    suit: LINEN('#d9707a'),
    shirt: PLAIN('#1f8f8c'),
    tee: true,
    trousers: LINEN('#d9707a'),
    shoes: WHITE,
  },
  /** Aqua over a wide white collar, a white hat: the old mafia on holiday. */
  aqua: {
    metal: M.iron,
    top: 'suit',
    suit: LINEN('#2f9c9a'),
    shirt: PLAIN('#d8cdb8'),
    trousers: LINEN('#d8cdb8'),
    shoes: WHITE,
    glasses: 'square',
    rim: M.gold,
    hat: LINEN('#dcd2be'),
    band: SILK('#0f3f42'),
    chain: true,
  },
  /** An alien with gold rings in his fins: a shirt with palms, white bell bottoms, a red bandana. */
  palm: {
    ...alien('finring'),
    top: 'camp',
    shirt: M.palms,
    collar: PLAIN('#0f4a47'),
    trousers: LINEN('#d5c9b2'),
    shoes: LEATHER('#5a2a14'),
    scarf: 'neck',
    scarfs: BANDANA('#a11d17'),
    chain: true,
  },
  /** Ivory over a black shirt with one sun going down on it. */
  sunset: {
    metal: M.steel,
    top: 'suit',
    suit: LINEN('#d9cca8'),
    shirt: M.sunset,
    tee: true,
    trousers: LINEN('#d0683a'),
    shoes: LEATHER('#3a1a0e'),
    glasses: 'aviator',
    lens: LENS('#2a0f04'),
    rim: M.gold,
    scarf: 'neck',
    scarfs: BANDANA('#c2452a'),
  },
  /** A red alien with long veils. No jacket: a coral waistcoat, black sleeves rolled, a neckerchief. */
  coral: {
    ...alien('veil'),
    top: 'vest',
    suit: LINEN('#cf5f45'),
    shirt: PLAIN('#17131a'),
    tie: SILK('#d79a3a'),
    trousers: LINEN('#6b4a86'),
    shoes: WHITE,
    scarf: 'neck',
    scarfs: BANDANA('#d08a2c'),
  },
  /** An alien with two antennas: the fans of a beach hotel in gold thread, wide open, and plum bell bottoms. */
  deco: {
    ...alien('twin'),
    top: 'camp',
    shirt: M.deco,
    collar: PLAIN('#d8cdb8'),
    trousers: LINEN('#7a2f52'),
    shoes: LEATHER('#140d0b'),
    scarf: 'neck',
    scarfs: BANDANA('#1b5f66'),
  },
  /** The big one: lilac, double-breasted, a bandana under all that good cloth. */
  lilac: {
    kind: 'broad',
    metal: M.iron,
    top: 'double',
    suit: LINEN('#8f74a8'),
    shirt: PLAIN('#141016'),
    tie: SILK('#d9707a'),
    trousers: LINEN('#8f74a8'),
    shoes: WHITE,
    glasses: 'square',
    rim: M.gold,
    scarf: 'head',
    scarfs: BANDANA('#c65a6a'),
  },
  /** One of Jack's own kind, in mint. */
  mint: {
    kind: 'crocodile',
    metal: of(M.scales, '#5f7d2c'),
    top: 'double',
    suit: LINEN('#79b495'),
    shirt: PLAIN('#d8cdb8'),
    tie: SILK('#d0532e'),
    trousers: LINEN('#79b495'),
    shoes: WHITE,
    glasses: 'square',
    scarf: 'neck',
    scarfs: BANDANA('#d0532e'),
  },
} satisfies Record<string, Look>;
export type CrewMan = keyof typeof CREW;
export const CREWMEN = Object.keys(CREW) as CrewMan[];
const lookOf = (who: CrewMan): Look => CREW[who];

/* ── Shirts ───────────────────────────────────────────────── */

const ALL: [P3, P3] = [
  [-0.36, -0.2, -0.27],
  [0.36, 0.64, 0.32],
];
/** How far down it is open, and how wide at the neck. */
const vee = (low: number, wide = 0.1): P2[] => [
  [0, low],
  [wide, 0.5],
  [wide, 0.82],
  [-wide, 0.82],
  [-wide, 0.5],
];

/** The painted or iron chest that shows in an open shirt, and the chain on it. */
function bareChest(m: Smith, h: number, look: Look) {
  const iron: Solid = (x, y, z) =>
    Math.max(LEAN(x, y, z) + 0.004, Math.abs(x) - 0.13, 0.1 - y, -0.02 - z);
  plain(m, iron, ALL, h, look.metal);
  if (!look.chain) return;
  const line = Array.from({ length: 15 }, (_, i) => {
    const u = (i / 14) * 2 - 1;
    return front(LEAN, u * 0.092, 0.33 + 0.165 * u * u, 0.008);
  });
  m.chain(line, 0.0105, M.gold);
  const at = front(LEAN, 0, 0.305, 0.012);
  m.at(at, [PI / 2 - 0.12, 0, 0], () => {
    m.turned(
      [
        [0, -0.004],
        [0.026, -0.004],
        [0.029, 0],
        [0.026, 0.004],
        [0.02, 0.0025],
        [0, 0.0025],
      ],
      M.gold,
      36,
    );
  });
}

/** The long points of 1970, spread flat; `proud` is how far over the cloth under them. */
function longCollar(m: Smith, h: number, coat: Coat, low: number, proud: number) {
  const on: Solid = (x, y, z) => LEAN(x, y, z) - proud;
  const edge = (y: number) => (0.1 * (y - low)) / (0.5 - low);
  const y0 = Math.max(low + 0.05, 0.35);
  const wing: P2[] = [
    [edge(y0) - 0.004, y0],
    [0.094, 0.5],
    [0.104, 0.56],
    [0.158, 0.51],
    [0.208, 0.33],
  ];
  for (const s of sides) plain(m, laid(on, mirror(wing, s), 0.013, 0.005), ALL, h * 0.75, coat);
  const roll = Array.from({ length: 15 }, (_, i) => {
    const a = PI * 0.36 + (i / 14) * PI * 1.28;
    return V(Math.sin(a) * 0.106, 0.525 - 0.022 * Math.cos(a), 0.008 + Math.cos(a) * 0.102);
  });
  m.tube(roll, 0.021, coat, { seg: 44, sides: 10 });
}

function shirt(m: Smith, h: number, look: Look, proud: number) {
  m.on(CHEST, () => {
    if (look.tee) {
      // A round neck, with its ribbed edge.
      const tee: Solid = (x, y, z) =>
        carve(LEAN(x, y, z), 0.088 - Math.hypot(x, (y - 0.56) * 1.05, (z - 0.03) * 0.5), 0.006);
      plain(m, tee, ALL, h, look.shirt);
      const n = 26;
      const rib = Array.from({ length: n }, (_, i) => {
        const a = (i / n) * PI * 2;
        const [x, z] = [Math.sin(a) * 0.086, 0.012 + Math.cos(a) * 0.086];
        return V(x, 0.518 - 0.04 * Math.max(0, Math.cos(a)), z);
      });
      m.tube(rib, 0.0085, look.shirt, { seg: 60, sides: 8, closed: true });
      return;
    }
    const low = look.top === 'camp' ? 0.17 : 0.2;
    bareChest(m, h, look);
    const open = outline(vee(low));
    const cloth: Solid = (x, y, z) => {
      const d = LEAN(x, y, z) - 0.007;
      return carve(Math.max(d, -d - Math.max(0.03, h * 1.75)), -Math.max(open(x, y), -z), 0.006);
    };
    if (look.top !== 'camp') plain(m, cloth, ALL, h, look.shirt);
    longCollar(m, h, look.collar ?? look.shirt, low, proud);
  });
}

/* ── The suit, worn open ──────────────────────────────────── */

const COAT: Solid = (x, y, z) => LEAN(x, y, z) - 0.027;
/** Half as wide as it hangs open, by height on the chest. */
const gapeAt = (y: number) =>
  0.062 + 0.05 * smooth(0.15, 0.5, y) + 0.05 * smooth(0, -0.36, y) + 0.012 * smooth(0.05, -0.05, y);

/** What hangs from the chest over the hips in one piece, `to` how low (from the chest) and how wide.
 * `h`: in cloth thinner than the net it is cut from the lining would show through. */
function hanging(
  h: number,
  over: Solid,
  { to, top, flare, open }: { to: number; top: P2; flare: number; open: Solid },
): Solid {
  const skirt: Solid = (x, y, z) => {
    const u = Math.min(1, Math.max(0, (0.0 - y) / 0.38));
    const r = 1 + 0.03 * u * Math.sin(Math.atan2(x, z) * 5 + 0.7);
    // It begins inside the waist, so that no edge shows there.
    const out = (0.84 + 0.16 * smooth(0.05, -0.08, y)) * r;
    const [rx, rz] = [(top[0] + flare * u) * out, (top[1] + flare * u) * out];
    return Math.max((Math.hypot(x / rx, (z - 0.006) / rz) - 1) * 0.17, y - 0.05);
  };
  const whole = body([
    [(x, y, z) => Math.max(over(x, y, z), -0.12 - y), 0],
    [skirt, 0.06],
  ]);
  const thick = Math.max(0.027, h * 1.75);
  return (x, y, z) => {
    const d = whole(x, y, z);
    return carve(carve(Math.max(d, -d - thick), to - y, 0.01), open(x, y, z), 0.007);
  };
}
/** Lower than it reaches, or it would tear in the middle where the legs part. */
const HANGS = -0.27;
/** Sewn to the chest, it goes with the hips below the waist, and with each thigh lower down. */
function hung(m: Smith, F: Frame, build: () => void) {
  const thighs = sides.map((s, i) => m.along(LEGS + i * 3, V(-F.hip.x * s, F.waist - F.hip.y, 0)));
  const hips = m.along(HIPS, V(0, F.waist, 0));
  m.soft(
    CHEST,
    [hips, ...thighs],
    (x, y, z) => {
      const low = smooth(0.06, -0.12, y);
      const [a, b] = pull(x, y + F.waist, z, HANGS);
      return [low - a - b, a, b];
    },
    build,
  );
}
const LONG: [P3, P3] = [
  [-0.38, -0.44, -0.3],
  [0.38, 0.64, 0.32],
];

function openJacket(m: Smith, h: number, coat: Coat, lining: Coat) {
  const cloth = hanging(h, COAT, {
    to: -0.375,
    top: [0.2, 0.163],
    flare: 0.042,
    open: (x, y, z) => (z > 0 ? gapeAt(y) - Math.abs(x) : -1),
  });
  hung(m, GUNMAN, () => wool(m, cloth, LONG, h, coat, round(0.22)));
  m.on(CHEST, () => {
    // Broad lapels that end in a point, wider than any the Mafia wears at home.
    for (const s of sides) {
      const lapel: P2[] = [
        [0.06, 0.045],
        [0.108, 0.5],
        [0.15, 0.47],
        [0.238, 0.452],
        [0.205, 0.33],
      ];
      wool(m, laid(COAT, mirror(lapel, s), 0.013), ALL, h * 0.85, coat, along(0.3, 0.95));
    }
    const roll = Array.from({ length: 13 }, (_, i) => {
      const a = PI * 0.42 + (i / 12) * PI * 1.16;
      return V(Math.sin(a) * 0.114, 0.508 - 0.03 * Math.cos(a), 0.004 + Math.cos(a) * 0.114);
    });
    m.tube(roll, 0.018, coat, { seg: 40, sides: 10 });
    // A silk square in the breast pocket.
    const square: P2[] = [
      [0.168, 0.2],
      [0.17, 0.25],
      [0.184, 0.232],
      [0.197, 0.258],
      [0.21, 0.234],
      [0.216, 0.2],
    ];
    plain(m, laid(COAT, square, 0.012, 0.004), ALL, h * 0.6, lining);
  });
  sides.forEach((s, i) => {
    const { upper, fore } = GUNMAN.arms[i];
    const bone = LIMBS + i * 3;
    m.on(bone, () =>
      wool(
        m,
        (x, y, z) =>
          Math.min(
            rod([-s * 0.012, 0, 0], [0, -upper, 0], 0.089, 0.076)(x, y, z),
            egg([0, -0.01, 0], [0.092, 0.084, 0.095])(x, y, z),
          ),
        [
          [-0.14, -upper - 0.11, -0.13],
          [0.14, 0.12, 0.13],
        ],
        h * 1.1,
        coat,
        round(0.09),
      ),
    );
    m.on(bone + 1, () => {
      // Pushed up over the elbow: it lies in rolls, and the lining shows.
      const end = -fore * 0.36;
      const sleeve: Solid = (x, y, z) => {
        const bunch = 0.0065 * Math.sin(y * 165 + x * 26 + z * 18);
        return Math.max(rod([0, 0, 0], [0, -fore, 0], 0.079, 0.071)(x, y, z) - bunch, end - y);
      };
      wool(
        m,
        sleeve,
        [
          [-0.11, end - 0.02, -0.11],
          [0.11, 0.11, 0.11],
        ],
        h * 0.9,
        coat,
        round(0.08),
      );
      m.at(V(0, end + 0.004, 0), [PI / 2 + 0.08, 0, 0], () => m.ring(0.066, 0.014, lining));
    });
  });
}

/* ── A loose shirt ────────────────────────────────────────── */

function campShirt(m: Smith, h: number, coat: Coat) {
  const loose: Solid = (x, y, z) => LEAN(x, y, z) - 0.02 - 0.012 * smooth(0.25, -0.1, y);
  const open = outline(vee(0.17));
  const cloth = hanging(h, loose, {
    to: -0.3,
    top: [0.198, 0.162],
    flare: 0.03,
    open: (x, y, z) => -Math.max(open(x, y), -z),
  });
  hung(m, GUNMAN, () => plain(m, cloth, LONG, h, coat));
  m.on(CHEST, () => {
    for (const y of [0.12, 0.03, -0.06]) button(m, loose, 0, y, 0.0095, M.gold);
  });
  sides.forEach((s, i) => {
    const { upper } = GUNMAN.arms[i];
    const bone = LIMBS + i * 3;
    m.on(bone, () => {
      const end = -upper * 0.66;
      // Wide at its hem, and hollow there.
      const sleeve: Solid = (x, y, z) => {
        const u = Math.min(1, Math.max(0, y / end));
        const d = Math.min(
          rod([-s * 0.012, 0, 0], [0, -upper, 0], 0.084, 0.094)(x, y, z),
          egg([0, -0.01, 0], [0.088, 0.082, 0.092])(x, y, z),
        );
        return Math.max(
          d - 0.004 * u * Math.sin(Math.atan2(x, z) * 5),
          -d - 0.024 - (1 - u),
          end - y,
        );
      };
      plain(
        m,
        sleeve,
        [
          [-0.13, end - 0.02, -0.13],
          [0.13, 0.12, 0.13],
        ],
        h,
        coat,
      );
      m.bar(V(0, end + 0.09, 0), V(0, -upper, 0), 0.05, 0.036, M.iron, 24);
      m.at(V(0, -upper * 0.8, 0), [PI / 2, 0, 0], () => m.ring(0.045, 0.006, M.brass));
    });
  });
}

/* ── Bandanas ─────────────────────────────────────────────── */

/** The knot and its two loose ends. `long` for a headband's. */
function knot(m: Smith, at: THREE.Vector3, turn: P3, coat: Coat, long: number) {
  m.at(at, turn, () => {
    m.ball(0.021, coat, V(), V(1.15, 0.9, 0.85));
    m.both((s) => {
      const end = (a: number, u: number) => {
        const w = (0.008 + 0.021 * Math.sin(Math.min(1, u * 1.25) * PI * 0.62)) * a;
        return V(
          s * (0.012 + 0.03 * u + 0.018 * u * u * (s > 0 ? 1.5 : 0.7)) + w,
          -long * u * (s > 0 ? 1 : 0.8) - 1,
          0.004 + 0.022 * Math.sin(u * 5 + s) * u + 0.006 * a * a,
        );
      };
      m.at(V(0, 1, 0), [0, 0, 0], () =>
        m.plate((a, u) => end(a, u), [-1, 1], [0, 1], 0.005, coat, { nu: 14, nv: 24 }),
      );
    });
  });
}

function bandana(m: Smith, f: Face, kind: Scarf, coat: Coat, h: number, look: Look) {
  const big = f === BOSS_FACE;
  if (kind === 'neck') {
    // Tied round the throat, over the open collar.
    const croc = look.kind === 'crocodile';
    const [r, y, z, deep] = croc ? [0.232, 0.575, 0.045, 1.13] : [0.083, 0.545, 0.018, 1];
    m.on(CHEST, () => {
      const loop = Array.from({ length: 24 }, (_, i) => {
        const a = (i / 24) * PI * 2;
        const c = Math.cos(a);
        return V(Math.sin(a) * r, y - 0.022 * c, z + c * r * deep);
      });
      for (const [d, t] of [
        [0, 0.017],
        [0.018, 0.014],
      ])
        m.tube(
          loop.map((p) => p.clone().add(V(0, d, 0))),
          t,
          coat,
          { seg: 70, sides: 10, closed: true },
        );
      knot(m, V(0.02, y - 0.026, z + r * deep + 0.018), [-0.25, 0.2, 0], coat, croc ? 0.15 : 0.115);
    });
    return;
  }
  m.on(HEAD, () => {
    const [a, b, c] = [f.head[0], f.head[1], big ? 0.18 : 0.17];
    const box3: [P3, P3] = [
      [-a - 0.05, 0.1, -b - 0.06],
      [a + 0.05, 0.3 + c, b + 0.06],
    ];
    // Low on the neck behind, straight over the glasses ahead.
    const rim = f.eyes + 0.036;
    const hem = (z: number) => rim - 0.075 * smooth(0.02, -b, z);
    const skin: Solid = (x, y, z) => f.skull(x, y, z) - 0.008;
    if (kind === 'head') {
      const pleat = (x: number, z: number) => 0.0022 * Math.sin(Math.atan2(x, z) * 13);
      plain(m, (x, y, z) => Math.max(skin(x, y, z) - pleat(x, z), hem(z) - y), box3, h * 0.8, coat);
    } else
      plain(
        m,
        (x, y, z) => Math.max(skin(x, y, z) - 0.002, Math.abs(y - hem(z) - 0.019) - 0.019),
        box3,
        h * 0.7,
        coat,
      );
    const n = 30;
    const line = Array.from({ length: n }, (_, i) => {
      const t = (i / n) * PI * 2;
      const way = V(Math.sin(t), 0, Math.cos(t));
      const y = hem(way.z * b);
      return leaves(skin, V(0, y, 0), way, 0.3);
    });
    m.tube(line, 0.0075, coat, { seg: 80, sides: 8, closed: true });
    const back = leaves(skin, V(0, hem(-1) + 0.006, 0), V(-0.35, 0, -1).normalize(), 0.3);
    knot(
      m,
      back.add(V(-0.004, 0, -0.01)),
      [0.1, PI + 0.35, 0],
      coat,
      kind === 'band' ? 0.26 : 0.17,
    );
  });
}

/* ── Putting one together ─────────────────────────────────── */

function moustache(m: Smith) {
  const dark = PLAIN('#1a100b');
  m.both((s) => {
    const p = ([x, y]: P2) =>
      leaves(GUNMAN_FACE.skull, V(x * s, y, 0), V(0, 0, 1), 0.3).add(V(0, 0, 0.004));
    const line = (
      [
        [0.002, 0.196],
        [0.02, 0.196],
        [0.036, 0.186],
        [0.045, 0.171],
      ] as P2[]
    ).map(p);
    m.tube(line, 0.0095, dark, { seg: 22, sides: 9 });
    m.ball(0.0088, dark, line[3]);
  });
}

/** A gold watch on the left wrist, over a bare forearm. */
const watch = (m: Smith, fore: number) =>
  m.on(LIMBS + 1, () => {
    m.at(V(0, -fore * 0.8, 0), [PI / 2, 0, 0], () => {
      m.ring(0.043, 0.0095, M.gold);
    });
    m.at(V(0.047, -fore * 0.8, 0), [0, 0, -PI / 2], () => {
      m.turned(
        [
          [0, -0.006],
          [0.024, -0.006],
          [0.026, 0.004],
          [0.021, 0.009],
          [0, 0.009],
        ],
        M.gold,
        28,
      );
      m.ball(0.0185, M.glass, V(0, 0.008, 0), V(1, 0.2, 1));
    });
  });

/** A short glass of Jack's golden juice in his right hand. */
function tumbler(m: Smith, k: number) {
  m.on(LIMBS + 5, () =>
    m.at(V(0, 0.028, REACH * k), [0, 0, 0], () => {
      m.turned(
        [
          [0, -0.07],
          [0.03, -0.07],
          [0.036, 0.05],
          [0.0, 0.05],
        ],
        M.juice,
        28,
      );
      for (const y of [-0.07, 0.062])
        m.at(V(0, y, 0), [PI / 2, 0, 0], () => m.ring(y < 0 ? 0.03 : 0.037, 0.0035, M.gold));
    }),
  );
}

/** What of the Mafia's own cloth and iron becomes what on him. */
function dyes(look: Look) {
  const map = new Map<Coat, Coat>([
    [M.iron, look.metal],
    [M.brass, look.joints ?? M.gold],
    [M.shoe, look.shoes],
    [M.shirt, look.shirt],
    [M.suit, look.suit ?? look.shirt],
    [M.black, look.suit ?? look.trousers],
    [M.oxblood, look.tie ?? M.ribbon],
    [M.ribbon, look.tie ?? M.ribbon],
    [M.glass, look.lens ?? M.glass],
    [JACK.scales, look.metal],
    [JACK.shade, M.glass],
    [JACK.gold, M.gold],
    [JACK.tooth, LEATHER(JACK.tooth.colour)],
    [JACK.gum, LEATHER(JACK.gum.colour)],
  ]);
  return (c: Coat) => map.get(c) ?? c;
}

/** How big a cell of the cloth is (m), by how fine he is drawn. */
const fineness = (m: Smith, wide = false) =>
  (m.fine > 0.6 ? 0.0068 : m.fine > 0.35 ? 0.0155 : 0.0255) * (wide ? 1.24 : 1);

const BELL = { wide: [0.1, 0.08, 0.138] as [number, number, number], bell: true };

/** Head and arms of an alien, in the place of a robot's. */
function alienSelf(m: Smith, F: Frame, who: AlienName, holds: [Hold, Hold]) {
  m.on(HEAD, () => m.ready(alienHead(who, m.fine).scale(1.38, 1.38, 1.38).translate(0, 0.205, 0)));
  sides.forEach((s, i) => {
    const hold = holds[i] === 'gun' ? 'gun' : 'easy';
    const { forearm, hand: paw } = alienArm(who, s, F.arms[i].fore, hold, m.fine);
    m.on(LIMBS + i * 3 + 1, () => m.ready(forearm));
    m.on(LIMBS + i * 3 + 2, () => m.ready(paw));
  });
}

function slim(m: Smith, F: Frame, look: Look, holds: [Hold, Hold]) {
  const h = fineness(m);
  const own = dyes(look);
  m.dye = own;
  if (look.alien) alienSelf(m, F, look.alien, holds);
  else
    m.on(HEAD, () =>
      guestHead(m, {
        hat: false,
        shape: look.glasses ?? 'square',
        rim: look.rim ?? M.blued,
        metal: look.metal,
        ribs: M.blued,
        pane: look.glasses === 'aviator' ? 0.04 : 0.036,
      }),
    );
  if (look.moustache) m.on(HEAD, () => moustache(m));
  if (look.hat) {
    const { hat, band = M.ribbon } = look;
    m.dye = (c) => (c === M.black ? hat : c === M.ribbon ? band : c);
    m.on(HEAD, () => fedora(m, GUNMAN_FACE, -0.05));
    m.dye = own;
  }
  if (look.top === 'vest') {
    gunmanChest(m, h);
    sides.forEach((_, i) => {
      gunmanArm(m, i, F, h, holds[i], !!look.alien);
    });
  } else {
    shirt(m, h, look, look.top === 'suit' ? 0.041 : 0.022);
    if (look.top === 'suit') openJacket(m, h, look.suit as Coat, look.shirt);
    else campShirt(m, h, look.shirt);
    sides.forEach((s, i) => {
      if (look.alien) return;
      const { fore } = F.arms[i];
      m.on(LIMBS + i * 3 + 1, () => bareForearm(m, s, fore, h));
      m.on(LIMBS + i * 3 + 2, () => hand(m, s, GUNMAN_HAND, holds[i]));
    });
  }
  watch(m, F.arms[0].fore);
  // The belt.
  if (look.top !== 'camp')
    m.on(HIPS, () => {
      const loop = Array.from({ length: 24 }, (_, i) => {
        const a = (i / 24) * PI * 2;
        return V(Math.sin(a) * 0.186, 0.095, Math.cos(a) * 0.143 + 0.004);
      });
      for (const d of [-0.012, 0, 0.012])
        m.tube(
          loop.map((p) => p.clone().add(V(0, d, 0))),
          0.0085,
          LEATHER('#2a130a'),
          { seg: 60, sides: 7, closed: true },
        );
      m.at(V(0, 0.095, 0.158), [0, 0, 0], () => m.block([0.058, 0.044, 0.012], V(), M.gold, 0.25));
    });
  // His trousers are cut like the gunman's, and dyed on their own.
  m.dye = (c) => (c === M.black ? look.trousers : own(c));
  trousers(m, F, { ...GUNMAN_LEGS, ...BELL }, h);
  m.dye = null;
  if (look.scarf) bandana(m, GUNMAN_FACE, look.scarf, look.scarfs as Coat, h, look);
}

/** A crocodile's head beside a man's body. */
const SNOUT = 0.86;
const BROAD: Frame = BOSS;
const HEADROOM: Frame = { ...BOSS, neck: V(0, 0.57, 0.06) };

function wide(m: Smith, F: Frame, look: Look, holds: [Hold, Hold]) {
  const h = fineness(m, true);
  const own = dyes(look);
  m.dye = own;
  if (look.kind === 'crocodile')
    m.on(HEAD, () =>
      m.at(
        V(),
        [0, 0, 0],
        () => jackHead(m, m.fine > 0.6 ? 0.0085 : m.fine > 0.35 ? 0.022 : 0.034),
        V(SNOUT, SNOUT, SNOUT),
      ),
    );
  else m.on(HEAD, () => broadHead(m));
  broadSuit(m, F, h, holds, { wide: [0.152, 0.118, 0.172], bell: true });
  m.dye = null;
  if (look.scarf) bandana(m, BOSS_FACE, look.scarf, look.scarfs as Coat, h, look);
}

/** `glass`: he has a drink in his right hand. */
export const crewBody = (who: CrewMan, glass: boolean): Body => bodyOf(lookOf(who), glass);

/** Anybody else in clothes of this cut (components/sky-lab/people.ts). */
export function bodyOf(look: Look, glass = false): Body {
  const big = look.kind !== undefined;
  const holds: [Hold, Hold] = ['easy', glass ? 'gun' : 'easy'];
  return {
    frame: look.kind === 'crocodile' ? HEADROOM : big ? BROAD : GUNMAN,
    skin: mafiaSkin,
    build(m, F) {
      (big ? wide : slim)(m, F, look, holds);
      if (glass) tumbler(m, big ? BOSS_HAND : GUNMAN_HAND);
    },
  };
}

/** How big each is in a room drawn for robots of 1.8 m. */
export const crewTall = (who: CrewMan) => (lookOf(who).kind ? 1.1 : 1.02);
export const isBroad = (who: CrewMan) => lookOf(who).kind !== undefined;

export const crewRobot = (who: CrewMan, env: THREE.Texture | null, fine = 1, glass = false) =>
  new TowerRobot(crewBody(who, glass), env, fine);
