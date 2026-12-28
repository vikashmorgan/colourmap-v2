/**
 * Hats for a robot (docs/specs/drive-robot-builder.md). Asked 2026-12-27: "3 different cowboy hats. One
 * with sunglasses on it, like round sunglasses … not too much looking down. … Another normal cowboy hat
 * with a little bit of a different shape … And the third one with crocodile teeth all around … And also
 * an army hat, you know, those American Vietnam army hats". The army one comes soft and as a steel helmet.
 *
 * A hat is made round 0, 0, 0, the middle of its opening, looking along +z; the opening is RIM wide and
 * deep to each side. `putHat` sizes it to the skull, which head.ts cuts flat inside it.
 */

import * as THREE from 'three';
import { V } from '@/components/dali/solids';
import {
  cord,
  crease,
  ease,
  mix,
  noise,
  Piece,
  type Point,
  put,
  type Stuff,
  sheet,
  strap,
  through,
  type Wear,
} from '@/components/mothership/tailor';
import { ahead, beside, meet } from './kit';
import type { Skull } from './skulls';

const TURN = Math.PI * 2;
/** Half the opening: across, and from front to back. */
const RIM = [0.118, 0.146] as const;
const DEEP = RIM[1] / RIM[0];

/** Where a crown or a brim is: `u` round it from the front, `v` from the band outward or up. */
type On = (u: number, v: number) => THREE.Vector3;
const around = (u: number) => [Math.sin(u * TURN), Math.cos(u * TURN)] as const;

/** The way a crown faces at a point of it. */
function facing(on: On, u: number, v: number) {
  const e = 0.004;
  const [a, b] = [
    on(u + e, v).sub(on(u - e, v)),
    on(u, Math.min(1, v + e)).sub(on(u, Math.max(0, v - e))),
  ];
  const n = a.cross(b).normalize();
  const [s, c] = around(u);
  return n.x * s + n.z * c < 0 ? n.negate() : n;
}

/** A crown on its brim, the brim's underside, and its edge. */
function felt(p: Piece, wear: Wear, crown: On, brim: On, edge: string, stuff: Stuff = 'soft') {
  p.add(stuff, sheet(crown, [48, 24], wear, true));
  const rubbed: Wear = { ...wear, edges: [0, 0, 0.1] };
  p.add(stuff, sheet(brim, [72, 14], rubbed, true));
  const under: On = (u, v) => brim(u, v).setY(brim(u, v).y - 0.007 + 0.003 * v);
  p.add(stuff, sheet(under, [72, 8], { ...rubbed, base: wear.deep ?? wear.base }, true));
  const line = Array.from({ length: 72 }, (_, i) =>
    brim(i / 72, 1).setY(brim(i / 72, 1).y - 0.002),
  );
  p.add(stuff, cord(line, 0.005, true, 6, 1), edge);
}

/** Something wound round a crown at the height `v`, `wide` metres of it. */
function band(p: Piece, crown: On, v: number, wide: number, wear: Wear, stuff: Stuff = 'soft') {
  p.add(
    stuff,
    strap(
      (t) => crown(t, v),
      (t) => facing(crown, t % 1, v).setY(0),
      wide,
      0.006,
      56,
      wear,
    ),
  );
}

/** A square buckle on the left of a band. */
function buckle(p: Piece, crown: On, v: number, size: number, colour: string) {
  const u = 0.2;
  const out = facing(crown, u, v).setY(0).normalize();
  const c = crown(u, v).addScaledVector(out, 0.008);
  const turn = Math.atan2(out.x, out.z);
  p.add(
    'metal',
    put(new THREE.TorusGeometry(size, size * 0.17, 4, 4), [c.x, c.y, c.z], [0, turn, Math.PI / 4]),
    colour,
  );
}

/** Felt that has been sat on: a little uneven everywhere. */
const worn = (q: THREE.Vector3, k = 0.004) => k * noise(q.x * 26, q.y * 26, q.z * 26);

/**
 * A crown from its outline [out from the middle, height], as part of the opening; `shape` dents it.
 */
const crownOf = (line: Point[], shape: (q: THREE.Vector3, u: number, v: number) => void): On => {
  const at = through(line);
  return (u, v) => {
    const { x: r, y } = at(v);
    const [s, c] = around(u);
    const q = V(s * r, y, c * r * DEEP);
    shape(q, u, v);
    q.y += worn(q) * ease(v, 0, 0.3);
    return q;
  };
};

/** A brim: how far it reaches, how it curls (`lift` metres at the sides, `dip` in front and behind). */
const brimOf =
  (reach: { side: number; front: number }, lift: number, dip: number, sharp = 1.4): On =>
  (u, v) => {
    const [s, c] = around(u);
    const side = s * s;
    const far = 0.008 * noise(s * 1.7 + 4, c * 1.7) * v;
    const [x, z] = [mix(RIM[0] - 0.01, reach.side, v), mix(RIM[1] - 0.012, reach.front, v)];
    return V(
      s * (x + far),
      lift * v ** 2.2 * side ** sharp -
        dip * v ** 1.7 * (1 - side) +
        0.01 * v * noise(s * 1.5, c * 1.5 + 3, 1),
      c * (z + far),
    );
  };

/** Two round smoked glasses in copper on a leather strap, pushed up on the crown. */
function goggles(p: Piece, crown: On, v: number) {
  const strapWear: Wear = { base: '#3b2416', worn: '#93643c', deep: '#170d07' };
  band(p, crown, v, 0.022, strapWear);
  const r = 0.036;
  const at = [1, -1].map((side) => {
    const u = side * 0.062;
    const out = facing(crown, u, v);
    // They look ahead and a little up, both the same way.
    const way = V(side * 0.3, Math.max(0.22, out.y), 1).normalize();
    return { side, way, c: crown(u, v).addScaledVector(way, 0.014) };
  });
  for (const { way, c, side } of at) {
    const turn = new THREE.Euler().setFromQuaternion(
      new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), way),
    );
    const spin: [number, number, number] = [turn.x, turn.y, turn.z];
    const cup = new THREE.LatheGeometry(
      (
        [
          [r * 0.8, -0.03],
          [r * 1.02, -0.012],
          [r * 1.06, 0.006],
          [r * 1.1, 0.008],
          [r * 1.1, 0.015],
          [r * 0.94, 0.018],
          [r * 0.9, 0.01],
        ] as Point[]
      ).map(([x, y]) => new THREE.Vector2(x, y)),
      36,
    ).rotateX(Math.PI / 2);
    p.add('metal', put(cup, [c.x, c.y, c.z], spin), '#a8693a');
    const glass = new THREE.SphereGeometry(r * 1.6, 28, 8, 0, TURN, 0, 0.62)
      .rotateX(Math.PI / 2)
      .translate(0, 0, 0.018 - r * 1.6);
    p.add('glass', put(glass, [c.x, c.y, c.z], spin), '#1b0f0a');
    // The screw that holds the strap.
    const hinge = c.clone().add(V(side * r * 1.02, 0, -0.012));
    p.add(
      'metal',
      put(new THREE.SphereGeometry(0.008, 12, 8), [hinge.x, hinge.y, hinge.z]),
      '#d0a060',
    );
  }
  const [a, b] = at.map(({ c, way, side }) =>
    c
      .clone()
      .add(V(-side * r * 0.98, 0.006, 0))
      .addScaledVector(way, 0.006),
  );
  const mid = a
    .clone()
    .lerp(b, 0.5)
    .add(V(0, 0.008, 0.004));
  p.add('metal', cord([a, mid, b], 0.005, false, 8, 6), '#a8693a');
}

/** Sand-brown, a round crown with one crease along it, a brim that is nearly level in front. */
function gogglesHat(p: Piece) {
  const wear: Wear = { base: '#85613b', worn: '#c39a66', deep: '#3d2614' };
  const crown = crownOf(
    [
      [0.118, 0],
      [0.116, 0.05],
      [0.112, 0.1],
      [0.1, 0.14],
      [0.074, 0.162],
      [0.036, 0.166],
      [0.002, 0.164],
    ],
    (q, _u, v) => {
      q.y -= 0.032 * ease(v, 0.5, 0.85) * Math.exp(-((q.x / 0.03) ** 2)) * ease(q.z, 0.14, 0.04);
    },
  );
  felt(p, wear, crown, brimOf({ side: 0.27, front: 0.285 }, 0.06, 0.008), '#5a3a20');
  goggles(p, crown, 0.24);
}

/** Dark brown and flat on top, with a brim that turns up all along its edge. */
function flatHat(p: Piece) {
  const wear: Wear = { base: '#4b3425', worn: '#92704f', deep: '#1f140d' };
  const crown = crownOf(
    [
      [0.118, 0],
      [0.113, 0.06],
      [0.107, 0.12],
      [0.1, 0.142],
      [0.086, 0.146],
      [0.076, 0.134],
      [0.05, 0.128],
      [0.002, 0.13],
    ],
    () => {},
  );
  const level = brimOf({ side: 0.262, front: 0.272 }, 0.04, 0.004, 1);
  const brim: On = (u, v) => {
    const q = level(u, v);
    q.y += 0.024 * ease(v, 0.7, 1) ** 1.5;
    return q;
  };
  felt(p, wear, crown, brim, '#8a6540');
  band(p, crown, 0.13, 0.026, { base: '#6e4a2a', worn: '#b98a55', deep: '#2b1a0e' });
  buckle(p, crown, 0.13, 0.019, '#b0a28e');
}

/** The one of whoever walks the canyon (docs/specs/drive-canyon-race.md): a low round crown, and a brim so
 * wide and level that the face stays in its shade; it hangs a little where the hand takes it. */
function droverHat(p: Piece) {
  const wear: Wear = { base: '#5b3d25', worn: '#a67c50', deep: '#25160c' };
  const crown = crownOf(
    [
      [0.118, 0],
      [0.115, 0.045],
      [0.106, 0.092],
      [0.086, 0.12],
      [0.05, 0.133],
      [0.002, 0.135],
    ],
    (q, _u, v) => {
      q.y -= 0.016 * ease(v, 0.6, 1) * (0.4 + noise(q.x * 14, 3, q.z * 14));
    },
  );
  const level = brimOf({ side: 0.335, front: 0.33 }, 0.012, 0.006, 1);
  const brim: On = (u, v) => {
    const q = level(u, v);
    const [s, c] = around(u);
    q.y += 0.02 * v * v * noise(s * 1.3 + 7, c * 1.3) - 0.012 * v ** 3 * Math.max(0, -c);
    return q;
  };
  felt(p, wear, crown, brim, '#7d5433');
  band(p, crown, 0.1, 0.03, { base: '#2f1d12', worn: '#80583a', deep: '#140b06' });
}

/** One tooth of a crocodile: thick at its root, bent a little, yellow with age. */
function tooth(long: number, wide: number) {
  const g = new THREE.ConeGeometry(wide, long, 9, 5).translate(0, long / 2, 0);
  const at = g.attributes.position;
  const [root, tip] = [new THREE.Color('#a07a48'), new THREE.Color('#e6d6b2')];
  const col = new Float32Array(at.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < at.count; i++) {
    const h = at.getY(i) / long;
    // Rounder than a cone, and curved outward at its tip.
    const k = 1 + 0.5 * h * (1 - h) * 2;
    at.setXYZ(i, at.getX(i) * k, at.getY(i), at.getZ(i) * k * 0.8 + 0.2 * long * h * h);
    c.copy(root).lerp(tip, ease(h, 0, 0.5));
    col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

/** Black-brown hide, a tall crown pinched in front, a brim that falls in front and behind; teeth in its band. */
function teethHat(p: Piece) {
  const wear: Wear = { base: '#3a271a', worn: '#8a603a', deep: '#170e08', folds: 1.2 };
  const crown = crownOf(
    [
      [0.118, 0],
      [0.113, 0.055],
      [0.105, 0.115],
      [0.092, 0.156],
      [0.066, 0.176],
      [0.034, 0.17],
      [0.002, 0.162],
    ],
    (q, u, v) => {
      const a = Math.min(u, 1 - u) * TURN;
      const pinch = ease(v, 0.32, 0.64) * ease(v, 1, 0.78) * Math.exp(-((a - 0.62) ** 2) / 0.1);
      q.y +=
        ease(v, 0.45, 0.8) *
        (0.022 * ease(q.z, -0.03, 0.12) -
          0.046 * Math.exp(-((q.x / 0.032) ** 2)) * ease(q.z, 0.13, 0.05));
      q.x *= 1 - 0.36 * pinch;
      q.z *= 1 - 0.14 * pinch;
    },
  );
  felt(p, wear, crown, brimOf({ side: 0.265, front: 0.285 }, 0.07, 0.014), '#8a5c34');
  const v = 0.13;
  band(p, crown, v, 0.034, { base: '#5d3a20', worn: '#a87746', deep: '#24140b' });
  const many = 22;
  for (let i = 0; i < many; i++) {
    const u = (i + 0.5) / many;
    const out = facing(crown, u, v).setY(0).normalize();
    const c = crown(u, v).addScaledVector(out, 0.008);
    // Big and small by turns, none quite straight.
    const long = (i % 2 ? 0.036 : 0.05) * (1 + 0.14 * noise(i * 3.1, 1));
    const g = tooth(long, 0.0115)
      .rotateX(0.12)
      .rotateZ(0.14 * noise(i * 1.7, 5));
    p.add('soft', put(g, [c.x, c.y - 0.012, c.z], [0, Math.atan2(out.x, out.z), 0]));
  }
  // The thong that ties them on.
  for (const dy of [-0.007, 0.004]) {
    const line = Array.from({ length: 88 }, (_, i) => {
      const out = facing(crown, i / 88, v)
        .setY(0)
        .normalize();
      return crown(i / 88, v)
        .addScaledVector(out, 0.0115 + 0.0065 * Math.cos((i / 88) * many * TURN + Math.PI))
        .add(V(0, dy, 0));
    });
    p.add('soft', cord(line, 0.0022, true, 5, 1), '#c0955c');
  }
}

/** The patches of the cloth, brown over green over sand; `at` in metres. */
function leaves(q: THREE.Vector3) {
  const [x, y, z] = [q.x * 17, q.y * 21, q.z * 17];
  const big = noise(x, y, z) + 0.4 * noise(x * 2.3, y * 2.3, z * 2.3 + 7);
  const dark = noise(x + 40, y * 1.2, z + 9) + 0.4 * noise(x * 2.6, y * 2.6 + 3, z * 2.6);
  if (dark > 0.42) return '#33291c';
  if (big > 0.22) return '#5d4a2c';
  return big < -0.5 ? '#8a7a50' : '#575b38';
}
/** Cloth with those patches on it, for one shape. */
const camouflage = (on: On): Wear => ({
  base: '#575b38',
  worn: '#9a8f66',
  deep: '#23241a',
  folds: 0.7,
  dye: (u, v) => leaves(on(u, v)),
});

/** The soft one for the jungle: a low crown, a short brim that has lost its shape, loops for leaves. */
function jungleHat(p: Piece) {
  const crown = crownOf(
    [
      [0.119, 0],
      [0.121, 0.03],
      [0.119, 0.07],
      [0.112, 0.092],
      [0.088, 0.1],
      [0.04, 0.103],
      [0.002, 0.102],
    ],
    (q, _u, v) => {
      const k = 1 + 0.05 * crease(q.x * 14, q.y * 22, q.z * 14) * ease(v, 0.1, 0.35);
      q.x *= k;
      q.z *= k;
      q.y -= 0.012 * ease(v, 0.6, 1) * (0.5 + noise(q.x * 20, 2, q.z * 20));
    },
  );
  const brim: On = (u, v) => {
    const [s, c] = around(u);
    const wave = noise(s * 2.1 + 2, c * 2.1 + 5);
    return V(
      s * mix(RIM[0] - 0.008, 0.196, v),
      (-0.03 + 0.018 * wave) * v ** 1.4 * (1 - 0.75 * Math.max(0, c)) + 0.014 * v * v * s * s,
      c * mix(RIM[1] - 0.01, 0.222, v),
    );
  };
  felt(p, camouflage(crown), crown, brim, '#474a2e', 'weave');
  p.add('weave', sheet(brim, [72, 14], camouflage(brim), true).translate(0, 0.0012, 0));
  // Rows of stitches round the brim.
  for (const v of [0.3, 0.5, 0.7, 0.88]) {
    const row = Array.from({ length: 72 }, (_, i) => brim(i / 72, v).add(V(0, 0.002, 0)));
    p.add('weave', cord(row, 0.0012, true, 4, 1), '#33341f');
  }
  band(p, crown, 0.16, 0.024, { base: '#4a4c2e', worn: '#8a8558', deep: '#23241a' }, 'weave');
  for (let i = 0; i < 16; i++) {
    const u = (i + 0.5) / 16;
    const out = facing(crown, u, 0.16).setY(0).normalize();
    const c = crown(u, 0.16).addScaledVector(out, 0.0075);
    p.add(
      'weave',
      put(
        new THREE.BoxGeometry(0.005, 0.03, 0.003),
        [c.x, c.y, c.z],
        [0, Math.atan2(out.x, out.z), 0],
      ),
      '#33341f',
    );
  }
}

/** The steel one: a round shell under a cloth cover, a rubber band round it. */
function steelHelmet(p: Piece) {
  const crown = crownOf(
    [
      [0.146, -0.034],
      [0.145, -0.012],
      [0.138, 0.03],
      [0.122, 0.078],
      [0.092, 0.115],
      [0.05, 0.134],
      [0.002, 0.139],
    ],
    (q, _u, v) => {
      // Its rim flares, most over the brow.
      const flare = ease(v, 0.16, 0);
      const front = ease(q.z, 0.02, 0.15);
      q.z += 0.026 * flare * front;
      q.y += 0.016 * front * ease(v, 0.4, 0) + 0.003 * crease(q.x * 12, q.y * 9, q.z * 12);
    },
  );
  p.add('weave', sheet(crown, [56, 28], camouflage(crown), true));
  const inside: On = (u, v) => crown(u, v * 0.5).multiply(V(0.955, 1, 0.955));
  p.add('soft', sheet(inside, [48, 6], { base: '#2b241b' }, true));
  const rim = Array.from({ length: 64 }, (_, i) => crown(i / 64, 0));
  p.add('weave', cord(rim, 0.0048, true, 6, 1), '#4a4a2f');
  band(p, crown, 0.2, 0.02, { base: '#33301f', worn: '#77704c', deep: '#1a180f' }, 'weave');
}

export const HATS = {
  goggles: gogglesHat,
  flat: flatHat,
  drover: droverHat,
  teeth: teethHat,
  jungle: jungleHat,
  steel: steelHelmet,
} satisfies Record<string, (p: Piece) => void>;
export type HatKind = keyof typeof HATS;
export const HAT_KINDS = Object.keys(HATS) as HatKind[];

/** A hat on a skull that is cut flat at `k.high` (skulls.ts `cropped`), as wide and as long as it is. */
export function putHat(
  g: THREE.Object3D,
  k: Skull,
  kind: HatKind,
  mats: Record<Stuff, THREE.Material>,
) {
  const y = (k.high ?? k.eye + 0.054) - 0.008;
  const front = ahead(k.whole, 0, y);
  const rear = meet(k.whole, V(0, y, -0.24), V(0, 0, 1), 0.3)?.z ?? -front;
  const snug = (half: number, rim: number) => THREE.MathUtils.clamp((half + 0.006) / rim, 0.8, 1.3);
  const [x, z] = [snug(beside(k.whole, 1, y, -0.012), RIM[0]), snug((front - rear) / 2, RIM[1])];
  const hat = new THREE.Group();
  const p = new Piece();
  HATS[kind](p);
  p.into(hat, mats, 'hat');
  // A long head has a long hat, but never one that is only long.
  hat.scale.set(Math.max(x, z * 0.86), (x + z) / 2, Math.max(z, x * 0.86));
  hat.position.set(0, y, (front + rear) / 2);
  // Pushed back a little, so the eyes look out from under it.
  hat.rotation.x = -0.09;
  g.add(hat);
  return hat;
}
