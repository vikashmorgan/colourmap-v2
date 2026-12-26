/**
 * The Nomad, the Rebels' lance guard (docs/specs/drive-mothership.md, "The Rebels"), brought up to
 * the Hunter (cowboy.ts) on 2026-12-26. From his picture of 2026-12-19: a hooded desert wanderer, a
 * dark glass globe deep in the hood, a long cloak pinned at one shoulder, a worn jacket under crossed
 * belts, steel on the forearms. His cloth is striped, mended and fringed, in faded burgundy, ochre and
 * cream: the Rebels are "a bit like desert people. But we have to make it like differentiated from
 * Dune" (2026-12-26), so no plain sand robes, no black suit and no tubes at the nose; and his lance, "a red light on top, like a red spade …
 * holding it straight and up, which makes them look cool and proud".
 *
 * On Lantern's bones, 1.8 m tall in metres before `rebels.ts` scales it. +z is the way he faces.
 */

import * as THREE from 'three';
import { buildHand } from '@/components/blade/hands';
import { glowSprite } from '@/components/drive/vehicles';
import {
  BELT,
  BRONZE,
  bones,
  CLOTH,
  DARK,
  type Dressed,
  DYE,
  follow,
  gloves,
  legWear,
  type Mats,
  STEEL,
  skirts,
} from '@/components/mothership/cowboy';
import { ARM, reach } from '@/components/mothership/lantern-suit';
import {
  clamp,
  cord,
  crease,
  ease,
  mix,
  noise,
  Piece,
  type Point,
  patch,
  plate,
  put,
  sheet,
  sleeve,
  strap,
  stuffs,
  through,
  type Wear,
} from '@/components/mothership/tailor';
import { amberGlass } from '@/components/space/amber';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

const CHROME = '#a39c92';

const CLOAK: Wear = {
  base: DYE.burgundy,
  worn: '#8a5648',
  deep: '#2a0d10',
  // Woven bands that follow the hem.
  dye: (_, v) => {
    if (v > 0.93) return DYE.dusk;
    if ((v > 0.88 && v < 0.91) || (v > 0.6 && v < 0.625)) return DYE.cream;
    if (v > 0.71 && v < 0.81) return DYE.ochre;
    if (v > 0.685 && v < 0.835) return DYE.cream;
    return DYE.burgundy;
  },
};
/** The cowl and the hood's lining: ochre, with cream lines. */
const COWL: Wear = {
  base: DYE.ochre,
  worn: '#b08a58',
  deep: '#45290e',
  dye: (_, v) => (Math.abs(((v * 11) % 1) - 0.5) < 0.12 ? DYE.cream : DYE.ochre),
};
const HOOD: Wear = {
  base: DYE.burgundy,
  worn: '#8a5648',
  deep: '#2a0d10',
  dye: (_, v) => (v < 0.07 ? DYE.cream : v < 0.2 ? DYE.ochre : v < 0.25 ? DYE.cream : DYE.burgundy),
};
const JACKET: Wear = { base: '#4b3424', worn: '#8f6a48', deep: '#1f140c' };
const WRAPS: Wear = { base: '#55402f', worn: '#9a7a5a', deep: '#241912' };
const RED = '#ff2a1a';

/** Where he holds the lance, from the hips: a little ahead of his right side. */
const GRIP = V(-0.4, 0.27, 0.3);
/** From the wrist to the middle of the fist. */
const WRIST = 0.064;

/** The cloak, by how far down it you are: how wide it hangs, and how high. */
const fall = through([
  [0.105, 0.6],
  [0.2, 0.598],
  [0.3, 0.555],
  [0.372, 0.46],
  [0.398, 0.32],
  [0.405, 0.15],
  [0.41, -0.05],
  [0.42, -0.25],
  [0.44, -0.45],
  [0.47, -0.65],
]);

/** How far down the cloak reaches, `a` round from the front (+ to his left): short on the right. */
function hem(a: number) {
  const left = ease(a, -1.35, 1.5);
  const behind = ease(Math.abs(a), 1.9, 2.7);
  const base = a >= 0 ? mix(0.3, 0.93, left) : mix(0.3, 0.3 + 0.63 * left, 1);
  const reachDown = a < -1.35 ? mix(0.3, 0.98, behind) : mix(base, 0.98, behind);
  return reachDown + 0.02 * noise(a * 2, 2);
}

function cloak(chest: THREE.Group, mats: Mats) {
  const p = new Piece();
  const at = (u: number, v: number) => {
    // Round from behind, so the seam is hidden there.
    const a = (u * 2 - 1) * Math.PI;
    const s = v * hem(a) + ease(v, 0.86, 1) * (0.02 * noise(a * 6, 2) + 0.022 * noise(a * 17, 5));
    const { x: r, y } = fall(s);
    const loose = ease(s, 0.25, 0.8);
    const k = ease(s, 0.1, 0.35);
    // The pull from the pin at the right shoulder: long folds that fan out from it.
    const pull = 0.014 * k * Math.sin((a + 1.0) * 9 + s * 11);
    const w =
      r +
      pull +
      loose * (0.034 * Math.sin(a * 8 + 1.8 * noise(a * 1.4, 3)) + 0.02 * noise(a * 3, s * 5, 2)) +
      0.012 * crease(Math.sin(a) * 2, s * 6, Math.cos(a) * 2);
    const deep = mix(0.8, 0.72, ease(s, 0.1, 0.5));
    return V(Math.sin(a) * w, y, Math.cos(a) * w * deep);
  };
  p.add(
    'weave',
    sheet(
      at,
      [96, 56],
      {
        ...CLOAK,
        edges: [0, 0, 0.05],
        dust: (q) =>
          0.12 + 0.5 * ease(q.y, -0.2, -0.75) * (0.7 + 0.5 * noise(q.x * 22, q.y * 22, q.z * 22)),
      },
      true,
    ),
  );
  // A fringe of knotted yarn along the hem.
  for (let i = 0; i < 84; i++) {
    const u = (i + 0.5) / 84;
    const top = at(u, 0.995);
    const long = 0.04 + 0.025 * Math.abs(noise(i * 1.7, 4));
    const end = top.clone().add(V(0.012 * noise(i * 2.3, 1), -long, 0.012 * noise(i * 2.3, 8)));
    const yarn = new THREE.TubeGeometry(new THREE.LineCurve3(top, end), 1, 0.0045, 3);
    p.add('weave', yarn, i % 3 ? DYE.cream : DYE.ochre);
  }
  // Mended at the shoulder and the side, each patch in another cloth.
  patch(p, at, [0.63, 0.7], [0.24, 0.4], COWL);
  patch(p, at, [0.76, 0.82], [0.4, 0.55], { base: DYE.cream, worn: '#c0ae8c', deep: '#6b5a3c' });
  patch(p, at, [0.06, 0.12], [0.3, 0.44], { base: DYE.dusk, worn: '#7c5a50', deep: '#170e0e' });
  // The pin: two dark discs with a ring, on the right of his chest.
  const pin = at(0.5 - 0.6 / (Math.PI * 2), 0.6).add(V(-0.005, 0, 0.016));
  const disc = (r: number, h: number) => new THREE.CylinderGeometry(r, r * 1.08, h, 24);
  const facing: [number, number, number] = [Math.PI / 2, 0, 0.55];
  p.add('metal', put(disc(0.036, 0.016), [pin.x, pin.y, pin.z], facing), BRONZE);
  p.add('metal', put(disc(0.022, 0.03), [pin.x, pin.y, pin.z], facing), DARK);
  p.add('glow', put(disc(0.009, 0.034), [pin.x, pin.y, pin.z], facing), RED, 1.2);
  // The cowl, wound at the neck.
  for (const [y, r, fat, dip] of [
    [0.655, 0.125, 0.036, 0.03],
    [0.61, 0.155, 0.045, 0.06],
  ])
    p.add(
      'weave',
      sheet(
        (u, v) => {
          const a = v * Math.PI * 2;
          const b = u * Math.PI * 2;
          const front = Math.max(0, Math.cos(a)) ** 2;
          const f =
            fat *
            (1 + 0.35 * noise(b * 1.2 + Math.sin(a) * 1.4, Math.cos(a) * 1.4, y * 40)) *
            (1 - 0.13 * Math.sin(b * 4 + 4 * noise(Math.sin(a) * 1.3, Math.cos(a) * 1.3, y * 9)));
          const w = r + Math.cos(b) * f * 0.85 + front * dip * 0.2;
          return V(Math.sin(a) * w, y + Math.sin(b) * f - front * dip, Math.cos(a) * w * 0.95);
        },
        [12, 66],
        { ...COWL, folds: 1.5 },
        true,
      ),
    );
  p.into(chest, mats, 'cloak');
}

/** The jacket: a plain worn body, a chest rig of straps and small steel, seen on his right side. */
function jacket(chest: THREE.Group, hips: THREE.Group, mats: Mats) {
  const p = new Piece();
  const DEEP = 0.74;
  const body = through([
    [0.186, 0],
    [0.182, 0.1],
    [0.205, 0.22],
    [0.245, 0.36],
    [0.255, 0.46],
    [0.19, 0.55],
    [0.08, 0.6],
  ]);
  const on = (a: number, v: number, off = 0) => {
    const { x: r, y } = body(v);
    const [s, c] = [Math.sin(a), Math.cos(a)];
    const w =
      r + off + 0.012 * crease(s * 1.5, y * 8, c * 1.5) + 0.006 * noise(s * 2, y * 12, c * 2);
    return V(s * w, y, c * w * DEEP);
  };
  p.add(
    'soft',
    sheet((u, v) => on(u * Math.PI * 2, v), [44, 20], JACKET, true),
  );
  // The flap it closes with, right of the middle, and its small clasps.
  const flap = (t: number) => on(-0.22, mix(0.05, 0.78, t), 0.006);
  p.add(
    'soft',
    strap(flap, (t) => flap(t).setY(0), 0.03, 0.007, 16, { ...JACKET, base: '#5f4430' }),
  );
  for (let i = 0; i < 4; i++) {
    const c = on(-0.22, 0.12 + i * 0.15, 0.015);
    p.add(
      'metal',
      put(new THREE.BoxGeometry(0.034, 0.012, 0.008), [c.x, c.y, c.z], [0, -0.22, 0]),
      STEEL,
    );
  }
  p.into(chest, mats, 'jacket');

  const b = new Piece();
  const ring = (t: number, r: number, y: number, slope: number) => {
    const a = t * Math.PI * 2;
    return V(Math.sin(a) * r, y + slope * Math.sin(a), Math.cos(a) * r * 0.78);
  };
  const away = (t: number) => V(Math.sin(t * Math.PI * 2), 0, Math.cos(t * Math.PI * 2) / 0.78);
  b.add(
    'soft',
    strap((t) => ring(t, 0.202, 0.06, 0), away, 0.055, 0.013, 40, BELT),
  );
  b.add(
    'soft',
    strap((t) => ring(t, 0.262, -0.05, -0.06), away, 0.042, 0.012, 40, {
      ...BELT,
      base: '#46291a',
    }),
  );
  const front = (x: number, y: number, off: number) => V(x, y + 0.06, 0.168 + off - x * x * 2);
  b.add(
    'metal',
    plate(
      [
        [-0.05, 0.03],
        [0.05, 0.03],
        [0.05, -0.03],
        [-0.05, -0.03],
      ],
      front,
      { off: 0, thick: 0.01 },
    ),
    STEEL,
  );
  b.add(
    'metal',
    plate(
      [
        [-0.03, 0.017],
        [0.03, 0.017],
        [0.03, -0.017],
        [-0.03, -0.017],
      ],
      front,
      { off: 0.012, thick: 0.004 },
    ),
    DARK,
  );
  // A row of small pouches on the right.
  for (const a of [-0.55, -0.95, -1.4]) {
    const c = ring(a / (Math.PI * 2), 0.284, -0.072, -0.06);
    b.add(
      'soft',
      put(
        new THREE.CapsuleGeometry(0.029, 0.03, 5, 12),
        [c.x, c.y, c.z],
        [0, a, 0],
        [1.1, 1, 0.65],
      ),
      '#573822',
    );
    b.add(
      'metal',
      put(new THREE.SphereGeometry(0.007, 8, 6), [
        c.x + Math.sin(a) * 0.02,
        c.y + 0.005,
        c.z + Math.cos(a) * 0.02,
      ]),
      STEEL,
    );
  }
  b.into(hips, mats, 'belts');
}

/** Tight sleeves bound with cloth, and a bracer of steel plates. */
function sleeves(arms: Dressed['arms'], mats: Mats) {
  ([1, -1] as const).forEach((side, i) => {
    const fold = (a: number, y: number) =>
      0.012 * crease(Math.sin(a) * 1.2 + side * 5, y * 18, Math.cos(a) * 1.2) +
      0.005 * noise(Math.sin(a) * 1.5, y * 9, Math.cos(a) * 1.5);
    const up = new Piece();
    up.add(
      'soft',
      sleeve(
        [
          [0.058, -ARM[0] - 0.04],
          [0.066, -ARM[0] + 0.02],
          [0.069, -0.18],
          [0.078, -0.06],
          [0.072, 0.02],
          [0.01, 0.06],
        ],
        [24, 22],
        JACKET,
        fold,
      ),
    );
    up.into(arms[i].group, mats, 'sleeve');
    const low = new Piece();
    low.add(
      'soft',
      sleeve(
        [
          [0.042, -0.285],
          [0.05, -0.2],
          [0.062, -0.08],
          [0.062, 0.02],
          [0.02, 0.055],
        ],
        [22, 16],
        WRAPS,
        (a, y) => 0.0045 * Math.sin(y * 210 + a) * ease(y, 0.02, -0.03) + fold(a, y) * 0.5,
      ),
    );
    const arm = (x: number, y: number, off: number) => {
      const r = mix(0.05, 0.068, ease(y, -0.27, -0.06)) + off;
      return V(side * Math.cos(x / 0.07) * r, y, Math.sin(x / 0.07) * r);
    };
    low.add(
      'metal',
      plate(
        [
          [-0.085, -0.055],
          [0.085, -0.055],
          [0.1, -0.1],
          [0.07, -0.25],
          [0.02, -0.275],
          [-0.02, -0.275],
          [-0.07, -0.25],
          [-0.1, -0.1],
        ],
        arm,
        { off: 0.009, thick: 0.007, fine: 0.022 },
      ),
      STEEL,
    );
    low.add(
      'metal',
      plate(
        [
          [-0.035, -0.09],
          [0.035, -0.09],
          [0.028, -0.21],
          [-0.028, -0.21],
        ],
        arm,
        { off: 0.02, thick: 0.008, fine: 0.022 },
      ),
      DARK,
    );
    low.add(
      'glow',
      plate(
        [
          [-0.004, -0.11],
          [0.004, -0.11],
          [0.004, -0.19],
          [-0.004, -0.19],
        ],
        arm,
        { off: 0.03, thick: 0.002, bevel: 0.0005 },
      ),
      RED,
      1,
    );
    low.into(arms[i].low, mats, 'bracer');
  });
}

/** The dark globe, his amber lens across it, and the deep hood. */
function hooded(head: THREE.Group, mats: Mats) {
  const R = 0.142;
  const p = new Piece();
  p.add(
    'glass',
    put(new THREE.SphereGeometry(R, 40, 28), [0, 0, 0.012], [0, 0, 0], [0.96, 1.06, 1]),
    '#0d0a09',
  );
  // The steel rim it is set in.
  p.add(
    'metal',
    put(
      new THREE.TorusGeometry(R * 0.95, 0.011, 8, 44),
      [0, -0.012, 0.045],
      [0.12, 0, 0],
      [1, 1.06, 1],
    ),
    DARK,
  );
  // His goggles: one wide lens with rounded ends, a little dip over the nose, in a dark frame.
  const face = (x: number, y: number, off: number) => {
    const r = Math.sqrt(Math.max(0.0001, (R + off) ** 2 - y * y));
    return V(Math.sin(x / R) * r * 0.96, y * 1.06 + 0.014, 0.012 + Math.cos(x / R) * r);
  };
  const shape = Array.from({ length: 44 }, (_, i): Point => {
    const a = (i / 44) * Math.PI * 2;
    const [c, sn] = [Math.cos(a), Math.sin(a)];
    const x = Math.sign(c) * Math.abs(c) ** 0.55 * 0.142;
    const y = Math.sign(sn) * Math.abs(sn) ** 0.7 * 0.037;
    return [x, y + (y < 0 ? 0.016 * Math.exp(-((x / 0.03) ** 2)) : 0)];
  });
  p.add(
    'metal',
    cord(
      shape.map(([x, y]) => face(x, y, 0.004)),
      0.008,
      true,
      8,
      2,
    ),
    CHROME,
  );
  p.into(head, mats, 'globe');

  const lens = new THREE.Mesh(
    plate(shape, face, { off: 0.002, thick: 0.004, bevel: 0.002, fine: 0.02 }),
    amberGlass(0.95),
  );
  lens.userData.lens = true;
  const goggles = new THREE.Group();
  goggles.userData.goggles = true;
  goggles.add(lens);
  head.add(goggles);

  const cloth = new Piece();
  // Round the opening (u, over the top from one side of the chin to the other), then back (v).
  const hood = (u: number, v: number) => {
    // Open under the chin, closed behind.
    const f = (u * 2 - 1) * mix(2.72, Math.PI, ease(v, 0.22, 0.5));
    const o = mix(1.02, 3.13, v);
    const top = Math.max(0, Math.cos(f));
    // Its folds die out where they all meet, at the back of the head.
    const flat = ease(v, 1, 0.7);
    const [s, c] = [Math.sin(o), Math.cos(o)];
    const r =
      0.196 +
      0.05 * top * Math.exp(-((o - 1.15) ** 2) / 0.12) +
      0.045 * top * Math.exp(-((o - 2.1) ** 2) / 0.2) +
      0.012 *
        flat *
        Math.sin(f * 5 + 2.5 * noise(Math.sin(f) * 1.5, Math.cos(f) * 1.5)) *
        ease(v, 0.05, 0.4) +
      0.013 * flat * crease(Math.sin(f) * 1.6, o * 2.2, Math.cos(f) * 1.6) -
      0.012 * ease(v, 0.1, 0);
    const low = Math.max(0, -Math.cos(f));
    return V(
      s * Math.sin(f) * r * (0.94 + 0.1 * low),
      s * Math.cos(f) * r * 1.1 - 0.02 * low,
      c * r * (c > 0 ? 1.12 : 1.05) - 0.03 * low,
    );
  };
  cloth.add('weave', sheet(hood, [56, 36], HOOD));
  patch(cloth, hood, [0.24, 0.34], [0.36, 0.52], COWL);
  // Its lining turns in at the rim, so the hood is thick and dark inside.
  cloth.add(
    'soft',
    sheet(
      (u, v) =>
        hood(u, 0)
          .lerp(V(0, 0, -0.02), v * 0.16)
          .add(V(0, 0, -0.07 * v)),
      [64, 4],
      { base: '#2a170c', worn: '#4a2c18', deep: '#120a05' },
    ),
  );
  cloth.add(
    'soft',
    cord(
      Array.from({ length: 65 }, (_, i) => hood(i / 64, 0)),
      0.0075,
      false,
      6,
      1,
    ),
    '#b77c45',
  );
  cloth.into(head, mats, 'hood');
}

/** The lance: a dark segmented shaft bound in leather, a red spade of light in a steel frame. */
function lance(mats: Mats, floor: number): THREE.Group {
  const g = new THREE.Group();
  const p = new Piece();
  const long = 2.02;
  const turned = (line: Point[]) =>
    new THREE.LatheGeometry(
      line.map(([r, y]) => new THREE.Vector2(r, y)),
      14,
    );
  p.add(
    'metal',
    put(new THREE.CylinderGeometry(0.0155, 0.018, long, 12), [0, floor + long / 2, 0]),
    DARK,
  );
  p.add(
    'metal',
    put(
      turned([
        [0.001, 0],
        [0.012, 0.03],
        [0.026, 0.09],
        [0.024, 0.13],
        [0.017, 0.14],
      ]),
      [0, floor, 0],
    ),
    STEEL,
  );
  for (const y of [0.45, 0.86, 1.55, 1.75])
    p.add(
      'metal',
      put(
        turned([
          [0.018, -0.02],
          [0.025, -0.014],
          [0.025, 0.014],
          [0.018, 0.02],
        ]),
        [0, floor + y, 0],
      ),
      BRONZE,
    );
  // Leather where he holds it.
  const wound: Point[] = [];
  for (let i = 0; i <= 24; i++) wound.push([i % 2 ? 0.0225 : 0.0195, -0.13 + i * 0.011]);
  p.add('soft', put(turned(wound), [0, 0, 0]), '#5a351d');
  const neck = floor + long;
  p.add(
    'metal',
    put(
      turned([
        [0.016, -0.12],
        [0.03, -0.09],
        [0.022, -0.05],
        [0.034, -0.01],
        [0.02, 0.03],
        [0.001, 0.05],
      ]),
      [0, neck, 0],
    ),
    STEEL,
  );
  // The spade, half of it drawn, and the frame round its edge.
  const half: Point[] = [
    [0.012, 0.03],
    [0.05, 0.05],
    [0.088, 0.09],
    [0.094, 0.135],
    [0.075, 0.19],
    [0.04, 0.26],
    [0, 0.35],
  ];
  const spade = [
    ...half,
    ...half
      .slice(0, -1)
      .map(([x, y]): Point => [-x, y])
      .reverse(),
  ];
  const flat = (x: number, y: number, off: number) => V(x, y + neck, off);
  p.add(
    'glow',
    plate(
      spade.map(([x, y]): Point => [x * 0.72, 0.045 + (y - 0.03) * 0.78]),
      flat,
      { off: -0.005, thick: 0.01, bevel: 0.004, fine: 1 },
    ),
    RED,
    2,
  );
  for (const s of [1, -1])
    p.add(
      'metal',
      cord(
        half.map(([x, y]) => V(s * x, y + neck, 0)),
        0.0075,
        false,
        6,
        5,
      ),
      STEEL,
    );
  p.into(g, mats, 'lance');
  const spark = glowSprite('#ff3a20', 0.75, 0.8);
  spark.position.y = neck + 0.16;
  spark.userData.spark = true;
  g.add(spark);
  return g;
}

/** The whole Nomad, his lance standing on the floor in his right hand. */
export function nomad(env: THREE.Texture | null): Dressed {
  const mats = stuffs(env);
  const b = bones();
  jacket(b.chest, b.hips, mats);
  cloak(b.chest, mats);
  const tails = skirts(b.hips, mats, JACKET, 0.62, false);
  sleeves(b.arms, mats);
  ([1, -1] as const).forEach((side, i) => {
    legWear(b.legs[i], side, mats, CLOTH, WRAPS, false);
  });
  gloves(b.arms[0], 1, mats, '#33231a', '#5b4a3c');
  b.head.position.set(0, 0.79, 0.01);
  hooded(b.head, mats);

  const pole = lance(mats, -b.hips.position.y - GRIP.y);
  pole.position.copy(GRIP);
  const hand = buildHand({ plate: mats.metal, dark: mats.soft, glow: mats.glow }, -1, 1.06);
  // One hand is painted here: leather under steel knuckles.
  const [leather, steel] = [new THREE.Color('#33231a'), new THREE.Color(BRONZE)];
  hand.fist.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const c = (o.material === mats.metal ? steel : leather).toArray();
    const n = o.geometry.attributes.position.count;
    const all = Float32Array.from({ length: n * 3 }, (_, i) => c[i % 3]);
    o.geometry.setAttribute('color', new THREE.BufferAttribute(all, 3));
  });
  hand.group.position.copy(GRIP);
  b.hips.add(pole, hand.group);
  const spark = pole.children.find((c) => c.userData.spark) as THREE.Sprite;
  const wrist = GRIP.clone().add(V(0, 0, -WRIST));
  const [out, ahead] = [V(-0.75, -0.6, -0.5), V(0, 0, 1)];
  return {
    ...b,
    fist: hand.group,
    sway(t, w) {
      // Little, so the jacket stays under the cloak.
      follow(tails, b.legs, t, w, 0.3);
      // The lance arm holds the lance straight up, always; the other stays under the cloak.
      reach(b.arms[1], ARM, wrist, out, ahead);
      b.arms[0].group.rotation.set(b.arms[0].group.rotation.x * 0.12, 0, -0.05);
      b.arms[0].low.rotation.x = -0.12;
      const k = 0.75 * (0.75 + 0.25 * Math.sin(t * 31) * Math.sin(t * 17));
      spark.scale.set(clamp(k, 0.3, 1), clamp(k, 0.3, 1), 1);
    },
  };
}
