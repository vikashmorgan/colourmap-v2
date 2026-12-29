/**
 * Leather cut for a living body (docs/specs/drive-bike-racers.md): the skin of its own muscles, a
 * little further out, cut off where the garment ends. It bends with the body, on the same bones.
 */

import * as THREE from 'three';
import { crease, noise } from '@/components/mothership/tailor';
import type { V3 } from '@/lib/art/blade-moves';
import { flesh, heldBy, type Lump, outAt } from '@/lib/art/flesh';

export interface Cut {
  /** The muscles it covers, and how far it stands off them (m). */
  over: Lump[];
  off: number;
  /** Over 0 where there is leather, 0 at its edge (m, more or less). */
  keep: (p: V3) => number;
  /** The leather, where it is worn pale, and its hem. */
  base: string;
  worn: string;
  hem: string;
  /** How far apart its points are (m). */
  fine: number;
}

/** How many metres of hide the picture covers, as in the tailor's. */
const HIDE = 0.34;
/** How thick the leather is at its edge, and how wide the hem (m). */
const THICK = 0.011;
const HEM = 0.014;

/** The same muscle, `off` metres thicker. */
const grown = (l: Lump, off: number): Lump =>
  l.r3
    ? { ...l, r3: l.r3.map((r) => r + off) as V3 }
    : { ...l, r0: l.r0 + off, r1: l.r1 === undefined ? undefined : l.r1 + off };

/** One garment, ready for `ScaleMan.wear`: position, normal, uv, color and its bones. */
export function garment({ over, off, keep, base, worn, hem, fine }: Cut): THREE.BufferGeometry {
  const lumps = over.map((l) => grown(l, off));
  const f = flesh(lumps, fine);
  const points: V3[] = [];
  const left: number[] = [];
  for (let i = 0; i < f.position.length; i += 3) {
    const p: V3 = [f.position[i], f.position[i + 1], f.position[i + 2]];
    points.push(p);
    left.push(keep(p));
  }
  const between = new Map<string, number>();
  /** The point on the cut between two others. */
  const cut = (a: number, b: number) => {
    const key = a < b ? `${a} ${b}` : `${b} ${a}`;
    const had = between.get(key);
    if (had !== undefined) return had;
    let [lo, hi] = [0, 1];
    const at = (t: number) => points[a].map((x, n) => x + (points[b][n] - x) * t) as V3;
    for (let i = 0; i < 12; i++) {
      const t = (lo + hi) / 2;
      if (keep(at(t)) > 0 === left[a] > 0) lo = t;
      else hi = t;
    }
    points.push(at((lo + hi) / 2));
    left.push(0);
    between.set(key, points.length - 1);
    return points.length - 1;
  };
  const faces: number[] = [];
  /** The cut itself, each piece the way round it had in its face. */
  const edge: [number, number][] = [];
  for (let i = 0; i < f.index.length; i += 3) {
    const t = [f.index[i], f.index[i + 1], f.index[i + 2]];
    const inside = t.filter((k) => left[k] > 0).length;
    if (inside === 3) faces.push(...t);
    if (inside === 0 || inside === 3) continue;
    // Turned so that the odd one out comes first.
    const odd = t.findIndex((k) => left[k] > 0 === (inside === 1));
    const [a, b, c] = [t[odd], t[(odd + 1) % 3], t[(odd + 2) % 3]];
    const [ab, ca] = [cut(a, b), cut(c, a)];
    if (inside === 1) {
      faces.push(a, ab, ca);
      edge.push([ab, ca]);
    } else {
      faces.push(ab, b, c, ab, c, ca);
      edge.push([ca, ab]);
    }
  }
  const normals = points.map((p) => outAt(lumps, p));
  // Turned in at the edge, so it is as thick as leather is.
  const under = new Map<number, number>();
  const inner = (k: number) => {
    const had = under.get(k);
    if (had !== undefined) return had;
    points.push(points[k].map((x, n) => x - normals[k][n] * THICK) as V3);
    left.push(-1);
    normals.push(normals[k]);
    under.set(k, points.length - 1);
    return points.length - 1;
  };
  for (const [a, b] of edge) faces.push(b, a, inner(a), b, inner(a), inner(b));

  const held = points.map((p) => heldBy(over, p));
  const [c, pale, rim] = [new THREE.Color(), new THREE.Color(worn), new THREE.Color(hem)];
  const tints = points.map((p, i) => {
    const rub = noise(p[0] * 9, p[1] * 9, p[2] * 9) * 0.5 + 0.35 * crease(p[0] * 7, p[1] * 7, p[2]);
    c.set(base).lerp(pale, THREE.MathUtils.clamp(rub, 0, 0.75));
    if (left[i] < HEM) c.lerp(rim, left[i] < 0 ? 0.35 : 0.8);
    return c.toArray();
  });
  const n = faces.length;
  const out = {
    position: new Float32Array(n * 3),
    normal: new Float32Array(n * 3),
    color: new Float32Array(n * 3),
    uv: new Float32Array(n * 2),
    skinIndex: new Uint16Array(n * 4),
    skinWeight: new Float32Array(n * 4),
  };
  for (let i = 0; i < n; i += 3) {
    const t = [faces[i], faces[i + 1], faces[i + 2]];
    // The hide is laid on from the side its face looks to.
    const sum = [0, 1, 2].map((a) => Math.abs(t.reduce((s, k) => s + normals[k][a], 0)));
    const flat = sum.indexOf(Math.max(...sum));
    const [u, v] = [flat === 0 ? 2 : 0, flat === 1 ? 2 : 1];
    t.forEach((k, j) => {
      const at = i + j;
      out.position.set(points[k], at * 3);
      out.normal.set(normals[k], at * 3);
      out.color.set(tints[k], at * 3);
      out.uv.set([points[k][u] / HIDE, points[k][v] / HIDE], at * 2);
      out.skinIndex.set(
        held[k].map(([b]) => b),
        at * 4,
      );
      out.skinWeight.set(
        held[k].map(([, w]) => w),
        at * 4,
      );
    });
  }
  const g = new THREE.BufferGeometry();
  for (const [name, a] of Object.entries(out))
    g.setAttribute(name, new THREE.BufferAttribute(a, a.length / n));
  return g;
}

/** The faces of a skin that no leather covers: the rest would only come through it. */
export function under(skin: THREE.BufferGeometry, covered: (p: V3, bone: number) => boolean) {
  const { position: p, skinIndex: bone } = skin.attributes;
  const from = skin.index;
  if (!from) throw new Error('a skin without an index');
  const hidden = Array.from({ length: p.count }, (_, i) =>
    covered([p.getX(i), p.getY(i), p.getZ(i)], bone.getX(i)),
  );
  const seen: number[] = [];
  for (let i = 0; i < from.count; i += 3) {
    const t = [from.getX(i), from.getX(i + 1), from.getX(i + 2)];
    if (t.some((k) => !hidden[k])) seen.push(...t);
  }
  return new THREE.Uint32BufferAttribute(seen, 1);
}
