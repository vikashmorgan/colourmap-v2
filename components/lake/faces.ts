/**
 * Portrait heads for the women of Jack's party (docs/specs/drive-jack-lake.md): open eyes under a calm
 * lid, a drawn brow, and hair laid lock by lock. The robots among them have masks made with the same
 * care. A head stands where the neck ends, as in people.ts.
 */

import * as THREE from 'three';
import {
  body,
  carve,
  egg,
  lock,
  type P3,
  rod,
  type Solid,
  skinOf,
  smooth,
} from '@/components/dali/solids';
import { type Kit, place, STUFF, type Stuff, tube } from './kit';

const SOFT = -1;
const V3 = (p: P3) => new THREE.Vector3(...p);
const both = (at: P3, r: P3, m: number): [Solid, number][] =>
  [1, -1].map((s) => [egg([at[0] * s, at[1], at[2]], r), m]);

/** A calm face: high cheeks, a narrow chin, the eyes set in. */
const FACE: Solid = (() => {
  const full = body([
    [egg([0, 1.672, -0.012], [0.0745, 0.094, 0.0935]), 0],
    [egg([0, 1.6, 0.018], [0.0495, 0.061, 0.0605]), 0.052],
    [egg([0, 1.5465, 0.0545], [0.0135, 0.0125, 0.015]), 0.04],
    ...both([0.033, 1.582, 0.012], [0.012, 0.018, 0.03], 0.04),
    ...both([0.042, 1.619, 0.045], [0.018, 0.015, 0.02], 0.036),
    // The brow, the bridge and the tip of the nose.
    [rod([-0.028, 1.664, 0.0715], [0.028, 1.664, 0.0715], 0.0075), 0.026],
    [rod([0, 1.656, 0.0765], [0, 1.619, 0.0925], 0.0045, 0.0062), 0.0135],
    [egg([0, 1.6155, 0.0935], [0.0068, 0.0056, 0.0066]), 0.006],
    ...both([0.0082, 1.6135, 0.0865], [0.0056, 0.0046, 0.0068], 0.006),
    // Round the mouth.
    [egg([0, 1.584, 0.0665], [0.021, 0.0145, 0.012]), 0.016],
    ...both([0.0745, 1.633, -0.008], [0.006, 0.024, 0.0135], 0.008),
    [rod([0, 1.47, -0.024], [0, 1.6, -0.032], 0.0365, 0.034), 0.016],
  ]);
  const sockets = [1, -1].map((s) => egg([s * 0.0325, 1.6435, 0.087], [0.02, 0.0108, 0.015]));
  return (x, y, z) => carve(full(x, y, z), -sockets[x > 0 ? 0 : 1](x, y, z), 0.012);
})();
/** On the front of a solid, over x, y. */
const front = (f: Solid, x: number, y: number, off = 0): THREE.Vector3 => {
  let z = 0.2;
  for (let n = 0; n < 40; n++) z -= (f(x, y, z) - off) * 0.8;
  return new THREE.Vector3(x, y, z);
};
/** A drawn line: thin at both ends, thick at `most` of its way. */
function stroke(pts: THREE.Vector3[], thick: number, most = 0.4): THREE.BufferGeometry {
  const n = 18;
  const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n, 1, 6);
  const c = new THREE.CatmullRomCurve3(pts);
  const p = g.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const mid = c.getPointAt(t);
    const w = thick * (t < most ? 0.25 + (0.75 * t) / most : 0.12 + (0.88 * (1 - t)) / (1 - most));
    for (let j = 0; j <= 6; j++) {
      const k = i * 7 + j;
      v.fromBufferAttribute(p, k).sub(mid).multiplyScalar(w).add(mid);
      p.setXYZ(k, v.x, v.y, v.z);
    }
  }
  return g;
}

export interface Features {
  skin: string;
  eyes: string;
  brows: string;
  lips: string;
}
const EYE = { at: [0.0322, 1.6415, 0.0632] as P3, r: 0.0166 };

function eye(k: Kit, s: number, f: Features, on: (m: THREE.Matrix4) => THREE.Matrix4) {
  const at = (yaw = 0) => on(place(s * EYE.at[0], EYE.at[1], EYE.at[2], s * 0.13 + yaw));
  const { r } = EYE;
  const wet = { metal: 0, rough: 0.08, wood: SOFT };
  const cap = (size: number, theta: number) =>
    new THREE.SphereGeometry(size, 20, 6, 0, Math.PI * 2, 0, theta).rotateX(Math.PI / 2);
  k.add(new THREE.SphereGeometry(r, 18, 12), { ...wet, colour: '#dccfbd', glow: 0.02 }, at());
  const toward = at(-s * 0.1);
  k.add(cap(r * 1.012, 0.6), { ...wet, colour: '#150d09' }, toward);
  k.add(cap(r * 1.02, 0.545), { ...wet, colour: f.eyes, glow: 0.3 }, toward);
  k.add(cap(r * 1.03, 0.25), { ...wet, colour: '#050302' }, toward);
  k.add(
    new THREE.SphereGeometry(0.0013, 6, 5).translate(0.0025, 0.0035, r * 1.02),
    { ...wet, colour: '#fff3dc', glow: 1 },
    toward,
  );
  // The lids: the upper one a little down, and the line of the lashes along its edge.
  const lid = { colour: f.skin, metal: 0, rough: 0.5, wood: SOFT };
  const over = (theta: number, tilt: number, turn: number, size = 1.09) =>
    new THREE.SphereGeometry(r * size, 22, 8, 0, Math.PI * 2, 0, theta)
      .rotateX(turn)
      .rotateZ(s * tilt);
  k.add(over(1.25, 0.13, 0), lid, at());
  k.add(over(1.13, 0.1, Math.PI, 1.045), lid, at());
  const edge = Array.from({ length: 11 }, (_, i) => {
    const a = (i / 10 - 0.5) * 2.5;
    const [y, q] = [Math.cos(1.29) * r * 1.13, Math.sin(1.29) * r * 1.13];
    return new THREE.Vector3(s * Math.sin(a) * q, y, Math.cos(a) * q).applyAxisAngle(
      new THREE.Vector3(0, 0, 1),
      s * 0.13,
    );
  });
  edge.push(new THREE.Vector3(s * 0.0212, 0.0095, 0.0045));
  k.add(stroke(edge, 0.0019, 0.75), { colour: '#0c0705', metal: 0, rough: 0.6, wood: SOFT }, at());
}

/** The face with everything in it. `cover`: what of it is not drawn because something lies over it. */
export function portrait(
  k: Kit,
  f: Features,
  fine: boolean,
  on: (m?: THREE.Matrix4) => THREE.Matrix4,
) {
  const skin: Stuff = { colour: f.skin, metal: 0, rough: 0.58, wood: SOFT };
  const warm = new THREE.Color(f.lips);
  const base = new THREE.Color(f.skin);
  // A little colour in the cheeks and on the lids.
  const tint = (x: number, y: number, z: number) => {
    const cheek = Math.exp(-(((Math.abs(x) - 0.044) / 0.016) ** 2) - ((y - 1.617) / 0.013) ** 2);
    const lid = Math.exp(-(((Math.abs(x) - 0.034) / 0.018) ** 2) - ((y - 1.655) / 0.008) ** 2);
    return base.clone().lerp(warm, z > 0 ? 0.2 * cheek + 0.3 * lid : 0);
  };
  k.add(
    skinOf(FACE, [-0.12, 1.45, -0.13], [0.12, 1.79, 0.125], fine ? 0.0056 : 0.0125, tint),
    skin,
    on(),
    true,
  );
  for (const s of [1, -1]) {
    eye(k, s, f, on);
    const brow = [
      [0.0135, 1.6655],
      [0.028, 1.6695],
      [0.044, 1.6715],
      [0.0575, 1.6655],
    ].map(([x, y]) => front(FACE, s * x, y, 0.0006));
    k.add(stroke(brow, 0.0021, 0.3), { colour: f.brows, metal: 0, rough: 0.8, wood: SOFT }, on());
  }
  const lips: Stuff = { colour: f.lips, metal: 0, rough: 0.3, wood: SOFT };
  const line = (pts: [number, number][], off: number) =>
    pts.map(([x, y]) => front(FACE, x, y, off));
  const upper = line(
    [
      [-0.0205, 1.5862],
      [-0.012, 1.5875],
      [-0.0045, 1.5895],
      [0, 1.588],
      [0.0045, 1.5895],
      [0.012, 1.5875],
      [0.0205, 1.5862],
    ],
    -0.0008,
  );
  const lower = line(
    [
      [-0.019, 1.5845],
      [-0.009, 1.5795],
      [0, 1.5783],
      [0.009, 1.5795],
      [0.019, 1.5845],
    ],
    -0.0008,
  );
  k.add(stroke(upper, 0.0044, 0.5), lips, on());
  k.add(stroke(lower, 0.0056, 0.5), lips, on());
  const part = line(
    [
      [-0.0215, 1.5868],
      [-0.008, 1.5838],
      [0.008, 1.5838],
      [0.0215, 1.5868],
    ],
    0.0024,
  );
  k.add(stroke(part, 0.0009, 0.5), { ...lips, colour: '#2a0c08' }, on());
}

/* ── Hair ─────────────────────────────────────────────────── */

export type Style = 'waves' | 'buns' | 'bob' | 'tail' | 'crown';
const CORE = new THREE.Vector3(0, 1.67, -0.02);
/** The skull under the hair, from the hairline back. */
const SCALP: Solid = (x, y, z) =>
  Math.max(
    egg([0, 1.68, -0.02], [0.0805, 0.094, 0.0985])(x, y, z),
    0.8 * (z - 0.036 - (y - 1.7) * 0.62 + Math.abs(x) * 0.3),
    1.605 - y,
  );
/** Out along the skull at an angle round up: a from the front, up from the level of the brow. */
const on = (a: number, up: number, off = 0): P3 => {
  const [c, s] = [Math.cos(up), Math.sin(up)];
  return [
    Math.sin(a) * c * (0.0815 + off),
    1.682 + s * (0.094 + off),
    -0.02 + Math.cos(a) * c * (0.099 + off),
  ];
};
const lot = (i: number, k = 0) => {
  const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

/** A lock, flat on the head, in few pieces but round in its bends. */
function strand(l: P3[], wide: number, thick: number, tip: number, fine: boolean) {
  const smoothed = new THREE.CatmullRomCurve3(l.map(V3), false, 'centripetal');
  const n = fine ? 17 : 6;
  const m = 5;
  const pos: number[] = [];
  const index: number[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const p = smoothed.getPointAt(t);
    const d = smoothed.getTangentAt(t);
    const out = p.clone().sub(CORE).normalize();
    const side = new THREE.Vector3().crossVectors(d, out).normalize();
    out.crossVectors(side, d).normalize();
    const end = t > 0.62 ? tip + (1 - tip) * Math.cos(((t - 0.62) / 0.38) * Math.PI * 0.5) : 1;
    const w = Math.min(1, 0.16 + t * 4.5) * end;
    for (let j = 0; j < m; j++) {
      const a = (j / m) * Math.PI * 2 + 0.3;
      const q = p
        .clone()
        .addScaledVector(side, Math.cos(a) * wide * w)
        .addScaledVector(out, Math.sin(a) * thick * w);
      pos.push(q.x, q.y, q.z);
      if (i === n) continue;
      const [u, v] = [i * m + j, i * m + ((j + 1) % m)];
      index.push(u, v, u + m, v, v + m, u + m);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** Every style as its locks: the points of each, how wide, how thick, and how fine it ends. */
function locksOf(style: Style): { line: P3[]; wide: number; thick: number; tip?: number }[] {
  const out: { line: P3[]; wide: number; thick: number; tip?: number }[] = [];
  if (style === 'waves' || style === 'bob') {
    const long = style === 'waves';
    // From a parting on one side, down both sides and the back.
    for (let i = 0; i < 74; i++) {
      const u = i / 73;
      const s = i % 2 ? 1 : -1;
      const back = 0.62 + 2.5 * u;
      const a = s * Math.min(back, 3.12);
      const part = 0.022;
      const root: P3 = [part, 1.777 - 0.004 * u, 0.034 - 0.11 * u];
      const over = on(a * 0.72, 0.86 - 0.12 * u, 0.007 + 0.004 * lot(i));
      const side = on(a, 0.12, 0.008 + 0.006 * lot(i, 1));
      const sweep = s > 0 ? 1 : 0.92;
      const end = long ? 1.33 + 0.07 * lot(i, 2) + 0.04 * u : 1.556 + 0.012 * lot(i, 2) + 0.012 * u;
      const w = 0.011 * Math.sin(i * 1.7);
      const line: P3[] = [root, over, side];
      if (long)
        line.push(
          [side[0] * 1.12 * sweep, 1.6, side[2] * 1.02 + w],
          [side[0] * 1.36 * sweep + w, 1.515, side[2] * 1.1 - 0.012],
          [side[0] * 1.08 * sweep - w, 1.425, side[2] * 1.0 - 0.006 + w],
          [side[0] * 1.24 * sweep, end, side[2] * 0.98 - 0.012],
        );
      else
        line.push(
          [side[0] * 1.13, 1.625, side[2] * 1.06 + 0.004],
          [side[0] * 1.04, end, side[2] * 1.0 + 0.008],
        );
      out.push({ line, wide: 0.0115, thick: 0.0056, tip: long ? 0.08 : 0.4 });
    }
    // The front: swept over the brow, or cut straight across it.
    for (let i = 0; i < (long ? 14 : 13); i++) {
      const u = long ? Math.floor(i / 2) / 6 : i / 12;
      const s = i % 2 ? 1 : -1;
      if (long)
        out.push({
          line: [
            [0.022, 1.777, 0.03],
            on(s * (0.34 + 0.3 * u), 0.5 - 0.14 * u, 0.01),
            on(s * (0.88 + 0.25 * u), 0.08 - 0.1 * u, 0.012),
            [s * 0.092, 1.6, 0.012 - 0.02 * u],
            [s * (0.102 + 0.012 * lot(i)), 1.51, 0.022 - 0.03 * u],
            [s * 0.086, 1.4 + 0.05 * lot(i, 3), 0.05 - 0.03 * u],
          ],
          wide: 0.011,
          thick: 0.0052,
        });
      else
        out.push({
          line: [
            [0.012 + 0.012 * (u - 0.5), 1.779, 0.028],
            on((u - 0.5) * 1.5, 0.78, 0.007),
            on((u - 0.5) * 1.9, 0.28, 0.007),
            on((u - 0.5) * 2.0, -0.1 + 0.05 * lot(i), 0.004),
          ],
          wide: 0.0105,
          thick: 0.0044,
          tip: 0.45,
        });
    }
    return out;
  }
  // The rest is drawn up from the hairline to where it is tied.
  const ties: P3[] =
    style === 'buns'
      ? [
          [0.058, 1.768, -0.048],
          [-0.058, 1.768, -0.048],
        ]
      : style === 'tail'
        ? [[0, 1.782, -0.082]]
        : [[0, 1.778, -0.05]];
  for (let i = 0; i < 52; i++) {
    const a = ((i + 0.5) / 52) * Math.PI * 2 - Math.PI;
    const low = 0.56 - 0.56 * smooth(0.3, 1.1, Math.abs(a)) - 0.55 * smooth(1.45, 2, Math.abs(a));
    const tie = ties.length > 1 ? ties[a > 0 ? 0 : 1] : ties[0];
    const root = on(a, low - 0.07 * lot(i), 0.0005);
    const way = on(a * 0.97, low + 0.42, 0.007);
    const near = V3(way).lerp(V3(tie), 0.55);
    const lift = near.clone().sub(CORE).setLength(0.103).add(CORE);
    out.push({
      line: [root, way, lift.toArray() as P3, tie],
      wide: 0.011,
      thick: 0.0052,
      tip: 0.6,
    });
  }
  if (style === 'buns')
    for (const t of ties)
      for (let i = 0; i < 9; i++) {
        const c = V3(t).add(new THREE.Vector3(Math.sign(t[0]) * 0.02, 0.024, -0.004));
        const tilt = (i / 9) * Math.PI;
        const line = Array.from({ length: 9 }, (_, j): P3 => {
          const q = (j / 8) * Math.PI * 1.9 + i;
          const p = new THREE.Vector3(Math.cos(q) * 0.031, 0, Math.sin(q) * 0.031);
          p.applyAxisAngle(new THREE.Vector3(1, 0, 0), tilt).add(c);
          return p.toArray() as P3;
        });
        out.push({ line, wide: 0.0125, thick: 0.0065, tip: 0.5 });
      }
  if (style === 'tail')
    for (let i = 0; i < 22; i++) {
      const [a, r] = [i * 2.4, 0.008 + 0.02 * Math.sqrt(i / 22)];
      const [dx, dz] = [Math.cos(a) * r, Math.sin(a) * r];
      const w = 0.012 * Math.sin(i);
      out.push({
        line: [
          [dx * 0.4, 1.782, -0.085],
          [dx, 1.822 + dz * 0.5, -0.128 + dz],
          [dx * 1.5, 1.75, -0.182 + dz],
          [dx * 1.7 + w, 1.6, -0.178 + dz * 1.3],
          [dx * 1.2 - w, 1.45 + 0.04 * lot(i), -0.15 + dz],
          [dx * 0.8 + w, 1.35 + 0.06 * lot(i, 1), -0.155 + dz * 0.6],
        ],
        wide: 0.012,
        thick: 0.0065,
      });
    }
  if (style === 'crown')
    // A plait round the head.
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2;
      const next = a + 0.42;
      const lean = i % 2 ? 0.014 : -0.014;
      out.push({
        line: [
          on(a, 0.72 - lean * 6, 0.006),
          on((a + next) / 2, 0.74, 0.024),
          on(next, 0.72 + lean * 6, 0.006),
        ],
        wide: 0.0125,
        thick: 0.0085,
        tip: 0.4,
      });
    }
  return out;
}

export function hairOn(
  k: Kit,
  style: Style,
  colour: string,
  fine: boolean,
  at: (m?: THREE.Matrix4) => THREE.Matrix4,
) {
  const dark = new THREE.Color(colour).multiplyScalar(style === 'waves' ? 0.85 : 0.55);
  const scalp = skinOf(SCALP, [-0.12, 1.55, -0.16], [0.12, 1.82, 0.12], fine ? 0.0095 : 0.021);
  const hair = { metal: 0.1, rough: 0.4, wood: SOFT };
  k.add(scalp, { ...hair, colour: `#${dark.getHexString()}` }, at());
  locksOf(style).forEach((l, i) => {
    if (!fine && i % 2 && style !== 'bob') l.wide *= 1.2;
    const c = new THREE.Color(colour).multiplyScalar(0.78 + 0.5 * lot(i, 7));
    k.add(
      strand(l.line, l.wide, l.thick, l.tip ?? 0.12, fine),
      { ...hair, colour: `#${c.getHexString()}` },
      at(),
    );
  });
}

/* ── Masks ────────────────────────────────────────────────── */

export type Mask = 'porcelain' | 'glass';
const BLACK: Stuff = { colour: '#0b0a0a', metal: 0.1, rough: 0.09, wood: SOFT };

/** A robot's own face: porcelain with a dark brow of glass, or all black glass under a gold crest. */
export function mask(
  k: Kit,
  kind: Mask,
  colours: { shell: string; accent: string; metal: Stuff },
  fine: boolean,
  at: (m?: THREE.Matrix4) => THREE.Matrix4,
) {
  const h = fine ? 0.0062 : 0.0145;
  const lo: P3 = [-0.13, 1.48, -0.16];
  const hi: P3 = [0.13, 1.83, 0.14];
  const shell: Stuff = { colour: colours.shell, metal: 0, rough: 0.2, wood: SOFT };
  const accent: Stuff = { colour: colours.accent, metal: 0, rough: 0.35, wood: SOFT };
  const skull = egg([0, 1.677, -0.02], [0.081, 0.1, 0.103]);
  const jaw = body([
    [egg([0, 1.665, -0.008], [0.073, 0.09, 0.092]), 0],
    [egg([0, 1.598, 0.024], [0.046, 0.058, 0.057]), 0.05],
    [egg([0, 1.55, 0.054], [0.014, 0.013, 0.015]), 0.03],
    ...both([0.042, 1.617, 0.048], [0.018, 0.013, 0.02], 0.03),
  ]);
  // The neck: a dark column of rings with two fine rods.
  for (let i = 0; i < 6; i++)
    k.add(
      new THREE.TorusGeometry(0.034 - i * 0.0008, 0.0062, 8, 22).rotateX(Math.PI / 2 + 0.06),
      i % 2 ? BLACK : colours.metal,
      at(place(0, 1.478 + i * 0.0125, -0.018)),
    );
  for (const s of [1, -1]) {
    k.add(tube(0.0045, 0.0045, 0.09, 8), colours.metal, at(place(s * 0.036, 1.51, 0.004)));
    // Ears: a disc, a ring, a short fin that sweeps back.
    const ear = (y: number, r: number, thick: number, out: number) =>
      tube(r, r * 0.94, thick, 24)
        .rotateZ(-Math.PI / 2)
        .translate(s * out, y, -0.016);
    k.add(ear(1.643, 0.03, 0.016, 0.0785), shell, at());
    k.add(ear(1.643, 0.0225, 0.02, 0.0805), kind === 'glass' ? colours.metal : accent, at());
    k.add(ear(1.643, 0.012, 0.024, 0.0815), BLACK, at());
  }
  if (kind === 'porcelain') {
    const visor = (x: number, y: number, z: number) =>
      Math.max(
        Math.abs(y - 1.6455 - 0.09 * Math.max(0, Math.abs(x) - 0.02)) -
          0.0175 +
          0.09 * Math.max(0, Math.abs(x) - 0.03),
        -z,
      );
    const face = body([
      [jaw, 0],
      [rod([0, 1.63, 0.083], [0, 1.616, 0.0905], 0.0035, 0.005), 0.012],
      [egg([0, 1.584, 0.0675], [0.019, 0.012, 0.01]), 0.014],
    ]);
    const cut: Solid = (x, y, z) => Math.max(face(x, y, z), -visor(x, y, z), 1.535 - y, -z - 0.03);
    k.add(skinOf(cut, lo, hi, h), shell, at());
    k.add(
      skinOf((x, y, z) => Math.max(face(x, y, z) + 0.004, -z - 0.02), lo, hi, h * 1.3),
      BLACK,
      at(),
    );
    // Two eyes of light under the glass, and closed lips drawn in the porcelain.
    for (const s of [1, -1]) {
      const line = [0.018, 0.031, 0.046].map((x, i) =>
        front(face, s * x, 1.645 + [0, 0.0022, 0.0045][i], -0.0015),
      );
      k.add(
        stroke(line, 0.0028, 0.5),
        { colour: '#ffb25a', metal: 0, rough: 1, glow: 1.7, wood: SOFT },
        at(),
      );
    }
    const lips = [-0.019, -0.006, 0, 0.006, 0.019].map((x) =>
      front(face, x, 1.584 + (Math.abs(x) === 0.006 ? 0.0012 : 0), 0.0002),
    );
    k.add(stroke(lips, 0.0026, 0.5), accent, at());
  } else {
    const all = body([
      [jaw, 0],
      [skull, 0.03],
    ]);
    k.add(
      skinOf((x, y, z) => Math.max(all(x, y, z), 1.535 - y), lo, hi, h),
      BLACK,
      at(),
    );
    // One line of light where the eyes would be.
    const line = Array.from({ length: 9 }, (_, i) => {
      const x = (i / 8 - 0.5) * 0.094;
      return front(all, x, 1.645 + Math.abs(x) * 0.1, 0.0004);
    });
    k.add(
      stroke(line, 0.0021, 0.5),
      { colour: '#ffb25a', metal: 0, rough: 1, glow: 1.7, wood: SOFT },
      at(),
    );
    // Gold from the chin along the jaw to the ears.
    for (const s of [1, -1]) {
      const jawline = Array.from({ length: 9 }, (_, i) => {
        const u = i / 8;
        return front(all, s * (0.002 + 0.062 * u ** 0.8), 1.545 + 0.075 * u ** 1.8, 0.0012);
      });
      k.add(stroke(jawline, 0.0034, 0.5), colours.metal, at());
    }
  }
  // The crown: long plates laid back over the skull, like hair that was combed once.
  const plates = kind === 'glass' ? 9 : 7;
  for (let i = 0; i < plates; i++) {
    const u = i / (plates - 1) - 0.5;
    const line: P3[] = [
      on(u * 1.7, 0.42 - 0.35 * Math.abs(u), 0.004),
      on(u * 2.0, 0.98 - 0.5 * Math.abs(u), 0.011),
      [u * 0.13, 1.79 - 0.1 * Math.abs(u), -0.062],
      [u * 0.13, 1.745 - 0.1 * Math.abs(u), -0.135],
      [u * 0.07, 1.665 - 0.07 * Math.abs(u), kind === 'glass' ? -0.18 : -0.15],
    ];
    const stuff =
      kind === 'glass' ? colours.metal : i % 2 ? shell : { ...shell, colour: '#b9b0a0' };
    k.add(lock(line, 0.0145, 0.0065, CORE, { tip: 0.18, fine }), stuff, at());
  }
  if (kind === 'porcelain')
    k.add(
      skinOf(
        (x, y, z) => Math.max(skull(x, y, z), z - 0.03 - (y - 1.7) * 0.5, 1.6 - y),
        lo,
        hi,
        h * 1.6,
      ),
      BLACK,
      at(),
    );
  k.add(new THREE.SphereGeometry(0.004, 8, 6), STUFF.gold, at(place(0, 1.722, 0.074)));
}
