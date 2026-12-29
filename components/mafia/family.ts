/**
 * The Robot Mafia at table (docs/specs/drive-mafia-restaurant.md): the same black iron and good cloth as
 * the two made men, without their guns. A gunman can wear his jacket, or take his hat off, or tuck a
 * white napkin in; the waiter has a white jacket and a long apron.
 */

import * as THREE from 'three';
import { carve, egg, type P3, rod, type Solid } from '@/components/dali/solids';
import { type Body, CHEST, HEAD, HIPS, LIMBS, TowerRobot } from '@/components/tower/robots';
import { type Coat, type Form, PI, Smith, V } from '@/components/tower/smith';
import { type Guise, guestHead } from './heads';
import {
  along,
  BOSS,
  boss,
  button,
  collarAndTie,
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
  round,
  trousers,
  wool,
} from './made-men';
import { M, mafiaSkin } from './skin';

export type Diner = 'boss' | 'vest' | 'jacket' | 'elder' | 'bookkeeper' | 'waiter';
const sides = [1, -1] as const;

const FULL: Solid = (x, y, z) => LEAN(x, y, z) - 0.024;
const OPEN = outline([
  [0.008, 0.08],
  [0.1, 0.5],
  [0.1, 0.8],
  [-0.1, 0.8],
  [-0.1, 0.5],
  [-0.024, 0.08],
]);
const CLOTH: Solid = (x, y, z) => {
  const d = FULL(x, y, z);
  return carve(Math.max(d, -d - 0.03, -0.12 - y), -Math.max(OPEN(x, y), -z), 0.006);
};

/** A jacket of one row of buttons over shirt and tie. */
export function jacket(
  m: Smith,
  h: number,
  coat: Coat,
  tie: Coat,
  [left, right]: [Hold, Hold] = ['easy', 'gun'],
) {
  const all: [P3, P3] = [
    [-0.36, -0.16, -0.27],
    [0.36, 0.62, 0.3],
  ];
  m.on(CHEST, () => {
    plain(m, (x, y, z) => Math.max(LEAN(x, y, z), -y, Math.abs(x) - 0.15), all, h * 1.2, M.shirt);
    collarAndTie(m, LEAN, [0.505, 0.012, 0.074], tie, [0.03, 0.06], h * 0.85);
    wool(m, CLOTH, all, h, coat, round(0.22));
    for (const s of sides) {
      const lapel: [number, number][] = [
        [s > 0 ? -0.012 : 0.02, 0.078],
        [0.098, 0.5],
        [0.13, 0.455],
        [0.2, 0.43],
        [0.176, 0.35],
      ];
      wool(m, laid(FULL, mirror(lapel, s), 0.013), all, h * 0.85, coat, along(0.3, 0.95));
    }
    const roll = Array.from({ length: 13 }, (_, i) => {
      const a = PI * 0.4 + (i / 12) * PI * 1.2;
      return V(Math.sin(a) * 0.1, 0.515 - 0.03 * Math.cos(a), 0.008 + Math.cos(a) * 0.1);
    });
    m.tube(roll, 0.019, coat, { seg: 40, sides: 10 });
    for (const y of [0.045, -0.035]) button(m, FULL, 0.0, y, 0.0125, M.blued);
  });
  // Its skirt, short enough to sit in.
  m.on(HIPS, () => {
    const skirt: Solid = (x, y, z) => {
      const u = Math.min(1, Math.max(0, (0.1 - y) / 0.24));
      const d = (Math.hypot(x / (0.198 + 0.02 * u), (z - 0.005) / (0.158 + 0.018 * u)) - 1) * 0.16;
      return Math.max(d, -d - 0.022, y - 0.11, -0.13 - y);
    };
    wool(
      m,
      skirt,
      [
        [-0.27, -0.16, -0.24],
        [0.27, 0.14, 0.24],
      ],
      h,
      coat,
      round(0.22),
    );
  });
  sides.forEach((s, i) => {
    const { upper, fore } = GUNMAN.arms[i];
    const bone = LIMBS + i * 3;
    m.on(bone, () =>
      wool(
        m,
        (x, y, z) =>
          Math.min(
            rod([-s * 0.012, 0, 0], [0, -upper, 0], 0.084, 0.07)(x, y, z),
            egg([0, -0.01, 0], [0.086, 0.08, 0.09])(x, y, z),
          ),
        [
          [-0.13, -upper - 0.1, -0.12],
          [0.13, 0.12, 0.12],
        ],
        h * 1.1,
        coat,
        round(0.085),
      ),
    );
    m.on(bone + 1, () => {
      const end = -fore * 0.82;
      const f = rod([0, 0, 0], [0, -fore, 0], 0.071, 0.054);
      wool(
        m,
        (x, y, z) => Math.max(f(x, y, z), end - y),
        [
          [-0.1, end - 0.02, -0.1],
          [0.1, 0.1, 0.1],
        ],
        h * 1.1,
        coat,
        round(0.07),
      );
      m.bar(V(0, end + 0.02, 0), V(0, end - 0.026, 0), 0.05, 0.048, M.shirt, 24);
      m.ball(0.008, M.gold, V(s * 0.05, end - 0.012, 0), V(0.6, 1, 1));
      m.bar(V(0, end, 0), V(0, -fore, 0), 0.03, 0.028, M.blued, 16);
    });
    m.on(bone + 2, () => hand(m, s, GUNMAN_HAND, s > 0 ? left : right));
  });
}

/** A big white napkin tucked into the collar. */
function napkin(m: Smith) {
  const f: Form = (a, u) => {
    const w = 0.05 + 0.125 * u;
    const y = 0.5 - 0.36 * u;
    const x = Math.sin(a) * w * 1.15;
    const fold = 0.008 * u * Math.sin(a * 5 + 1.2);
    return V(x, y - 0.05 * u * Math.cos(a), 0.095 + 0.115 * Math.sin(u * 1.9) - x * x * 1.6 + fold);
  };
  m.on(CHEST, () => m.plate(f, [-1.35, 1.35], [0, 1], 0.006, WHITE, { nu: 40, nv: 26 }));
}
const WHITE: Coat = { colour: '#c9c0ae', paint: 4 };

/** From his belt to his shins. */
function apron(m: Smith) {
  m.on(HIPS, () => {
    const f: Form = (a, u) => {
      const down = (1 - u) / 2;
      const r = 1 + 0.1 * down + 0.03 * down * Math.sin(a * 11);
      return V(Math.sin(a) * 0.205 * r, 0.1 - 0.78 * down, Math.cos(a) * 0.175 * r + 0.012);
    };
    m.plate(f, [-1.75, 1.75], [-1, 1], 0.007, WHITE, { nu: 70, nv: 24 });
    m.at(V(0, 0.095, 0.004), [PI / 2, 0, 0], () => m.ring(0.192, 0.011, WHITE), V(1, 0.86, 1));
  });
}

/** In lamplight and black and white, pale ribs on a black face read as bared teeth: here they are dark. */
const DARK: Guise = { hat: true, shape: 'square', rim: M.blued, metal: M.iron, ribs: M.blued };
const PALE: Guise = { hat: false, shape: 'round', rim: M.brass, metal: M.steel, ribs: M.iron };

const LOOK: Record<Exclude<Diner, 'boss'>, (m: Smith, h: number) => void> = {
  vest(m, h) {
    m.on(HEAD, () => guestHead(m, DARK));
    gunmanChest(m, h);
    sides.forEach((s, i) => gunmanArm(m, i, GUNMAN, h, s > 0 ? 'easy' : 'gun'));
  },
  jacket(m, h) {
    m.on(HEAD, () => guestHead(m, DARK));
    jacket(m, h, M.black, M.ribbon);
  },
  elder(m, h) {
    m.on(HEAD, () => guestHead(m, PALE));
    gunmanChest(m, h);
    sides.forEach((s, i) => gunmanArm(m, i, GUNMAN, h, s > 0 ? 'easy' : 'gun'));
    napkin(m);
  },
  bookkeeper(m, h) {
    m.on(HEAD, () => guestHead(m, PALE));
    gunmanChest(m, h);
    sides.forEach((s, i) => gunmanArm(m, i, GUNMAN, h, s > 0 ? 'easy' : 'gun'));
  },
  waiter(m, h) {
    m.on(HEAD, () => guestHead(m, { ...PALE, rim: M.blued }));
    jacket(m, h, WHITE, M.black);
    apron(m);
  },
};

function bodyOf(who: Diner): Body {
  if (who === 'boss') return { frame: BOSS, build: (m, F) => boss(m, F, false), skin: mafiaSkin };
  return {
    frame: GUNMAN,
    skin: mafiaSkin,
    build(m) {
      const h = m.fine > 0.6 ? 0.0068 : 0.017;
      LOOK[who](m, h);
      trousers(m, GUNMAN, GUNMAN_LEGS, h);
    },
  };
}

/** How big each is in a room drawn for robots of 1.8 m. */
export const TALL: Record<Diner, number> = {
  boss: 1.13,
  vest: 1,
  jacket: 1.02,
  elder: 0.98,
  bookkeeper: 0.98,
  waiter: 1,
};

/** `twin`: one of his kind who is there already, to share his shape. */
export function diner(
  who: Diner,
  env: THREE.Texture | null = null,
  fine = 1,
  twin?: TowerRobot,
): TowerRobot {
  const r = new TowerRobot(bodyOf(who), env, fine, twin);
  r.group.scale.setScalar(TALL[who]);
  return r;
}
/** The bone of his left (0) or right (1) hand. */
export const handOf = (r: TowerRobot, i: 0 | 1) => r.bones[LIMBS + 2 + i * 3];

/**
 * Only a right hand, closed, and the sleeve it comes out of: what you see of yourself over a plate. His
 * fingers go along +z, the sleeve back along -z, and what he holds runs through the fist along y.
 */
export function ownHand(env: THREE.Texture | null, fine = 1): THREE.Mesh {
  const m = new Smith(fine, 1);
  m.on(0, () => {
    hand(m, -1, GUNMAN_HAND, 'gun');
    m.bar(V(0, 0, -0.012), V(0, 0, -0.09), 0.03, 0.034, M.blued, 18);
    m.bar(V(0, 0, -0.055), V(0, 0, -0.12), 0.05, 0.054, M.shirt, 28);
    m.bar(V(0, 0, -0.08), V(0, 0, -0.6), 0.06, 0.09, M.black, 28);
  });
  const g = m.finish();
  g.deleteAttribute('skinIndex');
  g.deleteAttribute('skinWeight');
  return new THREE.Mesh(g, mafiaSkin(env, { value: 1 }));
}
