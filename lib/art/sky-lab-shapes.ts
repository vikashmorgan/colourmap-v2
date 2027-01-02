/**
 * What floats over the benches of the Sky Maps lab (docs/specs/drive-sky-lab.md): one sign for each
 * theme, and that sign said in cards, boxes, windows, ink, stars and bodies. Pure, no three.js. All in
 * metres round the middle of what floats, x to the right, y up, z to you.
 */

import { THEMES } from './sky-lab';

const TAU = Math.PI * 2;
export type V3 = [number, number, number];
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const ease = (k: number) => k * k * (3 - 2 * k);
/** A number from 0 to 1 that is always the same for the same `n`. */
export const lot = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

/* ── The signs ────────────────────────────────────────────── */

/** The inkblots of the Sky Maps cards, in the order of THEMES: the right half, x, y down, r. */
export const SIGNS: readonly (readonly V3[])[] = [
  [
    [14, 56, 16],
    [42, 44, 18],
    [58, 12, 16],
    [54, -22, 15],
    [70, -52, 17],
    [40, -62, 12],
    [90, -22, 8],
    [78, 58, 9],
  ],
  [
    [10, -8, 13],
    [10, 22, 11],
    [30, -26, 19],
    [56, -46, 24],
    [84, -62, 11],
    [38, 26, 19],
    [62, 46, 15],
    [82, 8, 8],
    [8, -56, 7],
  ],
  [
    [14, -54, 14],
    [40, -40, 12],
    [66, -52, 15],
    [22, -12, 16],
    [56, -4, 19],
    [88, 2, 9],
    [14, 28, 13],
    [42, 38, 17],
    [72, 52, 11],
    [12, 62, 9],
  ],
  [
    [0, -58, 15],
    [30, -50, 15],
    [54, -22, 17],
    [56, 14, 15],
    [36, 44, 18],
    [0, 60, 14],
    [70, -56, 11],
    [86, -8, 9],
    [72, 48, 12],
    [22, -78, 7],
  ],
  [
    [0, -20, 20],
    [28, 2, 20],
    [54, -30, 16],
    [30, -56, 14],
    [62, 22, 18],
    [0, 34, 18],
    [34, 50, 15],
    [86, -6, 11],
    [80, 56, 9],
    [0, -66, 9],
  ],
  [
    [0, -34, 13],
    [26, -56, 16],
    [56, -44, 14],
    [18, -8, 15],
    [32, 22, 19],
    [54, 48, 20],
    [14, 54, 16],
    [82, 24, 9],
    [86, -62, 8],
  ],
  [
    [16, -62, 17],
    [45, -47, 20],
    [64, -14, 18],
    [60, 22, 21],
    [36, 50, 18],
    [12, 64, 11],
    [84, -44, 8],
    [88, 42, 9],
  ],
  [
    [0, -48, 19],
    [34, -34, 15],
    [66, -20, 14],
    [20, 4, 17],
    [54, 14, 18],
    [88, 26, 10],
    [0, 40, 15],
    [34, 50, 14],
    [66, 54, 9],
  ],
];
export const MOST_INK = 10;

/** The whole sign, both halves: x and y up from -1 to 1, and r. */
export function signOf(theme: number): V3[] {
  return SIGNS[theme].flatMap(([x, y, r]): V3[] => {
    const at: V3 = [x / 92, -y / 92, r / 92];
    return x ? [at, [-at[0], at[1], at[2]]] : [at];
  });
}
/** How much of the sign is at this place: over 1 is inside it. */
export const inkAt = (sign: readonly V3[], x: number, y: number) =>
  sign.reduce((s, [sx, sy, r]) => s + (r * r) / ((x - sx) ** 2 + (y - sy) ** 2 + 1e-4), 0);

/* ── Cards, boxes and windows ─────────────────────────────── */

export type TileBench = 'cards' | 'boxes' | 'building';
export const TILES = 60;
export interface Tile {
  at: V3;
  /** Round the upright, then in its own plane (radians). */
  turn: number;
  roll: number;
  size: V3;
  /** A place on the circle of themes, 0 to 8: between two whole numbers their colours mix. */
  hue: number;
  /** 0 is a dark window, 1 a lit one. */
  lit: number;
  /** The theme whose sign is drawn on it, or -1. */
  ink: number;
}
const NONE: Tile = { at: [0, 0, 0], turn: 0, roll: 0, size: [0, 0, 0], hue: 0, lit: 0, ink: -1 };

/** Blue and violet could happen, red and gold are happening: the themes whose colours those are. */
const BURST = [2, 1, 6, 3];

/** One step of `turn` is one card, one box round the wheel, or one window along the tower. */
export function tile(
  bench: TileBench,
  way: number,
  i: number,
  theme: number,
  turn: number,
  t: number,
): Tile {
  const sign = signOf(theme);
  const lit = (x: number, y: number, low = 0.12) =>
    mix(low, 1, ease(Math.min(1, Math.max(0, (inkAt(sign, x, y) - 0.95) * 1.5))));
  const face = (nr: number, of: number, far: number, y: number): Pick<Tile, 'at' | 'turn'> => {
    const a = ((nr - turn) / of) * TAU;
    return { at: [Math.sin(a) * far, y, Math.cos(a) * far], turn: a };
  };
  const front = (a: number) => Math.max(0, Math.cos(a)) ** 3;

  if (bench === 'cards') {
    if (way === 0) {
      if (i >= 8) return NONE;
      const f = face(i, 8, 0.92, 0);
      const k = 1 + 0.14 * front(f.turn);
      return {
        ...f,
        roll: 0,
        size: [0.62 * k, 1.05 * k, 0.03],
        hue: theme + i,
        lit: 1,
        ink: (theme + i) % 8,
      };
    }
    if (way === 1) {
      if (i < 8) {
        const f = face(i, 8, 0.92, 0.36);
        return {
          ...f,
          roll: 0,
          size: [0.62, 0.92, 0.03],
          hue: theme + i,
          lit: 1,
          ink: (theme + i) % 8,
        };
      }
      if (i >= 24) return NONE;
      // Two days under each card.
      const f = face((i - 8) / 2 - 0.25, 8, 0.96, -0.52);
      const h = theme + Math.floor((i - 8) / 2);
      return {
        ...f,
        roll: 0,
        size: [0.32, 0.36, 0.05],
        hue: h,
        lit: lot(i * 3) > 0.45 ? 1 : 0.2,
        ink: -1,
      };
    }
    if (i >= 35) return NONE;
    // A month wound up: seven days to a round, so the same weekday always stands over itself.
    const f = face(i, 7, 0.86, 0.88 - (i / 34) * 1.76);
    const full = lot(i * 5 + theme) > 0.5;
    return {
      ...f,
      roll: 0,
      size: [0.56, 0.27, 0.03],
      hue: theme + (i % 7),
      lit: full ? 1 : 0.24,
      ink: -1,
    };
  }

  if (bench === 'boxes') {
    if (i >= 40) return NONE;
    if (way === 0) {
      const [c, r] = [i % 5, Math.floor(i / 5)];
      const [x, y] = [(c - 2) * 0.45, (3.5 - r) * 0.27];
      const on = lit(x / 1.0, y / 1.05);
      return {
        at: [x, y, 0.12 * on],
        turn: 0,
        roll: 0,
        size: [0.42, 0.24, 0.07],
        hue: theme + r * 0.72 + c * 0.35,
        lit: on,
        ink: -1,
      };
    }
    if (way === 1) {
      const out = i < 24;
      const [nr, of] = out ? [i, 24] : [i - 24, 16];
      const a = ((nr + (out ? turn : -turn)) / of) * TAU;
      const r = out ? 0.98 : 0.6;
      const on = 0.5 + 0.5 * Math.sin(a * (out ? 1 : 2) + 0.9);
      return {
        at: [Math.sin(a) * r, Math.cos(a) * r, 0.14 * on],
        turn: 0,
        roll: -a,
        size: out ? [0.2, 0.28, 0.07] : [0.18, 0.2, 0.07],
        hue: theme + (nr / of) * 8,
        lit: mix(0.2, 1, on),
        ink: -1,
      };
    }
    // Four bursts on a diagonal, from far off and cool to all in.
    const b = i < 5 ? 0 : i < 13 ? 1 : i < 25 ? 2 : 3;
    const from = [0, 5, 13, 25, 40];
    const n = i - from[b];
    const k = Math.sqrt((n + 0.4) / (from[b + 1] - from[b]));
    const a = n * 2.4 + 0.12 * Math.sin(t * 0.3 + b);
    const open = [0.16, 0.27, 0.4, 0.56][b] * (1 + 0.09 * Math.sin(t * 0.9 - b));
    const s = mix(0.24, 0.12, k) * (0.72 + 0.16 * b);
    return {
      at: [
        -0.84 + b * 0.47 + Math.cos(a) * k * open,
        -0.84 + b * 0.47 + Math.sin(a) * k * open,
        0.35 * (0.5 - lot(i)) * open * 2,
      ],
      turn: 0.5 * Math.sin(a),
      roll: a,
      size: [s, s, s * 0.5],
      hue: BURST[b] + 0.3 * k,
      lit: mix(1, 0.4, k * k) * mix(0.55, 1, b / 3),
      ink: -1,
    };
  }

  const colour = (x: number, y: number) => theme + x * 1.4 + y * 0.9 - t * 0.14;
  if (way === 0) {
    if (i >= 42) return NONE;
    const [c, r] = [i % 7, Math.floor(i / 7)];
    const [x, y] = [(c - 3) / 3, (2.5 - r) / 2.5];
    const a = x * 0.62;
    const on = lit(x * 0.95, y * 0.8, 0.1);
    return {
      at: [Math.sin(a) * 1.85, y * 0.95, 1.5 - Math.cos(a) * 1.85 + 0.35],
      turn: -a,
      roll: 0,
      size: [0.32, 0.34, 0.08],
      hue: colour(x, y),
      lit: on,
      ink: -1,
    };
  }
  if (way === 1) {
    const [c, r] = [i % 12, Math.floor(i / 12)];
    const f = face(c, 12, 0.78, (2 - r) * 0.42);
    const on =
      0.1 +
      0.9 *
        ease(
          Math.max(
            0,
            Math.min(
              1,
              0.5 + 1.4 * Math.sin(c * 1.1 + r * 1.9 + t * 0.16) * Math.cos(r * 0.8 + c * 0.5),
            ),
          ),
        );
    return { ...f, roll: 0, size: [0.35, 0.38, 0.08], hue: colour(c / 3, r / 2), lit: on, ink: -1 };
  }
  // A district: towers on a square, the fuller the evening the higher the tower.
  if (i >= 49) return NONE;
  const [c, r] = [i % 7, Math.floor(i / 7)];
  const [x, y] = [(c - 3) / 3, (3 - r) / 3];
  const on = lit(x * 0.95, y * 0.95, 0.06);
  const high = 0.1 + on * (0.45 + 0.4 * lot(i));
  const a = (-turn / 8) * TAU + 0.5;
  const [px, pz] = [x * 0.78, -y * 0.78];
  const deep = pz * Math.cos(a) - px * Math.sin(a);
  return {
    // The far rows stand higher, as if you looked down on it.
    at: [px * Math.cos(a) + pz * Math.sin(a), -0.62 + high / 2 - deep * 0.34, deep],
    turn: a,
    roll: 0,
    size: [0.21, high, 0.21],
    hue: colour(x, y),
    lit: on,
    ink: -1,
  };
}

/* ── Stars ────────────────────────────────────────────────── */

/** Where the stars of a theme's constellation stand, and which are joined: each to the nearest one that
 * is already in it. */
export function constellation(theme: number): { at: V3[]; lines: [number, number][] } {
  const at = signOf(theme).map(
    ([x, y, r], i): V3 => [x * 1.05, y * 1.05, (lot(i * 7) - 0.5) * 0.5 + r],
  );
  const lines: [number, number][] = [];
  const inIt = [0];
  while (inIt.length < at.length) {
    let best: [number, number, number] = [0, 0, Number.POSITIVE_INFINITY];
    for (const a of inIt)
      for (let b = 0; b < at.length; b++) {
        if (inIt.includes(b)) continue;
        const d = Math.hypot(...at[a].map((v, k) => v - at[b][k]));
        if (d < best[2]) best = [a, b, d];
      }
    lines.push([best[0], best[1]]);
    inIt.push(best[1]);
  }
  return { at, lines };
}

/* ── Bodies of heat ───────────────────────────────────────── */

/** A rounded limb: from, to, how thick, and how warm it is (0 to 1). */
export type Limb = { a: V3; b: V3; r: number; warm: number };
export const LIMBS = 10;

/** One of them doing what a theme feels like: hands and feet, hips and the lean of the back. */
interface Gesture {
  hips: V3;
  lean: [number, number];
  hands: [V3, V3];
  feet: [V3, V3];
}
/** The vocabulary, in the order of THEMES: feet on 0, 1.7 high, one hand on each side (+x first). */
export function gesture(theme: number, t: number): Gesture {
  const b = t * 2.6;
  const [s, c] = [Math.sin(b), Math.cos(b)];
  const slow = Math.sin(t * 0.9);
  const stand = (w = 0.16): [V3, V3] => [
    [w, 0, 0],
    [-w, 0, 0],
  ];
  switch (THEMES[theme].id) {
    case 'elegance': // A slow bow of one arm, the other hand on the hip.
      return {
        hips: [0.05 * slow, 0.84, 0],
        lean: [0.05 * slow, 0],
        hands: [
          [0.3, 0.92, 0.1],
          [-0.62, 1.3 + 0.14 * slow, 0.18],
        ],
        feet: [
          [0.1, 0, 0],
          [-0.17, 0, 0.14],
        ],
      };
    case 'art': // Both arms fling colour.
      return {
        hips: [0.06 * s, 0.82, 0],
        lean: [0.1 * s, 0.05],
        hands: [
          [0.5 + 0.2 * s, 1.3 + 0.4 * s, 0.25],
          [-0.5 + 0.2 * s, 1.3 - 0.4 * s, 0.25],
        ],
        feet: stand(0.24),
      };
    case 'tech': // Hands at work on something small in the air.
      return {
        hips: [0, 0.83, 0],
        lean: [0, 0.1 + 0.02 * slow],
        hands: [
          [0.2 + 0.1 * s, 1.14 + 0.06 * c, 0.42],
          [-0.2 - 0.1 * s, 1.14 - 0.06 * c, 0.42],
        ],
        feet: stand(),
      };
    case 'night': // Down on the beat, an arm up to the light.
      return {
        hips: [0.11 * s, 0.78 - 0.04 * Math.abs(c), 0],
        lean: [-0.12 * s, 0],
        hands: [
          [0.34, 1.62 + 0.22 * s, 0.1],
          [-0.34, 1.62 - 0.22 * s, 0.1],
        ],
        feet: [
          [0.25, 0.07 * Math.max(0, s), 0],
          [-0.25, 0.07 * Math.max(0, -s), 0],
        ],
      };
    case 'community': // Arms wide open.
      return {
        hips: [0.03 * slow, 0.83, 0],
        lean: [0.04 * slow, -0.04],
        hands: [
          [0.74, 1.3 + 0.07 * slow, 0.16],
          [-0.74, 1.3 - 0.07 * slow, 0.16],
        ],
        feet: stand(0.2),
      };
    case 'fashion': // A walk on one line.
      return {
        hips: [0.07 * s, 0.84, 0],
        lean: [-0.05 * s, -0.03],
        hands: [
          [0.3, 0.88, -0.26 * s],
          [-0.3, 0.88, 0.26 * s],
        ],
        feet: [
          [0.03, 0.08 * Math.max(0, c), 0.28 * s],
          [-0.03, 0.08 * Math.max(0, -c), -0.28 * s],
        ],
      };
    case 'body': // Running on the spot.
      return {
        hips: [0, 0.82 + 0.03 * Math.abs(c), 0],
        lean: [0, 0.14],
        hands: [
          [0.26, 1.1 + 0.2 * s, 0.25 * s + 0.1],
          [-0.26, 1.1 - 0.2 * s, -0.25 * s + 0.1],
        ],
        feet: [
          [0.12, 0.3 * Math.max(0, -s), -0.24 * s],
          [-0.12, 0.3 * Math.max(0, s), 0.24 * s],
        ],
      };
    default: // Calm: seated, the hands on the knees, only breath.
      return {
        hips: [0, 0.16, 0],
        lean: [0, 0.02 + 0.015 * slow],
        hands: [
          [0.38, 0.3, 0.2],
          [-0.38, 0.3, 0.2],
        ],
        feet: [
          [-0.14, 0.05, 0.34],
          [0.14, 0.05, 0.34],
        ],
      };
  }
}

/** The knee or elbow between two points, pushed out toward `pole`. */
export function bend(a: V3, b: V3, one: number, two: number, pole: V3): V3 {
  const d = b.map((v, i) => v - a[i]);
  const far = Math.max(1e-4, Math.hypot(...d));
  const reach = Math.min(far, (one + two) * 0.999);
  const u = d.map((v) => v / far);
  const along = (one * one - two * two + reach * reach) / (2 * reach);
  const out = Math.sqrt(Math.max(0, one * one - along * along));
  const p = pole.reduce((s, v, i) => s + v * u[i], 0);
  const n = pole.map((v, i) => v - u[i] * p);
  const long = Math.hypot(...n) || 1;
  return a.map((v, i) => v + u[i] * along + (n[i] / long) * out) as V3;
}

/** One body as ten limbs, its feet at y 0. */
export function bodyOf(g: Gesture, warm: number): Limb[] {
  const neck: V3 = [g.hips[0] + g.lean[0], g.hips[1] + 0.52, g.hips[2] + g.lean[1]];
  const head: V3 = [neck[0] + g.lean[0] * 0.6, neck[1] + 0.25, neck[2] + g.lean[1] * 0.5 + 0.02];
  const out: Limb[] = [
    { a: head, b: [head[0], head[1] + 0.05, head[2]], r: 0.135, warm: warm * 0.8 },
    {
      a: [neck[0], neck[1] - 0.1, neck[2]],
      b: [g.hips[0], g.hips[1] + 0.06, g.hips[2]],
      r: 0.15,
      warm,
    },
  ];
  for (const s of [0, 1] as const) {
    const side = s ? -1 : 1;
    const shoulder: V3 = [neck[0] + side * 0.17, neck[1] - 0.05, neck[2]];
    const reach = Math.min(
      1,
      0.56 / Math.max(1e-4, Math.hypot(...g.hands[s].map((v, i) => v - shoulder[i]))),
    );
    const hand = g.hands[s].map((v, i) => mix(shoulder[i], v, reach)) as V3;
    const elbow = bend(shoulder, hand, 0.29, 0.28, [side, -0.8, -0.5]);
    out.push(
      { a: shoulder, b: elbow, r: 0.068, warm: warm * 0.74 },
      { a: elbow, b: hand, r: 0.06, warm: warm * 0.56 },
    );
    const hip: V3 = [g.hips[0] + side * 0.09, g.hips[1] - 0.02, g.hips[2]];
    const knee = bend(hip, g.feet[s], 0.44, 0.43, [side * 0.35, 0.1, 1]);
    out.push(
      { a: hip, b: knee, r: 0.09, warm: warm * 0.72 },
      { a: knee, b: g.feet[s], r: 0.072, warm: warm * 0.45 },
    );
  }
  return out;
}

/**
 * The same body as warm oil in a lamp: nobody in it to recognise, no head, no arm, no leg, only how they
 * move. A pool where the feet are, a belly that follows the hips, drops where the hands are, and drops that
 * part from the pool and climb. As many as `bodyOf` gives.
 */
export function lava(limbs: readonly Limb[], t: number): Limb[] {
  const [head, back, , foreL, , shinL, , foreR, , shinR] = limbs;
  const between = (l: V3, m: V3, k: number) => l.map((v, i) => mix(v, m[i], k)) as V3;
  const feet = between(shinL.b, shinR.b, 0.5);
  const wide = Math.min(0.2, Math.abs(shinL.b[0] - shinR.b[0]) / 2);
  const low = Math.min(shinL.b[1], shinR.b[1]) + 0.17;
  const [chest, hips] = [back.a, back.b];
  const { warm } = back;
  const slow = Math.sin(t * 0.7);
  const ball = (at: V3, r: number, heat: number): Limb => ({
    a: at,
    b: [at[0], at[1] + 0.02, at[2]],
    r,
    warm: warm * heat,
  });
  // Up from the pool to over the top, thin when it parts and when it is gone.
  const climbs = (turn: number): Limb => {
    const k = (((t * 0.11 + turn) % 1) + 1) % 1;
    const way = k < 0.5 ? between(feet, hips, k * 2) : between(hips, head.a, k * 2 - 1);
    const off = 0.2 * Math.sin(k * 7 + turn * 9);
    return ball(
      [way[0] + off, low + k * (head.a[1] + 0.3 - low), way[2] + 0.06],
      0.03 + 0.075 * Math.sin(k * Math.PI),
      1 - 0.55 * k,
    );
  };
  const drop = (from: V3, hand: V3, r: number, k: number): Limb[] => [
    { a: hand, b: hand, r, warm: warm * 0.6 },
    ball(between(from, hand, k), 0.055 + 0.02 * slow, 0.75),
  ];
  return [
    {
      a: [feet[0] - wide, low, feet[2]],
      b: [feet[0] + wide, low + 0.03, feet[2]],
      r: 0.17,
      warm: warm * 0.5,
    },
    ball([hips[0], hips[1] - 0.16 + 0.05 * slow, hips[2]], 0.22 + 0.015 * slow, 0.95),
    ball([chest[0], chest[1] - 0.1 - 0.04 * slow, chest[2]], 0.15 - 0.02 * slow, 1),
    ball([head.a[0], head.a[1] + 0.1 + 0.1 * slow, head.a[2]], 0.095 + 0.02 * slow, 0.7),
    ...drop(chest, foreL.b, 0.11, 0.55 + 0.15 * slow),
    ...drop(chest, foreR.b, 0.085, 0.55 - 0.15 * slow),
    climbs(0),
    climbs(0.55),
  ];
}

/** Everybody over the bench: alone, three in step, or two whose hands meet. `hand` is yours, if it is there. */
export function bodies(
  way: number,
  theme: number,
  t: number,
  warm: number,
  hand: V3 | null,
): Limb[] {
  const who = way === 0 ? [0] : way === 1 ? [0, -1, 1] : [-1, 1];
  const big = way === 0 ? 1.15 : way === 1 ? 0.86 : 1.05;
  return who.flatMap((x) => {
    const g = gesture(theme, t);
    const off: V3 = [way === 2 ? x * 0.42 : x * 0.72, -0.98, way === 1 && x ? -0.25 : 0];
    if (way === 2) {
      // The hands between them meet, whatever the others do.
      const inner = x < 0 ? 0 : 1;
      g.hands[inner] = [-x * 0.4, g.hips[1] + 0.42 + 0.04 * Math.sin(t * 1.3), 0.16];
    }
    if (hand) {
      const own = hand.map((v, i) => (v - off[i]) / big) as V3;
      const near = own[0] > 0 ? 0 : 1;
      g.hands[near] = [own[0], own[1], 0.25];
    }
    return lava(bodyOf(g, warm * (x === 0 || way === 2 ? 1 : 0.85)), t + x).map((l) => ({
      a: l.a.map((v, i) => v * big + off[i]) as V3,
      b: l.b.map((v, i) => v * big + off[i]) as V3,
      r: l.r * big,
      warm: l.warm,
    }));
  });
}

/** The ink in the air: the sign as drops, loose and cool, leaning in, or one warm body. */
export function ink(way: number, theme: number, t: number, warm: number, hand: V3 | null): Limb[] {
  const loose = [1.12, 1, 0.84][way];
  const heat = Math.min(1, [0.16, 0.5, 0.86][way] + warm * 0.4);
  return signOf(theme).map(([x, y, r]) => {
    // Both halves do the same, as on folded paper.
    const s = Math.abs(x) * 9 + y * 6;
    const p: V3 = [
      x * loose + Math.sign(x) * 0.035 * Math.sin(t * 0.5 + s),
      y * loose + 0.035 * Math.sin(t * 0.43 + s * 1.3),
      (0.16 - 0.5 * Math.abs(x) * 0.3) * Math.sin(s * 2.1) + 0.05 * Math.sin(t * 0.6 + s),
    ];
    if (hand)
      for (const k of [0, 1, 2])
        p[k] = mix(p[k], hand[k], 0.3 * Math.exp(-2 * Math.hypot(x - hand[0], y - hand[1])));
    const size = r * [0.68, 0.9, 1.16][way];
    return {
      a: p,
      b: p,
      r: size,
      warm: Math.max(0.05, Math.min(1, heat + 0.3 * Math.sin(s * 1.9))),
    };
  });
}

/* ── The hand that works it ───────────────────────────────── */

/** How long one sweep of the hand and its way back take (s). */
export const SWEEP = 4.2;
/** The worker's hand goes across, pushing everything one step on, then comes back high. `hand` runs from
 * -1 to 1, `steps` counts what has been pushed so far. */
export function sweep(t: number): { hand: number; high: number; steps: number } {
  const n = Math.floor(t / SWEEP);
  const u = t / SWEEP - n;
  if (u < 0.5) {
    const k = ease(u / 0.5);
    return { hand: 1 - 2 * k, high: 0, steps: n + k };
  }
  const k = ease((u - 0.5) / 0.5);
  return { hand: -1 + 2 * k, high: Math.sin(k * Math.PI), steps: n + 1 };
}
