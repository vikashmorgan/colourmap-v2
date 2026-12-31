/**
 * What grows on the blue aliens' heads (docs/specs/drive-blue-aliens.md): leaves, roots, veils, fins,
 * antennas and ears. Asked 2026-12-30: leaves "kind of in the color of their flesh, not green"; "the
 * classic alien antennas, like 2 or 3"; "fins for ears"; "goblin dog ears"; "big golden piercings on
 * the ears … 1 or 2"; "pineapple hair, but also blue-purple".
 */

import * as THREE from 'three';
import { type P3, type Solid, smooth, V } from '@/components/dali/solids';
import { MID, onHead } from './face';
import { type Clay, curve, F, mirrored, type Ray } from './flesh';

type Three = [string, string, string];
/** The same throw of the dice for the same alien, every time. */
const dice = (seed: number) => {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
};
const away = (p: THREE.Vector3) => p.clone().sub(MID).normalize();
const arr = (p: THREE.Vector3): P3 => [p.x, p.y, p.z];

/** Big leaves combed back from the forehead: a quiff. */
export function quiff(c: Clay, f: Solid, cols: Three) {
  const r = dice(31);
  const L: [number, number, number, number][] = [
    [2.9, 0.75, 0.2, 0.04],
    [2.2, 0.72, 0.21, 0.042],
    [1.7, 0.62, 0.2, 0.04],
    [1.35, 0.85, 0.22, 0.044],
    [0.95, 0.72, 0.21, 0.04],
    [0.58, 0.93, 0.24, 0.044],
    [0.41, 0.76, 0.2, 0.036],
    [0, 0.86, 0.25, 0.046],
  ];
  for (const [a, el, l, w] of L)
    for (const s of a ? [1, -1] : [1]) {
      const az = a * s;
      const p = onHead(f, az, el, -0.004);
      const [x, z] = [Math.sin(az), Math.cos(az)];
      const line = new THREE.CubicBezierCurve3(
        p,
        p
          .clone()
          .addScaledVector(away(p), l * 0.34)
          .add(V(0, 0.03, 0.012 * z)),
        p.clone().add(V(x * l * 0.42, 0.085 + 0.03 * z, -l * 0.42)),
        p.clone().add(V(x * l * 0.62 + (r() - 0.5) * 0.02, 0.05 + 0.045 * z, -l * 0.85)),
      );
      c.leaf(line, w, V(x * 0.5, 0.9, 0.5), cols);
    }
}

/** The tuft of a pineapple: stiff pointed blades in rings, the inner ones upright. */
export function pineapple(c: Clay, f: Solid, cols: Three) {
  const rings: [number, number, number, number][] = [
    [11, 0.052, 0.115, 1.15],
    [10, 0.043, 0.15, 0.86],
    [9, 0.034, 0.185, 0.6],
    [7, 0.024, 0.21, 0.38],
    [5, 0.013, 0.225, 0.18],
  ];
  rings.forEach(([n, r, l, lean], j) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + j * 0.35;
      const d = V(Math.sin(a), 0, Math.cos(a));
      const s = onHead(f, a, Math.PI / 2 - r * 11, -0.006);
      const L = l * (1 + 0.1 * Math.sin(i * 5.3 + j * 2));
      const at = (y: number, out: number) =>
        s
          .clone()
          .add(V(0, L * y, 0))
          .addScaledVector(d, L * out * lean);
      const line = new THREE.CubicBezierCurve3(
        s,
        at(0.4, 0.12),
        at(0.82 - 0.12 * lean, 0.42),
        at(1 - 0.42 * lean, 0.95),
      );
      c.leaf(line, 0.0135 + 0.003 * Math.sin(i * 7 + j), V(-d.x, 0.35, -d.z), cols, -0.35);
    }
  });
}

/** Long roots like dreadlocks, thrown back over the shoulders. */
export function roots(c: Clay, f: Solid, cols: [string, string], most = 46) {
  const r = dice(77);
  const n = c.fine > 0.35 ? most : 32;
  const thick = Math.sqrt(58 / n);
  for (let i = 0; i < n; i++) {
    const az = (r() * 2 - 1) * Math.PI;
    const k = Math.abs(az);
    const el = (k < 0.9 ? 0.72 : 0.42 - 0.12 * smooth(1.2, 2.4, k)) + r() * 0.72;
    const p = onHead(f, az, Math.min(1.35, el), -0.006);
    const d = away(p);
    const s = Math.sign(p.x) || 1;
    const o = 0.03 + r() * 0.03;
    const w = () => (r() - 0.5) * 0.028;
    const back = -0.05 - 0.05 * r() - 0.09 * smooth(1.6, 0, k);
    const l = 0.2 + r() * 0.12;
    // Those from the front part to the sides; those from the back hang down the back.
    const X = s * (0.112 + r() * 0.03) * (1 - 0.8 * smooth(1.7, 2.7, k) * r());
    const flat = V(d.x, 0, Math.min(d.z, 0.1)).normalize();
    c.limb(
      curve([
        p,
        p.clone().addScaledVector(d, 0.022),
        p.clone().add(V(flat.x * o, 0.024 + 0.02 * r(), back * 0.6)),
        V(p.x * 0.4 + X * 0.75 + w(), Math.min(p.y, 0.07) + 0.012, p.z * 0.35 + back - 0.012),
        V(X * 1.02 + w(), -0.04 + w(), -0.075 + w() + back * 0.2),
        V(X * 0.96 + w(), -l * 0.62, -0.06 + w()),
        V(X * 1.08 + w(), -l * 0.92, -0.045 + w()),
      ]),
      [(0.0088 + r() * 0.0035) * thick, 0.0028],
      cols,
      { long: 34, round: 7, ring: 0.06 },
    );
  }
}

/** Long veils that flow back, like the tail of a fighting fish. */
export function veil(c: Clay, f: Solid, cols: Three) {
  const rays = (
    [
      [0.12, 1.0, 0.05, 0.15, -0.2],
      [0.5, 0.86, 0.1, 0.14, -0.2],
      [0.85, 0.68, 0.15, 0.11, -0.19],
      [1.12, 0.5, 0.185, 0.06, -0.18],
      [1.34, 0.3, 0.205, 0.0, -0.165],
      [1.5, 0.1, 0.205, -0.07, -0.15],
      [1.62, -0.12, 0.18, -0.12, -0.13],
    ] as const
  ).map(([az, el, x, y, z]): Ray => {
    const p = onHead(f, az, el, -0.005);
    const b = p
      .clone()
      .addScaledVector(away(p), 0.085)
      .add(V(0, 0.02, -0.03));
    return [arr(p), arr(b), [x, 0.05 + y, z]];
  });
  for (const l of [rays, mirrored(rays)]) c.sail(l, cols, 0.0062, 0.13);
}

const FINS: Ray[] = [
  [
    [0.08, 0.056, -0.018],
    [0.13, 0.098, -0.028],
    [0.192, 0.122, -0.062],
  ],
  [
    [0.084, 0.04, -0.02],
    [0.138, 0.066, -0.032],
    [0.2, 0.072, -0.066],
  ],
  [
    [0.084, 0.024, -0.02],
    [0.136, 0.03, -0.032],
    [0.188, 0.02, -0.066],
  ],
  [
    [0.082, 0.008, -0.02],
    [0.124, 0.0, -0.032],
    [0.16, -0.026, -0.058],
  ],
];
/** Fins where ears would be, and this many gold rings through each. */
export function fins(c: Clay, cols: Three, rings = 0) {
  for (const l of [FINS, mirrored(FINS)]) c.sail(l, cols, 0.006, 0.22);
  for (const s of [1, -1])
    for (let i = 0; i < rings; i++)
      c.ring(V(s * (0.128 + i * 0.02), -0.001, -0.032), 0.02, s * 0.7);
}

const EARS: Record<'dog' | 'goblin', { line: P3[]; wide: number; look: P3 }> = {
  /** Soft ones that hang. */
  dog: {
    line: [
      [0.074, 0.034, -0.022],
      [0.118, 0.066, -0.03],
      [0.168, 0.05, -0.036],
      [0.2, -0.004, -0.032],
      [0.208, -0.062, -0.022],
    ],
    wide: 0.034,
    look: [0.1, -0.15, 1],
  },
  /** Long ones that stand out to the sides. */
  goblin: {
    line: [
      [0.074, 0.026, -0.02],
      [0.12, 0.04, -0.03],
      [0.175, 0.036, -0.044],
      [0.23, 0.014, -0.058],
      [0.27, -0.018, -0.066],
    ],
    wide: 0.038,
    look: [0.15, -0.15, 1],
  },
};
/** A pair of ears, hollow in front, with this many gold rings through the lower edge of each. */
export function ears(c: Clay, kind: keyof typeof EARS, [outer, tip, inner]: Three, rings = 0) {
  const { line, wide, look } = EARS[kind];
  const [N, M] = [c.n(22, 10), c.n(14, 8)];
  const q = curve(line.map((p) => V(...p)));
  const [A, B, D] = [outer, tip, inner].map((k) => new THREE.Color(k));
  const at = (u: number) => {
    const p = q.getPointAt(u);
    const t = q.getTangentAt(u);
    const s = V(0, 0, 0)
      .crossVectors(V(...look).normalize(), t)
      .normalize();
    const n = V(0, 0, 0).crossVectors(t, s).normalize();
    const w =
      wide *
      (u < 0.36 ? 0.5 + 0.5 * smooth(0, 0.36, u) : (1 - ((u - 0.36) / 0.64) ** 1.55) * 0.96 + 0.04);
    return { p, s, n, w };
  };
  for (const side of [1, -1]) {
    // Round it once: over its back, then through its hollow.
    const pos: number[] = [];
    const ix: number[] = [];
    const tints: THREE.Color[] = [];
    for (let i = 0; i <= N; i++) {
      const u = i / N;
      const { p, s, n, w } = at(u);
      for (let j = 0; j <= M; j++) {
        const a = (j / M) * Math.PI * 2;
        const x = Math.cos(a);
        const thick = (0.005 + 0.007 * (1 - u) ** 2) * Math.sin(a);
        const o = p
          .clone()
          .addScaledVector(s, x * w)
          .addScaledVector(n, 0.42 * w * x * x - 0.12 * w + thick);
        pos.push(o.x * side, o.y, o.z);
        const deep =
          Math.sin(a) > 0 ? 0.85 * smooth(0.95, 0.6, Math.abs(x)) * (0.35 + 0.65 * u) : 0;
        tints.push(
          A.clone()
            .lerp(B, 0.45 * u)
            .lerp(D, deep),
        );
        if (i === N || j === M) continue;
        const d = i * (M + 1) + j;
        const [e, g] = side > 0 ? [d + M + 1, d + 1] : [d + 1, d + M + 1];
        ix.push(d, e, g, g, e, d + M + 2);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(ix);
    g.computeVertexNormals();
    c.add(g, F.skin, (i) => tints[i]);
    for (let i = 0; i < rings; i++) {
      const { p, s, w } = at(0.42 + i * 0.17);
      const o = p.addScaledVector(s, (s.y < 0 ? 1 : -1) * w * 0.78);
      c.ring(V(o.x * side, o.y, o.z + 0.004), 0.021 - i * 0.004, side * 0.75);
    }
  }
}

export interface Antenna {
  /** Where it stands on the head, how high, and how far it bends out. */
  az: number;
  el: number;
  high: number;
  out: number;
}
/** The classic ones: a thin stalk with a round end, which may be a lamp. */
export function antennas(
  c: Clay,
  f: Solid,
  list: readonly Antenna[],
  cols: [string, string],
  end: { colour: string; lamp?: boolean },
) {
  for (const { az, el, high, out } of list) {
    const p = onHead(f, az, el, -0.006);
    const s = Math.sign(Math.round(p.x * 100));
    const line = curve([
      p,
      p.clone().addScaledVector(away(p), 0.03),
      p.clone().add(V(s * out * 0.35, high * 0.55, 0.01)),
      p.clone().add(V(s * out * 0.75, high * 0.92, 0.012)),
      p.clone().add(V(s * out, high, 0.03)),
    ]);
    c.limb(line, [0.0098, 0.0042], cols, { long: 22, round: 8 });
    const r = 0.0165;
    c.ball(
      line.getPointAt(1).addScaledVector(line.getTangentAt(1), r * 0.7),
      r,
      end.colour,
      end.lamp ? F.lamp : F.wet,
    );
  }
}
