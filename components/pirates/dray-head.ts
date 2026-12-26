/**
 * Dray's head (docs/specs/drive-pirates.md), the one human among the pirates: a weathered man, short
 * beard, narrowed eyes. His long hair is in `mane.ts`. The middle of it is at 0, 0, 0; it faces +z.
 */

import * as THREE from 'three';
import { furMaterial, furOn } from '@/components/dali/fur';
import {
  body,
  carve,
  egg,
  melt,
  rod,
  type Solid,
  skinOf,
  smooth,
  uneven,
  V,
} from '@/components/dali/solids';
import { C, mesh, type Paint } from './paint';

/** Dray: a weathered man, short beard, narrowed eyes. */
export function drayHead(p: Paint) {
  const g = new THREE.Group();
  const EX = 0.0315,
    EY = 0.001,
    EZ = 0.0655;
  const mass = body([
    [egg([0, 0.032, -0.012], [0.075, 0.087, 0.095]), 0],
    [egg([0, -0.04, 0.022], [0.056, 0.076, 0.066]), 0.035],
    [egg([0.044, -0.021, 0.05], [0.018, 0.016, 0.018]), 0.036],
    [rod([0.054, -0.06, 0.008], [0.02, -0.1, 0.064], 0.014, 0.0135), 0.024],
    [egg([0.054, 0.004, 0.036], [0.016, 0.03, 0.03]), 0.03],
    [egg([0, -0.101, 0.07], [0.019, 0.015, 0.015]), 0.022],
    [rod([0.012, 0.0195, 0.087], [0.052, 0.0225, 0.06], 0.0085, 0.0075), 0.016],
    [rod([0, 0.014, 0.0885], [0, -0.032, 0.109], 0.0062, 0.0078), 0.013],
    [egg([0, -0.0365, 0.1095], [0.0095, 0.0085, 0.0095]), 0.008],
    [egg([0.0115, -0.0395, 0.0985], [0.0065, 0.0065, 0.009]), 0.007],
    [egg([0, -0.068, 0.073], [0.028, 0.02, 0.0215]), 0.018],
  ]);
  const up = rod([0, -0.0645, 0.0935], [0.021, -0.067, 0.0835], 0.0042, 0.0018),
    down = rod([0, -0.0725, 0.0925], [0.0185, -0.0695, 0.0835], 0.0052, 0.002);
  const open = (x: number, y: number) => {
    const u = (x - EX) / 0.0142,
      v = y - EY - 0.06 * (x - EX);
    const k = Math.max(0, 1 - u * u);
    return Math.max(v - 0.0029 * k ** 0.6, -v - 0.0036 * k ** 0.8, Math.abs(u) - 1);
  };
  const f: Solid = (x0, y, z) => {
    const x = Math.abs(x0);
    let d = mass(x, y, z);
    d = carve(d, -egg([EX - 0.001, EY + 0.001, 0.097], [0.0185, 0.0125, 0.021])(x, y, z), 0.012);
    d = carve(d, -egg([0.063, -0.055, 0.055], [0.004, 0.022, 0.022])(x, y, z), 0.03);
    d = carve(d, -rod([0.0155, -0.043, 0.098], [0.03, -0.062, 0.084], 0.0012)(x, y, z), 0.009);
    const lids = Math.hypot(x - EX, y - EY, z - EZ) - 0.0152;
    d = melt(d, lids, 0.007);
    if (z > 0.06) d = Math.max(d, -Math.max(open(x, y), 0.07 - z));
    d = melt(melt(d, up(x, y, z), 0.005), down(x, y, z), 0.005);
    d = carve(d, -egg([0.0062, -0.0455, 0.103], [0.0036, 0.004, 0.006])(x, y, z), 0.002);
    const ear = carve(
      egg([0.076, -0.004, -0.008], [0.008, 0.027, 0.017])(x, y, z),
      -egg([0.084, -0.002, -0.003], [0.007, 0.017, 0.01])(x, y, z),
      0.005,
    );
    return melt(d, ear, 0.006);
  };
  const [base, rose, shade, lip, hairy, line] = [
    '#87573d',
    '#7c4030',
    '#4a2c1f',
    '#8a4a3a',
    '#2a1a14',
    '#1c100c',
  ].map(C);
  const skin = skinOf(
    f,
    [-0.09, -0.13, -0.115],
    [0.09, 0.125, 0.128],
    p.cell(0.002, 1.5),
    (x0, y, z) => {
      const x = Math.abs(x0);
      const c = base
        .clone()
        .multiplyScalar(
          0.92 +
            0.16 *
              uneven(Math.floor(x0 * 700), Math.floor(y * 700) + Math.floor(z * 500) * 0.1) *
              0.4,
        );
      c.lerp(rose, 0.4 * smooth(0.032, 0.006, Math.hypot(x - 0.042, y + 0.025, z - 0.068)));
      if (z > 0.095) c.lerp(rose, 0.4 * smooth(0.02, 0.004, Math.hypot(x, y + 0.036)));
      c.lerp(
        shade,
        0.55 *
          smooth(0.026, 0.012, Math.hypot((x - EX) / 1.2, y - EY - 0.002)) *
          (z > 0.05 ? 1 : 0),
      );
      if (z > 0.06) c.lerp(line, 0.8 * smooth(0.0016, 0.0002, open(x, y)));
      const l = Math.min(up(x, y, z), down(x, y, z));
      c.lerp(lip, 0.75 * smooth(0.0028, 0.0004, l));
      if (Math.abs(y + 0.0687 + x * 0.0) < 0.0009 && x < 0.021 && z > 0.07) c.lerp(line, 0.75);
      c.lerp(hairy, 0.62 * beard(x, y, z));
      c.lerp(hairy, 0.72 * brow(x, y, z));
      c.lerp(
        hairy,
        0.95 *
          smooth(-0.002, 0.012, scalp(x, y, z) + 0.008 * (uneven(Math.round(x0 * 500), 3) - 0.5)),
      );
      return c;
    },
  );
  mesh(
    skin,
    new THREE.MeshPhysicalMaterial({
      vertexColors: true,
      roughness: 0.52,
      envMap: p.env,
      sheen: 0.25,
      sheenColor: C('#ff9a6a'),
      clearcoat: 0.08,
      clearcoatRoughness: 0.5,
    }),
    g,
  );
  for (const s of [-1, 1]) {
    const e = new THREE.SphereGeometry(0.0136, p.fine ? 40 : 24, p.fine ? 30 : 18);
    const at = e.attributes.position;
    const col: number[] = [];
    for (let i = 0; i < at.count; i++) {
      const a = Math.hypot(at.getX(i), at.getY(i)) / 0.0136;
      const front = at.getZ(i) > 0;
      const c =
        !front || a > 0.5
          ? C('#a89684').lerp(C('#7a4a3a'), 0.6 * smooth(0.55, 1, a))
          : a < 0.2
            ? C('#040303')
            : a > 0.44
              ? C('#1c0f08')
              : C('#2c170a').lerp(C('#6b421c'), smooth(0.42, 0.22, a));
      c.multiplyScalar(1 - 0.6 * smooth(-0.0005, 0.0035, at.getY(i)));
      col.push(c.r, c.g, c.b);
    }
    e.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    const o = mesh(
      e,
      new THREE.MeshPhysicalMaterial({
        vertexColors: true,
        roughness: 0.12,
        clearcoat: 1,
        clearcoatRoughness: 0.05,
        envMap: p.env,
      }),
      g,
    );
    o.position.set(s * EX, EY, EZ);
    o.rotation.set(0.0, 0, 0);
    o.userData.eye = true;
  }
  const hair = furOn(
    skin,
    {
      count: 100000,
      seed: 11,
      wide: 0.00075,
      lift: 0.35,
      long: (q, r) => {
        const x = Math.abs(q.x);
        const b = beard(x, q.y, q.z),
          w = brow(x, q.y, q.z);
        if (w > r) return 0.0085 * (0.6 + 0.6 * r);
        return b > 0.12 + 0.7 * r
          ? (0.0095 + 0.003 * smooth(-0.07, -0.06, q.y) + 0.017 * smooth(-0.075, -0.115, q.y)) *
              (0.6 + 0.6 * r)
          : 0;
      },
      tint: (_q, u, r) => C('#140c09').lerp(C(r > 0.93 ? '#8a7a6c' : '#4b2c1c'), 0.7 * u),
      lay: (q, n) =>
        q.y > 0 ? V(Math.sign(q.x) * 1, 0.35, -0.4) : V(n.x * 0.3 + q.x * 3, -1, 0.15),
    },
    p.fine,
  );
  mesh(hair, furMaterial(p.env), g);
  return g;
}
const beard = (x: number, y: number, z: number) => {
  if (z < -0.004) return 0;
  const line = -0.052 + 0.95 * Math.max(0, x - 0.034) + 0.0;
  const cheek = smooth(line + 0.008, line - 0.02, y);
  const mouth = smooth(1.05, 0.8, Math.hypot(x / 0.022, (y + 0.069) / 0.0062));
  const mo =
    0.95 *
    smooth(-0.0465, -0.0495, y + 0.1 * x) *
    smooth(-0.069, -0.064, y) *
    smooth(0.037, 0.03, x) *
    smooth(0.062, 0.07, z);
  return (
    Math.max(cheek * Math.max(0.1, smooth(0.024, 0.031, x), smooth(-0.075, -0.08, y)), mo) *
    (1 - mouth) *
    (y < -0.112 && z < 0.045 ? 0.4 : 1)
  );
};
const brow = (x: number, y: number, z: number) =>
  z < 0.045
    ? 0
    : smooth(
        1,
        0.55,
        Math.hypot(
          Math.max(0, Math.abs(x - 0.0325) - 0.012) / 0.009,
          (y - 0.0195 - 0.12 * (x - 0.02) + 6 * (x - 0.035) ** 2) / 0.0048,
        ),
      );
/** Over 0 where hair grows on his head. */
export const scalp = (x: number, y: number, z: number) =>
  y -
  (z > 0
    ? 0.063 + 0.0 * z - 0.12 * Math.max(0, x - 0.03) - (0.09 - Math.min(0.09, z)) * 0.55
    : 0.012 + z * 0.9);
