/**
 * What the desert lizards made out of wrecks (docs/specs/drive-desert-lizards.md): blades cut from
 * hull plate with one edge kept hot, a spear, the chief's mast, and plates tied on as armour. All of
 * it is made of the same worn metal as they are.
 */

import * as THREE from 'three';
import { horn, lathe, moved, type Piece, RIM } from '@/components/ride/forge';
import { COPPER } from '@/components/space/copper';
import { chance } from './cloth';

export type Weapon = 'cleaver' | 'hook' | 'spear' | 'mast';

/** Dark hull steel, and the paint left on it. */
export const STEEL = '#5b4a40';
export const PAINT = '#8a3a26';

/** A thing in the fist: +y runs up out of it, its edge faces +z. */
export interface Held {
  metal: Piece[];
  glow: THREE.BufferGeometry[];
}

type P2 = [number, number];

/** A flat blade from its outline (toward the edge, up), `thick` at its back. */
function blade(outline: P2[], thick: number): THREE.BufferGeometry {
  const g = new THREE.ExtrudeGeometry(
    new THREE.Shape(outline.map(([z, y]) => new THREE.Vector2(z, y))),
    {
      depth: thick,
      bevelThickness: thick * 0.45,
      bevelSize: 0.007,
      bevelOffset: -0.007,
      bevelSegments: 1,
    },
  );
  // Drawn across x, stood on z.
  return g.translate(0, 0, -thick / 2).rotateY(-Math.PI / 2);
}

/** The hot edge: a thin line of ember along these points. */
const ember = (line: P2[], r = 0.0055) =>
  new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(
      line.map(([z, y]) => new THREE.Vector3(0, y, z)),
      false,
      'catmullrom',
      0.2,
    ),
    line.length * 6,
    r,
    6,
  );

const pole = (y0: number, y1: number, r: number, colour: string): Piece => ({
  geo: moved(new THREE.CylinderGeometry(r, r * 1.1, y1 - y0, 12), [0, (y0 + y1) / 2, 0]),
  colour,
});
const ring = (y: number, r: number, tube: number, colour: string = RIM): Piece => ({
  geo: moved(new THREE.TorusGeometry(r, tube, 6, 16), [0, y, 0], [Math.PI / 2, 0, 0]),
  colour,
});
/** A grip bound in cord. */
const grip = (y0: number, y1: number, r: number): Piece[] =>
  Array.from({ length: Math.round((y1 - y0) / 0.022) }, (_, i) =>
    ring(y0 + 0.011 + i * 0.022, r, 0.0085, i % 4 === 3 ? COPPER.sand : COPPER.burnt),
  );

export function weapon(kind: Weapon): Held {
  if (kind === 'cleaver') {
    const edge: P2[] = [
      [0.075, 0.14],
      [0.1, 0.3],
      [0.118, 0.5],
      [0.122, 0.66],
      [0.1, 0.8],
    ];
    return {
      metal: [
        pole(-0.13, 0.12, 0.017, STEEL),
        ...grip(-0.12, 0.08, 0.019),
        {
          geo: blade(
            [
              [-0.028, 0.1],
              [0.045, 0.1],
              ...edge,
              [0.03, 0.86],
              [0.012, 0.78],
              [-0.022, 0.72],
              [-0.018, 0.56],
              [-0.036, 0.53],
              [-0.032, 0.3],
            ],
            0.011,
          ),
          colour: STEEL,
        },
        { geo: moved(new THREE.BoxGeometry(0.02, 0.16, 0.05), [0, 0.42, 0.012]), colour: PAINT },
      ],
      glow: [ember(edge)],
    };
  }
  if (kind === 'hook') {
    // Straight at first, then a long curve forward: a rib of a ship's hull.
    const arc = Array.from({ length: 13 }, (_, i): P2 => {
      const a = (i / 12) * 1.9;
      return [0.05 + 0.3 * (1 - Math.cos(a)) * 0.72, 0.3 + 0.42 * Math.sin(a)];
    });
    const back = arc.map(
      ([z, y], i): P2 => [
        z - 0.062 * (1 - i / 13) ** 0.7 - 0.004,
        y + 0.05 * (i / 12) * (1 - i / 13.5),
      ],
    );
    return {
      metal: [
        pole(-0.13, 0.14, 0.016, STEEL),
        ...grip(-0.12, 0.08, 0.018),
        { geo: blade([[-0.02, 0.1], [0.03, 0.1], ...arc, ...back.reverse()], 0.01), colour: STEEL },
      ],
      glow: [ember([[0.036, 0.16], ...arc])],
    };
  }
  if (kind === 'spear') {
    const [l, r] = [
      [
        [0.0, 1.06],
        [0.05, 1.16],
        [0.045, 1.3],
        [0.0, 1.52],
      ] as P2[],
      [
        [0.0, 1.52],
        [-0.03, 1.3],
        [-0.055, 1.18],
        [-0.02, 1.16],
      ] as P2[],
    ];
    return {
      metal: [
        pole(-0.95, 1.08, 0.0155, COPPER.burnt),
        ...grip(-0.1, 0.1, 0.018),
        ...grip(0.86, 1.04, 0.018),
        { geo: blade([...l, ...r], 0.011), colour: STEEL },
        {
          geo: horn(
            [
              [0, 1.05, -0.01],
              [0, 1.1, -0.09],
              [0, 1.02, -0.17],
            ],
            0.014,
            0.003,
          ),
          colour: COPPER.sand,
        },
      ],
      glow: [ember(l)],
    };
  }
  // The chief's: a piece of mast, and at its top a ship's lamp that never went out, in a broken ring.
  const ringAt = 1.42;
  return {
    metal: [
      pole(-1.15, 1.2, 0.022, STEEL),
      ...grip(-0.14, 0.14, 0.025),
      ring(0.6, 0.027, 0.01),
      ring(0.66, 0.027, 0.01),
      ring(-1.1, 0.03, 0.014),
      {
        geo: lathe(
          [
            [0.022, 1.14],
            [0.05, 1.18],
            [0.03, 1.22],
            [0.012, 1.26],
          ],
          16,
        ),
        colour: RIM,
      },
      {
        geo: moved(
          new THREE.TorusGeometry(0.19, 0.017, 10, 44, Math.PI * 1.62),
          [0, ringAt, 0],
          [0, Math.PI / 2, 0],
        ).applyMatrix4(
          new THREE.Matrix4()
            .makeTranslation(0, ringAt, 0)
            .multiply(new THREE.Matrix4().makeRotationX(0.5))
            .multiply(new THREE.Matrix4().makeTranslation(0, -ringAt, 0)),
        ),
        colour: COPPER.sand,
      },
      ...[0, 1, 2].map((i): Piece => {
        const a = i * 1.3 - 0.4;
        return {
          geo: horn(
            [
              [0, ringAt + Math.sin(a) * 0.19, Math.cos(a) * 0.19],
              [0, ringAt + Math.sin(a) * 0.27, Math.cos(a) * 0.27],
              [0, ringAt + Math.sin(a + 0.2) * 0.36, Math.cos(a + 0.2) * 0.36],
            ],
            0.013,
            0.002,
          ),
          colour: STEEL,
        };
      }),
    ],
    glow: [new THREE.SphereGeometry(0.062, 20, 14).translate(0, ringAt, 0)],
  };
}

/**
 * A piece of hull bent over a shoulder, its lower rim broken. Its middle is the shoulder's ball,
 * `s` the side it hangs on.
 */
export function pauldron(s: number, r: number, seed = 1): Piece[] {
  const [A, B] = [26, 9];
  const layer = (grow: number, low: number, jag: number, colour: string): Piece => {
    const pos: number[] = [];
    const index: number[] = [];
    const rows = [0, 1].flatMap((side) =>
      Array.from({ length: B + 1 }, (_, j) => ({ side, b: (side ? B - j : j) / B })),
    );
    rows.forEach(({ side, b }, k) => {
      for (let i = 0; i <= A; i++) {
        const a = -1.75 + (3.5 * i) / A;
        const reach = low + jag * (Math.floor(chance(Math.floor(i / 2), seed) * 4) / 4);
        const t = 0.25 + b * reach;
        const q = r * grow + (side ? 0.012 : 0);
        pos.push(
          s * Math.cos(a) * Math.sin(t) * q,
          Math.cos(t) * q,
          Math.sin(a) * Math.sin(t) * q * 1.05,
        );
        if (i === A || k === rows.length - 1) continue;
        const n = k * (A + 1) + i;
        const quad = [n, n + 1, n + A + 1, n + 1, n + A + 2, n + A + 1];
        index.push(...(s > 0 ? quad.reverse() : quad));
      }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(index);
    const flat = g.toNonIndexed();
    flat.computeVertexNormals();
    return { geo: flat, colour };
  };
  return [
    layer(1.22, 1.35, 0.35, STEEL),
    layer(1.32, 0.75, 0.22, PAINT),
    ...[-1.1, -0.4, 0.3, 1.0].map(
      (a): Piece => ({
        geo: new THREE.SphereGeometry(0.011, 8, 6).translate(
          s * Math.cos(a) * Math.sin(0.72) * r * 1.35,
          Math.cos(0.72) * r * 1.35,
          Math.sin(a) * Math.sin(0.72) * r * 1.4,
        ),
        colour: RIM,
      }),
    ),
  ];
}
