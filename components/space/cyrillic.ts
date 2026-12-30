/**
 * The Russian letters on every sign at the start of the Canyon Race (docs/specs/drive-canyon-race.md, "The
 * signs"), cut like those on Soviet posters of the 1920s: thick posts, thin bars, sharp corners, wedges at
 * the ends. Asked 2026-12-29: "Don't write Dry Luck Mine, but write Russian letters above the pipes, above
 * the roof of the mine … for the different bars, we need Russian letters there", and "the Cosmos letters
 * need to be much more Russian style. Right now they look like very normal ones." Pure.
 */

type Corner = readonly [across: number, up: number];
/** A flat piece without hollows, its corners in order. */
export type Plate = readonly Corner[];

const box = (x0: number, x1: number, y0 = 0, y1 = 1.5): Plate => [
  [x0, y0],
  [x1, y0],
  [x1, y1],
  [x0, y1],
];
const POST = 0.3;
const BAR = 0.19;
const left = box(0, POST);
const right = box(1 - POST, 1);
const top = (x0: number, x1: number) => box(x0, x1, 1.5 - BAR, 1.5);
const base = (x0: number, x1: number) => box(x0, x1, 0, BAR);
/** The wedge at the end of a bar: under the top one, over the one at the foot. */
const wedge = (x: number, way: 1 | -1, y: number, to: number): Plate => [
  [x, y],
  [x + 0.26 * way, y],
  [x, to],
];
/** A round side, its two corners cut off, and the bars to it from `x`. */
const bowl = (y0: number, y1: number, x = 0.25, far = 1): Plate[] => [
  box(x, far - 0.2, y0, y0 + BAR),
  box(x, far - 0.2, y1 - BAR, y1),
  [
    [far - 0.3, y0],
    [far - 0.15, y0],
    [far, y0 + 0.17],
    [far, y1 - 0.17],
    [far - 0.15, y1],
    [far - 0.3, y1],
  ],
];
const mirror = (p: Plate): Plate => p.map(([x, y]) => [1 - x, y] as const);
const upside = (p: Plate): Plate => p.map(([x, y]) => [x, 1.5 - y] as const);
const [, , side] = bowl(0, 1.5);
/** Where a round letter ends in the air, at the top. */
const tip: Plate = [
  [0.7, 1.08],
  [1, 0.96],
  [1, 1.33],
  [0.85, 1.5],
  [0.7, 1.5],
];
const slope: Plate = [
  [0.25, 0.08],
  [0.75, 0.98],
  [0.75, 1.42],
  [0.25, 0.52],
];
const comb = [box(0, 0.24), box(0.38, 0.62), box(0.76, 1), base(0.1, 0.9)];

/** Each on a board one wide and 1.5 high. */
export const CYRILLIC: Record<string, Plate[]> = {
  А: [
    [
      [0, 0],
      [0.22, 0],
      [0.56, 1.5],
      [0.34, 1.5],
    ],
    [
      [0.66, 0],
      [1.02, 0],
      [0.72, 1.5],
      [0.36, 1.5],
    ],
    box(0.16, 0.8, 0.32, 0.32 + BAR),
  ],
  Б: [left, top(0.2, 0.95), wedge(0.95, -1, 1.5 - BAR, 1.08), ...bowl(0, 0.86)],
  В: [left, ...bowl(0, 0.84), ...bowl(0.65, 1.5, 0.25, 0.94)],
  Г: [left, top(0.2, 0.96), wedge(0.96, -1, 1.5 - BAR, 1.02)],
  Д: [
    box(-0.04, 1.04, 0, BAR),
    box(-0.04, 0.16, -0.24, BAR),
    box(0.84, 1.04, -0.24, BAR),
    [
      [0.1, 0.1],
      [0.32, 0.1],
      [0.46, 1.5],
      [0.24, 1.5],
    ],
    box(0.6, 0.9, 0.1, 1.5),
    top(0.3, 0.8),
  ],
  Е: [
    left,
    top(0.2, 0.95),
    base(0.2, 0.95),
    box(0.2, 0.78, 0.66, 0.66 + BAR),
    wedge(0.95, -1, 1.5 - BAR, 1.08),
    wedge(0.95, -1, BAR, 0.42),
  ],
  З: [...bowl(0, 0.84, 0.15), ...bowl(0.65, 1.5, 0.15, 0.94), mirror(tip), upside(mirror(tip))],
  И: [left, right, slope],
  Й: [
    left,
    right,
    slope,
    [
      [0.28, 1.66],
      [0.72, 1.66],
      [0.86, 1.9],
      [0.14, 1.9],
    ],
  ],
  К: [
    left,
    [
      [0.25, 0.58],
      [0.5, 0.58],
      [1, 1.5],
      [0.66, 1.5],
      [0.25, 0.84],
    ],
    [
      [0.36, 0.84],
      [0.66, 0.84],
      [1.04, 0],
      [0.68, 0],
    ],
  ],
  Л: [
    [
      [-0.04, 0],
      [0.24, 0],
      [0.5, 1.5],
      [0.26, 1.5],
    ],
    right,
    top(0.34, 0.8),
  ],
  М: [
    box(0, 0.24),
    right,
    [
      [0.02, 1.5],
      [0.3, 1.5],
      [0.6, 0.24],
      [0.42, 0.24],
    ],
    [
      [0.76, 1.5],
      [0.98, 1.5],
      [0.6, 0.24],
      [0.42, 0.24],
    ],
  ],
  Н: [left, right, box(0.2, 0.8, 0.66, 0.66 + BAR)],
  О: [side, mirror(side), base(0.25, 0.75), top(0.25, 0.75)],
  П: [left, right, top(0.2, 0.8)],
  Р: [left, ...bowl(0.58, 1.5)],
  С: [mirror(side), base(0.25, 0.75), top(0.25, 0.75), tip, upside(tip)],
  Т: [box(0.35, 0.65), top(0, 1), wedge(0, 1, 1.5 - BAR, 1.02), wedge(1, -1, 1.5 - BAR, 1.02)],
  У: [
    [
      [0, 1.5],
      [0.34, 1.5],
      [0.66, 0.6],
      [0.42, 0.42],
    ],
    [
      [0.78, 1.5],
      [1, 1.5],
      [0.5, 0],
      [0.26, 0],
    ],
    base(0.06, 0.4),
  ],
  Х: [
    [
      [0, 1.5],
      [0.36, 1.5],
      [1, 0],
      [0.64, 0],
    ],
    [
      [0.76, 1.5],
      [0.98, 1.5],
      [0.24, 0],
      [0.02, 0],
    ],
  ],
  Ч: [
    [
      [0, 1.5],
      [0.3, 1.5],
      [0.3, 0.56],
      [0.18, 0.56],
      [0, 0.74],
    ],
    box(0.18, 0.8, 0.56, 0.56 + BAR),
    right,
  ],
  Ш: comb,
  Щ: [...comb, box(0.94, 1.14, -0.26, BAR)],
  Ы: [box(0, 0.25), ...bowl(0, 0.86, 0.2, 0.66), box(0.76, 1)],
};

/** How far one letter is from the next. */
export const STEP = 1.3;
/** How wide a word is, for letters one wide. */
export const wordWide = (says: string) => (says.length - 1) * STEP + 1;

/** The same piece with every side moved out by `by`, in if below 0. */
export function grown(p: Plate, by: number): Plate {
  const area = p.reduce((sum, [x, y], i) => {
    const [u, v] = p[(i + 1) % p.length];
    return sum + x * v - u * y;
  }, 0);
  const way = Math.sign(area);
  /** Each side as a line: the way out of it, and how far it lies that way. */
  const sides = p.map(([x, y], i) => {
    const [u, v] = p[(i + 1) % p.length];
    const l = Math.hypot(u - x, v - y);
    const [a, b] = [(way * (v - y)) / l, (-way * (u - x)) / l];
    return [a, b, a * x + b * y + by] as const;
  });
  return sides.map(([a, b, c], i) => {
    const [d, e, f] = sides[(i + sides.length - 1) % sides.length];
    const det = a * e - b * d;
    return [(c * e - b * f) / det, (a * f - c * d) / det] as const;
  });
}
