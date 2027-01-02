/**
 * The visual language of Sky Maps, in one place (docs/specs/drive-sky-compound.md, "The visual language"):
 * the colours, the letters' ink, and the eight families of shapes, as one set of bubbles that keeps
 * changing shape. Whatever shines in the aliens' compound takes its look from here. Pure, no three.js.
 */

import type { V3 } from './sky-lab-shapes';

/** From warm to cool, each running softly into the next. */
export const HUES = [
  '#f8ca7c',
  '#f3a868',
  '#ee8c74',
  '#e67ba0',
  '#d676cd',
  '#ac84ea',
  '#8ba0ea',
  '#7cc4d4',
  '#86c59c',
] as const;
/** Words on a bubble, words on the dark, and the dark itself: warm, never pure black or white. */
export const INK = '#24110c';
export const CREAM = '#ffe2b4';
export const NIGHT = '#0f0b09';
/** Words are dark on what shines, and light on what shines less than this. */
export const CREAM_UNDER = 0.72;

const rgb = (hex: string) => [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));
/** The colour at a place on the way from warm (0) to cool (1), and round again. */
export function hue(u: number): string {
  const x = (((u % 1) + 1) % 1) * HUES.length;
  const [a, b] = [rgb(HUES[Math.floor(x)]), rgb(HUES[(Math.floor(x) + 1) % HUES.length])];
  const k = x % 1;
  return `#${a
    .map((v, i) =>
      Math.round(v + (b[i] - v) * k)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
}
/** How light a colour is to the eye, and how far apart two are (WCAG). */
const light = (hex: string) => {
  const [r, g, b] = rgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export function contrast(a: string, b: string): number {
  const [x, y] = [light(a), light(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

/* ── The eight families ───────────────────────────────────── */

export interface Family {
  id: string;
  name: string;
  /** What it is good for, in one line. */
  says: string;
}
/** The same eight as in the design book, round the big dome. */
export const FAMILIES: readonly Family[] = [
  { id: 'boxes', name: 'Boxes', says: 'To choose. Tap what you want, and it lights up.' },
  { id: 'circles', name: 'Circles', says: 'A table that fills. Each one is somebody who comes.' },
  { id: 'bursts', name: 'Bursts', says: 'A yes. What you chose opens, and sets others off.' },
  { id: 'building', name: 'The building', says: 'A week in lit windows. Each pillar is a day.' },
  { id: 'melting', name: 'Melting shapes', says: 'A feeling, before it has a word.' },
  { id: 'cards', name: 'Turning cards', says: 'What fits you comes round to the front.' },
  { id: 'light', name: 'Light and stars', says: 'People who want the same, joined up.' },
  {
    id: 'bodies',
    name: 'Bodies',
    says: 'Heat that moves as we do. It shows what an evening is like.',
  },
];

/** What the boxes ask, what the cards bring, and the answer. */
const WANTS =
  'Talk,Make,Calm,Move,Dance,Eat,Learn,Music,Laugh,Cook,Walk,Sing,Paint,Listen,Play'.split(',');
const EVENINGS =
  'Dinner for six,Night walk,First guitar,Clay,Swim at dawn,Slow dance,Old films,Bread,Tell a story,Sketch the city,Chess outside,A new song'.split(
    ',',
  );
/** Every word in the big dome: a bubble names its own by its place here. */
export const WORDS: readonly string[] = [...WANTS, ...EVENINGS, 'I’m in'];

/** One bubble or tile: where, how large, how round (0 a tile, 1 a bubble), its colour and its light. */
export interface Bubble {
  at: V3;
  w: number;
  h: number;
  round: number;
  u: number;
  lit: number;
  /** Turned on its own face, and about up. */
  roll: number;
  turn: number;
  /** Which of WORDS is on it, or -1. */
  word: number;
}
/** In each family. */
export const MANY = 44;
const TAU = Math.PI * 2;
/** Repeatable chance. */
const lot = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};
/** Up and down between 0 and 1, slowly. */
const wave = (x: number) => 0.5 + 0.5 * Math.sin(x);
const soft = (a: number, b: number, x: number) => {
  const k = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
};

/**
 * Bubble `i` of a family at time `t`, in metres round the middle of its place, which is about 3 wide and
 * 3 high. `warm` is how much of it you have touched, 0 to 1. Slow on purpose: it breathes, it does not run.
 */
export function bubble(family: number, i: number, t: number): Bubble {
  const b: Bubble = {
    at: [0, 0, 0],
    w: 0,
    h: 0,
    round: 1,
    u: 0,
    lit: 0.9,
    roll: 0,
    turn: 0,
    word: -1,
  };
  switch (FAMILIES[family].id) {
    case 'boxes': {
      // A wall of them, three by five, lit one after the other along the diagonal.
      if (i >= WANTS.length) return b;
      const [x, y] = [i % 3, Math.floor(i / 3)];
      const on = soft(0.5, 0.95, wave(t * 0.5 - (x * 1.3 + y) * 0.95));
      b.at = [(x - 1) * 0.94, (2 - y) * 0.62, 0.14 * on];
      [b.w, b.h, b.round] = [0.86, 0.54, 0];
      b.u = (x * 1.4 + y) / 7.6;
      b.lit = 0.55 + 0.56 * on;
      b.word = i;
      return b;
    }
    case 'circles': {
      // Three rings, filling up from the inside.
      const ring = i < 6 ? 0 : i < 20 ? 1 : 2;
      const [from, n] = [
        [0, 6],
        [6, 14],
        [20, 24],
      ][ring];
      const k = (i - from) / n;
      const a = k * TAU + t * 0.05 * (ring % 2 ? -1 : 1);
      const r = [0.44, 0.96, 1.48][ring];
      const age = (t * 0.045 + 0.35) % 1;
      // At the end they all go home together, slowly.
      const here = soft(0, 0.12, age * 1.25 - (i / MANY) * 0.9) * soft(1, 0.93, age);
      b.at = [Math.sin(a) * r, Math.cos(a) * r, 0];
      b.w = b.h = [0.38, 0.37, 0.34][ring];
      b.u = k * 0.9;
      b.lit = 0.34 + 0.72 * here;
      return b;
    }
    case 'bursts': {
      // A sunflower that opens and gathers itself again.
      const open = 0.62 + 0.38 * soft(0.1, 0.9, wave(t * 0.32));
      const a = i * 2.39996 + t * 0.03;
      const r = 0.245 * Math.sqrt(i + 0.3) * open;
      b.at = [Math.sin(a) * r, Math.cos(a) * r, 0.5 * (1 - r / 1.7) * open];
      b.w = b.h = (0.34 - 0.0034 * i) * (0.75 + 0.35 * open);
      b.u = 0.02 + (r / 1.7) * 0.6;
      b.lit = 1.08 - 0.3 * (r / 1.7);
      if (!i) {
        // In the middle the answer that sets it off.
        b.at = [0, 0, 0.62 * open];
        b.w = b.h = 0.74;
        b.word = WORDS.length - 1;
      }
      return b;
    }
    case 'building': {
      // Seven pillars of six windows; one day after the other is the lit one.
      if (i >= 42) return b;
      const [x, y] = [i % 7, Math.floor(i / 7)];
      const day = (t * 0.16) % 7;
      const off = Math.min(Math.abs(x - day), 7 - Math.abs(x - day));
      const on = soft(1.1, 0.25, off);
      b.at = [(x - 3) * 0.43, (2.5 - y) * 0.48, -0.1 * (x - 3) ** 2 * 0.35 + 0.1 * on];
      [b.w, b.h, b.round] = [0.34, 0.42, 0];
      b.turn = 0.16 * (x - 3);
      b.u = 0.95 - (x / 7) * 0.95;
      b.lit = 0.42 + 0.72 * on * (0.75 + 0.25 * lot(i));
      return b;
    }
    case 'melting': {
      // The heat in the middle is drawn by itself (components/sky-lab/heat.ts). Here only what has come
      // loose from it, both halves the same, as on folded paper.
      const half = Math.floor(i / 2);
      if (half >= 11) return b;
      const side = i % 2 ? 1 : -1;
      const a = 0.25 + (half / 10) * 2.6;
      const out = 1.35 + 0.22 * lot(half + 3) + 0.05 * Math.sin(t * 0.3 + half);
      b.at = [side * Math.sin(a) * out, Math.cos(a) * out, 0.1];
      b.w = b.h = 0.12 + 0.2 * lot(half + 9);
      b.u = 0.04 + (half / 10) * 0.6;
      return b;
    }
    case 'cards': {
      // Two turning rings of tall cards, one over the other.
      if (i >= 24) return b;
      const ring = i < 12 ? 0 : 1;
      const a = ((i % 12) / 12) * TAU + t * 0.09 * (ring ? -1 : 1) + ring * 0.26;
      b.at = [Math.sin(a) * 1.35, ring ? -0.72 : 0.72, Math.cos(a) * 1.35 - 0.5];
      [b.w, b.h, b.round] = [0.62, 1.16, 0];
      b.turn = a;
      b.u = (i % 12) / 12;
      b.word = WANTS.length + ((ring ? 6 + (24 - i) * 5 : i * 5) % EVENINGS.length);
      b.lit = 0.42 + 0.68 * soft(-0.1, 1, Math.cos(a));
      return b;
    }
    case 'light': {
      // Loose lights that find each other: two come together, then four.
      const near = soft(0.25, 0.8, wave(t * 0.22 + 1.2));
      const group = i % 7;
      const g: V3 = [
        1.25 * Math.sin(group * 2.4 + 0.5),
        1.15 * Math.cos(group * 1.9 + 0.2),
        0.4 * lot(group),
      ];
      const a = i * 2.39996;
      const far = 0.3 + 1.1 * lot(i + 40) * (1 - near);
      b.at = [
        g[0] * (0.55 + 0.45 * near) + Math.sin(a) * far,
        g[1] * (0.55 + 0.45 * near) + Math.cos(a) * far,
        g[2],
      ];
      b.w = b.h = 0.1 + 0.16 * lot(i + 7) ** 2 + (i < 7 ? 0.16 : 0);
      b.u = group / 7;
      b.lit = 0.7 + 0.45 * near;
      return b;
    }
    default:
      // The bodies are heat of their own; here only the floor they dance on, in two rows of light.
      if (i >= 28) return b;
      b.at = [
        1.5 * Math.sin((i / 28) * TAU),
        -1.5 + 0.03 * Math.sin(t * 0.6 + i),
        0.9 * Math.cos((i / 28) * TAU) - 0.1,
      ];
      b.w = b.h = 0.2;
      b.u = i / 28;
      b.lit = 0.6 + 0.45 * wave(t * 0.7 - (i / 28) * TAU);
      return b;
  }
}
