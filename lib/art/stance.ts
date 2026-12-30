/**
 * How the bikers stand, clap, wrestle and drink (docs/specs/drive-story-rebels.md): a body told by where
 * its hands and feet are, which components/jazz/folk.ts lays on its bones. Pure. Metres for a robot of
 * 1.8 m who looks along +z; his left is +x, left hand and foot first.
 */

export type P3 = [number, number, number];
export interface Stance {
  /** How high he would sit: his hips are a little over it. */
  seat: number;
  lean: number;
  twist: number;
  look: P3;
  hands: [P3, P3];
  elbows: [P3, P3];
  feet: [P3, P3];
  /** How far his palms are turned to each other (radians). */
  palms: number;
}
/** On his feet, legs almost straight. */
export const STAND = 0.893;
const EASY: Stance = {
  seat: STAND,
  lean: 0.02,
  twist: 0,
  look: [0, 0, 0],
  hands: [
    [0.34, 0.98, 0.14],
    [-0.34, 0.98, 0.14],
  ],
  elbows: [
    [0.8, -0.4, -0.7],
    [-0.8, -0.4, -0.7],
  ],
  feet: [
    [0.15, 0.07, 0.05],
    [-0.16, 0.07, -0.03],
  ],
  palms: 0,
};
export const stance = (p: Partial<Stance> = {}): Stance => ({ ...EASY, ...p });

const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const three = (a: P3, b: P3, k: number) => a.map((v, i) => mix(v, b[i], k)) as P3;
const pair = (a: [P3, P3], b: [P3, P3], k: number): [P3, P3] => [
  three(a[0], b[0], k),
  three(a[1], b[1], k),
];
export const mixStance = (a: Stance, b: Stance, k: number): Stance => ({
  seat: mix(a.seat, b.seat, k),
  lean: mix(a.lean, b.lean, k),
  twist: mix(a.twist, b.twist, k),
  look: three(a.look, b.look, k),
  hands: pair(a.hands, b.hands, k),
  elbows: pair(a.elbows, b.elbows, k),
  feet: pair(a.feet, b.feet, k),
  palms: mix(a.palms, b.palms, k),
});
const ease = (u: number) => {
  const k = Math.max(0, Math.min(1, u));
  return k * k * (3 - 2 * k);
};
/** Through stances, each at its moment (s). */
export function stanceAt(line: readonly (readonly [at: number, s: Stance])[], t: number): Stance {
  let i = 0;
  while (i < line.length - 1 && t >= line[i + 1][0]) i++;
  const next = line[i + 1];
  if (!next || t <= line[i][0]) return line[i][1];
  return mixStance(line[i][1], next[1], ease((t - line[i][0]) / (next[0] - line[i][0])));
}

/* ── The company ───────────────────────────────────────────── */

/** Arms crossed: he will believe it when he sees it. */
export const CROSSED = stance({
  lean: -0.05,
  hands: [
    [-0.12, 1.2, 0.3],
    [0.12, 1.26, 0.26],
  ],
  elbows: [
    [1, -0.7, 0.25],
    [-1, -0.7, 0.25],
  ],
  feet: [
    [0.2, 0.07, 0.06],
    [-0.2, 0.07, -0.02],
  ],
});
/** A thumb in his belt, the other hand loose. */
export const LAZY = stance({
  lean: -0.03,
  hands: [
    [0.22, 1.03, 0.17],
    [-0.36, 0.97, 0.1],
  ],
});
/** Hands that clap, `t` seconds in; everybody has his own `nr`, so it is a crowd and not a drill. */
export function clap(t: number, nr = 0): Stance {
  const beat = t * (3.1 + 0.35 * ((nr * 7) % 3)) + nr * 0.37;
  const open = Math.abs(Math.sin(beat * Math.PI));
  const w = 0.095 + 0.13 * open;
  const up = 1.36 + 0.05 * Math.sin(t * 2 + nr);
  return stance({
    palms: 1.5,
    seat: STAND - 0.012 * (1 - open),
    lean: 0.06 + 0.03 * Math.sin(t * 2.3 + nr),
    look: [-0.06, 0.12 * Math.sin(t * 0.9 + nr * 2), 0.05 * Math.sin(t * 1.7 + nr)],
    hands: [
      [w, up, 0.33],
      [-w, up, 0.33],
    ],
    elbows: [
      [1, -0.7, -0.2],
      [-1, -0.7, -0.2],
    ],
  });
}
/** One fist at the roof, again and again. */
export function fistUp(t: number, nr = 0): Stance {
  const k = Math.abs(Math.sin((t * 1.9 + nr * 0.4) * Math.PI));
  const right = nr % 2 === 0;
  const high: P3 = [right ? -0.36 : 0.36, 1.72 + 0.16 * k, 0.12];
  const low: P3 = [right ? 0.3 : -0.3, 1.02, 0.22];
  return stance({
    seat: STAND - 0.02 * (1 - k),
    lean: -0.08,
    look: [-0.2, right ? -0.1 : 0.1, 0],
    hands: right ? [low, high] : [high, low],
    elbows: [
      [0.9, right ? -0.5 : 0.1, -0.2],
      [-0.9, right ? 0.1 : -0.5, -0.2],
    ],
  });
}

/* ── At the drum ───────────────────────────────────────────── */

/** The oil drum they wrestle on, how far from its middle each stands, and how far to his own left, so
 * that their heads pass each other (m). */
export const DRUM = { r: 0.3, high: 1, stand: 0.6, aside: 0.17 } as const;
/** `at` as in arm-wrestle.ts, for whoever pushes to `+1`; `strain` 0 to 1, how hard it is for him. */
export function atDrum(at: number, strain: number, t: number): Stance {
  const shake = strain * 0.012 * Math.sin(t * 47);
  return stance({
    seat: 0.72 - 0.03 * strain,
    lean: 0.36 + 0.1 * strain + shake,
    twist: 0.16 + 0.22 * at + shake,
    look: [0.05 + 0.12 * strain, -0.3 - 0.12 * at, -0.14 * at + 2 * shake],
    hands: [
      [0.09, DRUM.high + 0.05, DRUM.stand - 0.2],
      [-0.1, 1.4, DRUM.stand],
    ],
    elbows: [
      [1, 0.2, -0.3],
      [-0.4, -1, 0],
    ],
    feet: [
      [0.25, 0.07, 0.14],
      [-0.27, 0.07, -0.3],
    ],
  });
}
/** Elbow and wrist of the arm that wrestles, in the same metres: `side` 1 for whoever pushes to +1. */
export function wrestlingArm(at: number, side: 1 | -1): { elbow: P3; way: P3 } {
  const a = Math.max(-1, Math.min(1, at)) * 1.28 * side;
  const elbow: P3 = [-DRUM.aside - 0.08, DRUM.high + 0.055, DRUM.stand - 0.19];
  // Where the two hands hold each other, over the middle of the drum.
  const meet: P3 = [
    Math.sin(a) * 0.37 - DRUM.aside,
    DRUM.high + 0.07 + Math.cos(a) * 0.35,
    DRUM.stand,
  ];
  const d = meet.map((v, i) => v - elbow[i]);
  const l = Math.hypot(...d);
  return { elbow, way: d.map((v) => v / l) as P3 };
}

/* ── The shots ─────────────────────────────────────────────── */

/** The glass is in his right hand. */
export const GLASS_LOW = stance({
  hands: [
    [0.3, 1.0, 0.24],
    [-0.2, 1.12, 0.36],
  ],
  elbows: [
    [0.8, -0.5, -0.6],
    [-1, -0.6, -0.2],
  ],
});
/** Up, to whoever drinks with him. */
export const TOAST = stance({
  lean: 0.05,
  look: [-0.05, 0, 0.05],
  hands: [
    [0.3, 1.0, 0.24],
    [-0.16, 1.42, 0.5],
  ],
  elbows: [
    [0.8, -0.5, -0.6],
    [-1, -0.5, -0.1],
  ],
});
/** Down in one, his head back. */
export const DOWN_IN_ONE = stance({
  lean: -0.14,
  look: [-0.5, 0, 0],
  hands: [
    [0.3, 1.0, 0.2],
    [-0.1, 1.6, 0.26],
  ],
  elbows: [
    [0.8, -0.5, -0.6],
    [-1, 0.05, 0.2],
  ],
});
/** It is in him: a hand on his chest, and it is not staying down. */
export const SWALLOWS = stance({
  seat: STAND - 0.06,
  lean: 0.3,
  look: [0.3, 0, 0],
  hands: [
    [0.05, 1.24, 0.24],
    [-0.36, 1.05, 0.26],
  ],
  elbows: [
    [1, -0.4, 0],
    [-1, -0.4, -0.3],
  ],
});
/** His head right back, his mouth at the roof, and out it comes. */
export const BURPS = stance({
  lean: -0.36,
  look: [-0.75, 0, 0],
  hands: [
    [0.06, 1.2, 0.2],
    [-0.52, 1.18, 0.08],
  ],
  elbows: [
    [1, -0.4, 0],
    [-1, -0.2, -0.3],
  ],
  feet: [
    [0.22, 0.07, 0.12],
    [-0.22, 0.07, -0.1],
  ],
});
/** The burp from the glass on: down in one, a moment, and the flame from `FIRE[0]` to `FIRE[1]` (s). */
export const FIRE = [2.05, 3.35] as const;
export const burpAt = (t: number) =>
  stanceAt(
    [
      [0, DOWN_IN_ONE],
      [0.55, DOWN_IN_ONE],
      [1.05, SWALLOWS],
      [1.65, SWALLOWS],
      [2, BURPS],
      [3.5, BURPS],
      [4.3, LAZY],
    ],
    t,
  );

/* ── Talking ───────────────────────────────────────────────── */

/** Hands that go along with what he says. */
export function speaks(t: number, nr = 0): Stance {
  const a = Math.sin(t * 2.1 + nr);
  const b = Math.sin(t * 3.3 + nr * 2);
  return stance({
    lean: 0.05 + 0.03 * b,
    twist: 0.08 * a,
    look: [0.02 + 0.04 * b, 0.05 * a, 0.05 * a],
    hands: [
      [0.3, 1.12 + 0.08 * a, 0.36],
      [-0.28, 1.2 + 0.12 * b, 0.4],
    ],
    elbows: [
      [1, -0.6, -0.3],
      [-1, -0.6, -0.3],
    ],
    palms: -0.4,
  });
}
/** One hand at whoever he means. */
export const points = (t: number): Stance =>
  stance({
    lean: 0.1,
    twist: 0.18,
    look: [0.02, 0, 0.04 * Math.sin(t * 2)],
    hands: [
      [0.24, 1.04, 0.2],
      [-0.12, 1.4 + 0.015 * Math.sin(t * 5), 0.62],
    ],
    elbows: [
      [1, -0.5, -0.3],
      [-1, -0.5, 0],
    ],
  });
/** He laughs with all of him. */
export function laughs(t: number): Stance {
  const k = Math.abs(Math.sin(t * 8));
  return stance({
    seat: STAND - 0.02 * k,
    lean: -0.12 + 0.05 * k,
    look: [-0.22 + 0.08 * k, 0, 0.05 * Math.sin(t * 3)],
    hands: [
      [0.12, 1.12 + 0.015 * k, 0.24],
      [-0.12, 1.1 + 0.015 * k, 0.25],
    ],
    elbows: [
      [1, -0.5, -0.1],
      [-1, -0.5, -0.1],
    ],
  });
}
/** The arm that lost hangs, and he shakes it. */
export const shakesArm = (t: number): Stance =>
  stance({
    lean: 0.12,
    twist: -0.12,
    look: [0.25, -0.3, 0],
    hands: [
      [-0.16, 1.18, 0.3],
      [-0.33, 0.93 + 0.05 * Math.sin(t * 16), 0.24 + 0.03 * Math.cos(t * 16)],
    ],
    elbows: [
      [1, -0.6, 0.1],
      [-1, -0.3, -0.5],
    ],
  });

/* ── In the shop ───────────────────────────────────────────── */

/** Bent over his work, both hands at it. */
export const works = (t: number): Stance =>
  stance({
    lean: 0.34,
    look: [0.34, 0.05 * Math.sin(t * 0.9), 0.1 * Math.sin(t * 0.6)],
    hands: [
      [0.14, 1.1 + 0.008 * Math.sin(t * 37), 0.42],
      [-0.1, 1.13 + 0.012 * Math.sin(t * 41 + 1), 0.4 + 0.03 * Math.sin(t * 3)],
    ],
    elbows: [
      [1, -0.3, -0.2],
      [-1, 0, -0.2],
    ],
  });
/** Both hands on his head: what have they done to it? */
export const grieves = (t: number): Stance =>
  stance({
    lean: 0.06,
    look: [0.16, 0.22 * Math.sin(t * 1.7), 0.05 * Math.sin(t * 2.3)],
    hands: [
      [0.2, 1.74, 0.06],
      [-0.2, 1.74, 0.06],
    ],
    elbows: [
      [1, 0.2, 0.3],
      [-1, 0.2, 0.3],
    ],
    palms: -0.6,
  });
/** An ear at the engine, one finger up: nobody says a word. */
export const listens = (t: number): Stance =>
  stance({
    seat: STAND - 0.1,
    lean: 0.52,
    twist: 0.2,
    look: [0.05, 0.75, -0.34 + 0.03 * Math.sin(t * 5)],
    hands: [
      [0.26, 0.95, 0.42],
      [-0.42, 1.34 + 0.02 * Math.sin(t * 5), 0.36],
    ],
    elbows: [
      [1, -0.2, -0.2],
      [-1, -0.6, -0.1],
    ],
    feet: [
      [0.2, 0.07, 0.16],
      [-0.2, 0.07, -0.12],
    ],
  });
/** He wipes his hands on a rag that is dirtier than they are. */
export const wipes = (t: number): Stance =>
  stance({
    lean: 0.04,
    look: [0.06, 0.1 * Math.sin(t * 0.8), 0.04],
    hands: [
      [0.05 + 0.03 * Math.sin(t * 7), 1.12 + 0.02 * Math.cos(t * 7), 0.33],
      [-0.05 - 0.03 * Math.sin(t * 7), 1.13 - 0.02 * Math.cos(t * 7), 0.34],
    ],
    elbows: [
      [1, -0.5, -0.1],
      [-1, -0.5, -0.1],
    ],
    palms: 0.9,
  });

/* ── On his way ────────────────────────────────────────────── */

/** Two legs that walk, `w` how much of it (0 to 1); the rest swings with them. */
export function strides(t: number, w: number, off = 0): Stance {
  const a = t * 7.2 + off * 6;
  const foot = (p: number, x: number): P3 => [
    x,
    0.07 + 0.1 * w * Math.max(0, Math.cos(p)),
    0.02 + 0.3 * w * Math.sin(p),
  ];
  const swing = Math.sin(a) * w;
  return stance({
    seat: STAND - 0.045 * w * Math.abs(Math.sin(a)),
    lean: 0.05 * w,
    twist: 0.09 * swing,
    look: [0, 0.25 * w * Math.sin(t * 1.3 + off), 0],
    hands: [
      [0.33, 1, 0.14 - 0.24 * swing],
      [-0.33, 1, 0.14 + 0.24 * swing],
    ],
    feet: [foot(a, 0.13), foot(a + Math.PI, -0.13)],
  });
}
