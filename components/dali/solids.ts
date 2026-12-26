/**
 * What Dalí, his pet and his throne are made of (docs/specs/drive-dali.md): soft solids turned into
 * one smooth skin, tubes whose line can change every frame, and flat locks of hair.
 */

import * as THREE from 'three';

export type P3 = [number, number, number];
/** How far (x, y, z) is from a solid: under 0 is inside it. */
export type Solid = (x: number, y: number, z: number) => number;

export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
/** 0 at `a`, 1 at `b`, eased between them; `a` may be the greater. */
export const smooth = (a: number, b: number, x: number) => {
  const u = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return u * u * (3 - 2 * u);
};
/** The same uneven number (0 to 1) every time for the same i and k. */
export const uneven = (i: number, k = 0) => {
  const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

/* ── Solids ───────────────────────────────────────────────── */

/** Both together, with a seam `k` wide melted over. */
export const melt = (a: number, b: number, k: number) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};
/** The first without what is outside the second: `carve(d, -hole, k)` takes a hole out. */
export const carve = (a: number, b: number, k: number) => -melt(-a, -b, k);

export const ball =
  (c: P3, r: number): Solid =>
  (x, y, z) =>
    Math.hypot(x - c[0], y - c[1], z - c[2]) - r;

export const egg =
  (c: P3, r: P3): Solid =>
  (x, y, z) => {
    const [a, b, d] = [x - c[0], y - c[1], z - c[2]];
    const k0 = Math.hypot(a / r[0], b / r[1], d / r[2]);
    const k1 = Math.hypot(a / (r[0] * r[0]), b / (r[1] * r[1]), d / (r[2] * r[2]));
    return k1 < 1e-6 ? -Math.min(...r) : (k0 * (k0 - 1)) / k1;
  };

/** A rod from a to b with round ends, r0 thick at a and r1 at b. */
export const rod = (a: P3, b: P3, r0: number, r1 = r0): Solid => {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const l = d[0] * d[0] + d[1] * d[1] + d[2] * d[2];
  return (x, y, z) => {
    const [p, q, r] = [x - a[0], y - a[1], z - a[2]];
    const t = Math.max(0, Math.min(1, (p * d[0] + q * d[1] + r * d[2]) / l));
    return Math.hypot(p - d[0] * t, q - d[1] * t, r - d[2] * t) - (r0 + (r1 - r0) * t);
  };
};

/** Many solids melted into one, each with its own seam. */
export const body =
  (parts: [Solid, number][]): Solid =>
  (x, y, z) => {
    let d = parts[0][0](x, y, z);
    for (let i = 1; i < parts.length; i++) d = melt(d, parts[i][0](x, y, z), parts[i][1]);
    return d;
  };

/** Cells across a block that is looked at, or passed over, as one. */
const BLOCK = 4;

/**
 * One smooth skin round a solid, in cells `h` wide between two corners. Blocks far from the surface
 * are never looked into, which is most of the box.
 */
export function skinOf(
  f: Solid,
  lo: P3,
  hi: P3,
  h: number,
  tint?: (x: number, y: number, z: number) => THREE.Color,
): THREE.BufferGeometry {
  const n = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / h) + 1);
  const at = (i: number, j: number, k: number) => i + n[0] * (j + n[1] * k);
  const field = new Float32Array(n[0] * n[1] * n[2]);
  const reach = BLOCK * h * 0.87 * 1.7;
  const each = (from: number, end: number) => Math.min(from + BLOCK, end);
  for (let k = 0; k < n[2]; k += BLOCK)
    for (let j = 0; j < n[1]; j += BLOCK)
      for (let i = 0; i < n[0]; i += BLOCK) {
        const mid = BLOCK / 2 - 0.5;
        const d = f(lo[0] + (i + mid) * h, lo[1] + (j + mid) * h, lo[2] + (k + mid) * h);
        const far = Math.abs(d) > reach;
        for (let c = k; c < each(k, n[2]); c++)
          for (let b = j; b < each(j, n[1]); b++)
            for (let a = i; a < each(i, n[0]); a++)
              field[at(a, b, c)] = far ? d : f(lo[0] + a * h, lo[1] + b * h, lo[2] + c * h);
      }

  // One point in every cell the surface goes through, in the middle of where it crosses the edges.
  const pos: number[] = [];
  const id = new Int32Array(field.length).fill(-1);
  const corner = (i: number, j: number, k: number, a: number) =>
    field[at(i + (a & 1), j + ((a >> 1) & 1), k + (a >> 2))];
  for (let k = 0; k < n[2] - 1; k++)
    for (let j = 0; j < n[1] - 1; j++)
      for (let i = 0; i < n[0] - 1; i++) {
        let inside = 0;
        for (let a = 0; a < 8; a++) if (corner(i, j, k, a) < 0) inside++;
        if (inside === 0 || inside === 8) continue;
        let [x, y, z, crossed] = [0, 0, 0, 0];
        for (let a = 0; a < 8; a++)
          for (const b of [1, 2, 4]) {
            if (a & b) continue;
            const [p, q] = [corner(i, j, k, a), corner(i, j, k, a | b)];
            if (p < 0 === q < 0) continue;
            const t = p / (p - q);
            x += (a & 1) + (b === 1 ? t : 0);
            y += ((a >> 1) & 1) + (b === 2 ? t : 0);
            z += (a >> 2) + (b === 4 ? t : 0);
            crossed++;
          }
        id[at(i, j, k)] = pos.length / 3;
        pos.push(
          lo[0] + (i + x / crossed) * h,
          lo[1] + (j + y / crossed) * h,
          lo[2] + (k + z / crossed) * h,
        );
      }

  const index: number[] = [];
  const quad = (a: number, b: number, c: number, d: number, flip: boolean) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    if (flip) index.push(a, c, b, a, d, c);
    else index.push(a, b, c, a, c, d);
  };
  for (let k = 1; k < n[2] - 1; k++)
    for (let j = 1; j < n[1] - 1; j++)
      for (let i = 1; i < n[0] - 1; i++) {
        const s = field[at(i, j, k)] < 0;
        const p = (a: number, b: number, c: number) => id[at(i - a, j - b, k - c)];
        if (s !== field[at(i + 1, j, k)] < 0)
          quad(p(0, 1, 1), p(0, 0, 1), p(0, 0, 0), p(0, 1, 0), !s);
        if (s !== field[at(i, j + 1, k)] < 0)
          quad(p(1, 0, 1), p(1, 0, 0), p(0, 0, 0), p(0, 0, 1), !s);
        if (s !== field[at(i, j, k + 1)] < 0)
          quad(p(1, 1, 0), p(0, 1, 0), p(0, 0, 0), p(1, 0, 0), !s);
      }

  // The way it faces comes from the solid itself, so a coarse skin still looks smooth.
  const nor: number[] = [];
  const col: number[] = [];
  const e = h * 0.6;
  for (let i = 0; i < pos.length; i += 3) {
    const [x, y, z] = [pos[i], pos[i + 1], pos[i + 2]];
    const dx = f(x + e, y, z) - f(x - e, y, z);
    const dy = f(x, y + e, z) - f(x, y - e, z);
    const dz = f(x, y, z + e) - f(x, y, z - e);
    const l = Math.hypot(dx, dy, dz) || 1;
    nor.push(dx / l, dy / l, dz / l);
    if (tint) {
      const c = tint(x, y, z);
      col.push(c.r, c.g, c.b);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  if (tint) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(index);
  return g;
}

/* ── Tubes, sheets and locks ──────────────────────────────── */

/** A tube whose line can change every frame: a sleeve, a trouser leg, the lead. */
export class Hose {
  readonly geo = new THREE.BufferGeometry();
  private at: THREE.BufferAttribute;

  /** `n` steps along, `m` round; `r` is how thick it is at u (0 to 1) along and angle a. */
  constructor(
    private n: number,
    private m: number,
    private r: (u: number, a: number) => number,
  ) {
    this.at = new THREE.BufferAttribute(new Float32Array((n + 1) * (m + 1) * 3), 3);
    const uv: number[] = [];
    const index: number[] = [];
    for (let i = 0; i <= n; i++)
      for (let j = 0; j <= m; j++) {
        uv.push(j / m, i / n);
        if (i === n || j === m) continue;
        const a = i * (m + 1) + j;
        index.push(a, a + 1, a + m + 1, a + 1, a + m + 2, a + m + 1);
      }
    this.geo.setAttribute('position', this.at);
    this.geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    this.geo.setIndex(index);
  }

  /** Lays it along these points; `front` is the way its angle 0 faces. */
  lay(line: THREE.Vector3[], front: THREE.Vector3): this {
    const { n, m } = this;
    const curve = new THREE.CatmullRomCurve3(line, false, 'centripetal');
    const [f, side, q] = [V(0, 0, 0), V(0, 0, 0), V(0, 0, 0)];
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      const p = curve.getPointAt(u);
      const t = curve.getTangentAt(u);
      f.copy(front).addScaledVector(t, -front.dot(t)).normalize();
      side.crossVectors(f, t);
      for (let j = 0; j <= m; j++) {
        const a = (j / m) * Math.PI * 2;
        const r = this.r(u, a);
        q.copy(p)
          .addScaledVector(f, Math.cos(a) * r)
          .addScaledVector(side, Math.sin(a) * r);
        this.at.setXYZ(i * (m + 1) + j, q.x, q.y, q.z);
      }
    }
    this.at.needsUpdate = true;
    this.geo.computeVertexNormals();
    this.close();
    this.geo.computeBoundingSphere();
    return this;
  }

  /** No seam where the tube meets itself. */
  private close() {
    const nor = this.geo.attributes.normal as THREE.BufferAttribute;
    const [p, q] = [V(0, 0, 0), V(0, 0, 0)];
    for (let i = 0; i <= this.n; i++) {
      const a = i * (this.m + 1);
      p.fromBufferAttribute(nor, a)
        .add(q.fromBufferAttribute(nor, a + this.m))
        .normalize();
      nor.setXYZ(a, p.x, p.y, p.z);
      nor.setXYZ(a + this.m, p.x, p.y, p.z);
    }
  }
}

/** Where the elbow or knee goes: between a and b, `l0` from a and `l1` from b, out toward `way`. */
export function joint(
  a: THREE.Vector3,
  b: THREE.Vector3,
  l0: number,
  l1: number,
  way: THREE.Vector3,
): THREE.Vector3 {
  const d = b.clone().sub(a);
  const l = Math.min(d.length(), (l0 + l1) * 0.999);
  d.normalize();
  const x = (l0 * l0 - l1 * l1 + l * l) / (2 * l);
  const out = way.clone().addScaledVector(d, -way.dot(d)).normalize();
  const high = Math.sqrt(Math.max(0, l0 * l0 - x * x));
  return a.clone().addScaledVector(d, x).addScaledVector(out, high);
}

/** Cloth between lines of points, each as long as the others. */
export function sheet(lines: THREE.Vector3[][]): THREE.BufferGeometry {
  const n = lines[0].length;
  const uv: number[] = [];
  const index: number[] = [];
  for (let j = 0; j < lines.length; j++)
    for (let i = 0; i < n; i++) {
      uv.push(i / (n - 1), j / (lines.length - 1));
      if (j + 1 === lines.length || i + 1 === n) continue;
      const a = j * n + i;
      index.push(a, a + 1, a + n, a + 1, a + n + 1, a + n);
    }
  const g = new THREE.BufferGeometry().setFromPoints(lines.flat());
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** A lock of hair along these points, flat on a head whose middle is `core`, drawn to a tip. */
export function lock(
  line: P3[],
  wide: number,
  thick: number,
  core: THREE.Vector3,
  { tip = 0.12, fine = true } = {},
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(line.map((p) => V(...p)));
  const [n, m] = fine ? [24, 8] : [10, 5];
  const pos: number[] = [];
  const index: number[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const p = curve.getPoint(t);
    const d = curve.getTangent(t);
    const out = p.clone().sub(core).normalize();
    const side = V(0, 0, 0).crossVectors(d, out).normalize();
    out.crossVectors(side, d).normalize();
    const end = t > 0.7 ? tip + (1 - tip) * Math.cos(((t - 0.7) / 0.3) * Math.PI * 0.5) : 1;
    const w = Math.min(1, Math.sqrt(t * 9)) * end;
    for (let j = 0; j < m; j++) {
      const a = (j / m) * Math.PI * 2;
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

/** Everything a group drew with, given back. */
export function letGo(group: THREE.Object3D) {
  group.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    o.geometry.dispose();
    for (const m of [o.material].flat() as THREE.Material[]) m.dispose();
  });
}
