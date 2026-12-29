/**
 * The fortune teller's head (docs/specs/drive-towns.md, "The fortune teller"): a woman who has
 * seen a good deal and is amused by most of it. A scarf round her hair, and eyes that stay on the
 * glass until you sit down. The middle of her head is at 0, 0, 0; she faces +z.
 */

import * as THREE from 'three';
import {
  ball,
  body,
  carve,
  egg,
  melt,
  type P3,
  rod,
  type Solid,
  skinOf,
  smooth,
  uneven,
  V,
} from '@/components/dali/solids';
import { C, mesh } from '@/components/pirates/paint';
import { asCloth, DYE } from './cloth';
import type { Stuff } from './stuff';

/** Her head beside her body: a little over life. */
export const HEAD_BIG = 1.06;
export const EYE = { x: 0.0318, y: 0.001, z: 0.0632, r: 0.0138 } as const;
/** Her skin, and its reds and shades; her hands and neck have them too. */
export const SKIN = { base: '#8a5638', rose: '#8c4130', shade: '#4c2a1c' } as const;

/** The rim of the scarf: over 0 is under it. It runs from high on the brow to low on the nape. */
const rim = (x: number, y: number, z: number) => (y - 0.0165 - 0.6 * z + 0.05 * x) * 0.857;

const mass = body([
  [egg([0, 0.03, -0.012], [0.071, 0.086, 0.092]), 0],
  [egg([0, -0.034, 0.022], [0.047, 0.066, 0.061]), 0.036],
  // Cheekbones, high and wide; the jaw narrow.
  [egg([0.042, -0.0155, 0.0475], [0.0175, 0.0135, 0.0165]), 0.034],
  [egg([0.034, -0.04, 0.045], [0.02, 0.022, 0.02]), 0.03],
  [rod([0.0425, -0.047, 0.008], [0.009, -0.0865, 0.06], 0.0105, 0.0105), 0.03],
  [egg([0, -0.09, 0.0675], [0.0105, 0.0105, 0.012]), 0.024],
  [rod([0.018, 0.024, 0.0755], [0.05, 0.0265, 0.052], 0.004, 0.004), 0.032],
  // A strong nose, a little hooked.
  [rod([0, 0.0135, 0.0835], [0, -0.012, 0.0965], 0.0046, 0.0048), 0.021],
  [rod([0, -0.012, 0.0965], [0, -0.033, 0.1025], 0.0042, 0.0052), 0.013],
  [egg([0.0092, -0.0352, 0.0925], [0.0052, 0.0052, 0.0078]), 0.009],
  [egg([0, -0.066, 0.0705], [0.026, 0.019, 0.0205]), 0.018],
]);
/** A lip: round her teeth in short steps, so that no crease runs down its middle. */
const lip = (y: number, up: number, z: number, r: number) => {
  const at = (x: number): P3 => [x, y + up * x * x, z - 15 * x * x];
  const xs = [0, 0.005, 0.01, 0.0145, 0.0185, 0.0222];
  const thick = (x: number) => r - (r - 0.002) * (x / 0.0222) ** 2;
  return body(
    xs
      .slice(1)
      .map((x, i) => [rod(at(xs[i]), at(x), thick(xs[i]), thick(x)), i ? 0.002 : 0] as const),
  );
};
const upper = lip(-0.0613, -1.5, 0.0898, 0.0049);
const lower = lip(-0.0708, 11, 0.0884, 0.0062);
/** Where her lips meet, its corners a little up; and under 0 on the lips themselves. */
const parting = (x: number) => -0.0656 + 5 * x * x;
const lips = (x: number, y: number) => {
  const k = Math.max(0, 1 - (x / 0.0228) ** 2);
  const bow = 0.0062 * k ** 0.8 - 0.0012 * smooth(0.005, 0, x);
  return Math.max(y - parting(x) - bow, parting(x) - y - 0.0078 * k ** 0.6, x - 0.0228);
};
/** Under 0 in the opening between her lids. */
const open = (x: number, y: number) => {
  const u = (x - EYE.x) / 0.0152;
  const v = y - EYE.y - 0.1 * (x - EYE.x);
  const k = Math.max(0, 1 - u * u);
  return Math.max(v - 0.0062 * k ** 0.62, -v - 0.0046 * k ** 0.8, (Math.abs(u) - 1) * 0.01);
};
const face: Solid = (x0, y, z) => {
  const x = Math.abs(x0);
  let d = mass(x, y, z);
  // The hollows of the eyes, under the cheekbones, and beside the mouth.
  d = carve(d, -egg([EYE.x, EYE.y + 0.002, 0.0955], [0.0195, 0.0135, 0.0165])(x, y, z), 0.018);
  d = carve(d, -egg([0.067, -0.05, 0.05], [0.004, 0.02, 0.02])(x, y, z), 0.03);
  d = carve(d, -rod([0.0165, -0.041, 0.095], [0.0285, -0.06, 0.083], 0.0009)(x, y, z), 0.008);
  d = melt(d, Math.hypot(x - EYE.x, y - EYE.y, z - EYE.z) - (EYE.r + 0.0019), 0.007);
  if (z > 0.058) d = Math.max(d, -Math.max(open(x, y), 0.066 - z));
  d = melt(melt(d, upper(x, y, z), 0.005), lower(x, y, z), 0.005);
  d = carve(d, -egg([0.0064, -0.0436, 0.0985], [0.0034, 0.0034, 0.0056])(x, y, z), 0.002);
  d = carve(d, -egg([0, -0.0505, 0.0965], [0.0022, 0.0055, 0.0026])(x, y, z), 0.006);
  const ear = carve(
    egg([0.072, -0.008, -0.008], [0.0075, 0.026, 0.016])(x, y, z),
    -egg([0.08, -0.004, -0.003], [0.0065, 0.016, 0.0095])(x, y, z),
    0.005,
  );
  return melt(d, ear, 0.006);
};

/** Her brows: a long arch, a little grey in them. */
const brow = (x: number, y: number, z: number) =>
  z < 0.04
    ? 0
    : smooth(
        1,
        0.35,
        Math.hypot(
          Math.max(0, Math.abs(x - 0.0335) - 0.0135) / 0.006,
          (y - 0.0238 - 0.16 * (x - 0.02) + 15 * Math.max(0, x - 0.032) ** 2) /
            (0.0027 - 0.05 * Math.max(0, x - 0.03)),
        ),
      );

/** The scarf: wound close, folds running from the brow to the knot. */
const scarf: Solid = (x, y, z) => {
  const under = melt(
    egg([0, 0.032, -0.018], [0.0775, 0.0925, 0.0985])(x, y, z),
    // Her hair is gathered up behind, under it.
    egg([0, 0.03, -0.088], [0.066, 0.062, 0.056])(x, y, z),
    0.05,
  );
  const far = rim(x, y, z);
  const run = Math.atan2(y - 0.02, x + 0.05) * 9 + z * 26;
  const fold = 0.0034 * Math.sin(run) + 0.0018 * Math.sin(run * 2.3 + 1);
  const roll = 0.0045 * Math.exp(-(((far - 0.009) / 0.0085) ** 2));
  const wound = 0.0028 * Math.exp(-(((far - 0.031) / 0.008) ** 2));
  return Math.max(under - fold - roll - wound, -far);
};

/** The knot low on her right, behind the ear. */
export const KNOT: P3 = [-0.062, -0.046, -0.066];

export interface HeadView {
  group: THREE.Group;
  /** Where the eyes look (rad), and how open they are, 0 to 1. */
  eyes(side: number, up: number, wide: number): void;
}

export function tellerHead(p: Stuff): HeadView {
  const g = new THREE.Group();
  g.name = 'head';
  const [base, rose, shade, lip, dark, grey] = [
    SKIN.base,
    SKIN.rose,
    SKIN.shade,
    '#6a2826',
    '#170d0a',
    '#5d5048',
  ].map(C);
  const tone = (x0: number, y: number, z: number) => {
    const x = Math.abs(x0);
    const c = base.clone().multiplyScalar(0.94 + 0.1 * uneven(Math.floor(x0 * 600), y * 600));
    c.lerp(rose, 0.42 * smooth(0.034, 0.006, Math.hypot(x - 0.043, y + 0.022, z - 0.062)));
    if (z > 0.085) c.lerp(rose, 0.35 * smooth(0.02, 0.004, Math.hypot(x, y + 0.034)));
    // Kohl round the eyes, smoked out over the lid.
    if (z > 0.045) {
      const off = Math.hypot((x - EYE.x) / 1.3, y - EYE.y - 0.003);
      c.lerp(shade, 0.62 * smooth(0.021, 0.009, off));
      c.lerp(dark, 0.94 * smooth(0.0022, 0.0004, open(x, y)));
      const wing = Math.hypot(
        Math.max(0, Math.abs(x - 0.0495) - 0.0035),
        (y - EYE.y - 0.0035 - 0.45 * (x - 0.047)) * 1.4,
      );
      c.lerp(dark, 0.8 * smooth(0.0016, 0.0004, wing));
    }
    if (z > 0.066) {
      c.lerp(lip, 0.85 * smooth(0.0007, -0.0007, lips(x, y)));
      if (x < 0.0225) c.lerp(dark, 0.6 * smooth(0.001, 0.0002, Math.abs(y - parting(x))));
    }
    // Lines by the mouth and at the corner of the eye: she laughs.
    const lines = Math.abs(Math.sin((y - EYE.y) * 520 + (x - 0.05) * 160));
    if (x > 0.05 && x < 0.062 && Math.abs(y - EYE.y) < 0.011)
      c.lerp(shade, 0.4 * smooth(0.25, 0.02, lines) * smooth(0.062, 0.055, x));
    c.lerp(dark.clone().lerp(grey, 0.18), 0.86 * brow(x, y, z));
    return c;
  };
  mesh(
    skinOf(face, [-0.086, -0.115, -0.112], [0.086, 0.122, 0.117], p.cell(0.0021, 1.7), tone),
    p.skin,
    g,
  );

  const eyes = [-1, 1].map((s) => {
    const o = new THREE.Group();
    o.position.set(s * EYE.x, EYE.y, EYE.z);
    const e = new THREE.SphereGeometry(EYE.r, p.fine ? 40 : 24, p.fine ? 30 : 18);
    const at = e.attributes.position;
    const col: number[] = [];
    for (let i = 0; i < at.count; i++) {
      const a = Math.hypot(at.getX(i), at.getY(i)) / EYE.r;
      const c =
        at.getZ(i) < 0 || a > 0.53
          ? C('#b8a690').lerp(C('#7a4a3a'), 0.6 * smooth(0.6, 1, a))
          : a < 0.21
            ? C('#040303')
            : a > 0.45
              ? C('#1c0f08')
              : C('#3a2410').lerp(C('#9a6a2a'), smooth(0.44, 0.22, a));
      col.push(c.r, c.g, c.b);
    }
    e.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    const globe = mesh(e, p.eye, o);
    // The upper lid: a piece of shell that turns down over the eye, its rim dark with kohl and lashes.
    const lid = new THREE.Group();
    const shell = new THREE.SphereGeometry(
      EYE.r + 0.0008,
      p.fine ? 28 : 16,
      p.fine ? 14 : 8,
      0,
      Math.PI,
      0,
      Math.PI / 2,
    );
    const lc: number[] = [];
    const lp = shell.attributes.position;
    for (let i = 0; i < lp.count; i++) {
      const c = base.clone().lerp(shade, 0.55);
      c.lerp(dark, 0.95 * smooth(0.0022, 0.0007, lp.getY(i)));
      lc.push(c.r, c.g, c.b);
    }
    shell.setAttribute('color', new THREE.Float32BufferAttribute(lc, 3));
    mesh(shell, p.skin, lid);
    const lash: number[] = [];
    const n = p.fine ? 30 : 16;
    for (let i = 0; i < n; i++) {
      const a = 0.45 + ((Math.PI - 0.9) * i) / (n - 1);
      const r = EYE.r + 0.001;
      const outer = s > 0 ? 1 - i / (n - 1) : i / (n - 1);
      const long = 0.0032 + 0.0036 * outer;
      const [x, z] = [Math.cos(a), Math.sin(a)];
      const lean = 0.12 * (outer - 0.3) * s;
      lash.push(
        (x - 0.022) * r,
        0,
        z * r,
        (x + 0.022) * r,
        0,
        z * r,
        x * (r + long) + lean * long * 3,
        long * 0.42,
        z * (r + long),
      );
    }
    const lg = new THREE.BufferGeometry();
    lg.setAttribute('position', new THREE.Float32BufferAttribute(lash, 3));
    lg.computeVertexNormals();
    mesh(lg, p.lash, lid);
    o.add(lid);
    g.add(o);
    return { globe, lid };
  });

  const box: [P3, P3] = [
    [-0.1, -0.09, -0.165],
    [0.1, 0.15, 0.1],
  ];
  const cloth = (geo: THREE.BufferGeometry) =>
    asCloth(geo, 'scarf', DYE.wine, (q) => [
      Math.atan2(q.x, q.z + 0.018) / (Math.PI * 2) + 0.5,
      rim(q.x, q.y, q.z),
    ]);
  const knot = body([
    [ball(KNOT, 0.0165), 0],
    [egg([KNOT[0] - 0.008, KNOT[1] - 0.008, KNOT[2] + 0.004], [0.012, 0.016, 0.02]), 0.006],
  ]);
  mesh(
    cloth(skinOf((x, y, z) => melt(scarf(x, y, z), knot(x, y, z), 0.008), ...box, p.cell(0.0036))),
    p.cloth,
    g,
  );
  // Its two ends hang from the knot, before her shoulder and behind it.
  for (const k of [0, 1]) {
    const [nu, nv] = [8, 24];
    const pos: number[] = [];
    const on: [number, number][] = [];
    const idx: number[] = [];
    const long = k ? 0.27 : 0.34;
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        const [u, v] = [i / nu - 0.5, j / nv];
        const wide = 0.016 + 0.05 * smooth(0, 0.6, v);
        const wave = 0.007 * Math.sin(u * 9 + v * 7 + k) * smooth(0, 0.3, v);
        pos.push(
          KNOT[0] - 0.02 - 0.022 * Math.sin(Math.min(1, v * 2.4) * 1.57) + wave,
          KNOT[1] - 0.006 - long * v - 0.03 * u * smooth(0.7, 1, v),
          KNOT[2] + (k ? -0.03 : 0.03) * smooth(0, 0.5, v) + u * wide + (k ? 0 : 0.05 * v * v),
        );
        on.push([(u * wide) / 0.4 + 0.5, 0.03 + long * (1 - v)]);
        if (i === nu || j === nv) continue;
        const q = j * (nu + 1) + i;
        idx.push(q, q + nu + 1, q + 1, q + 1, q + nu + 1, q + nu + 2);
      }
    const end = new THREE.BufferGeometry();
    end.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    end.setIndex(idx);
    end.computeVertexNormals();
    mesh(
      asCloth(end, 'scarf', DYE.wine, (_, i) => on[i]),
      p.cloth,
      g,
    );
  }
  return {
    group: g,
    eyes(side, up, wide) {
      for (const { globe, lid } of eyes) {
        globe.rotation.set(-up, side, 0);
        // The lid follows the eye down.
        lid.rotation.x = 0.36 - 0.62 * wide;
      }
    },
  };
}

/** Where a lock of her hair leaves the scarf: `a` round her head from straight ahead. */
export function hairline(a: number): THREE.Vector3 {
  // Down the outside of her head to the scarf's rim.
  let [lo, hi] = [-0.09, 0.09];
  const [x, z] = [Math.sin(a), Math.cos(a)];
  for (let i = 0; i < 20; i++) {
    const y = (lo + hi) / 2;
    const w = Math.sqrt(Math.max(0, 1 - ((y - 0.032) / 0.0925) ** 2));
    if (rim(x * 0.078 * w, y, z * 0.098 * w - 0.018) > 0.004) hi = y;
    else lo = y;
  }
  const w = Math.sqrt(Math.max(0, 1 - ((lo - 0.032) / 0.0925) ** 2));
  return V(x * 0.0765 * w, lo, z * 0.096 * w - 0.018);
}
