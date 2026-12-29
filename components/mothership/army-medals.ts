/**
 * A chest full of medals (docs/specs/drive-army-coats.md). Asked 2026-12-29: "a few colonels with lots of
 * medals on their chest". All of them made up for this world, none a real one: a star, a gear, a planet with
 * its ring, a rocket and the miners' picks, each on its own ribbon.
 */

import * as THREE from 'three';
import type { Cloth } from '@/components/mothership/biker-jackets';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const [GOLD, SILVER, BRONZE, ENAMEL] = ['#c79a48', '#a8a298', '#95613a', '#9c2a1e'];

/** What a place on the coat is, `x` metres round it from the middle of the front, at height `y`. */
export type Front = (x: number, y: number, off?: number) => THREE.Vector3;
type Add = (g: THREE.BufferGeometry, colour: string, z?: number, soft?: boolean) => void;

/** A flat shape with a cut edge, its points `[x, y]` for a medal of radius 1. */
const cut = (points: [number, number][], r: number, deep: number) =>
  new THREE.ExtrudeGeometry(
    new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x * r, y * r))),
    { depth: deep, bevelSize: r * 0.05, bevelThickness: r * 0.05, bevelSegments: 1 },
  );
const round = (n: number, at: (i: number) => number) =>
  Array.from({ length: n }, (_, i): [number, number] => {
    const a = (i / n) * Math.PI * 2;
    return [Math.sin(a) * at(i), Math.cos(a) * at(i)];
  });
const disc = (r: number, deep: number, n = 22) =>
  new THREE.CylinderGeometry(r, r * 1.04, deep, n).rotateX(Math.PI / 2);

/** Each lies flat, its face to +z, `r` from the middle to its edge. */
const MEDALS = {
  star: (add: Add, r: number, metal: string) => {
    const star = round(10, (i) => (i % 2 ? 0.46 : 1.12));
    add(cut(star, r, 0.0022), metal);
    add(cut(star, r * 0.66, 0.0018), ENAMEL, 0.0026);
  },
  gear: (add: Add, r: number, metal: string) => {
    add(
      cut(
        round(40, (i) => (i % 4 < 2 ? 1 : 0.8)),
        r,
        0.002,
      ),
      metal,
    );
    add(disc(r * 0.6, 0.002), '#4a3a2c', 0.0032);
    add(
      cut(
        round(10, (i) => (i % 2 ? 0.42 : 1)),
        r * 0.5,
        0.0012,
      ),
      metal,
      0.0042,
    );
  },
  planet: (add: Add, r: number, metal: string) => {
    add(disc(r, 0.0024), metal);
    add(disc(r * 0.88, 0.001), '#27333c', 0.0016);
    add(new THREE.SphereGeometry(r * 0.44, 14, 8).scale(1, 1, 0.45), '#b0603a', 0.002);
    add(
      new THREE.TorusGeometry(r * 0.7, r * 0.055, 5, 22).scale(1, 0.3, 1).rotateZ(0.45),
      metal,
      0.0044,
    );
  },
  rocket: (add: Add, r: number, metal: string) => {
    add(disc(r, 0.0024), metal);
    add(disc(r * 0.88, 0.001), '#7a2a20', 0.0016);
    const hull: [number, number][] = [
      [0, 0.8],
      [0.2, 0.36],
      [0.2, -0.2],
      [0.46, -0.62],
      [0.14, -0.44],
      [0, -0.7],
      [-0.14, -0.44],
      [-0.46, -0.62],
      [-0.2, -0.2],
      [-0.2, 0.36],
    ];
    add(cut(hull, r, 0.0014), metal, 0.0024);
  },
  picks: (add: Add, r: number, metal: string) => {
    add(
      cut(
        round(16, (i) => (i % 2 ? 0.86 : 1.06)),
        r,
        0.0018,
      ),
      metal,
    );
    add(disc(r * 0.74, 0.001), '#3a2f28', 0.0026);
    for (const s of [-1, 1]) {
      add(new THREE.BoxGeometry(r * 0.09, r * 1.2, 0.0012).rotateZ(s * 0.72), metal, 0.0034);
      const head = new THREE.TorusGeometry(r * 0.52, r * 0.06, 4, 9, 1.3);
      add(head.rotateZ(Math.PI / 2 - 0.65 - s * 0.72), metal, 0.0036);
    }
  },
} satisfies Record<string, (add: Add, r: number, metal: string) => void>;
type Medal = keyof typeof MEDALS;
export const MEDAL_KINDS = Object.keys(MEDALS) as Medal[];

/** Two cloths of a ribbon: the ground, and the stripes on it. */
const RIBBONS = [
  ['#7f221b', '#c79a48'],
  ['#2f3e4a', '#b9ac8c'],
  ['#5a5f38', '#9c2a1e'],
  ['#b88a3c', '#3a2417'],
  ['#8a8272', '#7f221b'],
] as const;

/** Pins them on: rows of ribbons and medals on his left, a few great stars on his right. */
export function pinMedals(p: Cloth, front: Front) {
  /** Lets a piece made flat at 0, 0 lie on the coat at `x`, `y`, moved by `dx`, `dy`. */
  const pin = (x: number, y: number, off: number) => {
    const at = front(x, y, off);
    const e = 0.012;
    const right = front(x + e, y, off)
      .sub(front(x - e, y, off))
      .normalize();
    // They hang: their faces look straight out, whatever fold is behind them.
    const out = right
      .clone()
      .cross(V(0, 1, 0))
      .setY(0)
      .normalize();
    const m = new THREE.Matrix4().makeBasis(V(0, 1, 0).cross(out), V(0, 1, 0), out).setPosition(at);
    return (g: THREE.BufferGeometry, colour: string, z = 0, soft = false) =>
      void p.add(soft ? 'soft' : 'metal', g.translate(0, 0, z).applyMatrix4(m), colour);
  };
  const ribbon = (add: Add, w: number, h: number, dy: number, kind: number) => {
    const [ground, stripe] = RIBBONS[kind % RIBBONS.length];
    add(new THREE.BoxGeometry(w, h, 0.003).translate(0, dy, 0), ground, 0, true);
    const lines = kind % 2 ? [0] : [-0.28, 0.28];
    for (const k of lines)
      add(
        new THREE.BoxGeometry(w * 0.16, h * 1.01, 0.0036).translate(k * w, dy, 0),
        stripe,
        0,
        true,
      );
  };
  const metals = [GOLD, SILVER, BRONZE];
  // Over the medals, the bars of the ones that are too many to wear.
  for (let row = 0; row < 2; row++)
    for (let i = 0; i < 4; i++)
      ribbon(
        pin(0.138 + i * 0.036, 0.512 - row * 0.0195, 0.016),
        0.036,
        0.0165,
        0,
        i + row * 3 + 1,
      );
  for (let row = 0; row < 4; row++) {
    const many = row < 3 ? 4 : 2;
    for (let i = 0; i < many; i++) {
      const k = row * 4 + i;
      // Each a little out of line, as things that hang are.
      const add = pin(
        0.137 + i * 0.0375 + 0.0015 * Math.sin(k * 7),
        0.44 - row * 0.072,
        0.017 + 0.0014 * ((i + row) % 2),
      );
      ribbon(add, 0.032, 0.031, 0.0155, k + row);
      add(new THREE.TorusGeometry(0.0042, 0.0011, 4, 10).translate(0, -0.003, 0), metals[k % 3]);
      const hung: Add = (g, colour, z = 0, soft) => add(g.translate(0, -0.026, 0), colour, z, soft);
      MEDALS[MEDAL_KINDS[(k * 2 + row) % MEDAL_KINDS.length]](hung, 0.0195, metals[(k + row) % 3]);
    }
  }
  // The great ones have no ribbon.
  const great: [number, number, Medal, number, string][] = [
    [-0.165, 0.455, 'star', 0.047, GOLD],
    [-0.232, 0.385, 'gear', 0.034, SILVER],
    [-0.148, 0.355, 'planet', 0.036, GOLD],
    [-0.222, 0.305, 'rocket', 0.033, GOLD],
    [-0.145, 0.268, 'picks', 0.033, BRONZE],
    [-0.215, 0.228, 'star', 0.031, SILVER],
    [-0.14, 0.19, 'gear', 0.029, GOLD],
  ];
  for (const [x, y, kind, r, metal] of great) MEDALS[kind](pin(x, y, 0.015), r, metal);
  // One at the throat, on a ribbon that goes under the collar.
  const throat = pin(0, 0.52, 0.02);
  ribbon(throat, 0.02, 0.05, 0.034, 0);
  MEDALS.star(throat, 0.023, GOLD);
}
