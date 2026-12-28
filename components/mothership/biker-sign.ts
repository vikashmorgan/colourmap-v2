/**
 * The sign of the Dust Riders (docs/specs/drive-biker-gangs.md). Asked 2026-12-27: "just a Saturn logo
 * with simple, very simple, and words above and below." One circle, one ring, two words, all as wide
 * as each other, cut from cloth. Drawn flat, `x` to the right as you read it and `y` up (m).
 */

import { mix, type Point } from '@/components/mothership/tailor';

export interface Cut {
  shape: Point[];
  holes?: Point[][];
  /** Of the two cloths it is cut from, which one. */
  cloth: 'plain' | 'ring';
}

/** Block letters with cut corners, on a grid 6 high: how wide, the outline, the hole in it. */
const LETTERS: Record<string, [number, string, string?]> = {
  D: [
    4.4,
    '0,0 3.2,0 4.4,1.2 4.4,4.8 3.2,6 0,6',
    '1.45,1.4 2.6,1.4 2.95,1.75 2.95,4.25 2.6,4.6 1.45,4.6',
  ],
  U: [4.4, '0,6 0,1.2 1.2,0 3.2,0 4.4,1.2 4.4,6 2.95,6 2.95,1.75 2.6,1.4 1.8,1.4 1.45,1.75 1.45,6'],
  S: [
    4.4,
    '4.4,4.15 4.4,4.8 3.2,6 1.2,6 0,4.8 0,3.5 1.2,2.3 2.65,2.3 2.95,2 2.95,1.7 2.65,1.4 1.75,1.4 ' +
      '1.45,1.7 1.45,1.85 0,1.85 0,1.2 1.2,0 3.2,0 4.4,1.2 4.4,2.5 3.2,3.7 1.75,3.7 1.45,4 1.45,4.3 ' +
      '1.75,4.6 2.65,4.6 2.95,4.3 2.95,4.15',
  ],
  T: [4.4, '0,4.55 0,6 4.4,6 4.4,4.55 2.93,4.55 2.93,0 1.47,0 1.47,4.55'],
  R: [
    4.4,
    '0,0 1.45,0 1.45,2 2.35,2 2.95,1.3 2.95,0 4.4,0 4.4,1.65 3.7,2.55 4.4,3.25 4.4,4.8 3.2,6 0,6',
    '1.45,3.35 2.65,3.35 2.95,3.65 2.95,4.3 2.65,4.6 1.45,4.6',
  ],
  I: [1.45, '0,0 1.45,0 1.45,6 0,6'],
  E: [
    3.9,
    '0,0 3.9,0 3.9,1.4 1.45,1.4 1.45,2.35 3.4,2.35 3.4,3.65 1.45,3.65 1.45,4.6 3.9,4.6 3.9,6 0,6',
  ],
};

/** A word that fills `wide`, its feet at height `y`. */
function word(text: string, y: number, wide: number, tall: number, gap: number): Cut[] {
  const all = [...text].map((c) => LETTERS[c]);
  const across = (wide - gap * (all.length - 1)) / all.reduce((sum, [letter]) => sum + letter, 0);
  let x = -wide / 2;
  return all.map(([letter, outline, hole]) => {
    const left = x;
    x += letter * across + gap;
    const laid = (path: string) =>
      path.split(' ').map((q): Point => {
        const [px, py] = q.split(',').map(Number);
        return [left + px * across, y + (py * tall) / 6];
      });
    return { shape: laid(outline), holes: hole ? [laid(hole)] : [], cloth: 'plain' };
  });
}

/** A circle in a ring that passes before it and behind it, with a gap wherever they meet. */
function saturn(r: number, [a, b]: Point, thick: number, gap: number, tilt: number, n = 30): Cut[] {
  const [a2, b2] = [a - thick * 1.25, b - thick * 0.62];
  const bow = (x: number, wide: number, high: number) => high * Math.sqrt(1 - (x / wide) ** 2);
  /** How far out the curve `y(x)` comes out of a circle. */
  const leaves = (circle: number, y: (x: number) => number) => {
    let [lo, hi] = [0, circle];
    for (let i = 0; i < 30; i++) {
      const m = (lo + hi) / 2;
      if (Math.hypot(m, y(m)) < circle) lo = m;
      else hi = m;
    }
    return lo;
  };
  /** Along half an ellipse from x0 to x1, over it (1) or under it (-1), close at its ends. */
  const along = (x0: number, x1: number, side: number, wide: number, high: number) =>
    Array.from({ length: n + 1 }, (_, i): Point => {
      const x = Math.sin(mix(Math.asin(x0 / wide), Math.asin(x1 / wide), i / n)) * wide;
      return [x, side * bow(x, wide, high)];
    });
  const [out, inn] = [leaves(r + gap, (x) => bow(x, a, b)), leaves(r + gap, (x) => bow(x, a2, b2))];
  const ring = [
    ...along(out, a, 1, a, b),
    ...along(a, -a, -1, a, b).slice(1),
    ...along(-a, -out, 1, a, b).slice(1),
    ...along(-inn, -a2, 1, a2, b2),
    ...along(-a2, a2, -1, a2, b2).slice(1),
    ...along(a2, inn, 1, a2, b2).slice(1),
  ];
  /** The circle on one side of a curve under its middle. */
  const part = (y: (x: number) => number, up: boolean) => {
    const x0 = leaves(r, y);
    const a0 = Math.atan2(y(x0), x0);
    const a1 = up ? Math.PI - a0 : -Math.PI - a0;
    return [
      ...Array.from({ length: n * 2 }, (_, i): Point => {
        const t = mix(a0, a1, i / (n * 2));
        return [Math.cos(t) * r, Math.sin(t) * r];
      }),
      ...Array.from({ length: n }, (_, i): Point => {
        const x = mix(-x0, x0, i / n);
        return [x, y(x)];
      }),
    ];
  };
  const over = part((x) => gap - bow(x, a2, b2), true);
  const under = part((x) => -gap - bow(x, a, b), false);
  const [s, c] = [Math.sin(tilt), Math.cos(tilt)];
  const leant = (path: Point[]) => path.map(([x, y]): Point => [x * c - y * s, x * s + y * c]);
  return [
    { shape: leant(over), cloth: 'plain' },
    { shape: leant(under), cloth: 'plain' },
    { shape: leant(ring), cloth: 'ring' },
  ];
}

const WIDE = 0.33;
/** DUST, Saturn, RIDERS. */
export const DUST_RIDERS: Cut[] = [
  ...word('DUST', 0.105, WIDE, 0.072, 0.0135),
  ...saturn(0.07, [WIDE / 2 + 0.002, 0.037], 0.019, 0.0062, 0.25),
  ...word('RIDERS', -0.167, WIDE, 0.06, 0.0115),
];
