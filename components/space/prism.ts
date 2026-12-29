/**
 * A thick wall between two lines, for what a box or a lathe cannot make: a round arch cut through a
 * wall, a new moon, an arm that swells and thins (docs/specs/drive-space.md, "Round 53").
 */

import * as THREE from 'three';
import type { Forge, Paint } from './copper';

export type Line = [x: number, y: number][];

type P = [number, number, number];

/**
 * The wall between lines `a` and `b` (the same number of points each, in the XY plane), `deep` along
 * Z and cut fine enough to take light and dust. `ends` closes its first and last edge too.
 */
export function prism(
  f: Forge,
  a: Line,
  b: Line,
  deep: number,
  paint: Paint,
  { across = 3, through = 4, plate = 11, ends = false } = {},
) {
  const [nu, nz] = f.coarse ? [1, 1] : [across, through];
  const pos: number[] = [];
  const nor: number[] = [];
  const uv: number[] = [];
  const quad = (q: [P, P, P, P], out: P, st: [number, number][]) => {
    const [u, v] = [1, 3].map((k) => q[k].map((x, i) => x - q[0][i]));
    const n: P = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const l = Math.hypot(...n);
    if (l < 1e-6) return;
    // Wound to face out, whichever way the lines run.
    const flip = n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0;
    for (const k of flip ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]) {
      pos.push(...q[k]);
      nor.push(...n.map((x) => (flip ? -x : x) / l));
      uv.push(st[k][0] / plate, st[k][1] / (plate * 0.7));
    }
  };
  const at = (i: number, k: number): [number, number] => {
    const u = k / nu;
    return [a[i][0] + (b[i][0] - a[i][0]) * u, a[i][1] + (b[i][1] - a[i][1]) * u];
  };
  const h = deep / 2;
  let gone = 0;
  for (let i = 1; i < a.length; i++) {
    for (let k = 0; k < nu; k++) {
      const c = [at(i - 1, k), at(i, k), at(i, k + 1), at(i - 1, k + 1)];
      for (const s of [-1, 1])
        quad(c.map((p) => [p[0], p[1], s * h]) as [P, P, P, P], [0, 0, s], c);
    }
    // The two long sides, each facing away from the other line.
    const step = Math.hypot(a[i][0] - a[i - 1][0], a[i][1] - a[i - 1][1]);
    for (const [on, off] of [
      [a, b],
      [b, a],
    ]) {
      const out: P = [
        on[i][0] + on[i - 1][0] - off[i][0] - off[i - 1][0],
        on[i][1] + on[i - 1][1] - off[i][1] - off[i - 1][1],
        0,
      ];
      for (let j = 0; j < nz; j++) {
        const [z0, z1] = [-h + (deep * j) / nz, -h + (deep * (j + 1)) / nz];
        const [p, q] = [on[i - 1], on[i]];
        quad(
          [
            [...p, z0],
            [...q, z0],
            [...q, z1],
            [...p, z1],
          ],
          out,
          [
            [z0, gone],
            [z0, gone + step],
            [z1, gone + step],
            [z1, gone],
          ],
        );
      }
    }
    gone += step;
  }
  if (ends)
    for (const i of [0, a.length - 1]) {
      const back = i ? i - 1 : 1;
      const out: P = [a[i][0] - a[back][0], a[i][1] - a[back][1], 0];
      quad(
        [
          [...a[i], -h],
          [...b[i], -h],
          [...b[i], h],
          [...a[i], h],
        ],
        out,
        [
          [0, 0],
          [Math.hypot(a[i][0] - b[i][0], a[i][1] - b[i][1]), 0],
          [Math.hypot(a[i][0] - b[i][0], a[i][1] - b[i][1]), deep],
          [0, deep],
        ],
      );
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  f.add(g, paint);
}

/** An arc of a circle round (0, y), from one angle to another. */
export const arc = (r: number, y: number, a0: number, a1: number, n: number): Line =>
  Array.from({ length: n + 1 }, (_, i) => {
    const t = a0 + ((a1 - a0) * i) / n;
    return [Math.cos(t) * r, y + Math.sin(t) * r];
  });

/**
 * The two lines of a wall with a round arch through it: the arch's own edge, up one side, over and
 * down, and the wall's edge beside it. `half` and `spring` are the opening, `wide` and `top` the wall.
 */
export function archLines(
  half: number,
  spring: number,
  wide: number,
  top: number,
  n = 24,
): [Line, Line] {
  const inner: Line = [];
  const outer: Line = [];
  const jamb = [0, 0.25, 0.5, 0.75];
  for (const u of jamb) {
    inner.push([half, spring * u]);
    outer.push([wide, spring * u]);
  }
  // The wall's corners fall between two spokes unless one is laid through them.
  const corner = Math.atan2(top - spring, wide);
  const turns = [
    ...Array.from({ length: n + 1 }, (_, i) => (Math.PI * i) / n),
    corner,
    Math.PI - corner,
  ].sort((p, q) => p - q);
  for (const t of turns) {
    const [c, s] = [Math.cos(t), Math.sin(t)];
    const k = Math.min(
      Math.abs(c) > 1e-6 ? wide / Math.abs(c) : Number.POSITIVE_INFINITY,
      s > 1e-6 ? (top - spring) / s : Number.POSITIVE_INFINITY,
    );
    inner.push([c * half, spring + s * half]);
    outer.push([c * k, spring + s * k]);
  }
  for (const u of [...jamb].reverse()) {
    inner.push([-half, spring * u]);
    outer.push([-wide, spring * u]);
  }
  return [inner, outer];
}
