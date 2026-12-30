/**
 * What the blue aliens wear over their eyes (docs/specs/drive-blue-aliens.md). Asked 2026-12-30: "they can
 * also have [welding] glasses and speed sunglasses, or like black surf sunglasses. They all have sunglasses.
 * They're all like really cool." Made on their own face, in the same clay: no drawing more.
 */

import * as THREE from 'three';
import { type Solid, smooth, V } from '@/components/dali/solids';
import { EYE, type Face, front, MID, onHead } from './face';
import { type Clay, curve, F, ink } from './flesh';

export type Shades = 'surf' | 'speed' | 'weld';

const BLACK = '#0b090d';
const range = (n: number) => Array.from({ length: n + 1 }, (_, i) => i / n);
/** A bent wire or a strap of one thickness. */
const wire = (
  c: Clay,
  pts: THREE.Vector3[],
  r: number,
  colour: string,
  paint: number,
  long = 24,
  flat = 1,
) => {
  const g = new THREE.TubeGeometry(curve(pts), c.n(long * 2, 10), r, c.n(14, 6));
  if (flat !== 1) {
    const p = g.attributes.position;
    const mid = pts.reduce((a, b) => a + b.y, 0) / pts.length;
    for (let i = 0; i < p.count; i++) p.setY(i, mid + (p.getY(i) - mid) * flat);
    g.computeVertexNormals();
  }
  c.add(g, paint, ink(colour));
};

/** Black, square and thick, its arms back to the ears: a surfer's. */
function surf(c: Clay, f: Solid, x0: number, y0: number, lone: boolean) {
  const [w, h] = lone ? [0.058, 0.04] : [0.0365, 0.0285];
  const turn = lone ? 0 : 0.2;
  // Wider above than below, with round corners.
  const edge = range(47).map((t) => {
    const a = t * (47 / 48) * Math.PI * 2;
    const [p, q] = [Math.cos(a), Math.sin(a)];
    const k = (Math.abs(p) ** 4 + Math.abs(q) ** 4) ** -0.25;
    return [p * k * w * (1 + 0.14 * q * k), q * k * h] as const;
  });
  // The flat of it stands clear of the brow and the cheek.
  const lift = Math.max(
    ...[...edge, [0, 0] as const].map(
      ([x, y]) =>
        front(f, Math.max(0.004, x0 + x * Math.cos(turn)), y0 + y) + x * Math.sin(turn) + 0.004,
    ),
  );
  for (const s of lone ? [1] : [1, -1]) {
    const on = (x: number, y: number, z: number) =>
      V(s * (x0 + x * Math.cos(turn) + z * Math.sin(turn)), y0 + y, lift - x * Math.sin(turn) + z);
    const pane = new THREE.Shape(edge.map(([x, y]) => new THREE.Vector2(x, y)));
    const g = new THREE.ShapeGeometry(pane, 1);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setXYZ(i, ...on(p.getX(i), p.getY(i), 0.003).toArray());
    g.computeVertexNormals();
    c.add(g, F.gold, ink('#17131c'));
    const rim = new THREE.CatmullRomCurve3(
      edge.map(([x, y]) => on(x, y, 0.002)),
      true,
    );
    c.add(new THREE.TubeGeometry(rim, c.n(110, 30), 0.0056, c.n(12, 6), true), F.wet, ink(BLACK));
    for (const side of lone ? [1, -1] : [1]) {
      const hinge = on(side * w * 1.06, h * 0.62, 0);
      const back = [0.95, 1.25, 1.6].map((a) => {
        const q = onHead(f, a, 0, 0.006);
        return V(q.x * s * side, y0 + h * 0.62 - 0.004 * a, q.z);
      });
      wire(c, [hinge, ...back], 0.0052, BLACK, F.wet, 16);
    }
  }
  if (!lone) {
    const over = Math.max(front(f, 0, y0 + 0.01) + 0.006, lift - 0.002);
    wire(
      c,
      [V(-0.013, y0 + 0.011, lift), V(0, y0 + 0.014, over + 0.002), V(0.013, y0 + 0.011, lift)],
      0.0052,
      BLACK,
      F.wet,
      8,
    );
  }
}

/** One mirror from temple to temple, the colours of a sunset in it. */
function speed(c: Clay, f: Solid, y0: number, wide: number, lone: boolean) {
  const [up, down] = lone ? [0.05, 0.044] : [0.034, 0.03];
  const END = 1.18;
  // As far out as the face is anywhere behind it, in one even bend.
  const rx = wide + 0.016;
  let rz = 0;
  for (const x of [0, 0.02, 0.04, 0.055, 0.068])
    for (const y of [-0.02, 0, 0.02, 0.034]) {
      const z = front(f, x, y0 + y) + 0.006 - MID.z;
      rz = Math.max(rz, z / Math.sqrt(1 - (x / rx) ** 2));
    }
  const at = (a: number, v: number, off = 0) => {
    const end = smooth(0.62, END, Math.abs(a));
    const top = y0 + up - 0.016 * end;
    // Cut out in the middle below, and running to a point behind.
    const low = y0 - down + 0.012 * Math.exp(-((a / 0.2) ** 2)) + (down + 0.004) * end;
    const y = low + (top - low) * v;
    // Leans back a little toward the brow.
    const lean = 1 - 0.05 * v;
    return V(Math.sin(a) * (rx + off), y, MID.z + Math.cos(a) * (rz * lean + off));
  };
  const [U, W] = [c.n(64, 20), c.n(20, 7)];
  const pos: number[] = [];
  const ix: number[] = [];
  for (let i = 0; i <= U; i++)
    for (let j = 0; j <= W; j++) {
      pos.push(
        ...at((i / U) * 2 * END - END, j / W, 0.0035 * Math.sin((j / W) * Math.PI)).toArray(),
      );
      if (i === U || j === W) continue;
      const d = i * (W + 1) + j;
      ix.push(d, d + W + 1, d + 1, d + 1, d + W + 1, d + W + 2);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(ix);
  g.computeVertexNormals();
  const [low, mid, high] = ['#ff9a2e', '#e0357a', '#4a1f9c'].map(ink);
  c.add(g, F.gold, (i) => {
    const v = (i % (W + 1)) / W;
    return v < 0.45 ? low.clone().lerp(mid, v / 0.45) : mid.clone().lerp(high, (v - 0.45) / 0.55);
  });
  for (const v of [0, 1])
    wire(
      c,
      range(16).map((t) => at(t * 2 * END - END, v, 0.0015)),
      v ? 0.0048 : 0.0028,
      BLACK,
      F.wet,
      40,
    );
  for (const s of [1, -1]) {
    const hinge = at(END * s, 0.6);
    const back = [1.4, 1.75].map((a) => {
      const q = onHead(f, a, 0.05, 0.007);
      return V(q.x * s, hinge.y - 0.002, q.z);
    });
    wire(c, [hinge, ...back], 0.005, BLACK, F.wet, 12);
  }
}

/** Deep round goggles with brass rims and dark green glass, on a strap: a welder's. */
function weld(c: Clay, f: Solid, x0: number, y0: number, lone: boolean) {
  const r = lone ? 0.05 : 0.0355;
  const out = V(lone ? 0 : 0.24, 0, 1).normalize();
  const spin = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), out);
  // Its near edge lies on the skin all round.
  let lift = 0;
  for (const t of range(11)) {
    const [a, b] = [Math.cos(t * 6.283) * r, Math.sin(t * 6.283) * r];
    lift = Math.max(lift, front(f, Math.max(0.002, x0 + a), y0 + b) + a * out.x);
  }
  const turned = (s: number, line: [number, number][], paint: number, colour: string) => {
    const g = new THREE.LatheGeometry(
      line.map(([x, y]) => new THREE.Vector2(x, y)),
      c.n(48, 18),
    );
    g.applyQuaternion(spin).translate(x0, y0, lift);
    if (s < 0) {
      g.scale(-1, 1, 1);
      const { index } = g;
      if (index)
        for (let i = 0; i < index.count; i += 3) {
          const k = index.getX(i);
          index.setX(i, index.getX(i + 1));
          index.setX(i + 1, k);
        }
      g.computeVertexNormals();
    }
    c.add(g, paint, ink(colour));
  };
  for (const s of lone ? [1] : [1, -1]) {
    const cup: [number, number][] = [
      [r * 1.12, -0.022],
      [r * 1.1, 0.002],
      [r * 0.98, 0.01],
      [r * 0.97, 0.02],
    ];
    turned(s, cup, F.wet, '#241610');
    turned(
      s,
      [
        [r * 0.95, 0.018],
        [r * 1.07, 0.019],
        [r * 1.09, 0.024],
        [r * 1.07, 0.03],
        [r * 0.88, 0.031],
        [r * 0.86, 0.026],
      ],
      F.gold,
      '#c08a3a',
    );
    turned(
      s,
      [
        [r * 0.9, 0.0265],
        [r * 0.6, 0.029],
        [r * 0.3, 0.03],
        [0, 0.0305],
      ],
      F.gold,
      '#12301f',
    );
  }
  if (!lone)
    wire(
      c,
      [-1, 0, 1].map((k) => V(k * 0.012, y0 + 0.004, lift + 0.008 + 0.004 * (1 - k * k))),
      0.005,
      '#8a5f2a',
      F.gold,
      8,
    );
  // The strap goes round the back of the head, under whatever grows there.
  const from = lone ? 0.62 : 0.86;
  for (const dy of [-0.006, 0, 0.006])
    wire(
      c,
      range(18).map((t) => {
        const a = from + t * (Math.PI * 2 - 2 * from);
        const q = onHead(f, a, 0, 0.003);
        return V(q.x, y0 + dy + 0.012 * smooth(0.05, -0.08, q.z), q.z);
      }),
      0.0046,
      '#3a2417',
      F.skin,
      48,
    );
}

/** Puts them on the face `f`, where its eyes are. */
export function wearShades(c: Clay, f: Solid, k: Face, kind: Shades) {
  const e = { ...EYE, ...k.eye };
  const [x, y] = k.lone ? [0, e.y + 0.01] : [e.x, e.y + 0.002];
  if (kind === 'surf') surf(c, f, x, y, !!k.lone);
  else if (kind === 'speed') speed(c, f, y, k.skull[0], !!k.lone);
  else weld(c, f, x, y, !!k.lone);
}
