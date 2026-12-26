/**
 * The cowboy's laser machine gun, slung across his back, muzzle over his left shoulder
 * (docs/specs/drive-mothership.md, "The Rebels"). Asked 2026-12-26: "his laser machine gun … on his
 * back, so he looks cool for when he walks". Six thin barrels round a rod of light, a drum of lit
 * cells, a leather stock and a strip of burgundy cloth that flies behind him.
 *
 * Built lying flat: +y runs to the muzzle, -z away from his back, +x the side its grip is on.
 */

import * as THREE from 'three';
import {
  cord,
  crease,
  ease,
  noise,
  Piece,
  type Point,
  plate,
  put,
  type Stuff,
  sheet,
  sleeve,
  type Wear,
} from '@/components/mothership/tailor';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

const DARK = '#2b211b';
const BRONZE = '#74523a';
const STEEL = '#8d8074';
const HOT = '#ff9a3c';
const HIDE: Wear = { base: '#4a2b18', worn: '#96663d', deep: '#1e100a', edges: [0, 0.08, 0.08] };
const RAG: Wear = {
  base: '#592a29',
  worn: '#8f5a4a',
  deep: '#2c0d10',
  dye: (_, v) => (v > 0.7 && v < 0.78 ? '#a59373' : '#592a29'),
};

/** How it hangs: from low on his right to over his left shoulder. */
const HUNG = -0.64;
const BARRELS = 6;
const REACH: Point = [0.27, 0.71];

export interface BackGun {
  group: THREE.Group;
  /** It rides on his back as he walks (`w`, 0 to 1); its light breathes. */
  update(t: number, w: number): void;
}

/** The gun's side, `off` metres out from its middle, away from his back: a little rounded. */
const flat = (x: number, y: number, off: number) =>
  V(x, y, -off * Math.max(0.78, 1.12 - 70 * x * x));

const slab = (outline: Point[], thick: number, bevel = 0.006) =>
  plate(outline, flat, { off: -thick / 2, thick, bevel, fine: 0.022 });

const turned = (line: Point[], sides = 18) =>
  new THREE.LatheGeometry(
    line.map(([r, y]) => new THREE.Vector2(r, y)),
    sides,
  );

const hoop = (r: number, thick: number, y: number, sides = 22) =>
  put(new THREE.TorusGeometry(r, thick, 6, sides), [0, y, 0], [Math.PI / 2, 0, 0]);

function barrels(p: Piece) {
  const [from, to] = REACH;
  for (let i = 0; i < BARRELS; i++) {
    const a = (i / BARRELS) * Math.PI * 2;
    p.add(
      'metal',
      put(new THREE.CylinderGeometry(0.0095, 0.0095, to - from, 8), [
        Math.cos(a) * 0.032,
        (from + to) / 2,
        Math.sin(a) * 0.032,
      ]),
      '#4a3c32',
    );
  }
  // The light runs up the middle and shows between them.
  p.add(
    'glow',
    put(new THREE.CylinderGeometry(0.015, 0.015, to - from - 0.02, 10), [0, (from + to) / 2, 0]),
    HOT,
    1.15,
  );
  for (const y of [0.3, 0.44, 0.58])
    p.add(
      'metal',
      turned([
        [0.036, y - 0.012],
        [0.049, y - 0.008],
        [0.049, y + 0.008],
        [0.036, y + 0.012],
      ]),
      BRONZE,
    );
  // The muzzle: a flared crown with a ring of light in its mouth.
  p.add(
    'metal',
    turned([
      [0.036, 0.675],
      [0.05, 0.68],
      [0.052, 0.72],
      [0.06, 0.755],
      [0.054, 0.76],
      [0.04, 0.72],
      [0.0, 0.715],
    ]),
    BRONZE,
  );
  p.add('glow', hoop(0.046, 0.005, 0.748), HOT, 1.3);
}

function body(p: Piece) {
  p.add(
    'metal',
    slab(
      [
        [-0.045, -0.07],
        [0.04, -0.07],
        [0.052, -0.02],
        [0.052, 0.2],
        [0.036, 0.285],
        [-0.036, 0.285],
        [-0.05, 0.22],
      ],
      0.062,
    ),
    DARK,
  );
  // A worn bronze cover on it, with three slots of light.
  p.add(
    'metal',
    slab(
      [
        [-0.036, 0.02],
        [0.012, 0.02],
        [0.024, 0.05],
        [0.024, 0.2],
        [0.01, 0.245],
        [-0.036, 0.245],
      ],
      0.08,
      0.004,
    ),
    BRONZE,
  );
  for (let i = 0; i < 3; i++)
    p.add(
      'glow',
      put(new THREE.BoxGeometry(0.034, 0.008, 0.006), [-0.007, 0.185 - i * 0.03, -0.0495]),
      HOT,
      1.15,
    );
  // The carrying handle, up on the free side.
  p.add(
    'metal',
    cord([V(-0.04, 0.05, 0), V(-0.09, 0.075, 0), V(-0.09, 0.195, 0), V(-0.04, 0.23, 0)], 0.009),
    STEEL,
  );
  p.add(
    'soft',
    sleeve(
      [
        [0.013, 0],
        [0.0145, 0.05],
        [0.013, 0.1],
      ],
      [10, 6],
      HIDE,
    ).translate(-0.095, 0.085, 0),
  );
  // The grip.
  p.add(
    'soft',
    slab(
      [
        [0.04, -0.05],
        [0.044, -0.005],
        [0.13, -0.055],
        [0.118, -0.095],
      ],
      0.034,
    ),
    '#5a321a',
  );
}

/** The drum: a fat wheel of light cells under the body. */
function drum(p: Piece) {
  const at = (r: number, a: number, z: number): [number, number, number] => [
    0.098 + Math.cos(a) * r,
    0.115 + Math.sin(a) * r,
    z,
  ];
  const wheel = turned(
    [
      [0, -0.038],
      [0.062, -0.038],
      [0.078, -0.026],
      [0.078, 0.026],
      [0.062, 0.038],
      [0, 0.038],
    ],
    28,
  );
  p.add('metal', put(wheel, at(0, 0, 0), [Math.PI / 2, 0, 0]), DARK);
  p.add('metal', put(new THREE.TorusGeometry(0.07, 0.007, 6, 28), at(0, 0, -0.034)), BRONZE);
  p.add(
    'metal',
    put(new THREE.CylinderGeometry(0.018, 0.022, 0.014, 14), at(0, 0, -0.044), [Math.PI / 2, 0, 0]),
    BRONZE,
  );
  for (let i = 0; i < 8; i++)
    p.add(
      'glow',
      put(
        new THREE.CylinderGeometry(0.0085, 0.0085, 0.006, 10),
        at(0.043, (i / 8) * Math.PI * 2, -0.04),
        [Math.PI / 2, 0, 0],
      ),
      HOT,
      1.1,
    );
}

function stock(p: Piece) {
  for (const x of [-0.022, 0.022])
    p.add('metal', put(new THREE.CylinderGeometry(0.009, 0.009, 0.2, 8), [x, -0.16, 0]), STEEL);
  p.add(
    'soft',
    slab(
      [
        [-0.035, -0.2],
        [0.032, -0.2],
        [0.078, -0.35],
        [0.06, -0.365],
        [-0.04, -0.345],
      ],
      0.044,
      0.008,
    ),
    '#5a321a',
  );
  // Bronze where it meets his shoulder.
  p.add(
    'metal',
    slab(
      [
        [-0.044, -0.336],
        [0.071, -0.336],
        [0.083, -0.354],
        [0.062, -0.374],
        [-0.045, -0.353],
      ],
      0.05,
    ),
    BRONZE,
  );
  // Leather wound round the rods.
  p.add(
    'soft',
    sleeve(
      Array.from({ length: 12 }, (_, i) => [i % 2 ? 0.037 : 0.033, -0.19 + i * 0.0095] as Point),
      [16, 22],
      HIDE,
    ).scale(1, 1, 0.62),
  );
}

/** A strip of burgundy cloth tied behind the muzzle, hanging down behind him. */
function rag(): Piece {
  const p = new Piece();
  for (const [side, long] of [
    [-1, 0.36],
    [1, 0.27],
  ])
    p.add(
      'weave',
      sheet(
        (u, v) => {
          const s = u - 0.5;
          const torn = ease(v, 0.9, 1) * 0.03 * noise(u * 9, side * 3);
          return V(
            side * 0.028 * ease(v, 0, 0.4) + s * (0.028 + 0.034 * ease(v, 0, 0.5)),
            -long * v + torn,
            -0.012 * Math.sin(v * 7 + side) - 0.012 * crease(s * 4, v * 3, side) - 0.02 * v,
          );
        },
        [8, 20],
        RAG,
      ),
    );
  return p;
}

export function backGun(mats: Record<Stuff, THREE.Material>): BackGun {
  const group = new THREE.Group();
  group.name = 'back gun';
  // Its own light, so it can breathe without the rest of him.
  const glow = (mats.glow as THREE.MeshBasicMaterial).clone();
  const p = new Piece();
  barrels(p);
  body(p);
  drum(p);
  stock(p);
  // The knot of the cloth, wound round the barrels.
  p.add(
    'weave',
    sleeve(
      [
        [0.05, 0.485],
        [0.058, 0.495],
        [0.054, 0.51],
        [0.059, 0.525],
        [0.05, 0.54],
      ],
      [18, 8],
      { ...RAG, dye: undefined },
    ),
  );
  // Two leather loops hold it to his back.
  for (const [y, k] of [
    [0.262, 1.12],
    [-0.13, 0.82],
  ])
    p.add(
      'soft',
      sleeve(
        [
          [0.05, y - 0.014],
          [0.054, y - 0.012],
          [0.054, y + 0.012],
          [0.05, y + 0.014],
        ],
        [24, 6],
        HIDE,
      )
        .scale(k, 1, 1.35)
        .translate(0, 0, 0.022 + (1.12 - k) * 0.08),
    );
  p.into(group, { ...mats, glow }, 'gun');
  const cloth = new THREE.Group();
  cloth.position.set(0, 0.5, -0.05);
  rag().into(cloth, mats, 'rag');
  group.add(cloth);
  const update = (t: number, w: number) => {
    // A heavy thing on a strap: it rolls a little with each step.
    const step = Math.sin(t * 6.5);
    group.position.set(-0.03, 0.3 + w * 0.006 * Math.cos(t * 13), -0.3);
    group.rotation.set(0.02 + w * 0.012 * Math.cos(t * 13), 0, HUNG + w * 0.03 * step);
    // The cloth hangs straight down whatever the gun does, and lifts in the wind of his walk.
    cloth.rotation.set(
      0.06 + w * (0.55 + 0.16 * Math.sin(t * 8.3)),
      0,
      0.05 * Math.sin(t * 1.7) + w * 0.2 * Math.sin(t * 5.1),
    );
    cloth.rotation.order = 'ZXY';
    cloth.rotation.z -= group.rotation.z;
    glow.color.setScalar(0.92 + 0.16 * Math.sin(t * (2 + 2 * w)));
  };
  update(0, 0);
  return { group, update };
}
