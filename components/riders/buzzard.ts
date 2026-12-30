/**
 * Buzzard, who waits for you to fall (docs/specs/drive-bike-racers.md): an old vulture of a robot. A
 * bald copper head with a hooked beak, on a long bare neck that comes out of a ruff of torn cloth.
 */

import * as THREE from 'three';
import { port } from '@/components/canyon/glass';
import type { Fitted, RobotChoice } from '@/components/mothership/rebel-robot';
import { noise, Piece, sheet } from '@/components/mothership/tailor';
import { mesh } from '@/components/pirates/paint';
import { finish, type RobotHead } from '@/components/robots/head';
import { hang, pipe, ring, type Site, shop, type Tone, turned } from '@/components/robots/kit';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const TURN = Math.PI * 2;

export const BUZZARD: Tone = {
  plate: '#b06a3c',
  second: '#5d4433',
  dark: '#2a211b',
  trim: '#b98a58',
  pad: '#6a4030',
  light: null,
  painted: true,
};

/** Its neck: from between the shoulders, forward and up to the back of the head. */
const NECK = [V(0, -0.27, -0.07), V(0, -0.15, -0.075), V(0, -0.05, -0.02), V(0, 0.03, 0.08)];
/** Where its skull is, and how big. */
const AT = V(0, 0.07, 0.15);
const SIZE = V(0.082, 0.084, 0.118);

/** The beak, `v` along it from the brow to the hook and `a` round from the top. */
const beak = (a: number, v: number) => {
  const r = 0.056 * (1 - v ** 2.1) + 0.001;
  // Over the top it runs level, and then comes down in a hook.
  const drop = 0.035 * v + 0.115 * Math.max(0, v - 0.5) ** 1.7 * 2.6;
  const under = Math.max(0, -Math.cos(a));
  return V(
    Math.sin(a) * r * 0.62,
    0.004 - drop + Math.cos(a) * r * (1 - 0.35 * under * (1 - v)),
    0.075 + 0.17 * Math.sin(v * 1.45),
  );
};

function head(env: THREE.Texture | null, fine: boolean): RobotHead {
  const g = new THREE.Group();
  const s: Site = { p: shop(env, fine), g, t: BUZZARD };
  const { p, t } = s;
  pipe(s, g, NECK, 0.034, p.pad(t.pad));
  const spine = new THREE.CatmullRomCurve3(NECK);
  for (let i = 0; i < 9; i++) {
    const u = 0.12 + i * 0.1;
    ring(s, hang(g, spine.getPointAt(u), spine.getTangentAt(u)), 0.036, 0.0085, 0, p.worn(t.trim));
  }
  const skull = hang(g, AT);
  skull.rotation.x = 0.06;
  // Flat on top, with a hard brow over the eyes.
  mesh(
    sheet(
      (u, v) => {
        const [a, b] = [u * TURN, v * Math.PI];
        const up = Math.cos(a) * Math.sin(b);
        const flat = up > 0 ? 0.84 : 0.95;
        return V(
          Math.sin(a) * Math.sin(b) * SIZE.x * (1 + 0.1 * Math.max(0, up)),
          up * SIZE.y * flat,
          Math.cos(b) * SIZE.z - 0.02,
        );
      },
      [p.n(64), p.n(44)],
      { base: t.plate, dye: (_, v) => (v > 0.72 ? t.second : t.plate) },
      true,
    ),
    p.skin(true),
    skull,
  );
  const horny = p.worn('#4b3a2c', true, 0.42);
  mesh(
    sheet((u, v) => beak(u * TURN, v), [p.n(40), p.n(44)], { base: '#ffffff' }, true),
    horny,
    skull,
  );
  turned(
    s,
    hang(skull, V(0, 0.003, 0.074), V(0, -0.1, 1)),
    [
      [0.058, -0.02],
      [0.0615, -0.008],
      [0.061, 0.01],
      [0.055, 0.014],
    ],
    p.worn(t.trim),
  );
  // The lower half, a little open.
  mesh(
    sheet(
      (u, v) => {
        const a = u * TURN;
        const r = 0.03 * (1 - v ** 1.8) + 0.001;
        return V(Math.sin(a) * r, -0.052 - 0.03 * v + Math.cos(a) * r * 0.45, 0.05 + 0.115 * v);
      },
      [p.n(28), p.n(20)],
      { base: '#ffffff' },
      true,
    ),
    horny,
    skull,
  );
  for (const x of [1, -1])
    port(s, hang(skull, V(x * 0.066, 0.022, 0.03), V(x, 0.12, 0.5)), 0.031, p.black());
  g.scale.setScalar(1.22);
  return finish(g);
}

const RAG = { base: '#a5855c', worn: '#d3b68a', deep: '#5a4029' };
const DARK = { base: '#6b4a32', worn: '#9a744e', deep: '#36231a' };
/** Each row of the ruff: how high it starts, how far out, how long its strips are and how many. */
const ROWS = [
  { y: 0.555, r: 0.15, long: 0.27, n: 19, wear: DARK },
  { y: 0.6, r: 0.125, long: 0.21, n: 17, wear: RAG },
  { y: 0.64, r: 0.095, long: 0.15, n: 14, wear: RAG },
];

/** Strips of old cloth round the neck, lying over the shoulders like feathers. */
export function ruff(b: Pick<Fitted, 'chest' | 'mats'>, fine: boolean) {
  const piece = new Piece();
  ROWS.forEach(({ y, r, long, n, wear }, row) => {
    for (let i = 0; i < n; i++) {
      const a = ((i + row * 0.5) / n) * TURN;
      const own = noise(i * 3.1, row * 7.3, 2);
      const l = long * (1 + 0.28 * own) * (1 - 0.18 * Math.max(0, Math.cos(a)));
      const wide = 0.052 + 0.012 * own;
      piece.add(
        'weave',
        sheet(
          (u, v) => {
            const w = (u - 0.5) * 2;
            // Out over the shoulder, then down; pointed, with a ridge along it.
            const out = r + l * (0.92 * v - 0.3 * v * v) * (1 - 0.2 * Math.abs(Math.cos(a)));
            const high = y + 0.028 * Math.sin(v * 2.4) - l * 0.62 * v ** 2.1 + 0.008 * row;
            const side = w * wide * (0.6 + 0.9 * v - 1.35 * v ** 3.4);
            const lift = 0.011 * (1 - w * w) + 0.012 * v * own;
            return V(
              Math.sin(a) * out + Math.cos(a) * side,
              high + lift,
              Math.cos(a) * out * 0.86 - Math.sin(a) * side,
            );
          },
          fine ? [6, 12] : [4, 7],
          { ...wear, folds: 1.4, edges: [0.16, 0, 0.12] },
        ),
      );
    }
  });
  piece.into(b.chest, b.mats, 'ruff');
}

export const buzzard: RobotChoice = {
  own: { tone: BUZZARD, head },
  extra: (b) => {
    ruff(b, b.site.p.fine);
    return () => {};
  },
  body: 'pistons',
  bare: true,
  hands: 'two paints',
  cut: 'straight',
  cloth: 'dark',
};

/** In the jacket of the Dust Riders: the old biker of the Red Lamp Station, a bird of their gang. */
export const BIKER_LOOK: RobotChoice = {
  ...buzzard,
  biker: { kind: 'road', sign: true, rolled: true },
  cut: 'biker',
  cloth: 'leather',
};
