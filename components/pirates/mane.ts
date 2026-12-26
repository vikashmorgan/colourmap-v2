/**
 * Long hair (docs/specs/drive-pirates.md), asked 2026-12-26: "Dudes with long hair". Locks grow from
 * the scalp and fall by their own weight, off the skull and over the shoulders; each is a dark band
 * with loose strands on it, so it closes from afar and is hair from near by.
 */

import * as THREE from 'three';
import { type P3, type Solid, smooth, uneven, V } from '@/components/dali/solids';
import { scalp } from './dray-head';

export interface Mane {
  /** How many locks, how many loose strands on each, and bends in a strand. */
  clumps: number;
  strands: number;
  bends: number;
  long: number;
  /** The way it leaves the head, away from the parting. */
  sweep: P3;
  wave: number;
  /** Its colour `u` of the way down; `r` is a strand's own. */
  tint: (u: number, r: number) => THREE.Color;
  wide: number;
  /** Where the parting is, and the share of it that falls in front of the shoulders. */
  part: number;
  front: number;
  seed: number;
}

/** One line of points for every lock, from its root to its tip. `blocked`: what it may not go into. */
export function guides(h: Mane, head: THREE.Vector3, blocked: Solid) {
  const out: THREE.Vector3[][] = [];
  const c = V(0, 0.03, -0.012);
  const r = V(0.081, 0.095, 0.1);
  for (let i = 0, k = 0; k < h.clumps && i < 6000; i++) {
    const y = 1 - 1.55 * uneven(i, h.seed);
    const a = uneven(i, h.seed + 1) * Math.PI * 2;
    const s = Math.sqrt(Math.max(0, 1 - y * y));
    const d = V(Math.sin(a) * s, y, Math.cos(a) * s);
    const w = d.clone().multiply(r).add(c);
    const edge = scalp(Math.abs(w.x), w.y, w.z);
    if (edge < 0.001 + 0.006 * uneven(i, 31) ** 2) continue;
    // The hairline and the parting are sown first, so neither is bare.
    if (k < h.clumps * 0.34 && edge > 0.012 && Math.abs(d.x + h.part) > 0.09) continue;
    k++;
    const p = c.clone().add(d.clone().multiply(r)).add(head);
    const n = d.clone().divide(r).normalize();
    const side = d.x + h.part > 0 ? 1 : -1;
    const dir = n
      .clone()
      .multiplyScalar(0.28)
      .add(V(side * h.sweep[0], h.sweep[1], h.sweep[2]))
      .normalize();
    const long = h.long * (0.72 + 0.4 * uneven(k, 9)) * (d.y < 0 ? 0.85 : 1);
    let touched = false;
    const N = 30,
      step = long / N;
    const pts = [p.clone()];
    const ph = uneven(k, 5) * 6.28;
    const ahead = uneven(k, 11) < h.front && d.z > -0.55;
    const fwd = ahead && Math.abs(d.x) > 0.35;
    for (let q = 1; q <= N; q++) {
      const u = q / N;
      dir.add(V(0, -0.3 - 0.3 * u, 0));
      // It hangs in, toward the neck, and slides off a shoulder to the front or the back.
      if (p.y < head.y - 0.02) dir.add(V(-(p.x - head.x) * 0.9, 0, -(p.z - head.z) * 0.25));
      if (touched) dir.add(V(-side * 0.06, 0, ahead ? 0.34 : -0.34));
      if (fwd && u < 0.5) dir.add(V(side * 0.05, 0, 0.13));
      const wv = h.wave * Math.sin(u * 15 + ph) * smooth(0.1, 0.4, u);
      dir.add(V(Math.cos(ph) * wv, 0, Math.sin(ph) * wv)).normalize();
      p.addScaledVector(dir, step);
      for (let z = 0; z < 3; z++) {
        const f = blocked(p.x, p.y, p.z);
        const gap = 0.006 + 0.012 * uneven(k, 3);
        if (f > gap) break;
        if (p.y < head.y - 0.12) touched = true;
        const e = 0.004;
        const gr = V(
          blocked(p.x + e, p.y, p.z) - blocked(p.x - e, p.y, p.z),
          blocked(p.x, p.y + e, p.z) - blocked(p.x, p.y - e, p.z),
          blocked(p.x, p.y, p.z + e) - blocked(p.x, p.y, p.z - e),
        ).normalize();
        p.addScaledVector(gr, gap - f);
        dir.addScaledVector(gr, Math.max(0, -dir.dot(gr)) * 1.02);
      }
      dir.normalize();
      pts.push(p.clone());
    }
    out.push(pts);
  }
  return out;
}
/** The hair itself on those lines. */
export function strands(h: Mane, gs: THREE.Vector3[][], head: THREE.Vector3) {
  const pos: number[] = [],
    nor: number[] = [],
    col: number[] = [],
    idx: number[] = [];
  const S = h.bends;
  const p = V(0, 0, 0),
    t = V(0, 0, 0),
    o = V(0, 0, 0),
    sd = V(0, 0, 0);
  gs.forEach((g, gi) => {
    const curve = new THREE.CatmullRomCurve3(g);
    const at = Array.from({ length: S + 1 }, (_, i) => curve.getPoint(i / S));
    const tan = Array.from({ length: S + 1 }, (_, i) => curve.getTangent(i / S));
    const tone = uneven(gi, 21);
    // The first is the dark band under the others.
    for (let k = -1; k < h.strands; k++) {
      const band = k < 0;
      const a = uneven(k, gi + 0.3) * 6.28,
        rr = band ? 0 : Math.sqrt(uneven(k, gi + 0.7));
      const r = tone * 0.6 + 0.4 * uneven(k, gi + 0.9);
      const end = 0.72 + 0.28 * uneven(k, gi + 0.1);
      const ox = Math.cos(a) * rr,
        oy = Math.sin(a) * rr;
      const fz = uneven(k, gi + 0.5);
      const first = pos.length / 3;
      for (let i = 0; i <= S; i++) {
        const u = i / S;
        const f = Math.min(1, 0.03 * uneven(k, gi + 0.2) + u * end * 0.97);
        const x = f * S,
          b = Math.min(S - 1, Math.floor(x));
        p.copy(at[b]).lerp(at[b + 1], x - b);
        t.copy(tan[b])
          .lerp(tan[b + 1], x - b)
          .normalize();
        o.set(p.x - head.x, (p.y - head.y - 0.02) * (p.y > head.y ? 1 : 0.1), p.z - head.z + 0.012);
        o.addScaledVector(t, -o.dot(t)).normalize();
        sd.crossVectors(t, o).normalize();
        const spread =
          (0.6 + 0.4 * smooth(0, 0.2, u)) *
          (0.013 + 0.006 * Math.sin(u * 5 + gi)) *
          (1 - 0.72 * smooth(0.45, 1, u));
        if (band) p.addScaledVector(o, -0.004);
        p.addScaledVector(
          sd,
          ox * spread * 1.5 + 0.0025 * Math.sin(u * 11 + fz * 9),
        ).addScaledVector(o, oy * spread * 0.7 + 0.002 * fz);
        const c = h.tint(f, r);
        const w =
          (band ? 0.0125 * (1 - 0.6 * smooth(0.5, 1, u)) : h.wide) *
          (0.7 + 0.6 * fz) *
          Math.sqrt(Math.max(0, 1 - u ** 3)) *
          (0.25 + 0.75 * smooth(0, 0.12, u));
        const depth = band ? 0.36 : 0.42 + 0.58 * smooth(-1, 0.7, oy);
        for (const e of [-1, 1]) {
          pos.push(p.x + sd.x * w * e, p.y + sd.y * w * e, p.z + sd.z * w * e);
          nor.push(
            o.x + sd.x * (e * 0.4 + ox * 0.5),
            o.y + sd.y * (e * 0.4 + ox * 0.5),
            o.z + sd.z * (e * 0.4 + ox * 0.5),
          );
          col.push(c.r * depth, c.g * depth, c.b * depth);
        }
        if (i < S) {
          const z = first + i * 2;
          idx.push(z, z + 1, z + 2, z + 1, z + 3, z + 2);
        }
      }
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  return g;
}
