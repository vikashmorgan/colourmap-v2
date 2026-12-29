/**
 * The people at Jack's party (docs/specs/drive-jack-lake.md): grown men and women in retro swimwear,
 * crop tops, open shirts, wraps and wide trousers, all in sunglasses and gold. They dance, talk,
 * drink his juice and lean on his rail. Each is one drawing on five bones.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { body, egg, type P3, rod, type Solid, skinOf } from '@/components/dali/solids';
import type { Deed } from '@/lib/art/jack-lake';
import { hoop, Kit, place, STUFF, type Stuff, tube } from './kit';

/** They are drawn 1.75 high, and stand 3 m tall as everybody here. */
export const SIZE = 1.68;
export const [HIPS, CHEST, HEAD, LEFT, RIGHT] = [0, 1, 2, 3, 4];
export const WAIST = 1.06;
export const NECK = 1.47;

type Top = 'crop' | 'suit' | 'band' | 'shirt' | 'open';
type Below = 'trousers' | 'wrap' | 'high' | 'trunks' | 'leggings';
type Hair = 'long' | 'bob' | 'bun' | 'round' | 'slick' | 'curls';
export interface Look {
  man?: boolean;
  skin: string;
  hair: Hair;
  hairColour: string;
  top: Top;
  topColour: string;
  below: Below;
  belowColour: string;
  /** A shirt worn open over it. */
  over?: string;
}

export const PEOPLE: Look[] = [
  {
    skin: '#8a5434',
    hair: 'round',
    hairColour: '#140c08',
    top: 'crop',
    topColour: '#c08a2a',
    below: 'trousers',
    belowColour: '#e2d3b0',
  },
  {
    man: true,
    skin: '#a9714a',
    hair: 'slick',
    hairColour: '#120b08',
    top: 'open',
    topColour: '#7a1d18',
    below: 'trunks',
    belowColour: '#1c2b22',
  },
  {
    skin: '#c08a62',
    hair: 'long',
    hairColour: '#2a140a',
    top: 'band',
    topColour: '#8a1c1a',
    below: 'high',
    belowColour: '#8a1c1a',
    over: '#d8c8a0',
  },
  {
    skin: '#5e3520',
    hair: 'bun',
    hairColour: '#0e0806',
    top: 'suit',
    topColour: '#0f4a30',
    below: 'wrap',
    belowColour: '#b8862e',
  },
  {
    skin: '#cf9d78',
    hair: 'bob',
    hairColour: '#5a1c0c',
    top: 'suit',
    topColour: '#15120f',
    below: 'wrap',
    belowColour: '#5a1512',
  },
  {
    man: true,
    skin: '#5a3420',
    hair: 'curls',
    hairColour: '#0e0806',
    top: 'open',
    topColour: '#d8c8a0',
    below: 'trousers',
    belowColour: '#2a2018',
  },
  {
    skin: '#a8704c',
    hair: 'curls',
    hairColour: '#1c0e08',
    top: 'crop',
    topColour: '#e2d3b0',
    below: 'trousers',
    belowColour: '#4a1614',
  },
  {
    man: true,
    skin: '#c69470',
    hair: 'slick',
    hairColour: '#4a3a2c',
    top: 'open',
    topColour: '#1d3a2c',
    below: 'trousers',
    belowColour: '#cdbb92',
  },
  {
    skin: '#b98058',
    hair: 'long',
    hairColour: '#120a08',
    top: 'suit',
    topColour: '#b8862e',
    below: 'wrap',
    belowColour: '#1c2b22',
  },
  {
    skin: '#7a4a2e',
    hair: 'bob',
    hairColour: '#100a08',
    top: 'crop',
    topColour: '#7a1d18',
    below: 'trousers',
    belowColour: '#1c1814',
  },
];

export const SOFT = -1;
const SKIN = { metal: 0, rough: 0.5, wood: SOFT };
export const CLOTH = { metal: 0, rough: 0.74, wood: SOFT };
export const JUICE: Stuff = { colour: '#e27a12', metal: 0, rough: 0.12, glow: 0.45 };
const LIPS = new THREE.Color('#8f2b26');
export const box = (at: P3, r: number): [P3, P3] => [
  [at[0] - r, at[1] - r, at[2] - r],
  [at[0] + r, at[1] + r, at[2] + r],
];
export const W: [P3, P3] = [
  [-0.42, -0.01, -0.34],
  [0.42, 1.62, 0.36],
];

/** Only what of a solid lies between two heights. */
export const between =
  (f: Solid, lo: number, hi: number, more = 0): Solid =>
  (x, y, z) =>
    Math.max(f(x, y, z) - more, lo - y, y - hi);

/** A ring laid on a body: its height round the turn (0: in front), how far off, how thick. */
export function laid(
  f: Solid,
  high: (a: number) => number,
  off: number,
  thick: number,
  steps = 96,
) {
  const pts = Array.from({ length: 48 }, (_, i) => {
    const a = (i / 48) * Math.PI * 2;
    const y = high(a);
    let d = 0.32;
    for (let n = 0; n < 40; n++) d -= (f(Math.sin(a) * d, y, Math.cos(a) * d) - off) * 0.8;
    return new THREE.Vector3(Math.sin(a) * d, y, Math.cos(a) * d);
  });
  return new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(pts, true),
    steps,
    thick,
    steps < 96 ? 4 : 6,
    true,
  );
}

/** A chain round the neck: down to `low` in front, and up over the shoulders to the nape. */
function chain(f: Solid, low: number, thick: number) {
  const pts = Array.from({ length: 21 }, (_, i) => {
    const a = (i / 20 - 0.5) * Math.PI;
    const [x, y] = [0.07 * Math.sin(a), low + (1.468 - low) * (1 - Math.cos(a))];
    let z = 0.3;
    for (let n = 0; n < 40; n++) z -= (f(x, y, z) - 0.004) * 0.7;
    return new THREE.Vector3(x, y, z);
  });
  pts.push(new THREE.Vector3(0.055, 1.485, -0.055), new THREE.Vector3(-0.055, 1.485, -0.055));
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 72, thick, 6, true);
}

/** Cloth falling along a line: folds that deepen toward its end. */
export const falls = (a: P3, b: P3, r0: number, r1: number, folds: number, deep: number): Solid => {
  const straight = rod(a, b, r0, r1);
  return (x, y, z) => {
    const t = Math.max(0, Math.min(1, (y - a[1]) / (b[1] - a[1])));
    const [cx, cz] = [a[0] + (b[0] - a[0]) * t, a[2] + (b[2] - a[2]) * t];
    const turn = Math.atan2(z - cz, x - cx);
    const fold = Math.sin(turn * folds + 1.3 * Math.sin(turn * 2 + a[0] * 9));
    return straight(x, y, z) - deep * (0.15 + 0.85 * t) * fold;
  };
};

export function torso(man: boolean): Solid {
  return man
    ? body([
        [egg([0, 0.95, 0], [0.162, 0.13, 0.11]), 0],
        [egg([0, 1.12, 0.004], [0.14, 0.17, 0.1]), 0.08],
        [egg([0, 1.31, -0.005], [0.188, 0.16, 0.112]), 0.09],
        [egg([0.075, 1.335, 0.062], [0.082, 0.058, 0.05]), 0.04],
        [egg([-0.075, 1.335, 0.062], [0.082, 0.058, 0.05]), 0.04],
        [rod([-0.175, 1.415, -0.015], [0.175, 1.415, -0.015], 0.058), 0.07],
        [rod([0, 1.4, -0.02], [0, 1.56, -0.002], 0.06, 0.054), 0.06],
      ])
    : body([
        // An athletic figure: the pelvis with the seat behind, a waist, the ribs, the chest.
        [egg([0, 0.95, 0], [0.158, 0.118, 0.098]), 0],
        [egg([0.07, 0.907, -0.043], [0.079, 0.08, 0.068]), 0.05],
        [egg([-0.07, 0.907, -0.043], [0.079, 0.08, 0.068]), 0.05],
        [egg([0, 1.12, -0.004], [0.099, 0.15, 0.076]), 0.1],
        [egg([0, 1.3, -0.008], [0.13, 0.14, 0.09]), 0.08],
        [egg([0.062, 1.276, 0.052], [0.062, 0.062, 0.054]), 0.045],
        [egg([-0.062, 1.276, 0.052], [0.062, 0.062, 0.054]), 0.045],
        [rod([-0.142, 1.41, -0.018], [0.142, 1.41, -0.018], 0.038), 0.07],
        [rod([0, 1.4, -0.02], [0, 1.56, -0.004], 0.043, 0.039), 0.06],
      ]);
}

/** One leg: hip, knee, ankle, and which way the toes point (0: straight ahead). */
export interface Leg {
  hip: P3;
  knee: P3;
  ankle: P3;
  toes: number;
  /** Where the floor is under it, when the whole of them goes down. */
  floor?: number;
  /** A foot off the floor: the way it points. */
  points?: P3;
}
/** How far they go down for a stretch. */
export const LOW: Partial<Record<Deed, number>> = { lunge: 0.2, bend: 0.1 };
export const STAND: Record<'easy' | 'wide' | 'cross' | 'tree' | 'lunge' | 'bend', [Leg, Leg]> = {
  /** On one leg, the other foot laid against its knee. */
  tree: [
    {
      hip: [0.09, 0.9, 0],
      knee: [0.375, 0.615, 0.09],
      ankle: [0.055, 0.56, 0.045],
      toes: 0,
      points: [-0.28, -0.95, 0.1],
    },
    { hip: [-0.085, 0.9, 0], knee: [-0.07, 0.5, 0.012], ankle: [-0.055, 0.085, -0.02], toes: 0.05 },
  ],
  /** One knee bent out over its foot, the other leg long. */
  lunge: [
    {
      hip: [0.09, 0.9, 0],
      knee: [0.445, 0.725, 0.05],
      ankle: [0.47, 0.285, 0.0],
      toes: 1.35,
      floor: 0.2,
    },
    {
      hip: [-0.09, 0.9, 0],
      knee: [-0.355, 0.6, 0.02],
      ankle: [-0.61, 0.285, -0.02],
      toes: 0.15,
      floor: 0.2,
    },
  ],
  bend: [
    {
      hip: [0.09, 0.9, 0],
      knee: [0.275, 0.55, 0.03],
      ankle: [0.45, 0.185, 0],
      toes: 0.5,
      floor: 0.1,
    },
    {
      hip: [-0.09, 0.9, 0],
      knee: [-0.275, 0.55, 0.03],
      ankle: [-0.45, 0.185, 0],
      toes: -0.5,
      floor: 0.1,
    },
  ],
  /** The weight on one leg, the other knee let go. */
  easy: [
    { hip: [0.085, 0.89, 0], knee: [0.118, 0.5, 0.08], ankle: [0.15, 0.125, 0.045], toes: 0.5 },
    {
      hip: [-0.085, 0.9, 0],
      knee: [-0.086, 0.505, 0.012],
      ankle: [-0.07, 0.125, -0.02],
      toes: -0.12,
    },
  ],
  wide: [
    { hip: [0.09, 0.9, 0], knee: [0.13, 0.5, 0.035], ankle: [0.165, 0.1, 0], toes: 0.4 },
    { hip: [-0.09, 0.9, 0], knee: [-0.125, 0.5, 0.02], ankle: [-0.15, 0.1, -0.03], toes: -0.3 },
  ],
  cross: [
    { hip: [0.085, 0.89, 0], knee: [0.055, 0.505, 0.075], ankle: [-0.055, 0.125, 0.1], toes: 0.15 },
    {
      hip: [-0.085, 0.9, 0],
      knee: [-0.095, 0.505, 0.01],
      ankle: [-0.085, 0.125, -0.03],
      toes: -0.25,
    },
  ],
};

/** How they stand for what they do. */
export const standOf = (deed: Deed, man: boolean): [Leg, Leg] =>
  STAND[
    deed === 'tree' || deed === 'lunge' || deed === 'bend'
      ? deed
      : deed === 'lean'
        ? 'cross'
        : man
          ? 'wide'
          : 'easy'
  ];
/** Room for the solids of somebody who stretches. */
export const FAR: [P3, P3] = [
  [-0.86, -0.01, -0.34],
  [0.74, 1.62, 0.36],
];
export const stretches = (deed: Deed) => deed === 'tree' || deed === 'lunge' || deed === 'bend';

export const legOf = ({ hip, knee, ankle, toes, floor = 0, points }: Leg, man: boolean): Solid => {
  const k = man ? 1.12 : 1;
  const mid = (u: number): P3 =>
    [0, 1, 2].map((i) => knee[i] + (ankle[i] - knee[i]) * u) as unknown as P3;
  const calf = mid(0.3);
  const foot = (far: number, y: number): P3 =>
    points
      ? [ankle[0] + points[0] * far, ankle[1] + points[1] * far, ankle[2] + points[2] * far]
      : [ankle[0] + Math.sin(toes) * far, y + floor, ankle[2] + Math.cos(toes) * far];
  const [ball, tip] = [foot(0.125, 0.032), foot(0.17, 0.027)];
  return body([
    [rod(hip, knee, 0.081 * k, 0.048 * k), 0],
    [rod(knee, ankle, 0.046 * k, 0.028 * k), 0.03],
    [egg([calf[0], calf[1], calf[2] - 0.018], [0.044 * k, 0.1, 0.046 * k]), 0.05],
    [egg([ankle[0], ankle[1] - 0.035, ankle[2] - 0.022], [0.026 * k, 0.034, 0.03]), 0.03],
    [rod(ankle, ball, 0.026 * k, 0.026 * k), 0.03],
    [rod(ball, tip, 0.027 * k, 0.019 * k), 0.02],
  ]);
};

/** A heeled sandal, or a loafer. */
export function shoe(k: Kit, { ankle, toes }: Leg, man: boolean, stuff: Stuff, h: number) {
  const at = (far: number, y: number): P3 => [
    ankle[0] + Math.sin(toes) * far,
    y,
    ankle[2] + Math.cos(toes) * far,
  ];
  if (man) {
    const f = body([
      [rod(at(-0.03, 0.045), at(0.1, 0.04), 0.044, 0.046), 0],
      [egg(at(0.15, 0.035), [0.044, 0.034, 0.05]), 0.05],
    ]);
    k.add(skinOf(between(f, 0, 0.082), ...box(at(0.06, 0.06), 0.17), h * 0.8), stuff);
    return;
  }
  const sole = [at(-0.04, 0.062), at(0.02, 0.055), at(0.09, 0.012), at(0.18, 0.008)];
  const line = new THREE.CatmullRomCurve3(sole.map((p) => new THREE.Vector3(...p)));
  k.add(new THREE.TubeGeometry(line, 14, 0.03, 8), stuff);
  const heel = at(-0.035, 0.03);
  k.add(tube(0.02, 0.011, 0.06, 10), stuff, place(...heel));
  for (const [far, y, r] of [
    [0.125, 0.034, 0.034],
    [0, 0.125, 0.034],
  ])
    k.add(
      new THREE.TorusGeometry(r, 0.006, 6, 20).rotateX(far ? 0.25 : Math.PI / 2),
      STUFF.brass,
      place(...at(far, y), toes),
    );
}

/** Where the hands are, from the left shoulder's side: elbow, then wrist. */
type Arm = [P3, P3];
export type Hold =
  | 'glass'
  | 'hip'
  | 'hair'
  | 'up'
  | 'rail'
  | 'tell'
  | 'low'
  /** Both palms together over the head; an arm straight out; one laid over the head. */
  | 'high'
  | 'out'
  | 'over';
export const ARMS: Record<Hold, Arm> = {
  glass: [
    [0.235, 1.16, 0.0],
    [0.17, 1.225, 0.205],
  ],
  hip: [
    [0.37, 1.19, -0.1],
    [0.185, 1.035, 0.0],
  ],
  hair: [
    [0.345, 1.6, 0.03],
    [0.15, 1.7, 0.035],
  ],
  up: [
    [0.33, 1.52, 0.06],
    [0.25, 1.735, 0.075],
  ],
  rail: [
    [0.3, 1.17, -0.13],
    [0.38, 0.95, -0.2],
  ],
  tell: [
    [0.25, 1.16, 0.02],
    [0.325, 1.28, 0.205],
  ],
  low: [
    [0.25, 1.155, -0.04],
    [0.255, 0.915, 0.03],
  ],
  high: [
    [0.225, 1.655, 0.0],
    [0.03, 1.87, 0.02],
  ],
  out: [
    [0.42, 1.405, 0.0],
    [0.655, 1.415, 0.02],
  ],
  over: [
    [0.235, 1.65, 0.0],
    [0.09, 1.85, 0.02],
  ],
};
export const HANDS: Record<Deed, [Hold, Hold]> = {
  dance: ['up', 'glass'],
  cheer: ['up', 'up'],
  drink: ['hip', 'glass'],
  talk: ['tell', 'glass'],
  lean: ['rail', 'glass'],
  hair: ['hair', 'glass'],
  laugh: ['tell', 'glass'],
  turn: ['hip', 'glass'],
  toast: ['hip', 'glass'],
  tree: ['high', 'high'],
  lunge: ['out', 'out'],
  bend: ['low', 'over'],
};

/** Which way a hand reaches: on as the forearm goes, or bent round the hip or into the hair. */
export function reachOf(name: Hold, s: number, d: THREE.Vector3): THREE.Vector3 {
  if (name === 'hip') return new THREE.Vector3(-s * 0.35, -0.42, 0.84).normalize();
  if (name === 'high') return new THREE.Vector3(0, 1, 0.05).normalize();
  if (name === 'hair') return new THREE.Vector3(-s * 0.3, 0.3, -0.9).normalize();
  return d;
}

/** A hand at the wrist, reaching the way the forearm goes; `n` is where the palm looks. */
export function handOf(
  wrist: THREE.Vector3,
  d: THREE.Vector3,
  n: THREE.Vector3,
  w: number,
  thumb: number,
) {
  const u = new THREE.Vector3().crossVectors(d, n).normalize();
  const p = (a: number, b: number, c: number): P3 =>
    wrist.clone().addScaledVector(d, a).addScaledVector(u, b).addScaledVector(n, c).toArray() as P3;
  const parts: [Solid, number][] = [
    [rod(p(0.0, 0, 0), p(0.03, 0, 0), 0.021 * w, 0.021 * w), 0],
    [rod(p(0.035, -0.016, 0), p(0.068, -0.02, 0.003), 0.017 * w, 0.013 * w), 0.02],
    [rod(p(0.035, 0.016, 0), p(0.068, 0.02, 0.003), 0.017 * w, 0.013 * w), 0.02],
    [
      rod(p(0.028, thumb * 0.018, 0.006), p(0.055, thumb * 0.046, 0.022), 0.012 * w, 0.0095 * w),
      0.012,
    ],
    [
      rod(p(0.055, thumb * 0.046, 0.022), p(0.082, thumb * 0.05, 0.034), 0.0095 * w, 0.008 * w),
      0.006,
    ],
  ];
  for (let i = 0; i < 4; i++) {
    const side = (i - 1.5) * 0.0165 * -thumb;
    const long = [0.036, 0.043, 0.041, 0.031][i];
    const curl = 0.012 + i * 0.005;
    const [k0, k1] = [p(0.074, side, 0.003), p(0.074 + long, side * 1.12, curl)];
    parts.push([rod(k0, k1, 0.0092 * w, 0.0083 * w), 0.008]);
    parts.push([
      rod(k1, p(0.074 + long * 1.62, side * 1.15, curl * 2.9), 0.0083 * w, 0.0068 * w),
      0.004,
    ]);
  }
  return body(parts);
}

/** Fingers closed round a glass that stands at `at`; the hand comes from the direction `from`. */
export function grip(k: Kit, at: THREE.Vector3, from: number, s: number, skin: Stuff, w: number) {
  for (let i = 0; i < 4; i++) {
    const long = [2.7, 2.9, 2.75, 2.3][i];
    const finger = new THREE.TorusGeometry(0.038, 0.0092 * w, 8, 14, long).rotateX(-Math.PI / 2);
    // They start in the palm and go round on the far side of the glass.
    finger.scale(1, 1, s);
    k.add(finger, skin, place(at.x, at.y + 0.028 - i * 0.0185, at.z, s * (0.5 + i * 0.04) + from));
  }
  const thumb = new THREE.TorusGeometry(0.039, 0.0105 * w, 8, 10, 1.5).rotateX(-Math.PI / 2);
  thumb.scale(1, 1, -s);
  k.add(thumb, skin, place(at.x, at.y + 0.03, at.z, from));
}

/** One person as a single shape; every piece hangs on one of the five bones. */
export function personShape(look: Look, deed: Deed, fine: boolean): THREE.BufferGeometry {
  const man = look.man ?? false;
  const h = fine ? 0.0215 : 0.032;
  const thin = fine ? 0.0145 : 0.022;
  const kits = [HIPS, CHEST, HEAD, LEFT, RIGHT].map(() => new Kit());
  const skin: Stuff = { ...SKIN, colour: look.skin };
  const cloth = (colour: string): Stuff => ({ ...CLOTH, colour });
  const trunk = torso(man);
  const stand = standOf(deed, man);
  const room = stretches(deed) ? FAR : W;
  const [legA, legB] = stand.map((l) => legOf(l, man));
  const whole = body([
    [trunk, 0],
    [
      body([
        [legA, 0],
        [legB, 0.012],
      ]),
      0.045,
    ],
  ]);
  const long = look.below === 'trousers';

  // The body, cut at the waist so that the chest can turn over the hips.
  if (!long) kits[HIPS].add(skinOf(between(whole, -1, WAIST + 0.03), ...room, h), skin);
  else kits[HIPS].add(skinOf(between(trunk, 1.0, WAIST + 0.03), ...W, h), skin);
  kits[CHEST].add(skinOf(between(trunk, WAIST - 0.03, 2), ...W, h), skin);
  const shoes = man || long ? STUFF.black : cloth('#2a1410');
  if (!stretches(deed)) for (const l of stand) shoe(kits[HIPS], l, man, shoes, h);

  // What is worn below.
  const low = cloth(look.belowColour);
  const up = cloth(look.topColour);
  if (long) {
    const wide = man ? [0.088, 0.072, 0.074] : [0.09, 0.088, 0.112];
    const parts: [Solid, number][] = stand.flatMap(({ hip, knee, ankle }, i): [Solid, number][] => {
      const hem: P3 = [ankle[0] * 1.03, 0.045, ankle[2] + 0.015];
      return [
        [falls([hip[0], 0.92, 0], knee, wide[0], wide[1], 3, 0.005), i ? 0.012 : 0],
        [falls(knee, hem, wide[1], wide[2], man ? 4 : 6, man ? 0.006 : 0.012), 0.05],
      ];
    });
    const seat: [Solid, number] = [between(trunk, 0.86, 2, 0.013), 0.05];
    kits[HIPS].add(skinOf(between(body([...parts, seat]), 0.028, WAIST + 0.012), ...W, h), low);
  } else if (look.below !== 'leggings') {
    // Swim shorts reach down the thigh; the retro ones are cut straight, up to the waist.
    const from = man ? 0.63 : 0.845;
    const f: Solid = man
      ? (x, y, z) => whole(x, y, z) - 0.016 - 0.005 * Math.sin(Math.atan2(z, Math.abs(x) - 0.1) * 5)
      : whole;
    kits[HIPS].add(skinOf(between(f, from, WAIST + 0.008, 0.009), ...W, h), low);
  }
  if (look.below === 'leggings') {
    const shin = Math.min(...stand.map((l) => l.ankle[1])) + 0.07;
    // To over the ankle; a raised foot stays bare as well.
    const bare = stand.filter((l) => l.points).map((l) => l.ankle);
    const f = between(whole, shin, WAIST + 0.012, 0.0085);
    const tight: Solid = (x, y, z) =>
      Math.max(
        f(x, y, z),
        ...bare.map((a) => 0.085 - Math.hypot(x - a[0], (y - a[1] + 0.03) * 0.8, z - a[2])),
      );
    kits[HIPS].add(skinOf(tight, ...room, h), low);
    kits[HIPS].add(
      laid(trunk, () => WAIST - 0.02, 0.0135, 0.008),
      up,
    );
  }
  if (look.below === 'wrap') {
    // A wrap tied at one hip, open over the knee that is let go.
    const cone = falls([0, 1.0, -0.004], [0.025, 0.36, 0.015], 0.15, 0.235, 8, 0.02);
    const hang: Solid = (x, y, z) => cone(x, y, z * (1.38 - 0.25 * Math.min(1, (1 - y) * 1.6)));
    const full = body([
      [between(whole, 0.8, 2, 0.014), 0],
      [hang, 0.05],
    ]);
    const cut: Solid = (x, y, z) => {
      const deep = Math.max(0, 0.965 - y);
      return (0.02 + deep * 0.62 - Math.abs(Math.atan2(z, x) - 0.98)) * 0.16;
    };
    const sheet: Solid = (x, y, z) =>
      Math.max(full(x, y, z), 0.36 + 0.05 * Math.sin(x * 5) - y, (y - 1.0) * 0.9, cut(x, y, z));
    kits[HIPS].add(skinOf(sheet, ...W, thin), low);
    const knot = body([
      [egg([0.118, 1.0, 0.085], [0.024, 0.02, 0.02]), 0],
      [egg([0.142, 1.015, 0.082], [0.03, 0.014, 0.014]), 0.008],
      [rod([0.12, 0.99, 0.09], [0.145, 0.84, 0.115], 0.01, 0.021), 0.01],
      [rod([0.115, 0.99, 0.09], [0.1, 0.87, 0.135], 0.009, 0.017), 0.01],
    ]);
    kits[HIPS].add(skinOf(knot, ...box([0.12, 0.93, 0.1], 0.12), 0.0095), low);
  }
  if (long || look.below === 'high')
    kits[HIPS].add(
      laid(trunk, () => WAIST - 0.004, 0.016, man ? 0.009 : 0.006),
      man ? STUFF.black : STUFF.brass,
    );

  // What is worn above. The neckline rises to the shoulders and becomes the straps.
  const chest = kits[CHEST];
  const neck =
    (mid: number, rise: number, out: number): Solid =>
    (x, y) =>
      Math.max(y - (mid + rise * Math.abs(x)), Math.abs(x) - out - 1.6 * Math.max(0, 1.38 - y)) *
      0.7;
  const wear = (from: number, mid: number, rise: number, out: number, more = 0.009) => {
    const line = neck(mid, rise, out);
    const f = between(trunk, from, 1.5, more);
    chest.add(
      skinOf((x, y, z) => Math.max(f(x, y, z), line(x, y, z)), ...W, thin),
      up,
    );
  };
  if (look.top === 'crop') wear(1.165, 1.335, 0.95, 0.112, 0.011);
  if (look.top === 'band') wear(1.2, 1.315, 0.35, 0.4);
  if (look.top === 'suit') {
    wear(WAIST - 0.03, 1.27, 1.45, 0.112);
    kits[HIPS].add(skinOf(between(whole, 0.845, WAIST + 0.02, 0.0095), ...W, h), up);
  }
  const loose = look.over ?? (look.top === 'open' ? look.topColour : null);
  const sleeve = loose ? cloth(loose) : null;
  if (sleeve) {
    // Worn open: it hangs off the shoulders in folds and leaves the front free.
    const hang = falls([0, 1.36, -0.012], [0, 0.82, -0.018], 0.1, man ? 0.185 : 0.165, 9, 0.013);
    const full = body([
      [trunk, 0],
      [(x, y, z) => hang(x, y, z * 1.3), 0.07],
    ]);
    const front: Solid = (x, y, z) =>
      Math.max(
        between(full, 0.83 + 0.03 * Math.cos(x * 9), 1.462, 0.017)(x, y, z),
        Math.min(z, 0.07 + (1.44 - y) * 0.09 - Math.abs(x)),
      );
    chest.add(skinOf(front, ...W, thin), sleeve);
    // The collar lies open.
    for (const s of [-1, 1]) {
      const wing = body([
        [rod([s * 0.058, 1.468, -0.045], [s * 0.078, 1.445, 0.03], 0.011), 0],
        [rod([s * 0.077, 1.441, 0.03], [s * 0.115, 1.365, 0.088], 0.012, 0.009), 0.012],
        [rod([s * 0.115, 1.365, 0.088], [s * 0.098, 1.33, 0.1], 0.012, 0.007), 0.012],
      ]);
      chest.add(skinOf(wing, ...box([s * 0.09, 1.4, 0.03], 0.13), 0.0095), sleeve);
    }
  }
  const front = man ? 1.3 : 1.375;
  chest.add(chain(trunk, front, 0.0045), STUFF.gold);
  if (man) chest.add(chain(trunk, 1.375, 0.0065), STUFF.gold);

  // The arms, each on its own bone.
  const inkless = man ? 1.28 : 1;
  HANDS[deed].forEach((name, i) => {
    const s = i ? -1 : 1;
    const [elbow, wrist] = ARMS[name].map(([x, y, z]): P3 => [x * s, y, z]);
    const shoulder: P3 = [s * (man ? 0.205 : 0.158), 1.405, -0.012];
    const w = inkless;
    const kit = kits[i ? RIGHT : LEFT];
    const e = new THREE.Vector3(...elbow);
    const at = new THREE.Vector3(...wrist);
    const d = at.clone().sub(e).normalize();
    const fore = e.clone().lerp(at, 0.28).toArray() as P3;
    const arm = body([
      [rod(shoulder, elbow, 0.041 * w, 0.03 * w), 0],
      [egg(shoulder, [0.047 * w, 0.05 * w, 0.046 * w]), 0.03],
      [rod(elbow, wrist, 0.03 * w, 0.0195 * w), 0.015],
      [egg(fore, [0.034 * w, 0.034 * w, 0.034 * w]), 0.03],
    ]);
    const span: [P3, P3] = [
      [
        Math.min(shoulder[0], elbow[0], wrist[0]) - 0.1,
        Math.min(elbow[1], wrist[1], stretches(deed) ? shoulder[1] : 9) - 0.1,
        -0.34,
      ],
      [
        Math.max(shoulder[0], elbow[0], wrist[0]) + 0.1,
        Math.max(shoulder[1], wrist[1]) + 0.1,
        0.34,
      ],
    ];
    kit.add(skinOf(arm, ...span, h * 0.8), skin);
    if (sleeve) {
      const dir = e.clone().sub(new THREE.Vector3(...shoulder));
      const cuff = new THREE.Vector3(...shoulder).addScaledVector(dir, 0.88).toArray() as P3;
      const f = body([
        [rod(shoulder, cuff, 0.052 * w, 0.055 * w), 0],
        [egg(cuff, [0.058 * w, 0.02, 0.058 * w]), 0.01],
      ]);
      kit.add(skinOf(f, ...span, thin), sleeve);
    }
    const turn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
    const band = new THREE.Matrix4()
      .makeRotationFromQuaternion(turn)
      .setPosition(at.clone().addScaledVector(d, -0.022));
    kit.add(hoop(0.027 * w, 0.0055, 20), STUFF.gold, band);
    const fineHand = fine ? 0.0092 : 0.0135;
    if (name === 'glass') {
      const glass = at
        .clone()
        .addScaledVector(d, 0.045)
        .add(new THREE.Vector3(-s * 0.034, 0.02, 0.018));
      const p = at.toArray() as P3;
      const palm = glass
        .clone()
        .add(new THREE.Vector3(s * 0.036, 0, -0.018))
        .toArray() as P3;
      const f = body([
        [rod(p, palm, 0.021 * w, 0.02 * w), 0],
        [egg(palm, [0.016 * w, 0.04 * w, 0.026 * w]), 0.02],
      ]);
      kit.add(skinOf(f, ...box(palm, 0.11), fineHand), skin);
      grip(kit, glass, s > 0 ? 0 : Math.PI, s, skin, w);
      kit.add(tube(0.034, 0.027, 0.115, 18), JUICE, place(glass.x, glass.y + 0.018, glass.z));
      kit.add(hoop(0.034, 0.0022, 20), STUFF.gold, place(glass.x, glass.y + 0.075, glass.z));
      return;
    }
    const palm: Record<Exclude<Hold, 'glass'>, P3> = {
      hip: [-s, 0.1, -0.2],
      hair: [-s, -0.1, -0.3],
      up: [-s * 0.4, 0, 1],
      rail: [0, -0.4, 1],
      tell: [-s * 0.5, 1, 0.1],
      low: [-s, 0, 0],
      high: [-s, 0, 0],
      out: [0, -1, 0],
      over: [-s * 0.6, -0.6, 0],
    };
    // On the hip the fingers lie forward round the waist.
    const reach = reachOf(name, s, d);
    const n = new THREE.Vector3(...palm[name]);
    n.addScaledVector(reach, -n.dot(reach)).normalize();
    const f = handOf(at, reach, n, w, s > 0 ? 1 : -1);
    kit.add(
      skinOf(f, ...box(at.clone().addScaledVector(reach, 0.06).toArray() as P3, 0.115), fineHand),
      skin,
    );
  });

  headOf(kits[HEAD], look, skin, fine);
  const g = joined(kits.map((k) => k.done()));
  return man || stretches(deed) ? g : poised(g);
}

/** The head is drawn a little small, and put on a little larger, about the neck. */
const LARGER = 1.09;
export const headAt = (m = new THREE.Matrix4()) =>
  place(0, 1.5 * (1 - LARGER), -0.006, 0, LARGER).multiply(m);

/** One lens and its rim: a cat's eye, or a pilot's drop. */
function lens(man: boolean, grow: number): THREE.Shape {
  const pts = man
    ? [
        [-0.026, 0.017],
        [0.027, 0.017],
        [0.029, -0.004],
        [0.014, -0.023],
        [-0.012, -0.022],
        [-0.027, -0.004],
      ]
    : [
        [-0.027, 0.012],
        [0.006, 0.018],
        [0.038, 0.026],
        [0.03, -0.006],
        [0.008, -0.02],
        [-0.018, -0.017],
      ];
  const line = new THREE.SplineCurve(
    [...pts, pts[0]].map(([x, y]) => new THREE.Vector2(x * grow, y * Math.abs(grow))),
  );
  return new THREE.Shape(line.getPoints(26));
}

function headOf(k: Kit, look: Look, skin: Stuff, fine: boolean) {
  const man = look.man ?? false;
  const h = fine ? 0.0086 : 0.0145;
  const lo: P3 = [-0.24, 1.3, -0.26];
  const hi: P3 = [0.24, 1.95, 0.18];
  const wide = man ? 1.06 : 1;
  const both = (at: P3, r: P3, m: number): [Solid, number][] =>
    [-1, 1].map((s) => [egg([at[0] * s, at[1], at[2]], r), m]);
  const face = body([
    [egg([0, 1.668, -0.014], [0.076 * wide, 0.096, 0.096]), 0],
    [egg([0, 1.602, 0.016], [0.056 * wide, 0.066, 0.064]), 0.045],
    [egg([0, 1.55, 0.05], [man ? 0.027 : 0.017, 0.017, 0.02]), 0.03],
    ...both([man ? 0.045 : 0.038, 1.57, 0.004], [0.016, 0.02, 0.03], 0.035),
    ...both([0.044, 1.624, 0.05], [0.02, 0.013, 0.02], 0.028),
    [rod([-0.03, 1.668, 0.074], [0.03, 1.668, 0.074], man ? 0.012 : 0.009), 0.024],
    [rod([0, 1.655, 0.08], [0, 1.618, 0.0985], 0.0062, 0.0094), 0.012],
    ...both([0.0095, 1.614, 0.0895], [0.0078, 0.0065, 0.009], 0.006),
    ...both([0.0765 * wide, 1.636, -0.008], [0.009, 0.027, 0.016], 0.008),
    [rod([0, 1.47, -0.022], [0, 1.6, -0.012], man ? 0.052 : 0.039), 0.03],
  ]);
  k.add(skinOf(face, lo, hi, h), skin, headAt());
  const lips = new THREE.Color(look.skin).lerp(LIPS, man ? 0.3 : 0.8);
  const mouth = body([
    ...both([0.0078, 1.5865, 0.0795], [0.0125, 0.0042, 0.0068], 0.003),
    [egg([0, 1.5785, 0.0785], [0.0165, 0.0056, 0.0078]), 0.0015],
  ]);
  k.add(
    skinOf(mouth, ...box([0, 1.583, 0.08], 0.03), fine ? 0.003 : 0.005),
    { ...skin, colour: `#${lips.getHexString()}`, rough: 0.34 },
    headAt(),
  );

  const hair: Stuff = { colour: look.hairColour, metal: 0.15, rough: 0.42, wood: SOFT };
  /** Over the skull, back from the brow; combed, so that light runs along it. */
  const cap: Solid = (x, y, z) =>
    Math.max(
      egg([0, 1.684, -0.024], [0.086 * wide, 0.099, 0.103])(x, y, z),
      0.8 * (z - 0.034 - (y - 1.7) * 0.75 + Math.abs(x) * 0.35),
      1.6 - y,
    );
  const styles: Record<Hair, [Solid, number][]> = {
    slick: [[egg([0, 1.765, 0.02], [0.05, 0.022, 0.05]), 0.03]],
    bun: [[egg([0, 1.8, -0.075], [0.052, 0.05, 0.052]), 0.018]],
    bob: [
      [rod([0.07, 1.7, -0.025], [0.084, 1.555, 0.012], 0.028, 0.022), 0.04],
      [rod([-0.07, 1.7, -0.025], [-0.084, 1.555, 0.012], 0.028, 0.022), 0.04],
      [egg([0, 1.625, -0.075], [0.09, 0.085, 0.045]), 0.05],
    ],
    long: [
      [rod([0.068, 1.72, -0.03], [0.1, 1.55, -0.03], 0.027, 0.034), 0.04],
      [rod([0.1, 1.55, -0.03], [0.095, 1.36, 0.045], 0.034, 0.018), 0.03],
      [rod([-0.068, 1.72, -0.03], [-0.098, 1.56, -0.05], 0.027, 0.032), 0.04],
      [rod([-0.098, 1.56, -0.05], [-0.085, 1.35, -0.11], 0.034, 0.02), 0.04],
      [rod([0, 1.7, -0.08], [0, 1.38, -0.125], 0.066, 0.05), 0.06],
    ],
    round: Array.from({ length: 40 }, (_, i): [Solid, number] => {
      const a = i * 2.39996;
      const u = 1 - (i / 39) * 1.25;
      const r = Math.sqrt(1 - u * u);
      const at: P3 = [Math.sin(a) * r * 0.12, 1.725 + u * 0.12, -0.05 + Math.cos(a) * r * 0.1];
      // Never over the face.
      if (at[2] > 0.0 && at[1] < 1.75) at[2] = -0.03;
      return [egg(at, [0.036, 0.036, 0.036]), 0.02];
    }),
    curls: Array.from({ length: man ? 34 : 46 }, (_, i): [Solid, number] => {
      const a = i * 2.39996;
      const u = 1 - (i / (man ? 33 : 45)) * (man ? 1.05 : 1.7);
      const r = Math.sqrt(1 - Math.min(1, u * u));
      const at: P3 = [Math.sin(a) * r * 0.086, 1.69 + u * 0.09, -0.028 + Math.cos(a) * r * 0.088];
      if (at[2] > 0.02 && at[1] < 1.745) at[2] = -0.05;
      return [egg(at, [0.021, 0.02, 0.021]), 0.006];
    }),
  };
  const combed: Solid = body([[cap, 0], ...styles[look.hair]]);
  const wavy = look.hair === 'long' || look.hair === 'bob';
  const strands: Solid = (x, y, z) => {
    const a = Math.atan2(x, -z - 0.02 + 0.06);
    const bend = wavy ? 1.6 * Math.sin(y * (look.hair === 'long' ? 34 : 14)) : 0;
    return combed(x, y, z) - 0.0024 * Math.sin(a * 26 + bend + y * 8);
  };
  const plain = look.hair === 'round' || look.hair === 'curls';

  if (plain) Object.assign(hair, { metal: 0, rough: 0.9 });
  k.add(skinOf(plain ? combed : strands, lo, hi, fine ? 0.0105 : 0.017), hair, headAt());
  if (man && look.hair === 'slick') {
    // A short beard along the jaw.
    const beard: Solid = (x, y, z) =>
      Math.max(
        face(x, y, z) - 0.0035,
        y - 1.603 + Math.max(0, z - 0.04) * 0.55,
        1.532 - y,
        -z - 0.005,
        0.011 - Math.hypot(x * 0.55, y - 1.582, 0),
      );
    k.add(skinOf(beard, lo, hi, h), hair, headAt());
  }

  // Everybody here wears dark glasses at night.
  const deep = { depth: 0.003, bevelEnabled: false, curveSegments: 1 };
  for (const s of [-1, 1]) {
    const at = place(s * 0.033, 1.647, 0.0905, s * 0.26);
    const rim = new THREE.ExtrudeGeometry(lens(man, s * 1.14), deep).translate(0, 0, -0.004);
    k.add(rim, man ? STUFF.gold : STUFF.black, headAt(at));
    k.add(new THREE.ExtrudeGeometry(lens(man, s * 0.98), deep), STUFF.black, headAt(at));
    const arm = [
      new THREE.Vector3(s * 0.066, 1.658, 0.074),
      new THREE.Vector3(s * 0.083, 1.652, -0.012),
    ];
    k.add(
      new THREE.TubeGeometry(new THREE.LineCurve3(arm[0], arm[1]), 1, 0.0026, 6),
      man ? STUFF.gold : STUFF.black,
      headAt(),
    );
    if (!man)
      k.add(
        new THREE.TorusGeometry(0.019, 0.0034, 8, 22).rotateY(0.5),
        STUFF.gold,
        headAt(place(s * 0.082, 1.588, -0.004)),
      );
  }
  k.add(
    tube(0.0028, 0.0028, 0.016, 6).rotateZ(Math.PI / 2),
    man ? STUFF.gold : STUFF.black,
    headAt(place(0, 1.653, 0.094)),
  );
}

/** The pieces of the five bones as one shape that knows them. */
/** The weight on her right leg: the pelvis goes out over it and stands higher there, and the ribs come
 * back over the middle, as statues have stood since the Greeks. */
export function poised(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const [x, y] = [p.getX(i), p.getY(i)];
    const out = Math.exp(-(((y - 0.93) / 0.25) ** 2));
    const tilt = Math.exp(-(((y - 0.95) / 0.17) ** 2)) * Math.max(-0.2, Math.min(0.2, x));
    p.setXY(i, x - 0.034 * out, y - 0.13 * tilt);
  }
  return g;
}

export function joined(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  parts.forEach((g, bone) => {
    const n = g.attributes.position.count;
    const index = new Uint16Array(n * 4);
    const weight = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      index[i * 4] = bone;
      weight[i * 4] = 1;
    }
    g.setAttribute('skinIndex', new THREE.BufferAttribute(index, 4));
    g.setAttribute('skinWeight', new THREE.BufferAttribute(weight, 4));
  });
  const g = mergeGeometries(parts);
  for (const p of parts) p.dispose();
  return g;
}
