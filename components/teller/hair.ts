/**
 * Her hair and what she hangs on herself (docs/specs/drive-towns.md, "The fortune teller"). The hair
 * falls out of the scarf in long waves, one of them gone white. The jewellery is ship's parts: washers,
 * small cogs, a ball race for an earring. On Mars nobody mines gold for a necklace.
 */

import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { egg, type P3, smooth, uneven, V } from '@/components/dali/solids';
import { type Mane, strands } from '@/components/pirates/mane';
import { C, mesh } from '@/components/pirates/paint';
import { outside } from './body';
import { HEAD_BIG, hairline } from './head';
import type { Stuff } from './stuff';

const LOOK: Omit<Mane, 'strands' | 'bends' | 'wide' | 'clumps'> = {
  long: 0.5,
  sweep: [0, 0, 0],
  wave: 0,
  tint: (u, r) => C('#120a08').lerp(C('#46281a'), 0.75 * u + 0.2 * r),
  part: 0,
  front: 0,
  seed: 5,
};

/** One line of points for every lock, from the scarf's edge down over her shoulders. */
export function tresses(clumps: number, head: THREE.Vector3): THREE.Vector3[][] {
  const out: THREE.Vector3[][] = [];
  const skull = egg([0, 0.004, -0.008], [0.077, 0.112, 0.094]);
  const solid = (x: number, y: number, z: number) =>
    Math.min(
      outside(x, y, z),
      skull((x - head.x) / HEAD_BIG, (y - head.y) / HEAD_BIG, (z - head.z) / HEAD_BIG),
    );
  for (let k = 0; k < clumps; k++) {
    const u = (k + 0.5) / clumps;
    const s = k % 2 ? 1 : -1;
    // From the temple round to the nape.
    const a = s * (0.7 + 2.38 * u);
    // Those over her brow are swept aside, then fall behind the cheek.
    const swept = smooth(1.35, 0.5, Math.abs(a));
    const p = hairline(a).multiplyScalar(HEAD_BIG).add(head);
    const pts = [p.clone()];
    const ahead = u < 0.55;
    const long = (ahead ? 0.4 : 0.44) * (0.8 + 0.35 * uneven(k, 9));
    const N = 26;
    const dir = V(
      Math.sin(a) * 0.2 + s * 1.9 * swept,
      -0.55,
      Math.cos(a) * 0.1 - 1.3 * swept,
    ).normalize();
    const ph = uneven(k >> 1, 5) * 6.28;
    for (let q = 1; q <= N; q++) {
      const t = q / N;
      dir.add(V(0, -0.45, 0));
      // Before the shoulder or behind it, never out along it.
      if (t > 0.3 && t < 0.66) dir.add(V(-s * 0.03, 0, ahead ? 0.15 : -0.2));
      const w = 0.3 * smooth(0.12, 0.4, t);
      dir.add(V(Math.cos(t * 17 + ph) * w, 0, Math.sin(t * 17 + ph) * w * 0.8)).normalize();
      p.addScaledVector(dir, long / N);
      for (let z = 0; z < 4; z++) {
        const gap = (p.y > head.y - 0.09 ? 0.003 : 0.008) + 0.012 * uneven(k, 3);
        const f = solid(p.x, p.y, p.z);
        if (f > gap) break;
        const e = 0.004;
        const g = V(
          solid(p.x + e, p.y, p.z) - solid(p.x - e, p.y, p.z),
          solid(p.x, p.y + e, p.z) - solid(p.x, p.y - e, p.z),
          solid(p.x, p.y, p.z + e) - solid(p.x, p.y, p.z - e),
        ).normalize();
        p.addScaledVector(g, gap - f);
        dir.addScaledVector(g, Math.max(0, -dir.dot(g))).normalize();
      }
      pts.push(p.clone());
    }
    out.push(pts);
  }
  return out;
}

export function tellerHair(p: Stuff, head: THREE.Vector3, to: THREE.Object3D) {
  const all = tresses(p.fine ? 120 : 84, head);
  const how = p.fine
    ? { clumps: 120, strands: 22, bends: 17, wide: 0.0018 }
    : { clumps: 84, strands: 14, bends: 15, wide: 0.0021 };
  // The white one falls before her left shoulder.
  const white = (_: THREE.Vector3[], i: number) => i === 9 || i === 11;
  const grow = (lines: THREE.Vector3[][], tint: Mane['tint']) =>
    mesh(strands({ ...LOOK, ...how, tint }, lines, head), p.hair, to);
  grow(
    all.filter((l, i) => !white(l, i)),
    LOOK.tint,
  ).name = 'hair';
  grow(all.filter(white), (u, r) => C('#81776b').lerp(C('#b5a995'), 0.5 * r + 0.3 * u));
}

/* ── Jewellery ────────────────────────────────────────────── */

const [GOLD, COPPER, STEEL] = ['#c8943c', '#b0643a', '#a59a8c'];

export class Jewels {
  private parts: THREE.BufferGeometry[] = [];
  add(g: THREE.BufferGeometry, colour: string, m?: THREE.Matrix4) {
    const one = g.index ? g : mergeVertices(g);
    if (m) one.applyMatrix4(m);
    const c = C(colour);
    const n = one.attributes.position.count;
    one.deleteAttribute('uv');
    one.setAttribute(
      'color',
      new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [c.r, c.g, c.b]).flat(), 3),
    );
    this.parts.push(one);
  }
  into(to: THREE.Object3D, p: Stuff) {
    const m = mesh(mergeGeometries(this.parts) as THREE.BufferGeometry, p.metal, to);
    for (const g of this.parts) g.dispose();
    m.name = 'jewels';
    return m;
  }
}

/** A thing lying at `at`, its own +z turned to `face`. */
const facing = (at: THREE.Vector3, face: THREE.Vector3, turn = 0) =>
  new THREE.Matrix4().compose(
    at,
    new THREE.Quaternion()
      .setFromUnitVectors(V(0, 0, 1), face.clone().normalize())
      .multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), turn)),
    V(1, 1, 1),
  );

/** A small cog, or with no teeth a washer. */
export function cog(r: number, teeth: number, hole = 0.4, thick = 0.0022): THREE.BufferGeometry {
  const s = new THREE.Shape();
  const n = teeth ? teeth * 4 : 24;
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    const k = teeth && i % 4 < 2 ? 1 : teeth ? 0.8 : 1;
    if (i) s.lineTo(Math.cos(a) * r * k, Math.sin(a) * r * k);
    else s.moveTo(r * k, 0);
  }
  const h = new THREE.Path();
  h.absarc(0, 0, r * hole, 0, Math.PI * 2, true);
  s.holes.push(h);
  return new THREE.ExtrudeGeometry(s, {
    depth: thick,
    bevelEnabled: false,
    curveSegments: 10,
  }).translate(0, 0, -thick / 2);
}

/** A chain round her neck: how low and how wide it hangs, lying on what she wears. */
function chain(
  j: Jewels,
  low: number,
  wide: number,
  every: number,
  charm: (i: number, n: number, m: THREE.Matrix4) => void,
) {
  const pts: THREE.Vector3[] = [];
  const N = 60;
  for (let i = 0; i <= N; i++) {
    const a = -2.2 + (4.4 * i) / N;
    const down = (Math.cos(a) * 0.5 + 0.5) ** 1.6;
    const p = V(Math.sin(a) * wide * (0.75 + 0.25 * down), 1.085 - low * down, 0);
    // Pressed onto her from in front, or from behind.
    let z = Math.abs(a) < 1.7 ? 0.3 : -0.3;
    for (let k = 0; k < 60; k++) {
      const d = Math.min(outside(p.x, p.y, z) + 0.026, 1);
      if (d < 0.001) break;
      z -= Math.sign(z) * Math.max(0.0008, d * 0.6);
    }
    p.z = z;
    pts.push(p);
  }
  const line = new THREE.CatmullRomCurve3(pts);
  j.add(new THREE.TubeGeometry(line, 120, 0.0011, 5), GOLD);
  const n = Math.round(line.getLength() / every);
  for (let i = 0; i < n; i++) {
    const at = line.getPointAt((i + 0.5) / n);
    if (at.z < 0.0) continue;
    const e = 0.003;
    const f = V(
      outside(at.x + e, at.y, at.z) - outside(at.x - e, at.y, at.z),
      0,
      outside(at.x, at.y, at.z + e) - outside(at.x, at.y, at.z - e),
    );
    charm(i, n, facing(at.addScaledVector(f.normalize(), 0.002), f));
  }
}

export function necklaces(p: Stuff, to: THREE.Object3D) {
  const j = new Jewels();
  const under = (m: THREE.Matrix4, y: number) =>
    m.clone().multiply(new THREE.Matrix4().makeTranslation(0, -y, 0.001));
  chain(j, 0.075, 0.07, 0.012, (_i, _n, m) =>
    j.add(new THREE.SphereGeometry(0.0042, 8, 6), COPPER, m),
  );
  chain(j, 0.135, 0.082, 0.021, (i, n, m) => {
    const mid = 1 - Math.min(1, Math.abs(i - (n - 1) / 2) / 7);
    const r = 0.0065 + 0.0045 * mid;
    j.add(cog(r, i % 2 ? 0 : 9, i % 2 ? 0.55 : 0.35), [GOLD, STEEL, COPPER][i % 3], under(m, r));
  });
  chain(j, 0.205, 0.088, 0.4, () => {});
  // On the longest, a compass that has lost its needle.
  const y = 0.868;
  let z = 0.3;
  while (outside(0, y, z) + 0.026 > 0.003 && z > 0) z -= 0.002;
  j.add(cog(0.021, 14, 0.72, 0.005), GOLD, facing(V(0, y, z + 0.004), V(0, 0.1, 1)));
  j.add(
    new THREE.SphereGeometry(0.0135, 16, 10).scale(1, 1, 0.35),
    '#3a5a6a',
    facing(V(0, y, z + 0.004), V(0, 0.1, 1)),
  );
  j.into(to, p);
}

/** In her head's own space: rings in her ears, and a row of small washers on the scarf. */
export function onHead(p: Stuff, to: THREE.Object3D) {
  const j = new Jewels();
  for (const s of [-1, 1]) {
    const at = V(s * 0.0775, -0.057, -0.006);
    j.add(new THREE.TorusGeometry(0.0235, 0.0017, 8, 40), GOLD, facing(at, V(1, 0, 0.35 * s)));
    j.add(
      new THREE.SphereGeometry(0.003, 8, 6),
      GOLD,
      new THREE.Matrix4().makeTranslation(at.x, -0.0325, at.z),
    );
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i - 2) * 0.42;
      const q = at
        .clone()
        .add(V(0.35 * s * -Math.cos(a) * 0.022, Math.sin(a) * 0.0265, Math.cos(a) * 0.0225));
      j.add(
        cog(0.0042, 0, 0.4, 0.0012),
        i % 2 ? COPPER : GOLD,
        facing(q.add(V(0, -0.002, 0)), V(1, 0, 0)),
      );
    }
  }
  j.into(to, p);
}

/** On a hand (its own space, thumb to `side`): rings, and bangles round the wrist. */
export function onHand(p: Stuff, to: THREE.Object3D, side: 1 | -1) {
  const j = new Jewels();
  const ring = (x: number, y: number, z: number, r: number, stone: string | null, lean: number) => {
    const m = facing(V(x * side, y, z), V(0, Math.cos(lean), Math.sin(lean)));
    j.add(new THREE.TorusGeometry(r, 0.0015, 7, 22), GOLD, m);
    if (stone)
      j.add(
        new THREE.SphereGeometry(0.0046, 12, 8).scale(1, 1.25, 0.8),
        stone,
        new THREE.Matrix4().makeTranslation(x * side, y, z - r),
      );
  };
  ring(0.0275, 0.1, 0.005, 0.0086, side > 0 ? '#a03a24' : null, 0.16);
  ring(-0.0095, 0.104, 0.006, 0.0085, side > 0 ? null : '#3a5a6a', 0.26);
  ring(-0.0095, 0.109, 0.0075, 0.0084, null, 0.26);
  for (let i = 0; i < 6; i++)
    j.add(
      new THREE.TorusGeometry(0.0255 + 0.0012 * (i % 3), i % 3 ? 0.0012 : 0.0021, 7, 36),
      [GOLD, COPPER, STEEL][i % 3],
      facing(
        V(0.001 * Math.sin(i * 2), -0.014 - i * 0.0052, 0),
        V(0.14 * Math.sin(i * 1.7), 1, 0.14 * Math.cos(i * 2.3)),
      ),
    );
  j.into(to, p);
}
export type { P3 };
