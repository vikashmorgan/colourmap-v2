/**
 * Trousers for the robots (docs/specs/drive-mothership.md, "The bare robots"), asked 2026-12-27:
 * "Give robots pants rather than letting them look like they're wearing a Speedo."
 *
 * Each pair is one piece of cloth from the belt to the hem, sewn down the middle and bent by the hips,
 * the thighs and the shins, so there is no seam where a leg meets the body. In the hips' own space:
 * +x their left, +z the way they face, the waist at 0.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { bent } from '@/components/mothership/bend';
import { BELT, DYE } from '@/components/mothership/cowboy';
import { HIP_JOINT, type HungLimb, LEG } from '@/components/mothership/lantern-suit';
import type { Mats } from '@/components/mothership/metals';
import {
  cord,
  crease,
  ease,
  mix,
  noise,
  Piece,
  type Point,
  sheet,
  strap,
  through,
  type Wear,
} from '@/components/mothership/tailor';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** `straight` ones fall loose to the ankle and are turned up, over metal feet; `boots` blouse into the
 * bucket boots of rebel-robot.ts; `biker` ones are narrow and go into tall boots (biker-jackets.ts);
 * `army` ones are fuller at the thigh and go into a soldier's boots (army-coats.ts); `space` ones belong to
 * a pressure suit, with bellows at the knee; `flared` ones are narrow to the knee and wide over the foot
 * (drive-groovy-clothes.md). */
export type TrouserCut = 'straight' | 'boots' | 'biker' | 'army' | 'space' | 'flared';

/** How wide each cut is round the leg (m) at each height under the waist. */
const LINE: Record<TrouserCut, Point[]> = {
  straight: [
    [0.114, 0.052],
    [0.114, -0.05],
    [0.115, -0.13],
    [0.116, -0.19],
    [0.117, -0.225],
    [0.118, -0.3],
    [0.109, -0.42],
    [0.103, -0.55],
    [0.102, -0.68],
    [0.105, -0.8],
    [0.108, -0.862],
    [0.117, -0.858],
    [0.116, -0.8],
    [0.108, -0.794],
  ],
  boots: [
    [0.114, 0.052],
    [0.114, -0.05],
    [0.115, -0.13],
    [0.117, -0.19],
    [0.118, -0.225],
    [0.12, -0.3],
    [0.116, -0.41],
    [0.112, -0.48],
    [0.1, -0.55],
  ],
  biker: [
    [0.112, 0.052],
    [0.112, -0.05],
    [0.113, -0.13],
    [0.114, -0.19],
    [0.113, -0.225],
    [0.108, -0.3],
    [0.097, -0.42],
    [0.092, -0.5],
    [0.09, -0.58],
    [0.084, -0.66],
  ],
  army: [
    [0.114, 0.052],
    [0.114, -0.05],
    [0.116, -0.13],
    [0.12, -0.19],
    [0.122, -0.225],
    [0.122, -0.3],
    [0.108, -0.42],
    [0.097, -0.5],
    [0.092, -0.58],
    [0.084, -0.66],
  ],
  space: [
    [0.114, 0.052],
    [0.114, -0.05],
    [0.118, -0.13],
    [0.124, -0.19],
    [0.127, -0.225],
    [0.13, -0.32],
    [0.122, -0.42],
    [0.116, -0.5],
    [0.118, -0.58],
    [0.12, -0.64],
    [0.108, -0.71],
    [0.085, -0.77],
  ],
  flared: [
    [0.112, 0.052],
    [0.112, -0.05],
    [0.113, -0.13],
    [0.114, -0.19],
    [0.113, -0.225],
    [0.107, -0.3],
    [0.094, -0.42],
    [0.087, -0.53],
    [0.093, -0.64],
    [0.112, -0.75],
    [0.138, -0.86],
    [0.158, -0.945],
    [0.161, -0.962],
    [0.154, -0.95],
  ],
};

/** Round one half: this much of it is outside, the rest lies against the other half. */
const OUTER = 0.7;
const DETAIL: [number, number] = [48, 69];
/**
 * Where the two halves part (m under the waist): low, in a short level piece like jeans, not a sharp V
 * (asked 2026-12-27: "a bit of a horizontal line … a little horizontal gap that's a bit lower").
 */
export const FORK = [-0.196, -0.222] as const;
/** Half as wide as that level piece is (m). */
const LEVEL = 0.028;

/** On one half, the left one: `u` round it from the front of the middle seam, at height y. */
function half(u: number, y: number, r: number) {
  const out = u < OUTER;
  const q = out ? u / OUTER : (u - OUTER) / (1 - OUTER);
  // Over the fork it is half of the body, flat against the other half.
  const wide = mix(0.17, 0.232, ease(y, 0.05, -0.15));
  const a = q * Math.PI;
  const deep = mix(0.134, 0.142, ease(y, 0.05, -0.1));
  // The seat is a little fuller than the front.
  const seat = 1 + 0.12 * ease(y, 0.03, -0.09);
  // In front it goes in again, down to the fork, so nothing bulges between the legs.
  const flat = 1 - 0.24 * ease(y, -0.08, FORK[0]) * ease(Math.cos(a), 0.1, 0.8);
  const body = out
    ? V(
        Math.sin(a) * wide,
        y,
        Math.cos(a) * deep * flat * mix(1, seat, ease(Math.cos(a), 0.2, -0.8)),
      )
    : V(0, y, mix(-deep * seat, deep * (1 - 0.24 * ease(y, -0.08, FORK[0])), q));
  // Under it, a leg, a little flat on the inside at the top to leave room for the other one.
  const b = out ? mix(-0.85, Math.PI + 0.85, q) : mix(Math.PI + 0.85, Math.PI * 2 - 0.85, q);
  const mid = HIP_JOINT[0] + Math.max(0, r - 0.117);
  const room = mix((mid - LEVEL) / r, 1, ease(y, -0.3, -0.5));
  const leg = V(
    mid + Math.sin(b) * r * (Math.sin(b) < 0 ? Math.min(1, room) : 1),
    y,
    Math.cos(b) * r * 1.05,
  );
  // The thighs grow out of the body from the hip down; the middle stays whole down to the fork.
  const middle = out ? 1 - ease(Math.sin(a), 0.05, 0.6) : 1;
  return body.lerp(leg, ease(y, mix(-0.06, FORK[0], middle), FORK[1]));
}

/**
 * How much of a point goes with its own thigh, with its shin and with the other thigh; the rest stays
 * with the hips. The middle goes half with both, so it comes along when they sit.
 */
export function pull(x: number, y: number): [number, number, number] {
  const under = ease(y, FORK[0] - 0.005, FORK[1] - 0.03);
  const own = mix(ease(Math.abs(x), 0, 0.09), 1, under);
  const thigh = ease(y, 0, -0.2);
  const shin = ease(y, HIP_JOINT[1] - LEG[0] + 0.07, HIP_JOINT[1] - LEG[0] - 0.08);
  const both = 0.3 * thigh * (1 - own);
  return [(thigh * own + both) * (1 - shin), thigh * own * shin, both];
}

/** One half of the cloth, as it hangs. */
function cloth(cut: TrouserCut, side: 1 | -1, wear: Wear) {
  const line = through(LINE[cut]);
  const hem = LINE[cut][LINE[cut].length - 1][1];
  const g = sheet(
    (u, v) => {
      const { x: r, y } = line(v);
      const p = half(u, y, r);
      const [s, c] = [p.x - HIP_JOINT[0], p.z].map((k) => k / 0.12);
      // Creases gather behind the knee and in the bend of the hip, and it bunches over the foot.
      const knee = Math.exp(-((y + 0.5) ** 2) / 0.006) * ease(c, 0.4, -0.7);
      const hip = Math.exp(-((y + 0.15) ** 2) / 0.004) * ease(c, -0.2, 0.8);
      const foot = cut === 'straight' ? ease(y, -0.62, -0.78) * ease(y, -0.8, -0.78) : 0;
      const fold =
        0.008 * noise(s * 1.5 + side * 9, y * 8, c * 1.5) +
        0.011 * crease(s * 1.2 + side * 3, y * 10, c * 1.2) +
        0.006 * Math.sin(y * 105 + s * 2.4 * side) * Math.max(knee, 0.6 * hip) +
        0.006 * Math.sin(y * 82 + s * 1.6 + side) * foot;
      // Hoops sewn in where a stiff suit has to bend.
      const bellows =
        cut === 'space'
          ? 0.013 *
            (Math.abs(Math.sin((y + 0.505) * 78)) ** 0.6 - 0.5) *
            ease(y, -0.36, -0.4) *
            ease(y, -0.65, -0.61)
          : 0;
      const loose = ease(y, 0.02, -0.06) * ease(p.x, 0, 0.05) * ease(y, hem - 0.01, hem + 0.05);
      const way = V(p.x - HIP_JOINT[0], 0, p.z).normalize();
      p.addScaledVector(way, (fold + bellows) * (cut === 'straight' && y < -0.78 ? 0.3 : loose));
      return V(side * p.x, p.y, p.z);
    },
    DETAIL,
    wear,
    true,
  );
  return g;
}

/** Puts a pair on somebody who stands straight, on the bones of cowboy.ts. */
export function trousers(
  hips: THREE.Group,
  legs: [HungLimb, HungLimb],
  mats: Mats,
  cut: TrouserCut,
  wear: Wear,
) {
  const halves = ([1, -1] as const).map((s) => cloth(cut, s, wear));
  const cloths = mergeGeometries(halves);
  for (const g of halves) g.dispose();
  bent(
    hips,
    cloths,
    mats.weave,
    [hips, ...legs.flatMap((l) => [l.group, l.low])],
    ({ x, y }) => {
      const [thigh, shin, other] = pull(x, y);
      const leg = x > 0 ? 1 : 3;
      return [
        [0, 1 - thigh - shin - other],
        [leg, thigh],
        [leg + 1, shin],
        [4 - leg, other],
      ];
    },
    'trousers weave',
  );

  // Sewn down the front, with a flap over it, and a plain belt through its loops.
  const p = new Piece();
  const front = (x: number, y: number, off: number) =>
    V(x, y, mix(0.134, 0.142, ease(y, 0.05, -0.1)) + off - x * x * 2.5);
  const flap: [number, number][] = [
    [0, 0.02],
    [0, -0.05],
    [0.002, -0.1],
    [0, -0.125],
  ];
  p.add(
    'soft',
    cord(
      flap.map(([x, y]) => front(x, y, 0)),
      0.0035,
      false,
      6,
      4,
    ),
    wear.deep,
  );
  const round = (x: number, y: number, off: number) => {
    const a = x / 0.17;
    const r = 0.176 + off;
    return V(Math.sin(a) * r, y, Math.cos(a) * r * 0.79);
  };
  const lap = Math.PI * 2 * 0.17;
  p.add(
    'soft',
    strap(
      (t) => round(t * lap, 0.034, 0.004),
      (t) => V(Math.sin(t * Math.PI * 2), 0, Math.cos(t * Math.PI * 2) / 0.79),
      0.046,
      0.01,
      44,
      BELT,
    ),
  );
  for (const t of [0.08, 0.25, 0.42, 0.58, 0.75, 0.92])
    p.add(
      'soft',
      cord(
        [-0.002, 0.014, 0.034, 0.054, 0.068].map((y, i) =>
          round(t * lap, y, [0.004, 0.015, 0.018, 0.015, 0.002][i]),
        ),
        0.0055,
        false,
        6,
        3,
      ),
      wear.base,
    );
  p.into(hips, mats, 'belt');
}

const plain = (base: string, worn: string, deep: string): Wear => ({
  base,
  worn,
  deep,
  folds: 0.9,
});
/** Desert cloth, faded: a leader's burgundy with a stripe down the side, sand, ochre and dark brown. */
export const TROUSERS = {
  leader: {
    ...plain('#4f2622', '#96604a', '#220e0c'),
    dye: (u: number) => (Math.abs(u - OUTER / 2) < 0.032 ? '#b08a50' : '#4f2622'),
  },
  sand: plain('#84694a', '#c2a076', '#3a2a1b'),
  ochre: {
    ...plain('#6f5433', '#b28a55', '#2f2112'),
    dye: (u: number) => ((((u * 14) % 1) + 1) % 1 < 0.16 ? '#4a3524' : '#6f5433'),
  },
  dark: plain('#40332a', '#80664c', '#191210'),
  /** Faded stripes, down the leg. */
  striped: {
    ...plain('#4a3a30', '#8d7152', '#1f1712'),
    dye: (u: number) => (Math.abs(((u * 9) % 1) - 0.5) < 0.13 ? DYE.burgundy : '#4a3a30'),
  },
  /** For the army (army-coats.ts): washed khaki, an officer's dark blue with a red stripe, and the canvas of a pressure suit, and grey-green. */
  khaki: { ...plain('#77704a', '#b0a679', '#36321f'), folds: 0.7 },
  officer: {
    ...plain('#2c333b', '#5f676c', '#12161b'),
    folds: 0.6,
    dye: (u: number) => (Math.abs(u - OUTER / 2) < 0.03 ? '#8f2018' : '#2c333b'),
  },
  canvas: { ...plain('#a39d80', '#d8d0ae', '#4a4433'), folds: 0.8 },
  /** The orange a cosmonaut is found by, after years of sun. */
  signal: { ...plain('#935a3a', '#cda587', '#452616'), folds: 0.8 },
  fieldgrey: { ...plain('#45463a', '#7b7a63', '#1b1b16'), folds: 0.7 },
  /** The two the bikers wear, each of its own stuff (biker-jackets.ts). */
  leather: plain('#131011', '#4d4440', '#040303'),
  jeans: { ...plain('#5b7a95', '#b3c2c9', '#2f465c'), folds: 0.55 },
  /** Corduroy, for the flared ones (groovy.ts). */
  tobacco: plain('#80502c', '#bd8a58', '#3d2212'),
  plum: plain('#5a3540', '#97707a', '#291620'),
} satisfies Record<string, Wear>;
export type TrouserCloth = keyof typeof TROUSERS;
