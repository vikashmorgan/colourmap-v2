/**
 * One old mine cart and the rails it runs on (docs/specs/drive-space.md, "The old mine"). Asked
 * 2026-12-26: "those little carts on rails for the mine". A riveted iron tub on four small wheels,
 * knocked about by years of ore, pushed by hand: it stands along z, its foot on the rails' heads.
 */

import * as THREE from 'three';
import { chanceAt, soft } from '@/lib/art/deep-mine';
import { CART, GAUGE } from '@/lib/art/old-mine';
import { type K, Pile, V } from './old-mine-parts';

/** The skins a cart is made of, already in the light of wherever it stands. */
export interface CartSkins {
  iron: THREE.Material;
  stone: THREE.Material;
}

const TUB = { foot: 0.44, bottom: 0.3, deep: CART.high - 0.44 };
const LONG = CART.long / 2 - 0.1;
/** The tub's side, from the middle of its floor to its rim: [out, up]. */
const SIDE: [number, number][] = [
  [0, 0],
  [0.2, 0],
  [TUB.bottom, 0.03],
  [0.39, 0.13],
  [0.44, 0.26],
  [0.47, 0.45],
  [CART.wide / 2 - 0.02, TUB.deep],
];
const sideAt = (t: number): [number, number] => {
  const k = Math.min(t, 0.9999) * (SIDE.length - 1);
  const i = Math.floor(k);
  const [a, b] = [SIDE[i], SIDE[i + 1]];
  return [a[0] + (b[0] - a[0]) * (k - i), a[1] + (b[1] - a[1]) * (k - i)];
};
const halfAt = (up: number) => {
  for (let i = 2; i < SIDE.length; i++)
    if (up <= SIDE[i][1]) {
      const [a, b] = [SIDE[i - 1], SIDE[i]];
      return a[0] + ((b[0] - a[0]) * (up - a[1])) / (b[1] - a[1] || 1);
    }
  return CART.wide / 2 - 0.02;
};

/** Its wheels turn: `roll` them by how far the cart has gone (m). */
export interface CartView {
  group: THREE.Group;
  roll(gone: number): void;
  load: THREE.Object3D;
}

export function mineCart(skins: CartSkins, seed = 1, full = 1): CartView {
  const group = new THREE.Group();
  const f = new Pile();
  const tone = chanceAt(seed, 3);
  const k = (bright = 0, shut = 0): K => [bright, shut, tone, 0];
  // Every cart has its own dents.
  const dent = (a: number, b: number) =>
    0.05 * (soft(a * 3.1 + seed * 17, b * 3.4, seed) - 0.5) +
    0.018 * (soft(a * 8 + seed, b * 8, 2) - 0.5);
  for (const skin of [0, 1]) {
    // The shell's two faces, 12 mm apart: outside and in.
    const thin = skin * 0.014;
    const flip = (n: number, i: number) => (skin ? n - i : i);
    const shut = (up: number) => (skin ? 0.75 * (1 - up / TUB.deep) : 0.25 * (1 - up / TUB.deep));
    const [nu, nv] = [44, 22];
    f.sheet(
      nu,
      nv,
      (i0, j) => {
        const i = flip(nu, i0);
        const w = (i / nu) * 2 - 1;
        const [x, y] = sideAt(Math.abs(w));
        const z = ((j / nv) * 2 - 1) * (LONG - thin);
        const away = Math.sign(w) * (x - thin * Math.min(1, x * 9));
        const d = dent(w * 2, z) * (1 - Math.abs(z / LONG) ** 4) * (y > 0.7 ? 0.35 : 1);
        return V(away + Math.sign(w) * d * Math.min(1, x * 3), TUB.foot + y + thin, z);
      },
      (i) => k(0, shut(sideAt(Math.abs((flip(nu, i) / nu) * 2 - 1))[1])),
    );
    for (const e of [-1, 1])
      f.sheet(
        16,
        14,
        (i, j) => {
          const up = (j / 14) * TUB.deep;
          const x = ((i / 16) * 2 - 1) * (halfAt(Math.max(up, 0.001)) - thin);
          const s = skin ? -1 : 1;
          const bulge = dent(x * 2 + 9 * e, up * 2) * 1.2 * (1 - (x / 0.5) ** 2);
          return V(x * e * s, TUB.foot + up + thin * 0.5, e * (LONG - thin + bulge));
        },
        (_, j) => k(0, shut((j / 14) * TUB.deep)),
      );
  }
  // The rim: an angle iron all round, rubbed bright by shovels and hands.
  const rim = TUB.foot + TUB.deep;
  const [w, l] = [CART.wide / 2 - 0.005, LONG + 0.012];
  for (const s of [-1, 1]) {
    f.bar(V(s * w, rim, -l), V(s * w, rim, l), 0.045, 0.045, { k: k(0.75), warp: 0.012 });
    f.bar(V(-w, rim, s * l), V(w, rim, s * l), 0.045, 0.045, { k: k(0.85), warp: 0.012 });
    // Straps down the side, riveted, and the four corners.
    for (const z of [-LONG + 0.02, -0.26, 0.26, LONG - 0.02]) {
      for (let i = 1; i < SIDE.length - 1; i++) {
        const [a, b] = [SIDE[i], SIDE[i + 1]];
        f.bar(
          V(s * (a[0] + 0.012), TUB.foot + a[1] - (i < 2 ? 0.012 : 0), z),
          V(s * (b[0] + 0.012), TUB.foot + b[1], z),
          0.055,
          0.014,
          { up: V(s, -0.2, 0), k: k(0.12) },
        );
        for (const t of [0.3, 0.8])
          f.add(
            new THREE.SphereGeometry(0.011, 6, 4),
            new THREE.Matrix4().makeTranslation(
              s * (a[0] + (b[0] - a[0]) * t + 0.02),
              TUB.foot + a[1] + (b[1] - a[1]) * t,
              z,
            ),
            k(0.5),
          );
      }
    }
    // Ends: a band across, a row of rivets, a ring to couple to, a bar to push on.
    f.bar(V(-0.44, 0.78, s * (LONG + 0.018)), V(0.44, 0.78, s * (LONG + 0.018)), 0.05, 0.014, {
      up: V(0, 0, s),
      k: k(0.15),
    });
    for (let i = 0; i < 9; i++)
      f.add(
        new THREE.SphereGeometry(0.011, 6, 4),
        new THREE.Matrix4().makeTranslation(-0.4 + i * 0.1, 0.78, s * (LONG + 0.028)),
        k(0.5),
      );
    f.pipe(
      [
        V(-0.34, 1.04, s * (LONG + 0.01)),
        V(-0.33, 1.04, s * (LONG + 0.09)),
        V(0, 1.04, s * (LONG + 0.105)),
        V(0.33, 1.04, s * (LONG + 0.09)),
        V(0.34, 1.04, s * (LONG + 0.01)),
      ],
      0.015,
      k(0.95),
      8,
      0.06,
    );
    // The frame under it, its axle boxes, its buffers.
    f.bar(V(s * 0.24, 0.37, -LONG - 0.02), V(s * 0.24, 0.37, LONG + 0.02), 0.05, 0.12, {
      k: k(0, 0.35),
    });
    f.bar(V(-0.3, 0.37, s * LONG), V(0.3, 0.37, s * LONG), 0.06, 0.14, { k: k(0.1, 0.1) });
    f.turned(
      [
        [0.0, 0.1],
        [0.05, 0.095],
        [0.062, 0.08],
        [0.062, 0.06],
        [0.028, 0.055],
        [0.028, 0],
      ],
      V(0, 0.37, s * (LONG + 0.02)),
      V(0, 0, s),
      k(0.6),
      14,
    );
    f.add(
      new THREE.TorusGeometry(0.045, 0.011, 6, 14),
      new THREE.Matrix4().makeTranslation(0.13, 0.31, s * (LONG + 0.05)),
      k(0.6),
    );
    for (const z of [-0.36, 0.36])
      f.bar(V(s * 0.24, 0.3, z), V(s * 0.24, 0.13, z), 0.13, 0.09, {
        up: V(1, 0, 0),
        k: k(0, 0.3),
      });
  }
  group.add(f.mesh(skins.iron));

  // Wheels: small, spoked, with a flange inside the rail; axle and pair turn as one.
  const r = CART.wheel;
  const axles = [-0.36, 0.36].map((z) => {
    const p = new Pile();
    p.pipe([V(-0.42, 0, 0), V(0, 0, 0), V(0.42, 0, 0)], 0.026, k(0.25, 0.2), 10);
    for (const s of [-1, 1]) {
      const at = V((s * GAUGE) / 2, 0, 0);
      p.turned(
        [
          [r - 0.035, -0.035],
          [r + 0.028, -0.035],
          [r + 0.028, -0.018],
          [r, -0.012],
          [r - 0.004, 0.04],
          [r - 0.035, 0.04],
          [r - 0.035, -0.035],
        ],
        at,
        V(s, 0, 0),
        k(0.95),
        30,
      );
      p.turned(
        [
          [0, 0.06],
          [0.035, 0.06],
          [0.05, 0.045],
          [0.05, -0.03],
          [0, -0.03],
        ],
        at,
        V(s, 0, 0),
        k(0.2),
        14,
      );
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + seed;
        const [y, zz] = [Math.cos(a), Math.sin(a)];
        p.bar(
          at.clone().add(V(0, y * 0.03, zz * 0.03)),
          at.clone().add(V(0, y * (r - 0.02), zz * (r - 0.02))),
          0.034,
          0.02,
          {
            up: V(1, 0, 0),
            k: k(0.1),
          },
        );
      }
    }
    const m = p.mesh(skins.iron);
    m.position.set(0, r, z);
    group.add(m);
    return m;
  });

  // The ore it carries: a heap of broken rock.
  const o = new Pile();
  const n = 90;
  for (let i = 0; i < n; i++) {
    const [a, b, c] = [chanceAt(i, seed), chanceAt(i, seed + 9), chanceAt(i, seed + 21)];
    const [x, z] = [(a * 2 - 1) * 0.42, (b * 2 - 1) * (LONG - 0.09)];
    const heap = 0.2 * (1 - (x / 0.5) ** 2) * (1 - (z / LONG) ** 2);
    o.lump(V(x, rim - 0.1 + heap - 0.05 * c, z), 0.06 + 0.085 * c * c, [
      0,
      0.12 + 0.4 * (1 - c) * a,
      0,
      0,
    ]);
  }
  o.sheet(
    12,
    16,
    (i, j) => {
      const [x, z] = [(i / 12 - 0.5) * 0.94, (j / 16 - 0.5) * 2 * (LONG - 0.03)];
      return V(x, rim - 0.15 + 0.2 * (1 - (x / 0.5) ** 2) * (1 - (z / LONG) ** 2), z);
    },
    () => [0.6, 0.55, 0, 0],
  );
  const load = o.mesh(skins.stone);
  load.scale.y = 1;
  load.visible = full > 0;
  load.position.y = -(1 - full) * 0.2;
  group.add(load);
  return {
    group,
    load,
    roll(gone) {
      for (const m of axles) m.rotation.x = gone / r;
    },
  };
}

/** A length of rail through points on its foot: a small flat-bottomed rail with a bright head. */
export function railAlong(p: Pile, pts: THREE.Vector3[]) {
  const line = [
    [-0.036, 0, 0],
    [0.036, 0, 0],
    [0.034, 0.008, 0],
    [0.007, 0.016, 0],
    [0.006, 0.046, 0],
    [0.02, 0.054, 0.4],
    [0.02, 0.068, 1],
    [0.014, 0.074, 1],
    [-0.014, 0.074, 1],
    [-0.02, 0.068, 1],
    [-0.02, 0.054, 0.4],
    [-0.006, 0.046, 0],
    [-0.007, 0.016, 0],
    [-0.034, 0.008, 0],
    [-0.036, 0, 0],
  ];
  const n = pts.length - 1;
  const side = pts.map((_, i) => {
    const d = pts[Math.min(n, i + 1)].clone().sub(pts[Math.max(0, i - 1)]);
    return V(-d.z, 0, d.x).normalize();
  });
  // Drawn face by face, so its edges stay sharp.
  for (let c = 0; c + 1 < line.length; c++) {
    p.sheet(
      n,
      1,
      (i, j) => {
        const [x, y] = line[c + 1 - j];
        return pts[i]
          .clone()
          .addScaledVector(side[i], x)
          .add(V(0, y, 0));
      },
      (_, j) => [line[c + 1 - j][2], 0.1, 0.3, 0],
    );
  }
}
/** How high a rail's head stands over its foot. */
export const RAIL_HIGH = 0.074;
