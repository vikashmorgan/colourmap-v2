/**
 * What they wear (docs/specs/drive-desert-lizards.md). Asked 2026-12-26: "some of them have this cool
 * like desert warrior clothes around them". Everything is a length of cloth, thrown over, wound round
 * or tied on; nothing is cut, nothing has a hood, a mask or a tube.
 *
 * Trunk pieces are in the chest's own space (0 the hips, 0.6 the neck, +z ahead), limb pieces in the
 * space of the bone they are wound on.
 */

import * as THREE from 'three';
import { smooth, V } from '@/components/dali/solids';
import { banded, type Dye, drift, type Hanging, weave } from './cloth';

const TAU = Math.PI * 2;
/** A line through [r, y] points, by v from 0 to 1. */
const along = (pts: [number, number][]) => {
  const c = new THREE.SplineCurve(pts.map(([r, y]) => new THREE.Vector2(r, y)));
  return (v: number) => c.getPoint(Math.min(1, v));
};

/** A loose end, held at its top only. */
const end = (rows: number): Hanging => ({
  cells: [2, rows],
  give: (_, v) => Math.min(1, v * rows * 0.7),
  light: 2.6,
});

export interface Throw {
  /** From its neck to its hem: how far out, and how high. */
  line: [number, number][];
  /** Where round him it begins and ends (0 is ahead, + is his left). */
  from: number;
  to: number;
  /** How deep the body under it is, by its width. */
  deep?: number;
  folds?: number;
  /** Cut shorter by this much of its length at an angle. */
  short?: (a: number) => number;
  /** How far out behind it is pushed at its hem (m). */
  behind?: number;
  loose?: number;
  /** How far it may sink in toward him at its hem (m). */
  inward?: number;
  /** Slit up the back for his tail: how far its far edge draws back at the hem (radians). */
  vent?: number;
}

/** A cloth thrown over the shoulders: a half cape, a poncho or a cloak. */
export function thrown(t: Throw, cells: [number, number], dye: Dye) {
  const line = along(t.line);
  // It lies on the shoulders and hangs free below them.
  const net: Hanging = {
    cells: [Math.max(8, Math.round(Math.abs(t.to - t.from) * 3.2)), 9],
    give: (_, v) => smooth(0.2, 0.62, v),
    inward: t.inward ?? 0.12,
  };
  const { deep = 0.74, folds = 9, behind = 0, loose = 0.45, seed = 1 } = { ...t, seed: dye.seed };
  return weave(
    (u, v) => {
      const [far, near] = Math.abs(t.to) > Math.abs(t.from) ? [t.to, t.from] : [t.from, t.to];
      const open = far - Math.sign(far) * (t.vent ?? 0) * smooth(0.55, 0.95, v);
      const a = t.vent
        ? far === t.to
          ? near + (open - near) * u
          : open + (near - open) * u
        : t.from + (t.to - t.from) * u;
      const w = v * (1 - (t.short?.(a) ?? 0));
      const { x: r, y } = line(w);
      // Folds run down from the shoulder and open toward the hem.
      const f =
        (Math.sin(a * folds + 2 * drift(a * 2, seed)) + 0.5 * Math.sin(a * folds * 2.3 + seed)) *
        (0.006 + 0.034 * w ** 1.3);
      // Creases where it lies over the shoulders.
      const c = 0.006 * Math.sin(w * 34 + Math.sin(a * 3 + seed) * 2.5) * (1 - w);
      const q = r + f + c;
      const back = Math.max(0, -Math.cos(a));
      return {
        p: V(
          Math.sin(a) * q,
          y + 0.012 * Math.sin(a * folds) * w,
          Math.cos(a) * q * deep - behind * back * smooth(0.1, 0.55, w),
        ),
        free: loose * smooth(0.35, 1, w),
      };
    },
    cells,
    { ...dye, net },
  );
}

/** A long scarf: wound twice round the neck, its two ends streaming behind in the wind. */
export function scarf(cells: [number, number], dye: Dye, long = 1.15): THREE.BufferGeometry[] {
  const coil = [0, 1, 2].map((i) =>
    weave(
      (u, v) => {
        const a = u * TAU;
        const b = v * TAU;
        const fold = 0.007 * Math.sin(b * 5 + a * 2 + i) + 0.005 * Math.sin(a * 7 + i * 2);
        const r = 0.05 - 0.004 * i + fold;
        const R = 0.142 - i * 0.01 + 0.012 * Math.sin(a + i * 2);
        return {
          p: V(
            Math.sin(a) * (R + Math.cos(b) * r),
            0.575 +
              i * 0.058 +
              0.022 * Math.sin(a * 1 + i * 2.2) +
              Math.sin(b) * r * 0.85 -
              0.035 * Math.cos(a) * (i === 0 ? 1 : 0.3),
            Math.cos(a) * (R + Math.cos(b) * r) * 0.95,
          ),
          free: 0,
        };
      },
      [cells[0] * 2, 14],
      { ...dye, bands: () => (i === 1 ? 0.75 : 0), torn: 0, fringe: false },
    ),
  );
  const ends = [1, -1].map((s) =>
    weave(
      (u, v) => {
        const l = long * (s > 0 ? 1 : 0.72);
        const wide = 0.075 + 0.05 * v;
        const wave = Math.sin(v * 7.5 + s) * 0.075 * v + Math.sin(v * 15 + 2 * s) * 0.018 * v;
        const across = (u - 0.5) * 2;
        return {
          p: V(
            s * (0.07 + 0.13 * v) + across * wide * 0.72 + 0.05 * Math.sin(v * 5 + s * 2) * v,
            0.63 -
              0.2 * v -
              0.07 * Math.sin(v * 3) +
              wave +
              across * wide * 0.5 * Math.sin(v * 4 + s) +
              0.014 * Math.sin(u * 11 + v * 5) * (1 - v * 0.4),
            -0.15 - l * v * (1 - 0.1 * v),
          ),
          free: smooth(0.05, 1, v),
        };
      },
      [cells[0], cells[1] * 2],
      { ...dye, seed: (dye.seed ?? 1) + s, bands: banded, torn: 0.12, fringe: true, net: end(11) },
    ),
  );
  return [...coil, ...ends];
}

/** Cloth tied round the hips in three lengths, open behind for the tail. In the hips' space. */
export function kilt(
  long: number,
  cells: [number, number],
  dye: Dye,
  sash: Dye,
): THREE.BufferGeometry[] {
  const seed = dye.seed ?? 1;
  // [from, to] round him, and how long: one ahead, one on each side toward the back.
  const lengths: [number, number, number][] = [
    [-0.6, 0.6, 1],
    [0.5, 2.62, 0.74],
    [-2.62, -0.5, 0.6],
  ];
  const out = lengths.map(([from, to, l], i) =>
    weave(
      (u, v) => {
        const a = from + (to - from) * u;
        const f =
          Math.sin(a * 11 + i * 2 + seed) * (0.006 + 0.024 * v) +
          Math.sin(a * 23 + seed) * 0.008 * v;
        const r =
          0.19 +
          0.075 * Math.sin(Math.min(1, v * 1.6) * Math.PI * 0.5) +
          0.02 * v +
          f +
          (i ? 0.012 : 0);
        return {
          p: V(Math.sin(a) * r * 1.12, 0.045 - long * l * v, Math.cos(a) * r * 0.95),
          free: 0.5 * smooth(0.3, 1, v),
        };
      },
      [Math.round(cells[0] * (i ? 1.5 : 1)), cells[1]],
      {
        ...dye,
        seed: seed + i * 3,
        net: { cells: [i ? 8 : 5, 5], give: (_, v) => smooth(0.05, 0.7, v), inward: 0.08 },
      },
    ),
  );
  out.push(
    ...[0, 1].map((i) =>
      weave(
        (u, v) => {
          const a = u * TAU;
          const y = 0.075 - i * 0.045 + 0.014 * Math.sin(a * 2 + i * 3 + seed);
          const roll = Math.sin(v * Math.PI);
          return {
            p: V(
              Math.sin(a) * (0.186 + 0.026 * roll + 0.004 * Math.sin(a * 9)) * 1.13,
              y + 0.036 - 0.072 * v + 0.004 * Math.sin(a * 17),
              Math.cos(a) * (0.186 + 0.026 * roll) * 0.97,
            ),
            free: 0,
          };
        },
        [cells[0] * 2, 7],
        { ...sash, bands: () => (i ? 0.8 : 0), torn: 0 },
      ),
    ),
    // Its knot's loose ends, at his left hip.
    ...[0, 1].map((i) =>
      weave(
        (u, v) => ({
          p: V(
            0.2 + 0.03 * i + 0.045 * v + (u - 0.5) * 0.075,
            0.06 - (0.42 - 0.12 * i) * v,
            0.08 - 0.06 * i + 0.02 * Math.sin(v * 7 + i) + (u - 0.5) * 0.03,
          ),
          free: 0.7 * v,
        }),
        [5, cells[1]],
        { ...sash, torn: 0.08, fringe: true, seed: seed + 9 + i, net: end(6) },
      ),
    ),
  );
  return out;
}

/** Strips wound round a limb from `y0` up to `y1`, `r0` to `r1` thick there, one end left loose. */
export function wound(
  y0: number,
  y1: number,
  r0: number,
  r1: number,
  cells: [number, number],
  dye: Dye,
  loose = true,
): THREE.BufferGeometry[] {
  const turns = Math.round((y1 - y0) / 0.034);
  const seed = dye.seed ?? 1;
  const out = [
    weave(
      (u, v) => {
        const a = u * TAU;
        const y = y0 + (y1 - y0) * v;
        // Each turn laps over the one below it.
        const lap = (v * turns + u + 0.35 * Math.sin(a + seed) * 0.4) % 1;
        const r = r0 + (r1 - r0) * v + 0.004 + 0.008 * (1 - lap) + 0.002 * Math.sin(a * 7 + v * 40);
        return { p: V(Math.sin(a) * r, y, Math.cos(a) * r * 0.9), free: 0 };
      },
      [cells[0], turns * 5],
      { ...dye, bands: (v) => (Math.floor(v * turns) % 4 === 2 ? 0.7 : 0), torn: 0 },
    ),
  ];
  if (loose)
    out.push(
      weave(
        (u, v) => ({
          p: V(
            r1 + 0.012 + 0.03 * v,
            y1 - 0.03 - 0.24 * v + (u - 0.5) * 0.012,
            -0.01 - 0.09 * v + (u - 0.5) * 0.045,
          ),
          free: v,
        }),
        [3, 10],
        { ...dye, torn: 0.1, fringe: true, seed: seed + 4, net: end(4) },
      ),
    );
  return out;
}

/** The chief's crest: a sail of old cloth between long ribs, open behind his head like a frill. */
export const RIBS = 11;
/** The end of a rib, or a point along it: `k` which rib (0 to RIBS - 1), `s` how far along. */
export function rib(k: number, s: number): THREE.Vector3 {
  const a = ((k / (RIBS - 1)) * 2 - 1) * 1.95;
  const long = 0.62 + 0.14 * Math.cos(a) - 0.05 * (Math.round(k) % 2);
  const r = 0.09 + long * s;
  // Leans back, and curls forward again at its tips.
  return V(Math.sin(a) * r, 0.16 + Math.cos(a) * r * 0.95, -0.1 - 0.3 * s + 0.16 * s * s);
}
export function frill(cells: [number, number], dye: Dye): THREE.BufferGeometry {
  return weave(
    (u, v) => {
      const k = u * (RIBS - 1);
      const [i, f] = [Math.min(RIBS - 2, Math.floor(k)), k - Math.min(RIBS - 2, Math.floor(k))];
      const sag = 4 * f * (1 - f);
      // Between two ribs the edge is cut in a curve, and the cloth bellies back.
      const s = (0.04 + 0.93 * v) * (1 - 0.17 * sag * v);
      const p = rib(i, s).lerp(rib(i + 1, s), f);
      p.z -= 0.035 * sag * v;
      return { p, free: 0.28 * sag * v };
    },
    cells,
    dye,
  );
}
