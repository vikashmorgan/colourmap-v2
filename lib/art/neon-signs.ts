/**
 * The neon signs of the main city's street (docs/specs/drive-neon-street.md): every sign is a drawing,
 * never a word, so it is read from the far end of the street. Pure: lines of points, x across and y
 * up, in metres of the drawing; the view makes glass of them (components/space/neon-street.ts).
 */

export type Pt = readonly [number, number];
/** The street's three gases, and the white of an old lamp. */
export type Gas = 'ember' | 'rose' | 'jade' | 'amber';
export const GAS: Record<Gas, string> = {
  ember: '#ff5a1c',
  rose: '#ff2a6a',
  jade: '#7fd0b4',
  amber: '#ffa53c',
};

export interface Stroke {
  gas: Gas;
  pts: readonly Pt[];
  closed?: boolean;
  /** Straight from point to point; without it the glass bends through them. */
  sharp?: boolean;
  /** Which beat of the sign's round it is lit in; without one it is always lit. */
  beat?: number;
}
export interface Sign {
  strokes: readonly Stroke[];
  /** How many beats its round has, and how long one lasts (s). */
  beats?: number;
  every?: number;
}

const TAU = Math.PI * 2;
/** Points round an oval, from `from` for `arc` of a turn. */
export function oval(x: number, y: number, rx: number, ry = rx, from = 0, arc = TAU): Pt[] {
  const n = Math.max(6, Math.ceil((arc / TAU) * 20));
  const whole = arc >= TAU - 1e-6;
  return Array.from({ length: whole ? n : n + 1 }, (_, i): Pt => {
    const a = from + (arc * i) / n;
    return [x + Math.cos(a) * rx, y + Math.sin(a) * ry];
  });
}

const note = (x: number, y: number, beat: number): Stroke[] => [
  { gas: 'rose', pts: oval(x, y, 0.42, 0.3), closed: true, beat },
  {
    gas: 'rose',
    pts: [
      [x + 0.4, y + 0.05],
      [x + 0.45, y + 1.9],
      [x + 1.0, y + 1.5],
      [x + 1.15, y + 0.95],
    ],
    sharp: true,
    beat,
  },
];

const SAXOPHONE: Sign = {
  beats: 4,
  every: 0.62,
  strokes: [
    // The top of the neck, the front of the body, and round inside the bow into the bell.
    {
      gas: 'ember',
      pts: [
        [-3.5, 8.45],
        [-2.7, 9.0],
        [-1.7, 9.75],
        [-0.5, 10.05],
        [0.55, 9.5],
        [0.85, 8.3],
        [0.8, 6.4],
        [0.65, 4.0],
        [0.6, 2.3],
        [0.95, 1.35],
        [1.55, 1.2],
        [1.95, 1.9],
        [1.95, 3.3],
        [1.75, 4.4],
        [1.2, 5.2],
      ],
    },
    // Under the neck, the back of the body, round outside the bow and up to the lip.
    {
      gas: 'ember',
      pts: [
        [-3.2, 8.0],
        [-2.3, 8.5],
        [-1.4, 9.05],
        [-0.6, 9.2],
        [-0.15, 8.5],
        [-0.2, 6.4],
        [-0.45, 3.9],
        [-0.6, 1.9],
        [-0.2, 0.45],
        [1.0, -0.35],
        [2.45, -0.1],
        [3.3, 1.1],
        [3.6, 2.7],
        [4.0, 4.0],
        [5.0, 5.05],
      ],
    },
    { gas: 'amber', pts: oval(3.1, 5.2, 1.95, 0.55), closed: true },
    ...[7.5, 6.3, 5.1, 3.9, 2.7].map(
      (y): Stroke => ({ gas: 'amber', pts: oval(0.18 + (y - 5) * 0.05, y, 0.26), closed: true }),
    ),
    {
      gas: 'amber',
      pts: [
        [1.3, 7.6],
        [1.15, 6.0],
        [1.05, 5.4],
      ],
    },
    ...note(3.0, 6.7, 1),
    ...note(4.7, 7.9, 2),
    ...note(3.4, 9.3, 3),
  ],
};

const HAND: Sign = {
  beats: 6,
  every: 0.8,
  strokes: [
    {
      gas: 'rose',
      pts: [
        [-1.5, -4.4],
        [-1.7, -2.7],
        [-2.5, -1.3],
        [-3.7, 0.3],
        [-4.0, 1.3],
        [-3.3, 1.6],
        [-2.5, 0.85],
        [-1.95, 0.6],
        [-2.05, 2.2],
        [-2.2, 4.0],
        [-1.7, 4.65],
        [-1.2, 4.1],
        [-1.05, 2.4],
        [-0.9, 1.75],
        [-0.8, 2.6],
        [-0.8, 4.9],
        [-0.25, 5.55],
        [0.28, 4.95],
        [0.25, 2.7],
        [0.35, 1.8],
        [0.55, 2.6],
        [0.8, 4.4],
        [1.3, 4.95],
        [1.75, 4.3],
        [1.45, 2.3],
        [1.45, 1.5],
        [1.75, 1.9],
        [2.2, 3.1],
        [2.75, 3.35],
        [2.95, 2.8],
        [2.5, 0.9],
        [2.25, -1.0],
        [1.7, -2.7],
        [1.5, -4.4],
      ],
    },
    {
      gas: 'amber',
      pts: [
        [-1.45, -0.9],
        [-0.7, -0.15],
        [0.2, 0.1],
        [1.1, -0.15],
        [1.85, -0.9],
        [1.1, -1.6],
        [0.2, -1.85],
        [-0.7, -1.6],
      ],
      closed: true,
    },
    { gas: 'amber', pts: oval(0.2, -0.88, 0.55), closed: true },
    ...[0, 1, 2].map(
      (i): Stroke => ({
        gas: 'rose',
        pts: oval(-0.1, 0.4, 5.6 + i * 0.75, 5.6 + i * 0.75, 0.9, 1.35),
        beat: i + 1,
      }),
    ),
  ],
};

const CROCODILE: Sign = {
  beats: 2,
  every: 0.9,
  strokes: [
    // Back and tail, with its ridges.
    {
      gas: 'jade',
      pts: [
        [-2.3, 1.7],
        [-1.5, 2.25],
        [-0.9, 1.75],
        [-0.1, 2.35],
        [0.5, 1.8],
        [1.3, 2.4],
        [1.9, 1.8],
        [2.7, 2.3],
        [3.3, 1.7],
        [4.1, 2.1],
        [4.7, 1.45],
        [5.6, 1.75],
        [6.2, 1.15],
        [7.3, 1.35],
        [8.6, 2.2],
        [9.4, 3.4],
      ],
      sharp: true,
    },
    {
      gas: 'jade',
      pts: [
        [-2.1, 0.0],
        [-0.6, -0.35],
        [1.6, -0.45],
        [3.8, -0.2],
        [6.2, 0.15],
        [8.0, 0.75],
        [9.0, 1.9],
        [9.4, 3.4],
      ],
    },
    // The eye's bump and the upper jaw.
    {
      gas: 'jade',
      pts: [
        [-2.3, 1.7],
        [-2.8, 2.5],
        [-3.5, 2.5],
        [-3.9, 1.85],
        [-5.5, 1.6],
        [-7.4, 1.5],
        [-7.9, 1.85],
        [-8.4, 1.45],
        [-8.3, 0.95],
      ],
    },
    {
      gas: 'amber',
      pts: Array.from({ length: 13 }, (_, i): Pt => [-8.3 + i * 0.44, i % 2 ? 0.45 : 0.98]),
      sharp: true,
    },
    { gas: 'ember', pts: oval(-3.15, 1.95, 0.22), closed: true },
    // The lower jaw, shut and open.
    ...[0, 1].map(
      (open): Stroke => ({
        gas: 'jade',
        beat: open,
        pts: (
          [
            [-3.1, 0.75],
            [-5.4, 0.25],
            [-8.0, 0.2],
            [-8.2, -0.25],
            [-5.4, -0.4],
            [-3.4, -0.35],
            [-2.1, 0.0],
          ] as Pt[]
        ).map(([x, y]): Pt => [x + open * 0.3 * (-(x + 3) / 5), y + open * 0.42 * (x + 2.4)]),
      }),
    ),
    ...[0.2, 5.0].flatMap((x): Stroke[] => [
      {
        gas: 'jade',
        pts: [
          [x - 0.4, -0.35],
          [x - 0.9, -1.2],
          [x - 1.7, -1.55],
          [x - 0.4, -1.6],
          [x + 0.3, -0.9],
          [x + 0.8, -0.35],
        ],
      },
    ]),
  ],
};

const OIL: Sign = {
  beats: 4,
  every: 0.38,
  strokes: [
    {
      gas: 'ember',
      pts: [
        [-0.6, 0],
        [4.2, 0],
        [3.5, 3.0],
        [2.6, 3.6],
        [1.0, 3.6],
        [0.1, 3.0],
      ],
      closed: true,
      sharp: true,
    },
    {
      gas: 'ember',
      pts: [
        [0.0, 2.2],
        [-1.4, 3.6],
        [-3.0, 5.1],
        [-3.9, 5.2],
      ],
    },
    {
      gas: 'ember',
      pts: [
        [3.7, 2.4],
        [5.2, 2.7],
        [5.5, 1.5],
        [4.0, 0.7],
      ],
    },
    {
      gas: 'amber',
      pts: [
        [-0.1, 1.0],
        [3.9, 1.0],
      ],
      sharp: true,
    },
    ...[0, 1, 2].map(
      (i): Stroke => ({
        gas: 'amber',
        beat: i + 1,
        closed: true,
        pts: (
          [
            [0, 0.75],
            [0.38, 0],
            [0.27, -0.4],
            [0, -0.52],
            [-0.27, -0.4],
            [-0.38, 0],
          ] as Pt[]
        ).map(([x, y]): Pt => [x - 4.1, y + 3.9 - i * 1.7]),
      }),
    ),
  ],
};

const HATTER: Sign = {
  strokes: [
    {
      gas: 'ember',
      pts: [
        [-4.4, 1.7],
        [-3.6, 1.1],
        [-1.8, 1.0],
        [0, 1.15],
        [1.8, 1.0],
        [3.6, 1.1],
        [4.4, 1.7],
        [3.2, 1.75],
        [2.2, 1.85],
        [-2.2, 1.85],
        [-3.2, 1.75],
      ],
      closed: true,
    },
    {
      gas: 'ember',
      pts: [
        [-2.2, 1.85],
        [-1.95, 3.6],
        [-1.4, 4.7],
        [-0.7, 4.75],
        [0, 4.3],
        [0.7, 4.75],
        [1.4, 4.7],
        [1.95, 3.6],
        [2.2, 1.85],
      ],
    },
    {
      gas: 'rose',
      pts: [
        [-2.1, 2.55],
        [0, 2.7],
        [2.1, 2.55],
      ],
    },
    {
      gas: 'ember',
      pts: [
        [-1.8, 0.95],
        [-1.8, -1.7],
        [-1.1, -2.9],
        [1.1, -2.9],
        [1.8, -1.7],
        [1.8, 0.95],
      ],
      sharp: true,
    },
    {
      gas: 'amber',
      pts: [
        [-1.25, -0.1],
        [1.25, -0.1],
      ],
      sharp: true,
    },
    ...[-0.6, 0, 0.6].map(
      (x): Stroke => ({
        gas: 'ember',
        pts: [
          [x, -1.5],
          [x, -2.3],
        ],
        sharp: true,
      }),
    ),
  ],
};

const HOTEL: Sign = {
  beats: 3,
  every: 1.3,
  strokes: [
    {
      gas: 'amber',
      closed: true,
      pts: [
        ...oval(0, 0, 3.4, 3.4, 0.95, TAU - 1.9),
        ...[...oval(1.35, 0, 2.85, 2.85, 1.35, TAU - 2.7)].reverse(),
      ],
    },
    // A robot asleep in the crook of the moon has let its three breaths out.
    ...[0, 1].map((i): Stroke => {
      const [x, y, s] = [0.6 + i * 1.25, 0.2 + i * 1.5, 0.75 + i * 0.35];
      return {
        gas: 'rose',
        beat: i + 1,
        sharp: true,
        pts: [
          [x, y + s],
          [x + s, y + s],
          [x, y],
          [x + s, y],
        ],
      };
    }),
  ],
};

/** Down to the lift: a swoop of an arrow with a record turning at its tail. */
const RECORD: Sign = {
  beats: 4,
  every: 0.45,
  strokes: [
    { gas: 'ember', pts: oval(0, 0, 2.6), closed: true },
    { gas: 'amber', pts: oval(0, 0, 0.75), closed: true },
    ...[0, 1, 2, 3].map(
      (i): Stroke => ({ gas: 'rose', beat: i, pts: oval(0, 0, 1.7, 1.7, i * 1.571 + 0.2, 1.1) }),
    ),
    {
      gas: 'amber',
      pts: [
        [2.6, -1.8],
        [3.9, 0.4],
        [4.0, 3.2],
        [3.1, 5.6],
      ],
    },
    {
      gas: 'amber',
      pts: [
        [2.0, 4.2],
        [2.9, 6.2],
        [4.7, 5.0],
      ],
      sharp: true,
    },
  ],
};

/** The star of the sixties: an atom that throws its rays, long and short in turn. */
const STAR: Sign = {
  beats: 3,
  every: 0.7,
  strokes: [
    ...Array.from({ length: 12 }, (_, i): Stroke => {
      const a = (i / 12) * TAU;
      const far = [4.6, 2.6, 3.4][i % 3];
      return {
        gas: i % 3 === 0 ? 'ember' : 'amber',
        beat: i % 3 === 0 ? undefined : i % 3,
        sharp: true,
        pts: [
          [Math.sin(a) * 1.15, Math.cos(a) * 1.15],
          [Math.sin(a) * far, Math.cos(a) * far],
        ],
      };
    }),
    { gas: 'rose', pts: oval(0, 0, 0.75), closed: true },
  ],
};

/** The steam kitchen: a bowl, three curls of steam that rise in turn, and an arm over its rim. */
const BOWL: Sign = {
  beats: 4,
  every: 0.5,
  strokes: [
    { gas: 'ember', pts: oval(0, 0.4, 3.7, 0.55), closed: true },
    {
      gas: 'ember',
      pts: [
        [-3.7, 0.3],
        [-3.3, -1.5],
        [-2.1, -2.8],
        [-1.2, -3.2],
        [1.2, -3.2],
        [2.1, -2.8],
        [3.3, -1.5],
        [3.7, 0.3],
      ],
    },
    {
      gas: 'amber',
      pts: [
        [-3.0, -1.5],
        [-1.5, -1.1],
        [0, -1.5],
        [1.5, -1.1],
        [3.0, -1.5],
      ],
    },
    {
      gas: 'rose',
      pts: [
        [2.3, 0.5],
        [3.0, 1.9],
        [4.4, 2.3],
        [5.0, 1.3],
        [4.4, 0.6],
        [3.9, 1.1],
      ],
    },
    ...[-1.6, 0, 1.6].map(
      (x, i): Stroke => ({
        gas: 'jade',
        beat: i + 1,
        pts: [
          [x, 1.4],
          [x + 0.55, 2.2],
          [x - 0.3, 3.1],
          [x + 0.45, 4.1],
          [x, 4.8],
        ],
      }),
    ),
  ],
};

/** The groovy restaurant: a planet served on a plate, its moon going round. */
const PLANET: Sign = {
  beats: 4,
  every: 0.55,
  strokes: [
    { gas: 'amber', pts: oval(0, 1.2, 2.3), closed: true },
    { gas: 'rose', pts: oval(0, 1.2, 4.2, 1.0, 2.75, 3.95) },
    { gas: 'rose', pts: oval(0, 1.2, 3.5, 0.7, 2.85, 3.75) },
    { gas: 'ember', pts: oval(0, -2.3, 4.6, 0.6), closed: true },
    {
      gas: 'ember',
      pts: [
        [-2.0, -3.0],
        [0, -3.6],
        [2.0, -3.0],
      ],
    },
    ...[0.5, 1.6, 2.7].map(
      (a, i): Stroke => ({
        gas: 'jade',
        beat: i + 1,
        closed: true,
        pts: oval(Math.cos(a) * 4.1, 1.4 + Math.sin(a) * 3.6, 0.42),
      }),
    ),
  ],
};

/** The first delicatessen: a jar with somebody in it, who winks. */
const JAR: Sign = {
  beats: 5,
  every: 0.7,
  strokes: [
    {
      gas: 'jade',
      closed: true,
      pts: [
        [-1.7, 3.2],
        [-2.7, 2.3],
        [-2.9, 0.5],
        [-2.8, -2.8],
        [-1.9, -3.5],
        [1.9, -3.5],
        [2.8, -2.8],
        [2.9, 0.5],
        [2.7, 2.3],
        [1.7, 3.2],
      ],
    },
    {
      gas: 'ember',
      closed: true,
      sharp: true,
      pts: [
        [-2.0, 3.6],
        [2.0, 3.6],
        [2.0, 4.6],
        [-2.0, 4.6],
      ],
    },
    { gas: 'amber', pts: oval(0, 0.6, 1.35, 0.9), closed: true, beat: 1 },
    { gas: 'amber', pts: oval(0, 0.6, 0.42), closed: true, beat: 1 },
    ...[-1.2, 0, 1.2].map(
      (x): Stroke => ({
        gas: 'rose',
        pts: [
          [x * 0.8, -0.7],
          [x * 1.2, -1.5],
          [x * 0.9, -2.2],
          [x * 1.5, -2.8],
        ],
      }),
    ),
  ],
};

/** The second: a moon fish on its hook, smoke going up from under it. */
const MOONFISH: Sign = {
  beats: 3,
  every: 0.6,
  strokes: [
    {
      gas: 'amber',
      pts: [
        [2.6, 0.3],
        [1.3, 1.8],
        [-0.8, 2.1],
        [-2.8, 1.1],
        [-3.8, 0],
        [-2.8, -1.1],
        [-0.8, -2.1],
        [1.3, -1.8],
        [2.6, -0.3],
      ],
    },
    {
      gas: 'amber',
      pts: [
        [2.6, 0.3],
        [4.4, 1.9],
        [3.9, 0],
        [4.4, -1.9],
        [2.6, -0.3],
      ],
      sharp: true,
    },
    { gas: 'ember', pts: oval(-2.3, 0.4, 0.4), closed: true },
    ...[-0.7, 0.5, 1.6].map(
      (x): Stroke => ({ gas: 'rose', pts: oval(x, 0, 0.55, 1.1, -1.2, 2.4) }),
    ),
    {
      gas: 'ember',
      pts: [
        [-0.8, 2.2],
        [-0.8, 3.7],
        [0, 4.3],
        [0.7, 3.7],
      ],
    },
    ...[-1.8, 0, 1.8].map(
      (x, i): Stroke => ({
        gas: 'rose',
        beat: i,
        pts: [
          [x, -4.6],
          [x + 0.45, -4.0],
          [x - 0.25, -3.4],
          [x + 0.2, -2.8],
        ],
      }),
    ),
  ],
};

export const SIGNS = {
  saxophone: SAXOPHONE,
  hand: HAND,
  crocodile: CROCODILE,
  oil: OIL,
  hatter: HATTER,
  hotel: HOTEL,
  record: RECORD,
  star: STAR,
  bowl: BOWL,
  planet: PLANET,
  jar: JAR,
  moonfish: MOONFISH,
} as const;
export type SignName = keyof typeof SIGNS;

/** Whether a stroke is lit at a time: those with a beat take turns, and beat 0 rests. */
export function litAt(sign: Sign, stroke: Stroke, t: number): boolean {
  if (stroke.beat === undefined || !sign.beats) return true;
  const now = Math.floor(t / (sign.every ?? 1)) % sign.beats;
  return sign === CROCODILE ? now === stroke.beat : now >= stroke.beat;
}

/** How far a sign reaches: left, foot, right, top. */
export function boundsOf(sign: Sign): [number, number, number, number] {
  const all = sign.strokes.flatMap((s) => s.pts);
  const [xs, ys] = [all.map((p) => p[0]), all.map((p) => p[1])];
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
}
