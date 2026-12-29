/** Names bent out of glass tube, one stroke after the other (docs/specs/drive-jazz-bars.md). */

import * as THREE from 'three';
import { bend, type Kit, type Stuff, V } from '@/components/lake/kit';

export const NEON = { red: '#ff3b14', amber: '#ff9a34', teal: '#4fd0a4' } as const;
/** Glass that is lit: it keeps its own colour however bright the room is. */
export const neonSkin = () =>
  new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
export const lit = (colour: string): Stuff => ({ colour, metal: 0, rough: 1 });

/** Each letter in a box 0..w wide and 0..1 high, as strokes of points. */
const arc = (x: number, y: number, rx: number, ry: number, from: number, to: number, n = 9) =>
  Array.from({ length: n }, (_, i): [number, number] => {
    const a = from + ((to - from) * i) / (n - 1);
    return [x + Math.cos(a) * rx, y + Math.sin(a) * ry];
  });
const PI = Math.PI;
const S: [number, number][] = [
  ...arc(0.27, 0.74, 0.25, 0.25, 0.25, PI * 1.35),
  ...arc(0.27, 0.25, 0.26, 0.25, PI * 0.42, -PI * 0.88),
];
const THREE_: [number, number][] = [
  ...arc(0.27, 0.74, 0.25, 0.25, PI * 0.85, -PI * 0.42),
  ...arc(0.27, 0.26, 0.28, 0.27, PI * 0.42, -PI * 0.85),
];
const LETTERS: Record<string, { w: number; lines: [number, number][][] }> = {
  T: {
    w: 0.55,
    lines: [
      [
        [0, 1],
        [0.55, 1],
      ],
      [
        [0.275, 1],
        [0.275, 0],
      ],
    ],
  },
  H: {
    w: 0.52,
    lines: [
      [
        [0, 1],
        [0, 0],
      ],
      [
        [0.52, 1],
        [0.52, 0],
      ],
      [
        [0, 0.52],
        [0.52, 0.52],
      ],
    ],
  },
  E: {
    w: 0.45,
    lines: [
      [
        [0.45, 1],
        [0, 1],
        [0, 0.5],
        [0, 0],
        [0.45, 0],
      ],
      [
        [0, 0.52],
        [0.38, 0.52],
      ],
    ],
  },
  S: { w: 0.54, lines: [S] },
  U: {
    w: 0.52,
    lines: [[[0, 1], [0, 0.4], ...arc(0.26, 0.26, 0.26, 0.26, PI, PI * 2), [0.52, 0.4], [0.52, 1]]],
  },
  M: {
    w: 0.66,
    lines: [
      [
        [0, 0],
        [0.06, 1],
        [0.33, 0.3],
        [0.6, 1],
        [0.66, 0],
      ],
    ],
  },
  P: {
    w: 0.48,
    lines: [[[0, 0], [0, 1], [0.2, 1], ...arc(0.22, 0.74, 0.26, 0.26, PI / 2, -PI / 2), [0, 0.48]]],
  },
  '3': { w: 0.55, lines: [THREE_] },
  ' ': { w: 0.3, lines: [] },
};

export function wide(text: string, gap = 0.2) {
  return [...text].reduce((w, c) => w + LETTERS[c].w + gap, -gap);
}

/** Writes `text` `high` tall, its middle at `at`, facing +z. */
export function neon(
  glass: Kit,
  k: Kit,
  text: string,
  high: number,
  at: THREE.Matrix4,
  tube: Stuff,
  back: Stuff,
  r = 0.011,
) {
  let x = -wide(text) / 2;
  for (const c of text) {
    const { w, lines } = LETTERS[c];
    for (const l of lines) {
      const pts = l.map(([a, b]) => V((x + a) * high, (b - 0.5) * high, 0));
      glass.add(bend(pts, r, 0.02, 8), tube, at);
      // The rail it is held on, a little behind it.
      k.add(
        bend(
          pts.map((p) => p.clone().setZ(-0.05)),
          r * 0.7,
          0.05,
          5,
        ),
        back,
        at,
      );
    }
    x += w + 0.2;
  }
}
