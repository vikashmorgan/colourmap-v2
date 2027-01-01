/**
 * The people of the communists' headquarters and their space station (docs/specs/drive-army-coats.md). Asked
 * 2026-12-29: "a scientist is definitely needed, scientist costumes", "a few colonels with lots of medals on
 * their chest", and out of the ideas offered him "the radio operator and the chess game cosmonauts".
 */

import * as THREE from 'three';
import { redScarf } from '@/components/canyon/militia';
import { V } from '@/components/dali/solids';
import { COSMONAUTS } from '@/components/mothership/cosmonauts';
import type { Fitted, RobotChoice } from '@/components/mothership/rebel-robot';
import { join, mesh } from '@/components/pirates/paint';
import type { Recipe } from '@/components/robots/head';
import {
  above,
  ahead,
  bar,
  beside,
  hang,
  pipe,
  ring,
  type Site,
  type Tone,
  turned,
} from '@/components/robots/kit';
import { SKULLS } from '@/components/robots/skulls';

type Skull = Recipe['skull'];
const tone = (plate: string, second: string, light = '#ff5a12'): Tone => ({
  plate,
  second,
  dark: '#2a1f19',
  trim: '#8a7f73',
  pad: '#2a1d16',
  light,
  painted: true,
});
const range = (n: number, at: (k: number) => number) =>
  Array.from({ length: n + 1 }, (_, i) => at(i / n));

/** Hangs something on its head, joined into as few pieces as it can be. */
const onHead = (b: Fitted, make: (s: Site) => void) => {
  const g = new THREE.Group();
  make({ ...b.site, g });
  b.head.add(join(g));
};

/** Thick round glasses in a wire, mended with tape at the hinge. */
function glasses(b: Fitted, skull: Skull) {
  onHead(b, (s) => {
    const { p } = s;
    const k = SKULLS[skull];
    const wire = p.worn('#8a6a3e');
    const [y, x, r] = [k.eye, 0.0405 * k.size, 0.0365 * k.size];
    const z = ahead(k.whole, 0, y) + 0.036;
    for (const side of [-1, 1]) {
      const eye = hang(s.g, V(side * x, y, z));
      ring(s, eye, r, 0.0042, 0, wire);
      const glass = mesh(new THREE.SphereGeometry(r, p.n(28), p.n(12)), p.clear(), eye);
      glass.scale.z = 0.24;
      const [ear, high] = [beside(k.whole, side, y, -0.01) + 0.004, y + 0.008];
      pipe(
        s,
        s.g,
        [
          V(side * (x + r), high, z),
          V(side * Math.max(ear, x + r), high, z - 0.03),
          V(side * ear, high, -0.02),
        ],
        0.0032,
        wire,
      );
      if (side > 0)
        bar(
          s,
          hang(s.g, V(x + r + 0.001, high, z - 0.006), V(0, 0, -1)),
          0.0068,
          0,
          0.018,
          p.pad('#cbbd9a'),
          12,
        );
    }
    pipe(
      s,
      s.g,
      [V(-x + r * 0.9, y + 0.012, z), V(0, y + 0.018, z + 0.004), V(x - r * 0.9, y + 0.012, z)],
      0.0034,
      wire,
    );
  });
}

/** Round rubber goggles, tight on the face with a strap behind. */
function goggles(b: Fitted, skull: Skull) {
  onHead(b, (s) => {
    const { p } = s;
    const k = SKULLS[skull];
    const [rubber, brass] = [p.pad('#2a1d16'), p.worn('#b98a52')];
    const [y, x, r] = [k.eye, 0.0425 * k.size, 0.037 * k.size];
    const z = ahead(k.whole, x * 0.6, y);
    for (const side of [-1, 1]) {
      const eye = hang(s.g, V(side * x, y, z - 0.006), V(side * 0.16, 0, 1));
      turned(
        s,
        eye,
        [
          [r * 1.12, -0.012],
          [r * 1.1, 0.016],
          [r, 0.024],
          [r * 0.86, 0.024],
          [r * 0.86, -0.012],
        ],
        rubber,
        40,
      );
      ring(s, eye, r * 0.94, 0.0045, 0.0265, brass);
      const glass = mesh(new THREE.SphereGeometry(r * 0.88, p.n(26), p.n(12)), p.clear(), eye);
      glass.scale.z = 0.3;
      glass.position.z = 0.02;
    }
    // The strap lies on the head all the way round.
    const way = range(26, (t) => 0.95 + t * (Math.PI * 2 - 1.9)).map((a) => {
      const d = V(Math.sin(a), 0, Math.cos(a));
      let far = 0.02;
      while (k.whole(d.x * far, y, d.z * far) > 0 && far < 0.2) far += 0.002;
      return d.multiplyScalar(far + 0.003).setY(y);
    });
    for (const h of [-0.008, 0, 0.008])
      pipe(
        s,
        s.g,
        way.map((q) => q.clone().add(V(0, h, 0))),
        0.0052,
        rubber,
      );
  });
}

/** Headphones as big as soup plates, a microphone on an arm, a wire that has been stepped on for years. */
function headphones(b: Fitted, skull: Skull) {
  onHead(b, (s) => {
    const { p } = s;
    const k = SKULLS[skull];
    const [y, z] = k.ear;
    const [iron, olive, pad, brass] = [
      p.worn('#4a443c'),
      p.worn('#5c6040', true),
      p.pad('#3a2417'),
      p.worn('#a07a42'),
    ];
    const top = above(k.whole, 0, z);
    const out = [-1, 1].map((side) => beside(k.whole, side, y, z));
    const wide = Math.max(...out);
    for (const side of [-1, 1]) {
      const cup = hang(s.g, V(side * (wide - 0.004), y - 0.004, z), V(side, 0, 0));
      turned(
        s,
        cup,
        [
          [0.03, -0.004],
          [0.078, -0.002],
          [0.088, 0.012],
          [0.082, 0.028],
          [0.06, 0.03],
        ],
        pad,
        44,
      );
      turned(
        s,
        cup,
        [
          [0.074, 0.026],
          [0.084, 0.032],
          [0.085, 0.05],
          [0.074, 0.064],
          [0.046, 0.072],
          [0.044, 0.078],
          [0, 0.079],
        ],
        olive,
        44,
      );
      ring(s, cup, 0.085, 0.0035, 0.041, brass);
      ring(s, cup, 0.045, 0.003, 0.077, iron);
      // The fork that holds it, up to the band.
      const arm = hang(s.g, V(side * (wide + 0.042), y + 0.06, z), V(0, 1, 0));
      bar(s, arm, 0.0085, -0.02, 0.03, iron, 14);
    }
    const [half, base] = [wide + 0.042, y + 0.07];
    const high = Math.max(top + 0.014, base + 0.02);
    const band = (r: number) =>
      range(20, (t) => t * Math.PI).map((a) =>
        V(Math.cos(a) * (half + r), base + Math.sin(a) ** 0.8 * (high + r - base), z),
      );
    for (const q of [-0.013, 0.013])
      pipe(
        s,
        s.g,
        band(0).map((v) => v.add(V(0, 0, q))),
        0.005,
        iron,
      );
    // Leather over the crown, wound with thread.
    const over = band(0.002).slice(5, 16);
    for (const q of [-0.014, 0, 0.014])
      pipe(
        s,
        s.g,
        over.map((v) => v.clone().add(V(0, 0, q))),
        0.0115,
        pad,
      );
    // The microphone, in front of where a mouth would be.
    const mouth = ahead(k.whole, 0, -0.07) + 0.045;
    pipe(
      s,
      s.g,
      [
        V(wide + 0.05, y - 0.05, z + 0.02),
        V(wide + 0.035, -0.06, z + 0.09),
        V(0.055, -0.085, mouth - 0.005),
        V(0.018, -0.085, mouth),
      ],
      0.0042,
      brass,
    );
    const mike = hang(s.g, V(0.022, -0.085, mouth), V(-1, 0, 0.1));
    bar(s, mike, 0.0155, 0, 0.03, iron, 20);
    ring(s, mike, 0.0155, 0.0028, 0.015, brass);
    const coil = range(56, (t) => t).map((t) =>
      V(
        -(wide + 0.045) + 0.02 * t + 0.0075 * Math.cos(t * 62),
        y - 0.085 - 0.17 * t,
        z - 0.01 - 0.075 * t + 0.0075 * Math.sin(t * 62),
      ),
    );
    pipe({ p: { ...p, fine: false } }, s.g, coil, 0.0032, pad);
  });
}

/** Long rubber gloves over the sleeves, rolled at the top. */
function gauntlets(b: Fitted) {
  const { p } = b.site;
  const rubber = p.pad('#3a2a1e');
  for (const arm of b.arms) {
    const o = hang(arm.low, V(0, -0.3, 0), V(0, 1, 0));
    turned(
      b.site,
      o,
      [
        [0.05, -0.012],
        [0.06, 0.004],
        [0.069, 0.03],
        [0.079, 0.1],
        [0.09, 0.19],
        [0.092, 0.225],
        [0.099, 0.232],
        [0.099, 0.244],
        [0.09, 0.248],
        [0.082, 0.236],
      ],
      rubber,
      36,
    );
  }
}

/** The same robot with more on it. */
const dressed = (choice: RobotChoice, ...more: ((b: Fitted) => void)[]): RobotChoice => ({
  ...choice,
  extra: (b) => {
    const moves = choice.extra?.(b);
    for (const put of more) put(b);
    return (t, w) => moves?.(t, w);
  },
});
const base = { cut: 'army', hands: 'two paints', discs: false, star: 'back' } as const;
const colonel = (
  head: Omit<Recipe, 'neck'>,
  dye?: { base: string; worn: string; deep: string },
): RobotChoice => ({
  ...base,
  head: { ...head, neck: 'bellows' },
  army: { kind: 'parade', medals: true, dye },
  cloth: 'officer',
});
/** One of the cosmonauts, long back on the ground: no dome, no bottles, something warm on his head. */
const retired = (
  suit: RobotChoice,
  head: Omit<Recipe, 'neck'>,
  dye: { base: string; worn: string; deep: string; folds: number },
): RobotChoice => ({
  ...suit,
  head: { ...head, neck: 'bellows' },
  army: { kind: 'cosmonaut', dye },
  dome: false,
  pack: undefined,
  star: 'back',
});

export const COMRADES = {
  /** He has thought about one thing for sixty years, and you can see it. */
  professor: dressed(
    {
      ...base,
      head: {
        skull: 'block',
        face: 'straight',
        ears: 'pebble',
        glass: 'brain',
        neck: 'bellows',
        tone: tone('#c8b894', '#6b5a48'),
      },
      army: { kind: 'labcoat' },
      torso: 'drum',
      cloth: 'dark',
    },
    (b) => glasses(b, 'block'),
  ),
  /** Whatever is in the tubes, it has gone off before. */
  chemist: dressed(
    {
      ...base,
      hands: undefined,
      head: {
        skull: 'bell',
        face: 'straight',
        ears: 'pebble',
        neck: 'bellows',
        tone: tone('#5d7a68', '#3c3028'),
      },
      army: { kind: 'chemist' },
      cloth: 'fieldgrey',
    },
    (b) => goggles(b, 'bell'),
    gauntlets,
  ),
  /** He listens. */
  operator: dressed(
    {
      ...base,
      head: {
        skull: 'crate',
        face: 'lone',
        neck: 'bellows',
        tone: tone('#8a5a3c', '#43332b', '#ffb040'),
      },
      army: { kind: 'padded' },
      body: 'grille',
      cloth: 'khaki',
    },
    (b) => headphones(b, 'crate'),
    (b) => redScarf(b, 9, 0.008),
  ),
  /** The two at the chess board. White has been about to move since the spring. */
  chessWhite: dressed(
    retired(
      COSMONAUTS.walker,
      {
        skull: 'bell',
        face: 'straight',
        ears: 'pebble',
        hat: 'ushanka',
        tone: tone('#a99a7c', '#5e4a3a'),
      },
      { base: '#9a9377', worn: '#d6cdac', deep: '#454030', folds: 1.2 },
    ),
    (b) => glasses(b, 'bell'),
  ),
  chessBlack: retired(
    COSMONAUTS.first,
    {
      skull: 'hound',
      face: 'lone',
      ears: 'cushion',
      hat: 'budenovka',
      tilt: 'loose',
      tone: tone('#7a3328', '#3c2b24'),
    },
    { base: '#8b563a', worn: '#cfa88c', deep: '#3b2015', folds: 1.2 },
  ),
  /** Three colonels, and nobody knows for which war. */
  colonelGreen: colonel({
    skull: 'crate',
    face: 'lone',
    ears: 'dome',
    hat: 'peaked',
    tone: tone('#a5772c', '#4a3a2c'),
  }),
  colonelGrey: colonel(
    {
      skull: 'anvil',
      face: 'straight',
      ears: 'pebble',
      hat: 'ushanka',
      tone: tone('#5d7a68', '#94663f'),
    },
    { base: '#57564c', worn: '#908d7c', deep: '#242319' },
  ),
  colonelBlue: colonel(
    {
      skull: 'block',
      face: 'glass',
      ears: 'cushion',
      hat: 'peaked',
      tone: tone('#c8b894', '#8a3a26'),
    },
    { base: '#2e3a44', worn: '#687680', deep: '#12181d' },
  ),
} satisfies Record<string, RobotChoice>;
