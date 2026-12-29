/**
 * The miner's helmet, the Russian caps and the fur hats (docs/specs/drive-robot-builder.md). Asked
 * 2026-12-29: "diff hats for croc … like army hat, miner hat etc", "a few communist Russian caps. With
 * star or those Siberian hats". Their only sign is the star, in old red enamel. Made round the same opening
 * as every hat (felt.ts).
 */

import * as THREE from 'three';
import type { Coat } from '@/components/dali/fur';
import { V } from '@/components/dali/solids';
import {
  cord,
  crease,
  ease,
  mix,
  noise,
  type Piece,
  type Point,
  put,
  sheet,
  type Wear,
} from '@/components/mothership/tailor';
import { around, band, brimOf, crownOf, DEEP, facing, type On, RIM, TURN } from './felt';

/** Something fur grows on, and how. */
export interface Pelt {
  skin: THREE.BufferGeometry;
  coat: Coat;
}

const turnTo = (way: THREE.Vector3): [number, number, number] => {
  const e = new THREE.Euler().setFromQuaternion(
    new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), way.clone().normalize()),
  );
  return [e.x, e.y, e.z];
};

/** A five-pointed star that looks along +z, its middle raised. */
function starShape(r: number, high: number) {
  const at = (i: number) => {
    const a = (i / 10) * TURN;
    const k = i % 2 ? r * 0.42 : r;
    return [Math.sin(a) * k, Math.cos(a) * k, 0];
  };
  const pts: number[] = [];
  for (let i = 0; i < 10; i++) pts.push(...at(i + 1), ...at(i), 0, 0, high);
  // Its edge goes back into whatever it is pinned on.
  for (let i = 0; i < 10; i++) {
    const [a, b] = [at(i), at(i + 1)];
    const [c, d] = [a, b].map(([x, y]) => [x, y, -high]);
    pts.push(...a, ...b, ...c, ...b, ...d, ...c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  g.computeVertexNormals();
  return g;
}
/** The badge: red enamel in a brass edge. */
function star(p: Piece, at: THREE.Vector3, way: THREE.Vector3, r: number) {
  const out = way.clone().normalize();
  const on = (off: number): [number, number, number] => {
    const q = at.clone().addScaledVector(out, off);
    return [q.x, q.y, q.z];
  };
  p.add('metal', put(starShape(r * 1.22, r * 0.2), on(0.002), turnTo(way)), '#b98a45');
  p.add('soft', put(starShape(r * 0.98, r * 0.32), on(0.002 + r * 0.1), turnTo(way)), '#9c2b1b');
}

/** The miners' sign behind the star: two picks, crossed. "you get the miners, then the communist sort of
 * generals" (2026-12-29): so it shows where they come from. */
function picks(p: Piece, crown: On, y0: number, r: number) {
  // On the cloth, which leans out over the brow: `x` to a side of the middle, `y` up from the star.
  const on = (x: number, y: number, off: number) => {
    let [lo, hi] = [0, 0.52];
    let u = 0;
    for (let i = 0; i < 18; i++) {
      const v = (lo + hi) / 2;
      const q = crown(u, v);
      u += (x - q.x) / (TURN * 0.15);
      if (q.y < y0 + y) lo = v;
      else hi = v;
    }
    return crown(u, lo).addScaledVector(facing(crown, u, lo), off);
  };
  for (const side of [-1, 1]) {
    const [c, n] = [Math.cos(0.86), side * Math.sin(0.86)];
    // Along the handle, and across it.
    const lay = (along: number, across: number) =>
      on(along * n + across * c, along * c - across * n, 0.005 + (side > 0 ? 0.003 : 0));
    const rod = (pts: THREE.Vector3[], thick: number, colour: string) =>
      p.add('metal', cord(pts, thick, false, 8, 3), colour);
    rod([lay(-2 * r, 0), lay(0, 0), lay(1.85 * r, 0)], r * 0.12, '#8f6a38');
    const head = (k: number) => lay(r * (1.78 - 0.42 * k * k), r * 0.95 * k);
    rod(
      [-0.62, -0.3, 0, 0.3, 0.62].map((k) => head(k)),
      r * 0.17,
      '#c79a4c',
    );
    for (const k of [-1, 1]) rod([head(0.6 * k), head(0.8 * k), head(k)], r * 0.1, '#c79a4c');
  }
}

/** Pressed steel in old ochre paint: three ribs over the top, a short brim, a lamp on the brow. */
export function minerHelmet(p: Piece) {
  const wear: Wear = { base: '#a8742c', worn: '#d9b070', deep: '#4a2e18', folds: 1.6 };
  const rusty: Wear = {
    ...wear,
    dye: (u, v) =>
      noise(u * 9, v * 5, 2) + 0.5 * noise(u * 25, v * 14, 5) > 0.5 - 0.35 * ease(v, 0.25, 0)
        ? '#5f3a20'
        : '#a8742c',
  };
  const crown = crownOf(
    [
      [0.126, 0],
      [0.126, 0.035],
      [0.12, 0.074],
      [0.1, 0.11],
      [0.064, 0.133],
      [0.002, 0.142],
    ],
    (q, _u, v) => {
      const top = ease(v, 0.18, 0.5);
      for (const [x, h] of [
        [0, 0.013],
        [0.05, 0.008],
        [-0.05, 0.008],
      ])
        q.y += h * top * Math.exp(-(((q.x - x) / 0.0095) ** 2));
      // Something fell on it once.
      q.y -= 0.012 * Math.exp(-((q.x - 0.07) ** 2 + (q.z + 0.03) ** 2) / 0.0009) * top;
    },
  );
  const brim = brimOf({ side: 0.158, front: 0.2 }, 0.002, 0.016, 1);
  p.add('soft', sheet(crown, [96, 40], rusty, true));
  p.add('soft', sheet(brim, [72, 8], { ...rusty, edges: [0, 0, 0.12] }, true));
  const under: On = (u, v) => brim(u, v).add(V(0, -0.005, 0));
  p.add('soft', sheet(under, [72, 6], { base: '#33241a' }, true));
  p.add(
    'metal',
    cord(
      Array.from({ length: 72 }, (_, i) => brim(i / 72, 1).add(V(0, -0.002, 0))),
      0.0045,
      true,
      6,
      1,
    ),
    '#8d6228',
  );
  band(p, crown, 0.14, 0.024, { base: '#3b2718', worn: '#8d6440', deep: '#170e08' });
  // The lamp, on its plate.
  const way = V(0, 0.12, 1).normalize();
  const c = crown(0, 0.3).addScaledVector(way, 0.006);
  const spin = turnTo(way);
  const cup: Point[] = [
    [0.012, -0.012],
    [0.03, -0.006],
    [0.034, 0.012],
    [0.042, 0.034],
    [0.046, 0.036],
    [0.046, 0.044],
    [0.04, 0.046],
    [0.037, 0.036],
    [0.006, 0.014],
  ];
  p.add(
    'metal',
    put(
      new THREE.LatheGeometry(
        cup.map(([x, y]) => new THREE.Vector2(x, y)),
        36,
      ).rotateX(Math.PI / 2),
      [c.x, c.y, c.z],
      spin,
    ),
    '#b98046',
  );
  const lit = (r: number, off: number) => {
    const q = c.clone().addScaledVector(way, off);
    return put(new THREE.SphereGeometry(r, 24, 12).scale(1, 1, 0.3), [q.x, q.y, q.z], spin);
  };
  p.add('glow', lit(0.037, 0.034), '#ffb04e', 1.5);
  p.add('glow', lit(0.015, 0.043), '#fff0c8', 1.8);
  // Its wire goes over the top to the back.
  const wire = Array.from({ length: 16 }, (_, i) => {
    const t = i / 15;
    const side = t < 0.5 ? 0.02 : 0.48;
    const v = t < 0.5 ? mix(0.5, 0.85, t * 2) : mix(0.85, 0.12, t * 2 - 1);
    return crown(side, v).add(V(0, 0.005, t < 0.5 ? 0.003 : -0.005));
  });
  p.add('soft', cord(wire, 0.005, false, 7, 3), '#2a1b13');
}

const KHAKI: Wear = { base: '#6d6240', worn: '#a4956a', deep: '#2f2a1a', folds: 0.9 };

/** The officer's: a wide plate of cloth that stands up in front, a dark red band, a black peak. */
export function peakedCap(p: Piece) {
  const crown = crownOf(
    [
      [0.12, 0],
      [0.121, 0.028],
      [0.123, 0.052],
      [0.15, 0.074],
      [0.183, 0.098],
      [0.18, 0.11],
      [0.12, 0.116],
      [0.05, 0.114],
      [0.002, 0.113],
    ],
    (q, _u, v) => {
      const up = ease(v, 0.25, 0.6);
      q.y += up * (0.052 * ease(q.z, -0.12, 0.2) - 0.006);
      q.y -= 0.01 * ease(v, 0.7, 1) * (0.6 + noise(q.x * 15, 4, q.z * 15));
    },
  );
  p.add('weave', sheet(crown, [72, 40], KHAKI, true));
  // Piping round the edge of the plate and over the band.
  for (const [v, r] of [
    [0.545, 0.0038],
    [0.265, 0.003],
  ])
    p.add(
      'weave',
      cord(
        Array.from({ length: 72 }, (_, i) =>
          crown(i / 72, v).addScaledVector(facing(crown, i / 72, v), 0.001),
        ),
        r,
        true,
        6,
        1,
      ),
      '#7c2a1c',
    );
  band(p, crown, 0.125, 0.048, { base: '#6e2518', worn: '#a35a40', deep: '#2e100b' }, 'weave');
  // The peak: from ear to ear in front, down over the brow.
  const peak = (off: number) => (u: number, v: number) => {
    const a = (u - 0.5) * 2.35;
    const [s, c] = [Math.sin(a), Math.cos(a)];
    const reach = 0.082 * Math.cos((u - 0.5) * Math.PI) ** 0.6 * v;
    return V(
      s * (RIM[0] + 0.004 + reach * 0.75),
      0.012 - 0.024 * v ** 1.2 * Math.max(0, c) - 0.02 * s * s * v + off,
      c * (RIM[1] + 0.004 + reach),
    );
  };
  p.add('glass', sheet(peak(0), [40, 10], { base: '#17110d', worn: '#4a3424' }));
  p.add('soft', sheet(peak(-0.004), [40, 10], { base: '#2a1c13' }));
  p.add(
    'glass',
    cord(
      Array.from({ length: 30 }, (_, i) => peak(-0.002)(0.02 + (i / 29) * 0.96, 1)),
      0.0035,
      false,
      6,
      2,
    ),
    '#17110d',
  );
  // The strap over it, on two brass buttons.
  const lies = (t: number) => {
    const u = (t - 0.5) * 0.4;
    return crown(u, 0.03 + 0.02 * Math.abs(t - 0.5)).add(
      facing(crown, u, 0.05).setY(0).multiplyScalar(0.012),
    );
  };
  p.add(
    'soft',
    cord(
      Array.from({ length: 24 }, (_, i) => lies(i / 23)),
      0.0055,
      false,
      6,
      2,
    ),
    '#8a5f2e',
  );
  for (const t of [0, 1]) {
    const q = lies(t);
    p.add('metal', put(new THREE.SphereGeometry(0.011, 14, 10), [q.x, q.y, q.z]), '#c08f3c');
  }
  const badge = crown(0, 0.33).add(V(0, 0.006, 0.006));
  picks(p, crown, badge.y, 0.033);
  star(p, badge, facing(crown, 0, 0.2).add(V(0, 0.1, 0)), 0.031);
}

/** The soldier's side cap: two flat sides that meet in a ridge from front to back, its edge turned up. */
export function sideCap(p: Piece) {
  const wear: Wear = { base: '#7a6a42', worn: '#b3a274', deep: '#352d1a', folds: 1.1 };
  const boat =
    (out: number): On =>
    (u, v) => {
      const [s, c] = around(u);
      const flat = (1 - v) ** 0.62;
      const q = V(
        s * (RIM[0] + out) * flat,
        0.112 * v ** 0.9 * (1 + 0.16 * Math.abs(c) ** 3),
        c * (RIM[1] + out) * (1 + 0.05 * v),
      );
      q.y += 0.004 * crease(q.x * 16, q.y * 12, q.z * 16) * ease(v, 0, 0.3);
      return q;
    };
  const inner = boat(0.004);
  p.add('weave', sheet(inner, [72, 24], wear, true));
  // The part that is turned up, lower in the middle of its sides, and cut in front.
  const outer = boat(0.011);
  const high = (u: number) => {
    const [, c] = around(u);
    return 0.5 + 0.2 * Math.abs(c) ** 2 - 0.2 * Math.exp(-(Math.min(u, 1 - u) ** 2) / 0.0006);
  };
  const cuff: On = (u, v) => outer(u, high(u) * v);
  p.add('weave', sheet(cuff, [96, 12], { ...wear, edges: [0, 0, 0.12] }, true));
  p.add(
    'weave',
    cord(
      Array.from({ length: 96 }, (_, i) => cuff(i / 96, 1)),
      0.003,
      true,
      6,
      1,
    ),
    '#8d2f1f',
  );
  star(p, outer(0, 0.24).add(V(0, 0, 0.004)), V(0, 0.12, 1), 0.024);
}

/** The pointed felt one of the riders of 1919: six pieces up to a point, a big cloth star on the brow. */
export function budenovka(p: Piece) {
  const wear: Wear = { base: '#7d6f56', worn: '#b7a788', deep: '#393023', folds: 1 };
  const crown = crownOf(
    [
      [0.121, 0],
      [0.124, 0.04],
      [0.116, 0.085],
      [0.093, 0.128],
      [0.057, 0.163],
      [0.025, 0.192],
      [0.012, 0.222],
      [0.002, 0.24],
    ],
    (q, u, v) => {
      const k = 1 - 0.035 * Math.abs(Math.cos(u * TURN * 3)) ** 8 * ease(v, 0.05, 0.3);
      q.x *= k;
      q.z *= k;
      // Its point has lost its stiffness.
      q.z -= 0.035 * ease(v, 0.6, 1) ** 2;
    },
  );
  p.add('weave', sheet(crown, [72, 40], wear, true));
  for (let i = 0; i < 6; i++)
    p.add(
      'weave',
      cord(
        Array.from({ length: 14 }, (_, j) => crown((i + 0.5) / 6 + 0.0001, 0.05 + (j / 13) * 0.93)),
        0.0022,
        false,
        5,
        2,
      ),
      '#4a3f2e',
    );
  // Turned up all round but in front, and buttoned.
  const cuff: On = (u, v) => {
    const [s, c] = around(u);
    const back = ease(c, 0.72, 0.35);
    const at = crown(u, 0.02 + (0.05 + 0.2 * back) * v);
    return at.add(V(s * 0.009, -0.004, c * 0.009 * DEEP));
  };
  p.add('weave', sheet(cuff, [96, 10], { ...wear, edges: [0, 0, 0.15] }, true));
  // A small stitched peak.
  const peak = (off: number) => (u: number, v: number) => {
    const a = (u - 0.5) * 1.9;
    const reach = 0.06 * Math.cos((u - 0.5) * Math.PI) ** 0.6 * v;
    return V(
      Math.sin(a) * (RIM[0] + 0.006 + reach * 0.8),
      0.006 - 0.018 * v + off,
      Math.cos(a) * (RIM[1] + 0.006 + reach),
    );
  };
  p.add('weave', sheet(peak(0), [32, 8], { ...wear, edges: [0, 0, 0.2] }));
  p.add('weave', sheet(peak(-0.005), [32, 8], { base: '#4a3f2e' }));
  const brow = crown(0, 0.25);
  const way = facing(crown, 0, 0.25);
  const flat = (r: number, colour: string, off: number) => {
    const q = brow.clone().addScaledVector(way, off);
    p.add('weave', put(starShape(r, 0.006), [q.x, q.y, q.z], turnTo(way)), colour);
  };
  flat(0.054, '#3a1610', 0.006);
  flat(0.047, '#8f2c1c', 0.009);
  star(p, brow.clone().addScaledVector(way, 0.014), way, 0.015);
}

const hair = (root: string, tip: string, count: number, long: number, seed: number): Coat => {
  const [a, b] = [new THREE.Color(root), new THREE.Color(tip)];
  const c = new THREE.Color();
  return {
    count,
    long: (q, r) => long * (0.65 + 0.6 * r) * (1 + 0.25 * noise(q.x * 20, q.y * 20, q.z * 20)),
    tint: (q, u, r) =>
      c
        .copy(a)
        .lerp(b, u * (0.55 + 0.45 * r))
        .multiplyScalar(0.85 + 0.25 * noise(q.x * 14 + 3, q.y * 14, q.z * 14)),
    lay: (q, n) => V(n.x * 0.35 + q.x, -0.5, n.z * 0.35 + 0.1).normalize(),
    wide: 0.0017,
    lift: 0.75,
    seed,
  };
};
/** A roll of fur round the head, `y0` to `y1`, `fat` metres thick; it may stand higher in front. */
const roll =
  (y0: number, y1: number, fat: number, front = 0): On =>
  (u, v) => {
    const [s, c] = around(u);
    const a = v * TURN;
    const r = 0.014 + (fat / 2) * (1 + Math.sin(a - Math.PI / 2 + 1.2) * 0.999);
    const y = mix(y0, y1 + front * ease(c, 0.35, 0.9), (1 - Math.cos(a)) / 2);
    return V(s * (RIM[0] + r - 0.01), y, c * (RIM[1] + r - 0.01));
  };
/** A cushion of fur. */
const pad = (at: [number, number, number], size: [number, number, number], tilt = 0) =>
  put(new THREE.SphereGeometry(1, 28, 20), at, [0, 0, tilt], size);

/** Grey-brown fur turned up all round and a cloth top, its flaps tied over it; the star on the brow. */
export function ushanka(p: Piece): Pelt[] {
  const cloth: Wear = { base: '#5d5437', worn: '#93865c', deep: '#29241a' };
  const crown = crownOf(
    [
      [0.118, 0],
      [0.122, 0.05],
      [0.118, 0.1],
      [0.1, 0.134],
      [0.06, 0.15],
      [0.002, 0.154],
    ],
    (q, _u, v) => {
      q.y -= 0.01 * ease(v, 0.6, 1) * (0.5 + noise(q.x * 18, 1, q.z * 18));
    },
  );
  p.add('weave', sheet(crown, [56, 24], cloth, true));
  const under: Wear = { base: '#4b3a2b' };
  const skins = [
    sheet(roll(-0.004, 0.082, 0.034, 0.034), [72, 20], under, true),
    // The flaps, up against the sides.
    ...[1, -1].map((s) => pad([s * 0.131, 0.084, -0.012], [0.024, 0.054, 0.08], s * 0.16)),
  ];
  for (const g of skins) p.add('soft', g.clone(), '#4b3a2b');
  // The strings, tied on top.
  for (const s of [1, -1]) {
    p.add(
      'weave',
      cord(
        [V(s * 0.12, 0.13, -0.01), V(s * 0.075, 0.156, -0.008), V(s * 0.004, 0.158, 0)],
        0.004,
        false,
        6,
        6,
      ),
      '#a08a5c',
    );
    p.add(
      'weave',
      cord(
        [
          V(0, 0.158, 0),
          V(s * 0.03, 0.176, 0.012),
          V(s * 0.05, 0.166, 0.018),
          V(s * 0.026, 0.158, 0.012),
          V(0, 0.158, 0),
        ],
        0.0036,
        false,
        6,
        6,
      ),
      '#a08a5c',
    );
  }
  star(p, V(0, 0.066, RIM[1] + 0.049), V(0, 0.08, 1), 0.031);
  return skins.map((skin, i) => ({
    skin,
    coat: hair('#2f2219', '#9a7f61', i ? 1500 : 7000, 0.02, 17 + i),
  }));
}

/** The Siberian one: a dark leather top of four sewn pieces, and long fox-red fur all round it, high in front,
 * its flaps down over the ears and the neck. The top is bare, so that from behind it is a hat and not hair. */
export function siberianHat(p: Piece): Pelt[] {
  const crown = crownOf(
    [
      [0.124, 0.02],
      [0.136, 0.06],
      [0.133, 0.11],
      [0.112, 0.15],
      [0.066, 0.174],
      [0.002, 0.181],
    ],
    (q, u, v) => {
      const seam = 1 - 0.03 * Math.abs(Math.cos(u * TURN * 2)) ** 14 * ease(v, 0.1, 0.4);
      q.x *= seam;
      q.z *= seam;
    },
  );
  const hide: Wear = { base: '#3f2717', worn: '#91643c', deep: '#1b1009', folds: 1.3 };
  p.add('soft', sheet(crown, [72, 30], hide, true));
  // Sewn from front to back and from side to side, with a button where they meet.
  for (let i = 0; i < 4; i++)
    p.add(
      'soft',
      cord(
        Array.from({ length: 14 }, (_, j) =>
          crown(i / 4, 0.1 + (j / 13) * 0.89).add(V(0, 0.002, 0)),
        ),
        0.0032,
        false,
        6,
        2,
      ),
      '#a8794a',
    );
  p.add(
    'soft',
    put(new THREE.SphereGeometry(0.013, 16, 10), [0, 0.183, 0], [0, 0, 0], [1, 0.6, 1]),
    '#a8794a',
  );
  const under: Wear = { base: '#5b3820' };
  const skins = [
    sheet(roll(-0.004, 0.07, 0.04, 0.04), [72, 20], under, true),
    ...[1, -1].map((s) => pad([s * 0.137, -0.075, -0.02], [0.026, 0.125, 0.074], s * 0.05)),
    put(
      new THREE.SphereGeometry(1, 28, 20),
      [0, -0.03, -0.158],
      [0.1, 0, 0],
      [0.105, 0.085, 0.024],
    ),
  ];
  for (const g of skins) p.add('soft', g.clone(), '#5b3820');
  for (const s of [1, -1])
    p.add(
      'soft',
      cord(
        [V(s * 0.14, -0.18, -0.02), V(s * 0.146, -0.23, -0.012), V(s * 0.138, -0.275, -0.02)],
        0.005,
        false,
        6,
        6,
      ),
      '#3a2416',
    );
  return skins.map((skin, i) => ({
    skin,
    coat: hair('#54301a', '#cf9558', [6500, 2200, 2200, 1500][i], 0.03, 31 + i),
  }));
}
