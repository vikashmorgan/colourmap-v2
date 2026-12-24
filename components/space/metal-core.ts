/**
 * The ring mine's heart (docs/specs/drive-space.md, "The metal heart"): where a rock used
 * to hang there is one great copper building the size and shape of that rock. Long decks run all the
 * way round it, one over another like beds of stone, stepping in and out in broad bays, with thin
 * rows of warm windows between them. One side is cut flat for the quarter of domes.
 */

import * as THREE from 'three';
import type { Forge, Paint } from './copper';

const TAU = Math.PI * 2;

/** The side cut flat: which way it looks, and how far out it lies. */
export interface FlatSide {
  n: [number, number, number];
  h: number;
}

/** One deck: its foot, its top, how far it steps out from the body, and what it is made of. */
export interface Deck {
  y0: number;
  y1: number;
  out: number;
  paint: Paint;
  /** Rows of windows on its face: none, a long low row, or tall ones. */
  lit?: 'row' | 'tall';
}

/** From the bottom up. Thin dark decks set back between the broad ones carry the long lit rows. */
export const DECKS: Deck[] = [
  { y0: -75, y1: -66, out: 0, paint: 'burnt' },
  { y0: -66, y1: -62, out: -5, paint: 'iron', lit: 'row' },
  { y0: -62, y1: -46, out: 1, paint: 'copper' },
  { y0: -46, y1: -42, out: 3.5, paint: 'sand' },
  { y0: -42, y1: -26, out: 0, paint: 'burnt', lit: 'tall' },
  { y0: -26, y1: -22, out: -6, paint: 'iron', lit: 'row' },
  { y0: -22, y1: -5, out: 2, paint: 'copper' },
  { y0: -5, y1: 0, out: 5, paint: 'sand' },
  { y0: 0, y1: 5, out: -4, paint: 'iron', lit: 'row' },
  { y0: 5, y1: 24, out: 2, paint: 'copper', lit: 'tall' },
  { y0: 24, y1: 28, out: 4, paint: 'sand' },
  { y0: 28, y1: 32, out: -5, paint: 'iron', lit: 'row' },
  { y0: 32, y1: 48, out: 0, paint: 'burnt' },
  { y0: 48, y1: 52, out: 2.5, paint: 'sand' },
  { y0: 52, y1: 56, out: -4, paint: 'iron', lit: 'row' },
  { y0: 56, y1: 75, out: -2, paint: 'copper', lit: 'tall' },
];

const BAYS = 24;
/** Flat panels across one bay. */
const PANELS = 3;
/** How far in a deck's floor and ceiling reach. */
const DEEP = 34;

const hash = (a: number, b: number) => {
  const h = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return h - Math.floor(h);
};

/** Which way an angle looks, turned the way `Forge.at` turns. */
export const facing = (a: number): [number, number] => [Math.cos(a), -Math.sin(a)];

/** The bay an angle falls in, counted round from the middle of the first. */
const bayOf = (a: number) => ((Math.round((a / TAU) * BAYS) % BAYS) + BAYS) % BAYS;

/**
 * How far the body stands out from its middle line at an angle and a height, `out` more for a deck
 * that steps out. `bay` settles which bay is meant right on the edge between two.
 */
export function bodyOut(a: number, y: number, side: FlatSide, out = 0, bay = bayOf(a)): number {
  // The rock it was: a lopsided ball, a little heavier on one shoulder.
  const wide = 91 * Math.sqrt(Math.max(0.05, 1 - (y / 104) ** 2));
  const lean = 1 + 0.06 * Math.sin(a * 2 + 0.7 + y * 0.012) + 0.035 * Math.sin(a * 3 - 1.1);
  // Broad bays, two sectors at a time, each running up through several decks.
  const storey = y < -24 ? 0 : y < 28 ? 1 : 2;
  const arm = bay % 6 === 3 && storey === 1;
  const step = [-8, 0, 0, 6][Math.floor(hash(Math.floor(bay / 2), storey + 5) * 4)];
  const r = (arm ? 94 : wide * lean + step) + out;
  const [x, z] = facing(a);
  const to = x * side.n[0] + z * side.n[2];
  return to > 0.05 ? Math.min(r, (side.h - 8 - y * side.n[1]) / to) : r;
}

/** Flat four-sided faces, each with its own way of looking and plates laid in metres. */
class Faces {
  private at: number[] = [];
  private uv: number[] = [];
  add(q: THREE.Vector3[], u0: number, u1: number, v0: number, v1: number) {
    const [a, b, c, d] = q;
    const uv = [
      [u0, v0],
      [u1, v0],
      [u1, v1],
      [u0, v1],
    ];
    for (const [i, p] of [
      [0, a],
      [1, b],
      [2, c],
      [0, a],
      [2, c],
      [3, d],
    ] as [number, THREE.Vector3][]) {
      this.at.push(p.x, p.y, p.z);
      this.uv.push(...uv[i]);
    }
  }
  into(f: Forge, paint: Paint) {
    if (!this.at.length) return;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.at, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.computeVertexNormals();
    f.add(g, paint);
  }
}

const P = (a: number, r: number, y: number) => {
  const [x, z] = facing(a);
  return new THREE.Vector3(x * r, y, z * r);
};

/** The whole body, all of it in the Forge's own copper, sand and iron. */
export function metalCore(f: Forge, side: FlatSide) {
  const plate = 6;
  const panes = new Faces();
  const dark = new Faces();
  DECKS.forEach((deck, level) => {
    const { y0, y1, out, paint, lit } = deck;
    const mid = (y0 + y1) / 2;
    const wall = new Faces();
    // The roof and the underside close right in to the domes standing on them.
    const closed = level === 0 || level === DECKS.length - 1;
    let run = 0;
    const n = BAYS * PANELS;
    // Bays are centred on their own angle, so the four arms meet the middle of one.
    const angle = (i: number) => ((i / PANELS - 0.5) / BAYS) * TAU;
    // Where the flat side leans, the deck keeps behind it at its higher edge too.
    const reach = (i: number, panel: number) =>
      Math.min(
        ...[y0, mid, y1].map((y) =>
          bodyOut(angle(i), y, side, out + (y === mid ? 0 : 99), bayOf(angle(panel + 0.5))),
        ),
      );
    for (let i = 0; i < n; i++) {
      const [a0, a1] = [angle(i), angle(i + 1)];
      const [r, r1] = [reach(i, i), reach(i + 1, i)];
      const next = reach(i + 1, i + 1);
      const wide = r * (a1 - a0);
      const [u0, u1] = [run / plate, (run + wide) / plate];
      run += wide;
      const h = (y1 - y0) / plate;
      wall.add([P(a0, r, y0), P(a1, r1, y0), P(a1, r1, y1), P(a0, r, y1)], u0, u1, 0, h);
      const deep = DEEP / plate;
      const [in0, in1] = closed ? [8, 8] : [r - DEEP, r1 - DEEP];
      wall.add([P(a0, r, y1), P(a1, r1, y1), P(a1, in1, y1), P(a0, in0, y1)], u0, u1, 0, deep);
      wall.add([P(a1, r1, y0), P(a0, r, y0), P(a0, in0, y0), P(a1, in1, y0)], u0, u1, 0, deep);
      // Where one bay stands out past the next, its own side wall.
      if (Math.abs(next - r1) > 0.05) {
        const d = Math.abs(next - r1) / plate;
        wall.add([P(a1, r1, y0), P(a1, next, y0), P(a1, next, y1), P(a1, r1, y1)], 0, d, 0, h);
      }
      // A pillar up the broad decks at every bay's edge.
      if (i % PANELS === PANELS - 1 && y1 - y0 > 12) {
        const edge = Math.max(r1, next) - 0.2;
        f.bar(P(a1, edge, y0), P(a1, edge, y1), 1.5, 'sand');
      }
      if (!lit) continue;
      const pane = (into: Faces, s0: number, s1: number, v0: number, v1: number) => {
        const at = (s: number, y: number) =>
          P(a0 + (a1 - a0) * s, r + (r1 - r) * s, y).add(P(a0 / 2 + a1 / 2, 0.3, 0));
        into.add([at(s0, v0), at(s1, v0), at(s1, v1), at(s0, v1)], 0, 1, 0, 1);
      };
      // Lit rooms come in stretches, so a row reads as one long line with gaps, not as sparks.
      const on = hash(Math.floor(i / 5), level) < (lit === 'row' ? 0.62 : 0.34);
      if (lit === 'row') pane(on ? panes : dark, 0.06, 0.94, y0 + 1.3, y1 - 1.3);
      else
        for (let s = 0; s < 3; s++)
          pane(
            on && hash(i * 3 + s, level) > 0.3 ? panes : dark,
            0.16 + s * 0.26,
            0.26 + s * 0.26,
            mid - 3,
            mid + 3,
          );
      if (on && i % 5 === 2) {
        const [x, z] = facing((a0 + a1) / 2);
        f.lamp(x * (r + 5), mid, z * (r + 5), 24, 0.8, 0);
      }
    }
    wall.into(f, paint);
  });
  panes.into(f, 'window');
  dark.into(f, 'iron');
}
